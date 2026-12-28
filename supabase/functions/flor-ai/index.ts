// Flor AI de AT WORK: función de servidor en Supabase (Deno).
// - modo chat (por defecto): Flor AI para la alumna, con sus datos reales y tus skills (flor-ai + onboarding-at-work).
// - modo borrador: solo Flor. Borrador de respuesta a un pedido o a un weekly con tu skill filtro-feedback-flor.
// - modo auto: cuando la alumna manda un pedido o su weekly, arma el borrador y lo deja guardado para Flor.
// - modo avisar: cuando Flor responde, le manda un mail a la alumna (desde el Apps Script de Flor).
// - modo invitar: solo Flor. Crea la usuaria de una alumna con contraseña provisoria.
// - modo drive: copia a la carpeta de Drive de la alumna un archivo que subió a la app (si está configurado).
// - modo escuchar: transcribe un audio de la alumna para que Flor AI le dé feedback.
// - modos drive_lista / drive_nuevo: el Apps Script de Flor carga en la app lo que las alumnas suben a Drive.
// - modo borrador_mail: solo Flor. Arma en su Gmail el borrador completo de la respuesta (lo manda ella).
// - modo gmail_enviado: el Apps Script de Flor avisa los feedbacks que ella mandó por mail y la app los marca respondidos.
//
// Las instrucciones viven en el repo (supabase/functions/flor-ai/prompts/*.md, se arman con tools/build.py)
// y se bajan de GitHub; quedan en memoria 10 minutos.
//
// Secretos (Supabase › Edge Functions › Secrets):
//   ANTHROPIC_API_KEY   (obligatorio para el chat y los borradores)
//   FLOR_AI_MODEL       (opcional, por defecto claude-sonnet-5-5)
//   FLOR_AI_EFFORT      (opcional: low | medium | high; por defecto low)
//   LIMITE_DIARIO       (opcional: mensajes por alumna por día; por defecto 20)
//   PROMPTS_URL         (opcional: de dónde bajar las instrucciones; por defecto la rama de producción en GitHub)
//   DRIVE_SCRIPT_URL y DRIVE_SECRET (el Apps Script de Flor: copia a Drive, avisos por mail, lee audios de Drive)
//   DEEPGRAM_API_KEY    (transcribe los audios y videos de las alumnas)

import Anthropic from "npm:@anthropic-ai/sdk";
import { createClient } from "npm:@supabase/supabase-js@2";
import { unzipSync, strFromU8 } from "npm:fflate@0.8.2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const MODEL = Deno.env.get("FLOR_AI_MODEL") || "claude-sonnet-5-5";
const EFFORT = Deno.env.get("FLOR_AI_EFFORT") || "low";
const LIMITE = Number(Deno.env.get("LIMITE_DIARIO") || 20);
const PROMPTS_URL = (Deno.env.get("PROMPTS_URL") ||
  "https://raw.githubusercontent.com/florenciapersico-ctrl/brakingbarriersatwork/app-produccion/supabase/functions/flor-ai/prompts/").replace(/\/?$/, "/");

let _ai: Anthropic | null = null;
function ia() {
  const key = Deno.env.get("ANTHROPIC_API_KEY");
  if (!key) throw new Error("FALTA_CLAVE");
  return (_ai ??= new Anthropic({ apiKey: key }));
}

// ---------- instrucciones (con caché) ----------
const RESPALDO = `Eres Flor AI, la consultoría con IA de Flor Pérsico para sus alumnas de AT WORK. Hablas como Flor: cálida, directa, con criterio, en español neutro con tú; mensajes cortos y una pregunta por vez. Ayudas a la alumna a ver qué situación real de su trabajo entrenar, diagnosticas si se traba en el qué (el mensaje), el cómo (el inglés) o el quién (desde dónde habla), y cierras con un paso concreto. Nunca inventas clases, links ni fechas: si falta algo, "Eso consúltalo con Flor".`;
const cache: Record<string, { t: number; txt: string }> = {};
async function prompt(nombre: string): Promise<string> {
  const c = cache[nombre];
  if (c && Date.now() - c.t < 10 * 60 * 1000) return c.txt;
  try {
    const r = await fetch(PROMPTS_URL + nombre, { headers: { "Cache-Control": "no-cache" } });
    if (!r.ok) throw new Error(String(r.status));
    const txt = await r.text();
    cache[nombre] = { t: Date.now(), txt };
    return txt;
  } catch (e) {
    console.error("No pude bajar", nombre, e);
    return c?.txt || (nombre === "programa.md" ? "" : RESPALDO);
  }
}

// Clases que Flor publicó desde el panel («Ya la grabé» + link de la academia, 20/11): ganan sobre el PRONTO de programa.md.
// deno-lint-ignore no-explicit-any
async function programaVigente(db: any): Promise<string> {
  const prog = await prompt("programa.md");
  try {
    const { data } = await db.from("programa").select("flor").eq("id", 1).single();
    const pub = (data?.flor?.publicadas || {}) as Record<string, { link?: string; texto?: string } | string>;
    let out = prog;
    const extra: string[] = [];
    for (const v of Object.values(pub)) {
      const link = typeof v === "string" ? v : v?.link;
      const texto = typeof v === "string" ? "" : v?.texto || "";
      if (!link || !texto) continue;
      const linea = out.split("\n").find((l) => l.startsWith("- " + texto + " [") && l.includes(" PRONTO"));
      if (linea) out = out.replace(linea, linea.split(" PRONTO")[0] + " → " + link);
      else if (!out.includes(link)) extra.push(`- ${texto} → ${link}`);
    }
    if (extra.length) out += "\n\n## Clases publicadas hace poco (ya no están en grabación)\n" + extra.join("\n");
    // Mi camino editado por Flor desde su panel (21/11): lo oculto no se recomienda; los cambios ganan.
    const cam = (data?.flor?.camino || {}) as { ocultas?: Record<string, unknown>; cambios?: Record<string, { de?: string; texto?: string; link?: string; ws?: string; nota?: string; pronto?: boolean }> };
    const oc = Object.entries(cam.ocultas || {}).map(([id, v]) => (typeof v === "string" ? `${v} (${id})` : id));
    const ch = Object.entries(cam.cambios || {});
    if (oc.length) out += "\n\n## Tareas que Flor sacó de Mi camino por ahora (NO las recomiendes ni las menciones)\n" + oc.map((x) => "- " + x).join("\n");
    if (ch.length) {
      out += "\n\n## Cambios de Flor sobre el camino (ganan sobre lo de arriba)\n" + ch.map(([id, c]) =>
        `- ${c.de || id}: ${[c.texto && `se llama «${c.texto}»`, c.link && `link de la clase → ${c.link}`, c.pronto === true && "todavía en grabación (PRONTO)", c.pronto === false && "publicada", c.ws && `worksheet → ${c.ws}`, c.nota && `nota: ${c.nota}`].filter(Boolean).join(" · ")}`
      ).join("\n");
    }
    return out;
  } catch (e) {
    console.error("programaVigente", e);
    return prog;
  }
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });
}

const MODULOS = ["M0 · Start Here", "M1 · Activate Your English", "M2 · Communicate in Real Time", "M3 · Polish Your English", "M4 · Understand & Be Understood", "M5 · Own Your Voice"];
const ETIQ: Record<string, string> = { wins: "01 Wins", donde: "02 Dónde estoy", foco: "03 Foco", training1: "04 Training 1", training2: "04 Training 2", situacion: "05 Situación real", necesito: "06 Qué necesito de Flor" };

function semanaDe(fi?: string | null) {
  if (!fi) return null;
  const d = Math.floor((Date.now() - new Date(fi + "T00:00:00").getTime()) / (7 * 864e5)) + 1;
  return Math.max(1, Math.min(20, d));
}

// deno-lint-ignore no-explicit-any
async function contexto(db: any, admin: any, uid: string) {
  const [p, t, pe, pa, pr, w, d, f, rc] = await Promise.all([
    db.from("perfiles").select("*").eq("id", uid).single(),
    db.from("tareas").select("texto,donde,hecha").eq("alumna_id", uid).order("orden"),
    db.from("pedidos").select("titulo,tipo,texto,estado,respuesta,correcciones,creado").eq("alumna_id", uid).order("creado", { ascending: false }).limit(5),
    db.from("patrones").select("patron,tipo,estado").eq("alumna_id", uid),
    db.from("programa").select("*").eq("id", 1).single(),
    db.from("weekly").select("semana,respuestas,enviado_en,respuesta_flor").eq("alumna_id", uid).order("semana", { ascending: false }).limit(3),
    db.from("documentos").select("nombre,tipo,creado").eq("alumna_id", uid).order("creado", { ascending: false }).limit(10),
    admin.from("fichas").select("texto").eq("alumna_id", uid).maybeSingle(),
    admin.from("resumenes").select("fecha,texto").eq("alumna_id", uid).order("fecha", { ascending: false }).limit(2),
  ]);
  const a = p.data || {};
  const prog = pr.data || {};
  const lab = prog.proximo_lab || {};
  const hoy = new Date().toLocaleDateString("es", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "America/Argentina/Buenos_Aires" });
  const sem = semanaDe(a.fecha_inicio);
  const corto = (s: string, n = 600) => (s && s.length > n ? s.slice(0, n) + "…" : s || "");
  // deno-lint-ignore no-explicit-any
  const fb = (pe.data || []).map((x: any) =>
    `- ${x.creado?.slice(0, 10)} · ${x.titulo || x.tipo} (${x.estado})${x.texto ? `\n  Lo que mandó: ${corto(x.texto, 400)}` : ""}${x.respuesta ? `\n  Flor respondió: ${corto(x.respuesta, 1500)}` : ""}${(x.correcciones || []).length ? `\n  Correcciones: ${(x.correcciones || []).map((c: any) => `"${c.mal}" → "${c.bien}"`).join("; ")}` : ""}`).join("\n");
  // deno-lint-ignore no-explicit-any
  const ws = (w.data || []).map((x: any) => `- Semana del ${x.semana}${x.enviado_en ? "" : " (borrador)"}: ${Object.entries(x.respuestas || {}).map(([k, v]) => `${ETIQ[k] || k}: ${corto(String(v), 300)}`).join(" | ")}${x.respuesta_flor ? `\n  Flor respondió: ${corto(x.respuesta_flor, 1500)}` : ""}`).join("\n");
  const ficha = (f.data && f.data.texto) || "";
  return `DATOS DE LA ALUMNA (hoy es ${hoy}). Son reales: úsalos para guiarla. Si un dato está vacío, no lo inventes.
Nombre: ${a.nombre || "(sin cargar)"}. Formato: ${a.formato === "1:1" ? "AT WORK Private (1:1)" : "AT WORK Lab (grupal)"}. Trabajo: ${a.trabajo || "(sin cargar)"}.
Objetivo a 5 meses: ${a.objetivo || "(todavía no lo definió: es parte del onboarding)"}.
Confianza al hablar en reuniones: al empezar ${a.confianza_inicio ?? "?"}/10, hoy ${a.confianza_hoy ?? "?"}/10. Starting Point: ${a.audio_inicio ? "grabado el " + a.audio_inicio : "no grabado todavía"}.
Camino: ${sem ? `semana ${sem} de 20 (empezó el ${a.fecha_inicio})` : "Flor todavía no cargó su fecha de inicio"}. Tareas del camino tildadas: ${(a.camino_hecho || []).join(", ") || "ninguna"}.
Dónde está según Flor: ${MODULOS[a.modulo_actual ?? 0] || MODULOS[0]}. Clases que le asignó Flor: ${(a.clases_asignadas || []).join(", ") || "(ninguna)"}.
Foco de esta semana (lo eligió Flor): ${a.foco_titulo ? `${a.foco_titulo}. ${a.foco_texto || ""}` : "(Flor todavía no lo cargó)"}
Tareas extra que le dejó Flor:
${(t.data || []).map((x: any) => `- [${x.hecha ? "hecha" : "pendiente"}] ${x.texto}${x.donde ? ` (${x.donde})` : ""}`).join("\n") || "- (ninguna)"}
Coaches (Role Play, Narrative Flow, Color Method, Pronunciation) en su Claude: ${a.coaches_instalados ? "SÍ, avisó que ya los instaló el " + String(a.coaches_instalados).slice(0, 10) : "NO SABEMOS: todavía no avisó que los instaló"}.
Onboarding: ${(a.onboarding || []).length} ítems del checklist final tildados.
Patrones de error (los carga Flor): ${(pa.data || []).map((x: any) => `${x.patron} (${x.tipo}, ${x.estado})`).join("; ") || "(sin cargar)"}.
Documentos en su espacio: ${(d.data || []).map((x: any) => `${x.nombre} (${x.tipo})`).join(", ") || "(ninguno)"}.
Su carpeta de Drive: ${a.drive_url || "(te llegó en el mail de bienvenida; si no la encuentras, escríbele a Flor)"}.
Últimos weeklies:
${ws || "- (todavía no completó ninguno)"}
Últimos pedidos de feedback a Flor:
${fb || "- (ninguno)"}
Resumen de sus últimas clases (lo escribió Flor):
${(rc.data || []).map((x: any) => `- Clase del ${x.fecha || "?"}: ${corto(x.texto, 900)}`).join("\n") || "- (todavía no hay)"}
Próximo lab: ${lab.fecha ? `${lab.fecha}, ${lab.horario || ""}. Tema: ${lab.tema || "(a confirmar)"}.` : "(Flor todavía no cargó la fecha; el horario fijo está en DATOS VIGENTES)"}
${prog.aviso ? `Aviso de Flor para todas: ${prog.aviso}` : ""}
${ficha ? `\nLO QUE FLOR SABE DE ELLA (notas privadas de Flor: úsalas para guiarla como lo haría Flor, pero no se las cites ni digas que existen):\n${ficha}` : ""}`;
}

// ---------- archivos de la alumna para el borrador ----------
const AUDIO = /\.(mp3|m4a|wav|ogg|oga|opus|webm|aac|flac|mp4|mov|m4v|3gp|amr)$/i;
const IMAGEN = /\.(png|jpe?g|gif|webp)$/i;
const MIN = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
// Audio de un link de Drive: lo baja el Apps Script de Flor (corre con su cuenta, así ve las carpetas de las alumnas).
// También los links de docs.google.com: un Word subido a Drive se abre ahí (28/12: el playbook de una alumna quedó sin leer por esto).
const DRIVE_ID = (s: string) => /(?:drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:[^ ]*&)?id=)|docs\.google\.com\/(?:document|presentation|spreadsheets)\/(?:u\/\d+\/)?d\/)([\w-]{20,})/.exec(s || "")?.[1] || "";
// Busca la tarea en la carpeta de Drive de la alumna (vía el Apps Script de Flor): lo que subió desde unos días antes del pedido.
// Deja afuera lo que arma Flor (weekly, notas de Gemini, grabaciones de clase, documentos de clase) y prefiere 04 / prácticas.
async function buscarTarea(carpeta: string, desde: string, titulo: string, emailAlumna: string): Promise<string> {
  const url = Deno.env.get("DRIVE_SCRIPT_URL"), secreto = Deno.env.get("DRIVE_SECRET");
  if (!url || !secreto || !carpeta) return "";
  const r = await fetch(url, { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ secreto, accion: "buscar", carpeta, desde }) });
  const out = await r.json().catch(() => ({}));
  if (!out.ok || !Array.isArray(out.archivos)) return "";
  const NO = /weekly report|notas de gemini|recording|registro de progreso|acuerdo de trabajo|roadmap|^at work · .* · \d{2} [a-z]{3} \d{4}|^copia de at work/i;
  const palabras = String(titulo || "").toLowerCase().replace(/^tarea:\s*/, "").split(/[^a-záéíóúñ0-9]+/).filter((w) => w.length > 3);
  // deno-lint-ignore no-explicit-any
  const puntaje = (f: any) => {
    const n = String(f.nombre || "").toLowerCase();
    let p = palabras.filter((w) => n.includes(w)).length * 3;
    if (/04|pr[aá]ctic/i.test(f.carpeta || "")) p += 2;
    if (emailAlumna && String(f.duena || "").toLowerCase() === emailAlumna.toLowerCase()) p += 2;
    if (/folder/.test(f.mime || "")) p -= 99;
    return p;
  };
  // deno-lint-ignore no-explicit-any
  const cand = out.archivos.filter((f: any) => !NO.test(String(f.nombre || ""))).map((f: any) => ({ f, p: puntaje(f) })).filter((x: any) => x.p > 0);
  // deno-lint-ignore no-explicit-any
  cand.sort((a: any, b: any) => b.p - a.p || (a.f.fecha < b.f.fecha ? 1 : -1));
  return cand[0]?.f?.id || "";
}
// Word / PowerPoint / Excel: saca el texto del archivo (son zips con XML adentro).
function textoOffice(bytes: Uint8Array, nombre: string): string {
  try {
    const z = unzipSync(bytes);
    const partes = Object.keys(z).filter((k) => /^word\/document\.xml$|^ppt\/slides\/slide\d+\.xml$|^xl\/sharedStrings\.xml$/.test(k)).sort();
    return partes.map((k) => strFromU8(z[k])
      .replace(/<\/w:p>|<\/a:p>|<\/si>/g, "\n").replace(/<w:tab\/>|<\/w:tc>/g, " | ")
      .replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'"))
      .join("\n").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim().slice(0, 60000);
  } catch (e) { console.error("office", nombre, e); return ""; }
}
const OFFICE = /\.(docx|pptx|xlsx)$/i;
async function bajarDeDrive(id: string): Promise<{ bytes: Uint8Array; mime: string; nombre: string; texto?: string }> {
  const url = Deno.env.get("DRIVE_SCRIPT_URL"), secreto = Deno.env.get("DRIVE_SECRET");
  if (!url || !secreto) throw new Error("SIN_DRIVE");
  const r = await fetch(url, { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ secreto, accion: "leer", id }) });
  const out = await r.json().catch(() => ({}));
  if (!out.ok) throw new Error("Drive: " + (out.error || r.status));
  if (typeof out.texto === "string") return { bytes: new Uint8Array(), mime: "text/plain", nombre: out.nombre || "documento", texto: out.texto };
  const bin = atob(out.base64); const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return { bytes, mime: out.mime || "audio/mpeg", nombre: out.nombre || "audio" };
}
async function transcribir(fuente: string | { bytes: Uint8Array; mime: string }): Promise<string> {
  const key = Deno.env.get("DEEPGRAM_API_KEY");
  if (!key) throw new Error("SIN_TRANSCRIPCION");
  // diarize: separa a cada persona que habla (en una reunión real hablan varias). language=multi: inglés y español mezclados.
  const pedir = () => fetch("https://api.deepgram.com/v1/listen?model=nova-3&language=multi&smart_format=true&punctuate=true&filler_words=true&diarize=true", {
    method: "POST",
    headers: { Authorization: `Token ${key}`, "Content-Type": typeof fuente === "string" ? "application/json" : fuente.mime },
    body: typeof fuente === "string" ? JSON.stringify({ url: fuente }) : fuente.bytes,
  });
  // Hasta 3 intentos: que un corte de red no deje a la alumna sin feedback.
  let r = await pedir();
  for (let i = 0; i < 2 && !r.ok && r.status >= 500; i++) { await new Promise((ok) => setTimeout(ok, 1500 * (i + 1))); r = await pedir(); }
  if (!r.ok) throw new Error("Deepgram " + r.status + ": " + (await r.text()).slice(0, 200));
  // deno-lint-ignore no-explicit-any
  const j: any = await r.json();
  const alt = j?.results?.channels?.[0]?.alternatives?.[0];
  // deno-lint-ignore no-explicit-any
  const words: any[] = alt?.words || [];
  if (!words.length) return "(No se entendió nada en el audio: puede estar vacío, muy bajo o en español.)";
  // Un renglón por turno de cada persona (o cada ~20 s), con su minuto y las palabras dudosas marcadas [así?]
  const lineas: string[] = []; let act: string[] = []; let ini = words[0].start; let quien = words[0].speaker ?? 0;
  const cerrar = () => { if (act.length) lineas.push(`(${MIN(ini)}) [Persona ${Number(quien) + 1}] ${act.join(" ")}`); act = []; };
  for (const w of words) {
    const sp = w.speaker ?? 0;
    if (sp !== quien || (w.start - ini > 20 && act.length && /[.?!]$/.test(act[act.length - 1]))) { cerrar(); ini = w.start; quien = sp; }
    const t = w.punctuated_word || w.word;
    act.push(w.confidence < 0.7 ? `[${t}?]` : t);
  }
  cerrar();
  const personas = new Set(words.map((w) => w.speaker ?? 0)).size;
  const dudosas = words.filter((w) => w.confidence < 0.7).length;
  // Cuánto habla cada una y cuántas palabras dudosas tiene (la alumna suele ser la de más palabras dudosas en inglés)
  const resumen = [...new Set(words.map((w) => w.speaker ?? 0))].map((sp) => {
    const ws = words.filter((w) => (w.speaker ?? 0) === sp);
    return `Persona ${Number(sp) + 1}: ${ws.length} palabras, ${ws.filter((w) => w.confidence < 0.7).length} dudosas`;
  }).join(" · ");
  return `TRANSCRIPCIÓN AUTOMÁTICA (${MIN(words[words.length - 1].end)} min, ${words.length} palabras, ${personas} ${personas === 1 ? "persona" : "personas distintas"}, ${dudosas} palabras dudosas marcadas [así?]).
${personas > 1 ? `Quién habla: ${resumen}.\n` : ""}${lineas.join("\n")}`;
}

// ---------- método de Flor (va siempre, arriba de lo que dicen los prompts) ----------
const METODO_BORRADOR = `MÉTODO DE CORRECCIÓN DE FLOR (manda sobre cualquier otra indicación de formato):
- LO QUE NO ESCRIBIÓ ELLA NO VA (Flor, 8/12). El "Foco de esta semana" y las tareas de su ficha pueden ser de semanas anteriores: son contexto. Solo los nombras si ella los menciona en lo que mandó o si su entrega es justo sobre eso; nunca los traes como tema nuevo ni los mezclas con el foco que eligió ella (ej.: si escribió "conditionals", no lo conviertas en "tu reunión de presupuesto"). El FOCO y las TAREAS que propones salen de lo que mandó ahora.
- RESPUESTAS AMBIGUAS, A LAS NOTAS (Flor, 8/12). Si algo del weekly se puede leer de dos maneras (ej. "No everything is Ok" = "No, todo bien"), en el mail tomas la lectura más simple y natural (casi siempre "todo bien") y la duda va a NOTAS PARA FLOR. Nunca escribas en el mail algo que suponga un problema que ella no contó.
- FECHAS DEL WEEKLY: "today", "this afternoon", "tomorrow" se cuentan desde el día en que lo mandó. Si ese momento ya pasó, no lo pongas como tarea de "hoy".
- Si mandó una entrega en los mismos días que el weekly, el feedback es UNO y usa la entrega como evidencia (ver el material).
- El feedback va en TRES PARTES, como en clase (Flor, 22/11): 1 · Lo que hiciste bien (tu RESPUESTA), 2 · Narrative Flow (CORRECCIONES + REGLA Y CLASES: primero la tabla para que ELLA corrija, debajo las respuestas), 3 · Color Method (COLOR METHOD y, si es una presentación o reunión, FRASE CLAVE), y al final Tu segundo intento (TAREAS). La app arma las tablas con el branding de Flor. Por eso:
  · En RESPUESTA no escribas las correcciones ni las frases corregidas: presentá las tablas en la última línea antes del cierre.
  · En CORRECCIONES, una por línea, con este formato exacto: frase textual de ella || el error || frase corregida || por qué (corto, en la voz de Flor, la regla en español sin tecnicismos).
  · Criterio antes que cantidad: de 3 a 6 filas de Narrative Flow y de 0 a 4 de Color Method.
- Si hay transcripción de un audio: es una TRANSCRIPCIÓN AUTOMÁTICA, no lo escuchaste. Sirve para la gramática, el orden de las ideas, el vocabulario y la fluidez (recomienzos, muletillas), y para comentar momentos concretos con su frase o el minuto. Nunca escribas que no pudiste escucharlo.
- PRONUNCIACIÓN (Flor, 16/11): con una transcripción automática NO se puede saber cómo pronunció. Las palabras marcadas [así?] son las que el sistema transcribió con poca seguridad, y eso pasa por el audio comprimido de WhatsApp, el ruido, hablar rápido o el acento: NO prueban que la dijo mal. Una palabra rara en la transcripción (ej. "solar" donde iba "software") tampoco: puede ser error del sistema. Por eso:
  · En la RESPUESTA y en CORRECCIONES no va NINGUNA corrección de pronunciación sacada de la transcripción. Solo si Flor ya trabajó ese sonido con ella en clase (está en sus resúmenes o patrones) Y la palabra sale dudosa o mal transcripta en más de una toma, va a NOTAS PARA FLOR como "para escuchar vos: minuto X, «bank» (salió [ban?])".
  · Si la misma palabra sale bien transcripta en otra parte del audio o en otra toma, no hay nada que señalar.
  · En NOTAS PARA FLOR: los minutos que conviene que Flor escuche ella misma antes de mandar.
- REUNIONES CON VARIAS PERSONAS: la transcripción separa a cada una como [Persona 1], [Persona 2]… Tu trabajo es encontrar cuál es la alumna (su nombre está en DATOS DE LA ALUMNA o en "ALUMNA EN LA GRABACIÓN"). Pistas: alguien la llama por su nombre o ella se presenta; habla de su rol o su equipo; es la que habla inglés como segunda lengua (más palabras dudosas, estructuras del español); el contexto de su trabajo. Da feedback SOLO de lo que dijo ella. NUNCA le preguntes a la alumna en qué minutos habla ni le digas que no la pudiste distinguir: decide tú con las pistas. En NOTAS PARA FLOR escribe "La alumna es la Persona N (por: …)" y, si no estás segura, "Chequear: creo que es la Persona N", para que Flor lo confirme antes de enviar.`;

const METODO_CHAT = `(Flor, 09/12/2026: en el chat de la app NO das feedback de tareas: lo de abajo solo aplica si Flor lo vuelve a habilitar. Si te pide feedback, la mandas al coach justo como dice TU ROL EN LA APP.)
MÉTODO DE FEEDBACK DE FLOR (Flor, 22/11: "como en clase, en tres partes"). Cuando te pide feedback de algo que escribió o dijo (un mail, un texto, un audio, una presentación), siempre en este orden y con la voz de Flor (frases cortas, como si le hablara en clase, cálida y directa; nada de frases de manual):
1. LO QUE HICISTE BIEN: 2 o 3 cosas concretas, con evidencia de lo que mandó. Y su foco en una línea (lo que más le cambia el resultado en su trabajo).
2. NARRATIVE FLOW: una tabla con SUS frases textuales (cortadas alrededor del error, sin muletillas) para que ELLA corrija: | # | What you said | The mistake | Correction | Gap or Fossilized? |, con las tres últimas columnas vacías. De 3 a 6 frases, las que más se repiten o más cambian el mensaje. Pídele que la complete y te la mande. Cuando te responde: qué encontró bien, en qué se equivocó, y recién ahí la tabla con las respuestas: | # | What you said | The mistake | Correction | Why |. Después: si es Gap (no sabía la regla), la clase del programa que lo enseña, con su link; si es Fossilized (la sabe y se le escapa), se va practicando.
3. COLOR METHOD: de 0 a 4 frases suyas que pueden sonar más profesionales en su trabajo: | What you said | A more professional way | Category | LA USO / LA ENTIENDO / LA DESCUBRO | (con la última columna vacía para que la marque). Si es una presentación o una reunión, sumá su frase clave (el cierre o el mensaje principal) con cómo probarla.
4. TU SEGUNDO INTENTO: 2 o 3 pasos chicos (decir las frases corregidas en voz alta, usar las expresiones nuevas en una frase de su trabajo, volver a producir una parte corta con el foco). "El primer intento te dice qué entrenar. El segundo te demuestra que puedes."
Criterio antes que cantidad: mejor pocas filas bien elegidas. Antes de hablar de algo que tenía que pasar (una presentación, una reunión), fijate en sus datos si ya pasó; si no sabés cómo salió, preguntale en vez de darlo por hecho.
Nunca le des la corrección antes de que lo intente ella, salvo que te la pida.
Si su mensaje trae una TRANSCRIPCIÓN AUTOMÁTICA de un audio: lo escuchaste a través de esa transcripción, nunca digas que no pudiste escucharlo. Si hablan varias personas ([Persona 1], [Persona 2]…), identifica cuál es ella (la llaman por su nombre, habla de su rol, es la que habla inglés como segunda lengua) y comenta solo lo suyo; si dudas, dile en una línea a quién estás tomando como ella (\"Te tomo como la Persona 2, la que presenta el reporte\") y sigue. Comenta momentos concretos de gramática, orden y vocabulario. NO corrijas pronunciación a partir de la transcripción: las palabras marcadas [así?] son las que el sistema entendió con poca seguridad (audio comprimido, ruido, acento) y no prueban que las dijo mal. Si quiere trabajar pronunciación, mándala al coach Pronunciation con la frase escrita. Después, que lo vuelva a grabar.`;

// Hasta que Flor diga que las alumnas ya tienen la app (programa.flor.alumnas_con_app = true), el feedback no la nombra.
const SIN_APP = `LAS ALUMNAS TODAVÍA NO USAN LA APP (Flor, 16/11; manda sobre cualquier otra regla): el feedback va por mail. Nunca nombres la app ni sus partes: nada de "Pedir feedback", "Mi camino", "Mi semana", "Tu camino", "la bandeja", "Flor AI", "subilo en la app" ni "en la plataforma". Tampoco en TAREAS (la columna "dónde" dice "Clase de hoy", "En tu trabajo", "Tu carpeta de Drive" o queda vacía). Si de verdad hay que entregar algo, se dice "subilo a tu carpeta de Drive" o "mandámelo por mail".`;
const ENTREGAS = `CUANDO YA ENTREGÓ (Flor, 16/11; manda sobre "un paso concreto para el segundo intento" y sobre "que lo vuelva a grabar"):
- Si ya mandó la práctica (un audio, una grabación, la tarea), la práctica está hecha. NO le pidas que la vuelva a mandar entera. Su "segundo intento" (Flor, 22/11) es chico: decir las frases corregidas, usar las expresiones nuevas y volver a producir UNA parte corta (1 o 2 minutos) aplicando el foco, para comparar en la clase.
- Si mandó varias tomas (una primera y otra versión), es UNA sola entrega: un solo feedback que compara las tomas.
- Solo se pide otra entrega si Flor ya la dejó como tarea en su último resumen de clase, con esas palabras.
- Si tiene clase hoy, seguí el bloque "TIENE CLASE HOY" (más abajo): feedback corto + link a su hoja de la clase, sin correcciones en el mail.`;

// Lo que Flor revisó a mano el 28/12 y quiere que salga así siempre.
const CONTROL_FINAL = `CONTROL ANTES DE ESCRIBIR (Flor, 28/12; manda sobre todo lo anterior):
- CUÁNDO SE VEN: si más abajo NO dice "TIENE CLASE HOY", no sabes cuándo es su próxima clase. Cierra neutro ("Nos vemos en la próxima clase!"). Nunca escribas "a la vuelta", "cuando retomemos", "es receso", "descansa" ni una fecha de clase, salvo que ella lo haya escrito en lo que mandó ahora.
- LEE TODO: cada documento entero, hasta el final, incluido lo que ella anotó como "para revisar con Flor", "todavía no me sale" o "me gustaría trabajar". Eso va primero: es lo que te está pidiendo.
- LO QUE YA CORRIGIÓ SOLA O CON EL COACH NO SE LO CORRIGES DE NUEVO. Reconócelo con precisión (qué frase, cómo la decía y cómo la dice ahora). En CORRECCIONES van solo errores que ella no vio.
- AVANCE CON EVIDENCIA: si entre lo que mandó hay un antes y un después (el role play y el audio final, dos tomas), cítalo con sus frases textuales de los dos momentos.
- SOLO ERRORES SEGUROS: si la frase sale de una transcripción automática, no corrijas algo que dependa de una sola sílaba o palabrita que el sistema pudo entender mal ("need control" / "need to control", "make" / "makes", "answer" / "answered", "at"), ni nada que tenga una palabra marcada [así?]. Esas van a NOTAS PARA FLOR como "para escuchar vos: minuto X". En CORRECCIONES quedan los errores que se ven en la estructura de la frase ("salespeople that they want", "names that doesn't").
- NO AFIRMES LO QUE NO SE PUEDE SABER: que lo dijo sin leer, que lo practicó varias veces, que alguien decidió algo gracias a ella, o por qué otra persona reaccionó de cierta forma.
- EXPRESIONES NUEVAS: di que una expresión es nueva solo si ella la marcó así.
- NOTAS PARA FLOR, siempre: el link o el título de cada cosa que mandó, cuánto dura el audio, los minutos de las frases que corregiste y qué tiene que chequear Flor antes de mandar.`;

// Clase de HOY de la alumna (hora Argentina), todavía sin resumen: el feedback es corto y la manda a su hoja de la clase.
// deno-lint-ignore no-explicit-any
async function claseDeHoy(admin: any, alumnaId: string, esWeekly = false): Promise<string> {
  try {
    if (!alumnaId) return "";
    const { data: al } = await admin.from("perfiles").select("email").eq("id", alumnaId).single();
    const email = String(al?.email || "").toLowerCase();
    if (!email) return "";
    const hoy = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
    const { data: c } = await admin.from("hoy_flor").select("titulo,link,inicio,enviado_en").eq("fecha", hoy).eq("tipo", "clase")
      .contains("invitadas", [email]).is("enviado_en", null).order("inicio").limit(1).maybeSingle();
    if (!c) return "";
    // Si la clase ya terminó (o no se dio), el feedback va completo (Flor, 23/11).
    if (c.inicio && Date.now() > new Date(c.inicio).getTime() + 60 * 60e3) return "";
    // Si Flor marcó «No vino» (la canceló o la reprogramó), no hay clase hoy: el feedback la reemplaza y va completo.
    const { data: nv } = await admin.from("clase_notas").select("vino").eq("email", email).eq("fecha", hoy).maybeSingle();
    if (nv && nv.vino === false) return "";
    const hora = c.inicio ? new Date(c.inicio).toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Argentina/Buenos_Aires" }) : "";
    // El weekly también mira si hay clase hoy (Flor, 28/12): sigue siendo un weekly, pero conectado con la clase.
    if (esWeekly) return `TIENE CLASE HOY${hora ? ` a las ${hora} (hora Argentina)` : ""}: ${c.titulo || ""}.${c.link ? ` Su hoja de la clase de hoy: ${c.link}` : ""}
CRITERIO DE FLOR PARA EL WEEKLY CUANDO TIENE CLASE EL MISMO DÍA (28/12; manda sobre el largo y el cierre):
- RESPUESTA de 90 a 150 palabras: su win con evidencia, su foco y sus trainings conectados con lo que ven hoy en la clase, y que quieres que te cuente hoy cómo le fue con lo que escribió.${c.link ? ` Incluye el link a [tu hoja de la clase de hoy](${c.link}).` : ""} Cierre "Nos vemos hoy! 💙" y la firma.
- Si también mandó una entrega sin responder, no la corrijas en este mail: va en su propio feedback o en la clase.
- NOTAS PARA FLOR, arriba de todo: "Tiene clase hoy${hora ? ` a las ${hora}` : ""}: mandalo ANTES de la clase."`;
    return `TIENE CLASE HOY${hora ? ` a las ${hora} (hora Argentina)` : ""}: ${c.titulo || ""}.${c.link ? ` Su hoja de la clase de hoy: ${c.link}` : ""}
CRITERIO DE FLOR CUANDO TIENE CLASE EL MISMO DÍA (16/11; manda sobre el largo, el método de las tablas y las tareas):
- Lo que mandó se trabaja HOY en la clase: su hoja de la clase lleva sus frases y las correcciones. El mail NO repite las correcciones.
- RESPUESTA corta (90 a 140 palabras): lo que funcionó, concreto y con evidencia de lo que mandó (si hay varias tomas, qué mejoró de una a otra) + "Con esto ya hiciste la práctica. Hoy en la clase arrancamos desde ahí: tus frases, con las correcciones, ya están en [tu hoja de la clase de hoy](${c.link || "LINK"})" (con su trato) + cierre "Nos vemos hoy! 💙" y la firma.
- CORRECCIONES: ninguna (van en la hoja). TAREAS: ninguna.
- NOTAS PARA FLOR, arriba de todo: "Tiene clase hoy${hora ? ` a las ${hora}` : ""}: mandalo ANTES de la clase. Chequeá que su hoja tenga lo que mandó (si no, la tarea 🎓 Clases del día lo agrega 3 horas antes)." Y abajo, las frases con error que viste, para que Flor confirme que están en la hoja.`;
  } catch { return ""; }
}

async function alumnasConApp(admin: any): Promise<boolean> {
  try { const { data } = await admin.from("programa").select("flor").eq("id", 1).single(); return data?.flor?.alumnas_con_app === true; } catch { return false; }
}

// Cuando una alumna sube varias cosas seguidas, el borrador automático se arma UNA vez, con todo:
// cada pedido espera un poco y solo sigue el último que llegó (Flor, 21/11).
// deno-lint-ignore no-explicit-any
async function borradorDelUltimo(admin: any, id: number, etiqueta: string) {
  await new Promise((r) => setTimeout(r, 45000));
  const { data: x } = await admin.from("pedidos").select("alumna_id,creado,estado").eq("id", id).maybeSingle();
  if (!x || x.estado !== "pendiente") return;
  const t0 = new Date(x.creado || Date.now()).getTime();
  const { data: mas } = await admin.from("pedidos").select("id").eq("alumna_id", x.alumna_id).eq("estado", "pendiente").gt("id", id)
    .gte("creado", new Date(t0 - 3 * 864e5).toISOString()).lte("creado", new Date(t0 + 3 * 864e5).toISOString()).limit(1);
  if ((mas || []).length) return; // lo arma el último que llegó, con todo junto
  await borradorEnDosPasos(admin, { pedido_id: id }, 75000, etiqueta);
}

// ---------- borrador de una o varias entregas, en dos pasos (Flor, 25/11) ----------
// Supabase corta cada llamada a los 150 s. Con 5 archivos de Ale, leer todo + escribir el feedback no entraba.
// Paso 1: lee todas las entregas a la vez y guarda lo leído. Paso 2 (una llamada nueva, con sus propios 150 s): escribe.
// Si el paso 2 no llega, reintenta con menos razonamiento. Si igual falla, deja el aviso en la Bandeja (nunca silencio).
const SRK = () => Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
// deno-lint-ignore no-explicit-any
async function pedirPaso2(q: any) {
  const r = await fetch(`${Deno.env.get("SUPABASE_URL")}/functions/v1/flor-ai`, {
    method: "POST",
    headers: { Authorization: `Bearer ${SRK()}`, "x-interno": SRK(), "Content-Type": "application/json" },
    body: JSON.stringify({ ...q, modo: "borrador_paso2" }),
  });
  if (!r.ok) throw new Error(`no pude pasar al paso 2 (${r.status})`);
}
// Si la alumna tiene un weekly sin responder de esos días, se rearma su borrador con la entrega nueva (Flor, 8/12).
// deno-lint-ignore no-explicit-any
async function pedirWeekly(admin: any, pedidoId: number) {
  const { data: p } = await admin.from("pedidos").select("alumna_id,creado").eq("id", pedidoId).maybeSingle();
  if (!p) return;
  const t0 = new Date(p.creado || Date.now()).getTime();
  const { data: ws } = await admin.from("weekly").select("id,respuesta_flor").eq("alumna_id", p.alumna_id).not("enviado_en", "is", null)
    .gte("enviado_en", new Date(t0 - 3 * 864e5).toISOString()).lte("enviado_en", new Date(t0 + 3 * 864e5).toISOString()).limit(3);
  // deno-lint-ignore no-explicit-any
  const w = (ws || []).find((x: any) => !String(x.respuesta_flor || "").trim());
  if (!w) return;
  await fetch(`${Deno.env.get("SUPABASE_URL")}/functions/v1/flor-ai`, {
    method: "POST",
    headers: { Authorization: `Bearer ${SRK()}`, "x-interno": SRK(), "Content-Type": "application/json" },
    body: JSON.stringify({ modo: "weekly_rearmar", weekly_id: w.id }),
  });
}
const mensajeIA = (m: string) => m === "FALTA_CLAVE" ? "Para los borradores con IA falta cargar ANTHROPIC_API_KEY en Supabase › Edge Functions › Secrets."
  : `No pude armar el borrador (${m.slice(0, 140)}). Tocá «Armar de nuevo con IA»: lo que ya leí quedó guardado.`;
// deno-lint-ignore no-explicit-any
async function marcarFalla(admin: any, id: number, grupo: any, msg: string) {
  const ids = [...new Set([id, ...(Array.isArray(grupo) ? grupo : [])].map(Number).filter(Boolean))];
  const ahora = new Date().toISOString();
  for (const ref of ids) {
    const { data: b } = await admin.from("borradores").select("datos").eq("tabla", "pedidos").eq("ref", ref).maybeSingle();
    const d = b?.datos || {};
    // Si ya había un borrador escrito, no se pisa: solo se marca que el intento nuevo falló.
    const datos = d.respuesta ? { ...d, ia_error: msg, ia_en: ahora }
      : { respuesta: "", correcciones: [], foco: "", foco_texto: "", tareas: [], transcripcion: "", sin_audio: true, notas: "⚠️ " + msg, ia_error: msg, ia_en: ahora, grupo: ids.length > 1 ? ids : undefined };
    await admin.from("borradores").upsert({ tabla: "pedidos", ref, datos, creado: ahora });
  }
}
// deno-lint-ignore no-explicit-any
async function borradorEnDosPasos(admin: any, q: any, tope: number, etiqueta = "borrador") {
  const id = Number(q.pedido_id);
  try {
    const r = await generarBorrador(admin, "pedidos", id, undefined, q.quien || undefined, Array.isArray(q.grupo) ? q.grupo : undefined, !!q.sin_clase, { soloLeer: true, tope });
    // deno-lint-ignore no-explicit-any
    if ((r as any)?.leido) await pedirPaso2(q);
  } catch (e) {
    const m = String((e as Error).message);
    console.error(etiqueta, "paso 1", m);
    await marcarFalla(admin, id, q.grupo, mensajeIA(m)).catch(() => {});
  }
}

// ---------- borrador de feedback (se guarda en borradores; solo lo ve Flor) ----------
// deno-lint-ignore no-explicit-any
// Historial para un feedback personalizado (Flor, 23/11): sus entregas anteriores transcriptas (para el antes/ahora y
// sus errores de siempre), los últimos feedbacks que Flor le mandó (su voz, y para no repetir) y, solo para el tono,
// los últimos feedbacks de Flor a otras alumnas.
// deno-lint-ignore no-explicit-any
async function historialAlumna(admin: any, alumnaId: string, excluir: number[]) {
  try {
    const { data: ps } = await admin.from("pedidos").select("id,titulo,creado,estado,respuesta,correcciones,respondido_en")
      .eq("alumna_id", alumnaId).neq("estado", "filtrado").order("creado", { ascending: false }).limit(15);
    // deno-lint-ignore no-explicit-any
    const prev = (ps || []).filter((p: any) => !excluir.includes(Number(p.id)));
    const ids = prev.map((p: any) => p.id);
    const { data: bs } = ids.length ? await admin.from("borradores").select("ref,datos").eq("tabla", "pedidos").in("ref", ids) : { data: [] };
    // deno-lint-ignore no-explicit-any
    const tr = (id: number) => String(((bs || []).find((b: any) => b.ref === id) || {}).datos?.transcripcion || "");
    const fch = (d: string) => String(d || "").slice(0, 10);
    // deno-lint-ignore no-explicit-any
    const ents = prev.filter((p: any) => tr(p.id) && !/=== ENTREGA/.test(tr(p.id))).slice(0, 4)
      .map((p: any) => `--- ${fch(p.creado)} · ${p.titulo || "entrega"} ---\n${tr(p.id).slice(0, 2500)}`);
    // deno-lint-ignore no-explicit-any
    const fbs = prev.filter((p: any) => p.estado === "respondido" && p.respuesta && !/^Flor te respondió por mail/.test(p.respuesta)).slice(0, 3)
      .map((p: any) => `--- ${fch(p.respondido_en || p.creado)} · ${p.titulo || ""} ---\n${String(p.respuesta).slice(0, 1800)}${(p.correcciones || []).length ? `\n(Ya le corregiste: ${(p.correcciones || []).map((c: any) => `«${c.mal}»`).join(", ").slice(0, 600)})` : ""}`);
    const { data: otros } = await admin.from("pedidos").select("respuesta,respondido_en").neq("alumna_id", alumnaId).eq("estado", "respondido")
      .not("respuesta", "is", null).order("respondido_en", { ascending: false }).limit(6);
    // deno-lint-ignore no-explicit-any
    const voz = (otros || []).filter((p: any) => String(p.respuesta).length > 400 && !/^Flor te respondió por mail/.test(p.respuesta)).slice(0, 2)
      .map((p: any) => String(p.respuesta).slice(0, 1500));
    return [
      ents.length ? `SUS ENTREGAS ANTERIORES, TRANSCRIPTAS (para el antes/ahora con sus frases textuales y para ver sus errores de siempre; nunca le corrijas de nuevo algo de acá como si fuera de esta entrega):\n${ents.join("\n\n")}` : "",
      fbs.length ? `TUS ÚLTIMOS FEEDBACKS A ELLA (tu voz con ella; no repitas aperturas, cierres ni correcciones que ya le diste):\n${fbs.join("\n\n")}` : "",
      voz.length ? `SOLO PARA TU TONO · feedbacks recientes tuyos a OTRAS alumnas. No uses nada de su contenido, nombres ni datos: solo cómo suena Flor.\n${voz.map((v, i) => `--- ejemplo ${i + 1} ---\n${v}`).join("\n\n")}` : "",
    ].filter(Boolean).join("\n\n");
  } catch (e) { console.error("historial", e); return ""; }
}

// Frases que Flor no usa (skill filtro-feedback-flor, 23/11 y 8/12) y tarea obligatoria.
const PROHIBIDAS: [RegExp, string][] = [
  [/(^|[.!?\n]\s*)(Literal|Tal cual|Perfecto)[.!]/i, "remates sueltos como «Literal.» o «Perfecto.»"],
  [/eso es (entrenar|lo que buscamos)[.!]/i, "veredictos como «Eso es entrenar.»"],
  [/(ya es tuy[oa]|vas a ver la diferencia|ese es el circuito|y f[ií]jate esto:)/i, "golpes de efecto («ya es tuyo», «vas a ver la diferencia»)"],
  [/no esperaste a /i, "frases sentenciosas («No esperaste a…: fuiste a…»)"],
  [/¿\s*(entend[eé]s|se entiende|vale|ok)\s*\?/i, "preguntas de control como «¿entendés?»"],
  [/(excelente trabajo|sigue así|segu[ií] as[ií]|no dudes en|es importante destacar)/i, "frases de manual («Excelente trabajo», «Sigue así», «No dudes en»)"],
];
function revisarBorrador(texto: string): string[] {
  const m = /RESPUESTA:[ \t]*([\s\S]*?)(?=\n(?:CORRECCIONES|REGLA Y CLASES|COLOR METHOD|FRASE CLAVE|FOCO|POR QUÉ|TAREAS|NOTAS PARA FLOR):|$)/i.exec(texto);
  const resp = m ? m[1] : texto;
  const out = PROHIBIDAS.filter(([re]) => re.test(resp)).map(([, d]) => `usa ${d}`);
  const t = /TAREAS:[ \t]*([\s\S]*?)(?=\n(?:NOTAS PARA FLOR):|$)/i.exec(texto);
  if (!t || /^\s*(ninguna?\.?)?\s*$/i.test(t[1])) out.push("no deja una tarea concreta con su coach, su clase o su situación real");
  return out;
}

// opts.soloLeer: solo lee y guarda las entregas (paso 1); opts.rapido: segundo intento con menos razonamiento.
// deno-lint-ignore no-explicit-any
async function generarBorrador(admin: any, tabla: string, ref: number, imp?: { email: string; semana: string }, quien?: string, grupoPedido?: number[], sinClase?: boolean, opts: { soloLeer?: boolean; tope?: number; rapido?: boolean; tiempoIA?: number } = {}) {
    let alumnaId = "", material = "", transcripcion = "", aviso = "", sinAudio = false, ctxImp = "";
    const inicioBorrador = Date.now();
    let hermanos: number[] = []; // lo demás que mandó en los mismos días (Flor, 21/11: varias entregas = UN solo feedback de todo)
    // deno-lint-ignore no-explicit-any
    let adjuntos: any[] = [];
    if (tabla === "pedidos") {
      const { data: x0 } = await admin.from("pedidos").select("*").eq("id", ref).single();
      if (!x0) throw new Error("No encontré el pedido.");
      alumnaId = x0.alumna_id;
      // Lee UN pedido (audio, documento, link de Drive…) y devuelve su material.
      // deno-lint-ignore no-explicit-any
      const leerPedido = async (x: any) => {
      let material = "", transcripcion = "", aviso = "", sinAudio = false;
      // deno-lint-ignore no-explicit-any
      let adjunto: any = null;
      material = `PEDIDO DE FEEDBACK (${x.tipo}): ${x.titulo}\n${x.texto || ""}${x.link ? `\nLink: ${x.link}` : ""}`;
      if (quien) material += `\nALUMNA EN LA GRABACIÓN (lo dice Flor): ${quien}. Da feedback solo de lo que dice ella y llámala por ese nombre.`;
      if (x.archivo) {
        const nombre = String(x.archivo_nombre || x.archivo);
        const { data: f } = await admin.storage.from("atwork").createSignedUrl(x.archivo, 900);
        const url = f?.signedUrl || "";
        if (url && (AUDIO.test(nombre) || AUDIO.test(x.archivo))) {
          try { transcripcion = await transcribir(url); material += `\n\nADJUNTÓ UN AUDIO/VIDEO (${nombre}).\n${transcripcion}`; }
          catch (e) {
            const sin = String((e as Error).message) === "SIN_TRANSCRIPCION";
            if (!sin) console.error(e);
            sinAudio = true;
            aviso = sin ? "⚠️ NO PUDE ESCUCHAR EL AUDIO: falta activar la transcripción (DEEPGRAM_API_KEY en Supabase › Edge Functions › Secrets). No armé el borrador para no mandarle algo sin haberla escuchado."
              : "⚠️ NO PUDE ESCUCHAR EL AUDIO esta vez (falló la transcripción). Tocá «Armar de nuevo con IA» en un rato.";
          }
        } else if (url && IMAGEN.test(nombre)) {
          adjunto = { type: "image", source: { type: "url", url } }; material += `\n(Adjuntó una imagen: ${nombre}. La tienes arriba.)`;
        } else if (url && /\.pdf$/i.test(nombre)) {
          adjunto = { type: "document", source: { type: "url", url } }; material += `\n(Adjuntó un PDF: ${nombre}. Lo tienes arriba.)`;
        } else if (url && OFFICE.test(nombre)) {
          const b = await fetch(url).then((r) => r.arrayBuffer()).catch(() => null);
          const t = b ? textoOffice(new Uint8Array(b), nombre) : "";
          material += t ? `\n\nADJUNTÓ ESTE ARCHIVO (${nombre}):\n${t}` : `\n(Adjuntó un archivo: ${nombre}. No lo pude abrir: no inventes su contenido.)`;
        } else if (url && /\.(txt|md|csv|vtt|srt)$/i.test(nombre)) {
          const t = await fetch(url).then((r) => r.text()).catch(() => "");
          material += `\n\nADJUNTÓ ESTE TEXTO (${nombre}):\n${t.slice(0, 40000)}`;
        } else {
          material += `\n(Adjuntó un archivo: ${nombre}. Tú no lo puedes abrir: no inventes su contenido; si hace falta, pon en las notas que Flor lo lea.)`;
        }
      }
      // Si no hay archivo ni link (ej.: "me avisó por mail que la subió a su carpeta"), la busco en su carpeta de Drive.
      let idDrive = x.archivo ? "" : DRIVE_ID(`${x.link || ""} ${x.texto || ""}`);
      if (!x.archivo && !idDrive) {
        try {
          const { data: al } = await admin.from("perfiles").select("drive_url,email").eq("id", x.alumna_id).single();
          const desde = new Date(new Date(x.creado || Date.now()).getTime() - 7 * 864e5).toISOString();
          idDrive = await buscarTarea(String(al?.drive_url || ""), desde, String(x.titulo || ""), String(al?.email || ""));
          if (idDrive) {
            const link = `https://drive.google.com/file/d/${idDrive}/view`;
            await admin.from("pedidos").update({ link }).eq("id", x.id);
            material += `\n(La busqué en su carpeta de Drive: ${link})`;
          }
        } catch (e) { console.error("buscar", e); }
      }
      if (idDrive) {
        // Mandó el audio como link de Drive: lo bajo con el Apps Script de Flor y lo escucho igual.
        try {
          const d = await bajarDeDrive(idDrive);
          if (d.texto != null) material += `\n\nEL DOCUMENTO DEL LINK (${d.nombre}):\n${d.texto}`;
          else if (d.mime === "application/pdf") { let b = ""; for (let i = 0; i < d.bytes.length; i += 0x8000) b += String.fromCharCode(...d.bytes.subarray(i, i + 0x8000)); adjunto = { type: "document", source: { type: "base64", media_type: "application/pdf", data: btoa(b) } }; material += `\n(El link es un PDF: ${d.nombre}. Lo tienes arriba.)`; }
          else if (OFFICE.test(d.nombre) || /officedocument/.test(d.mime)) { const t = textoOffice(d.bytes, d.nombre); if (!t) throw new Error("NO_AUDIO"); material += `\n\nEL ARCHIVO DEL LINK (${d.nombre}):\n${t}`; }
          else if (!/^(audio|video)\//.test(d.mime) && !AUDIO.test(d.nombre)) throw new Error("NO_AUDIO");
          else { transcripcion = await transcribir(d); material += `\n\nEL AUDIO/VIDEO DEL LINK (${d.nombre}).\n${transcripcion}`; }
        } catch (e) {
          const m = String((e as Error).message);
          const pareceAudio = x.tipo === "audio" || x.tipo === "reunion" || AUDIO.test(`${x.link || ""}`);
          if (m !== "NO_AUDIO" && !pareceAudio) material += `\n(Mandó un link de Drive que no pude abrir: no inventes su contenido; pon en las notas que Flor lo revise.)`;
          else if (m !== "NO_AUDIO") {
            console.error(e); sinAudio = true;
            aviso = m === "SIN_TRANSCRIPCION" ? "⚠️ NO PUDE ESCUCHAR EL AUDIO: falta activar la transcripción (DEEPGRAM_API_KEY en Supabase › Edge Functions › Secrets)."
              : m === "SIN_DRIVE" ? "⚠️ NO PUDE ESCUCHAR EL AUDIO DEL LINK DE DRIVE: falta conectar tu Apps Script (DRIVE_SCRIPT_URL y DRIVE_SECRET)."
              : "⚠️ NO PUDE ABRIR EL AUDIO DEL LINK DE DRIVE (" + m.slice(0, 120) + "). Revisá que el archivo esté en tu Drive o compartido con vos y tocá «Armar de nuevo con IA».";
          }
        }
      }
      // Si lo único que hay es el aviso ("lo subió a su carpeta", "me avisó por mail") y no pude leer la tarea, NO se arma el mail:
      // un feedback sin haber visto la tarea no sirve y Flor no lo mandaría.
      const base = `${x.texto || ""}`.trim();
      const leyo = !!transcripcion || !!adjunto || /\n\n(EL DOCUMENTO DEL LINK|EL ARCHIVO DEL LINK|ADJUNTÓ ESTE)/.test(material);
      const soloAviso = !base || base.length < 400 && /(lo subió|subió a su carpeta|me avisó|avisó por mail|uploaded|subí|subido)/i.test(base);
      if (!sinAudio && !leyo && soloAviso) {
        sinAudio = true;
        aviso = "⚠️ NO TENGO LA TAREA: solo me llegó el aviso de que la subió, no el archivo. No armé el borrador para no mandarle un feedback sin haberla visto. " +
          (x.link ? "No pude abrir el link que tiene el pedido: revisá que sea el archivo correcto (Doc, PDF, Word o audio)." : "La busqué en su carpeta de Drive y no encontré nada nuevo desde una semana antes del pedido. Pegá el link del archivo en el pedido y tocá «Armar de nuevo con IA».");
      }
      // Tu deck o prompter de clase que ella descargó y volvió a subir: no es una entrega suya (Flor, 25/11).
      if (!sinAudio && (x.tipo === "presentacion" || /\.(pptx?|key)\b|presentaci/i.test(`${x.titulo || ""} ${x.archivo_nombre || ""}`)) &&
        /PAUSA · HAZLO AHORA|pausa el video|vuelve cuando la tengas|BREAKING BARRIERS AT WORK · M[ÓO]DULO/i.test(material)) {
        material = `PEDIDO (${x.tipo}): ${x.titulo}\nMATERIAL DE CLASE DE FLOR: es el deck de su clase (con su guion), que la alumna descargó y volvió a subir. NO es una entrega suya: no lo nombres en el mensaje, no le preguntes por él y no le des feedback de esto. En NOTAS PARA FLOR: «Tomé «${String(x.titulo || "").replace(/^desde drive:\s*/i, "")}» como tu material de clase re-subido.»`;
        transcripcion = ""; adjunto = null;
      }
      return { material, transcripcion, aviso, sinAudio, adjunto };
      };

      // TODO LO QUE MANDÓ EN LOS MISMOS DÍAS = UN SOLO FEEDBACK (Flor, 16/11 para las tomas; 21/11 para todo):
      // los pedidos pendientes de la misma alumna de ±3 días (o los que Flor juntó en la Bandeja) se leen todos y se responde una vez.
      let otros: any[] = [];
      try {
        if (Array.isArray(grupoPedido) && grupoPedido.length) {
          const ids = grupoPedido.map(Number).filter((n) => n && n !== x0.id).slice(0, 7);
          if (ids.length) otros = (await admin.from("pedidos").select("*").in("id", ids).eq("alumna_id", x0.alumna_id).eq("estado", "pendiente")).data || [];
        } else {
          const t0 = new Date(x0.creado || Date.now()).getTime();
          otros = (await admin.from("pedidos").select("*").eq("alumna_id", x0.alumna_id).eq("estado", "pendiente").is("en_clase", null).neq("id", x0.id)
            .gte("creado", new Date(t0 - 3 * 864e5).toISOString()).lte("creado", new Date(t0 + 3 * 864e5).toISOString()).limit(7)).data || [];
        }
      } catch (e) { console.error("grupo", e); }
      // deno-lint-ignore no-explicit-any
      const todos = [x0, ...otros].sort((a: any, b: any) => String(a.creado).localeCompare(String(b.creado)) || a.id - b.id);
      // deno-lint-ignore no-explicit-any
      // Todas las entregas se leen A LA VEZ y lo leído queda guardado en «lecturas» (Flor, 25/11: con las 5 de Ale la
      // función se cortaba a los 150 s). Cada archivo tiene un tope de tiempo: si uno tarda, no tira abajo a los demás.
      const tope = opts.tope || 100000;
      // deno-lint-ignore no-explicit-any
      const leerUno = async (p: any) => {
        const clave = `${quien || ""}|${p.link || ""}|${p.archivo || ""}`;
        const { data: lc } = await admin.from("lecturas").select("clave,material,transcripcion,adjunto").eq("pedido_id", p.id).maybeSingle();
        if (lc && lc.clave === clave) return { p, material: lc.material, transcripcion: lc.transcripcion, aviso: "", sinAudio: false, adjunto: lc.adjunto || null };
        // Si una toma ya tiene la transcripción guardada en su borrador, no se vuelve a escuchar.
        if (p.id !== x0.id) {
          const { data: bo } = await admin.from("borradores").select("datos").eq("tabla", "pedidos").eq("ref", p.id).maybeSingle();
          const tr = String(bo?.datos?.transcripcion || "");
          if (tr && !/=== ENTREGA/.test(tr)) return { p, material: `PEDIDO DE FEEDBACK (${p.tipo}): ${p.titulo}\n${p.texto || ""}\n\nADJUNTÓ UN AUDIO/VIDEO.\n${tr}`, transcripcion: tr, aviso: "", sinAudio: false, adjunto: null };
        }
        let reloj = 0;
        const tarde = new Promise((ok) => { reloj = setTimeout(() => ok({ tarde: true }), tope); });
        // deno-lint-ignore no-explicit-any
        const l: any = await Promise.race([leerPedido(p).catch((e) => ({ error: String((e as Error).message) })), tarde]);
        clearTimeout(reloj);
        const nom = String(p.titulo || p.tipo).replace(/^desde drive:\s*/i, "");
        if (l.tarde || l.error) {
          if (l.error) console.error("leer", p.id, l.error);
          return { p, material: "", transcripcion: "", adjunto: null, sinAudio: true,
            aviso: `⚠️ No llegué a ${l.tarde ? "terminar de leer" : "abrir"} «${nom}»${l.error ? ` (${l.error.slice(0, 100)})` : ""}. Lo que ya leí quedó guardado: tocá «Armar de nuevo con IA» y sigue desde ahí.` };
        }
        // Se guarda lo leído (salvo un PDF de la app, que va por un link que vence).
        if (!l.sinAudio && !(l.adjunto && l.adjunto.source?.type === "url")) {
          await admin.from("lecturas").upsert({ pedido_id: p.id, clave, material: l.material, transcripcion: l.transcripcion || "", adjunto: l.adjunto, actualizado: new Date().toISOString() });
        }
        return { p, ...l };
      };
      // deno-lint-ignore no-explicit-any
      const lecturas: any[] = await Promise.all(todos.map(leerUno));
      if (lecturas.length === 1) {
        ({ material, transcripcion, aviso, sinAudio } = lecturas[0]);
        if (lecturas[0].adjunto) adjuntos = [lecturas[0].adjunto];
      } else {
        hermanos = lecturas.map((l) => l.p.id).filter((id) => id !== x0.id);
        const n = lecturas.length;
        material = `ATENCIÓN: son ${n} cosas que mandó en los mismos días (pueden ser audios, documentos, presentaciones o varias tomas de lo mismo). Escribí UN SOLO feedback de TODO junto, no uno por archivo: nombrá en una línea lo que mandó, contá qué funciona en el conjunto con evidencia de cualquiera de las entregas, elegí UN foco (el que se repite) y dejá solo las correcciones más importantes de todas. Si hay varias tomas de lo mismo, compará la primera con la última (qué mejoró). En NOTAS PARA FLOR, arriba de todo: "Feedback único de ${n} entregas (${lecturas.map((l) => String(l.p.titulo || l.p.tipo).replace(/^desde drive:\s*/i, "").slice(0, 40)).join(" · ")}): se guarda en todas; mandalo una sola vez."\n\n` +
          lecturas.map((l, i) => `=== ENTREGA ${i + 1} DE ${n} (pedido ${l.p.id}) ===\n${l.material}`).join("\n\n");
        transcripcion = lecturas.filter((l) => l.transcripcion).map((l, i) => `=== ENTREGA ${i + 1} · ${l.p.titulo} ===\n${l.transcripcion}`).join("\n\n");
        adjuntos = lecturas.map((l) => l.adjunto).filter(Boolean).slice(0, 4);
        const fallas = lecturas.filter((l) => l.sinAudio);
        if (fallas.length) {
          sinAudio = true;
          aviso = `⚠️ No armé el feedback único porque no pude leer ${fallas.length === 1 ? "una de las entregas" : fallas.length + " de las entregas"}: ` +
            fallas.map((l) => `«${l.p.titulo}»: ${String(l.aviso).replace(/^⚠️\s*/, "")}`).join(" · ") + " Si alguna no corresponde, sacala del grupo («Quitar») y tocá «Armar de nuevo con IA».";
        }
      }
    } else if (imp) {
      // Alumna que todavía no creó su cuenta: su weekly vive en la tabla importacion.
      const { data: x } = await admin.from("importacion").select("nombre,datos,weeklies").eq("email", imp.email.toLowerCase()).single();
      // deno-lint-ignore no-explicit-any
      const w = (x?.weeklies || []).find((e: any) => e.semana === imp.semana);
      if (!w) throw new Error("No encontré ese weekly.");
      const d = x.datos || {};
      material = `WEEKLY REPORT de la semana del ${w.semana}:\n${Object.entries(w.respuestas || {}).map(([k, v]) => `${ETIQ[k] || k}: ${v}`).join("\n")}`;
      ctxImp = `DATOS DE LA ALUMNA: ${x.nombre}. Formato: ${d.formato || "LAB"}. Trabajo: ${d.trabajo || "(sin cargar)"}. Objetivo: ${d.objetivo || "(sin cargar)"}. Empezó: ${d.fecha_inicio || "?"} (semana ${semanaDe(d.fecha_inicio) ?? "?"} de 20). Foco actual: ${d.foco_titulo || "(sin cargar)"}.
Weeklies anteriores con la respuesta de Flor:
${(x.weeklies || []).filter((e: any) => e.semana < imp.semana).slice(0, 3).map((e: any) => `- ${e.semana}: ${String(e.respuesta_flor || "").slice(0, 500)}`).join("\n") || "- (ninguno)"}`;
    } else {
      const { data: x } = await admin.from("weekly").select("*").eq("id", ref).single();
      if (!x) throw new Error("No encontré el weekly.");
      alumnaId = x.alumna_id;
      const envio = x.enviado_en ? new Date(x.enviado_en) : new Date();
      const diaSemana = envio.toLocaleDateString("es", { weekday: "long", day: "numeric", month: "long", timeZone: "America/Argentina/Buenos_Aires" });
      material = `WEEKLY REPORT de la semana del ${x.semana} (lo mandó el ${diaSemana}: "today", "hoy" o "this afternoon" en el weekly se refieren a ESE día, no a hoy):\n${Object.entries(x.respuestas || {}).map(([k, v]) => `${ETIQ[k] || k}: ${v}`).join("\n")}`;
      // Lo que mandó en los mismos días (Flor, 8/12: el weekly de Lau salió sin mirar el playbook que mandó esa tarde).
      try {
        const t0 = envio.getTime();
        const { data: ps } = await admin.from("pedidos").select("id,titulo,tipo,texto,creado,estado").eq("alumna_id", x.alumna_id).in("estado", ["pendiente", "respondido"])
          .gte("creado", new Date(t0 - 3 * 864e5).toISOString()).lte("creado", new Date(t0 + 3 * 864e5).toISOString()).order("creado").limit(5);
        if ((ps || []).length) {
          // deno-lint-ignore no-explicit-any
          const ids = (ps || []).map((p: any) => p.id);
          const { data: ls } = await admin.from("lecturas").select("pedido_id,material").in("pedido_id", ids);
          // deno-lint-ignore no-explicit-any
          const leido = (id: number) => String(((ls || []).find((l: any) => l.pedido_id === id) || {}).material || "");
          // deno-lint-ignore no-explicit-any
          const partes = (ps || []).map((p: any) => `=== ${p.estado === "respondido" ? "YA LE RESPONDISTE ESTO (no lo repitas, solo tenelo en cuenta)" : "ENTREGA SIN RESPONDER"} · ${String(p.creado).slice(0, 10)} · ${p.titulo || p.tipo} ===\n${(leido(p.id) || `${p.texto || ""}\n(No pude leer el archivo todavía: no inventes su contenido.)`).slice(0, 12000)}`);
          material += `\n\nADEMÁS, LO QUE MANDÓ EN ESOS DÍAS (Flor, 8/12: weekly y entregas se responden juntos). Si hay una ENTREGA SIN RESPONDER, este feedback la cubre también: usala como evidencia (su frase textual, lo que hizo bien, una pregunta guiada sobre un error) y decí en NOTAS PARA FLOR que este mail cubre también esa entrega (nombrala por su título). Si la entrega contradice o completa algo del weekly, gana lo que se ve en la entrega.\n\n${partes.join("\n\n")}`;
        }
      } catch (e) { console.error("weekly+entregas", e); }
    }

    // Si mandó un audio y no lo pude escuchar, no armo un borrador que hable sin haberla escuchado.
    if (sinAudio) {
      const datos = { respuesta: "", correcciones: [], foco: "", foco_texto: "", tareas: [], notas: aviso, transcripcion: "", sin_audio: true, ia_en: new Date().toISOString(), grupo: hermanos.length ? [ref, ...hermanos] : undefined };
      if (!imp) await admin.from("borradores").upsert({ tabla, ref, datos, creado: new Date().toISOString() });
      for (const h of hermanos) await admin.from("borradores").upsert({ tabla, ref: h, datos: { ...datos, unificado_con: ref }, creado: new Date().toISOString() });
      return datos;
    }

    if (opts.soloLeer) return { leido: true };
    if (!Deno.env.get("ANTHROPIC_API_KEY")) throw new Error("FALTA_CLAVE");
    const [sist, prog, ctx0, conApp, hoyClase, hist] = await Promise.all([prompt("borrador.md"), programaVigente(admin), imp ? Promise.resolve(ctxImp) : contexto(admin, admin, alumnaId), alumnasConApp(admin), !imp && !sinClase ? claseDeHoy(admin, alumnaId, tabla === "weekly") : Promise.resolve(""), alumnaId ? historialAlumna(admin, alumnaId, tabla === "pedidos" ? [ref, ...hermanos].map(Number) : []) : Promise.resolve("")]);
    const ctx = hist ? `${ctx0}\n\n${hist}` : ctx0;
    // Con varias entregas, o un weekly que trae entregas sin responder, el razonamiento «alto» se comía los 16.000 tokens
    // y no escribía nada (25/11 y 15/12): medio en esos casos, y si igual se corta, reintento en «bajo» con el mismo material.
    const mucho = hermanos.length || material.length > 8000;
    const pedirIA = (effort: string, timeout?: number) => ia().messages.create({
      model: MODEL,
      max_tokens: 16000,
      output_config: { effort },
      system: [{ type: "text", text: sist + "\n\n" + prog, cache_control: { type: "ephemeral" } }, { type: "text", text: METODO_BORRADOR + "\n\n" + ENTREGAS + "\n\n" + CONTROL_FINAL + (conApp ? "" : "\n\n" + SIN_APP) + (hoyClase ? "\n\n" + hoyClase : "") }],
      messages: [{ role: "user", content: adjuntos.length ? [...adjuntos, { type: "text", text: `${ctx}\n\n${material}` }] : `${ctx}\n\n${material}` }],
    // deno-lint-ignore no-explicit-any
    } as any, timeout ? { timeout, maxRetries: 0 } : undefined);
    let r = await pedirIA(opts.rapido ? "low" : mucho ? "medium" : "high", opts.tiempoIA);
    // deno-lint-ignore no-explicit-any
    if (r.stop_reason === "max_tokens" && !opts.rapido && !/RESPUESTA:/i.test(r.content.filter((b: any) => b.type === "text").map((b: any) => b.text).join(""))) {
      console.error("max_tokens: reintento en low", tabla, ref);
      r = await pedirIA("low", Math.max(20000, 140000 - (Date.now() - inicioBorrador)));
    }
    if (r.stop_reason === "refusal") throw new Error("La IA no pudo armar este borrador. Escríbelo a mano.");
    // deno-lint-ignore no-explicit-any
    let texto = r.content.filter((b: any) => b.type === "text").map((b: any) => b.text).join("");
    // Control antes de que le llegue a Flor (8/12): remates de IA o sin tarea → se rearma una vez.
    const fallasTexto = revisarBorrador(texto);
    // Solo si queda tiempo: Supabase corta cada llamada a los 150 s.
    if (fallasTexto.length && !opts.rapido && Date.now() - inicioBorrador < 60000) {
      try {
        const r2 = await ia().messages.create({
          model: MODEL, max_tokens: 16000, output_config: { effort: "low" },
          system: [{ type: "text", text: sist + "\n\n" + prog, cache_control: { type: "ephemeral" } }, { type: "text", text: METODO_BORRADOR + "\n\n" + ENTREGAS + "\n\n" + CONTROL_FINAL + (conApp ? "" : "\n\n" + SIN_APP) + (hoyClase ? "\n\n" + hoyClase : "") }],
          messages: [
            { role: "user", content: adjuntos.length ? [...adjuntos, { type: "text", text: `${ctx}\n\n${material}` }] : `${ctx}\n\n${material}` },
            { role: "assistant", content: texto },
            { role: "user", content: `Flor no mandaría este borrador así: ${fallasTexto.join("; ")}. Reescribilo entero con el mismo formato (RESPUESTA:, FOCO:, POR QUÉ:, TAREAS:, NOTAS PARA FLOR:…), en oraciones completas como en sus ejemplos reales, sin esas frases.` },
          ],
        // deno-lint-ignore no-explicit-any
        } as any, { timeout: Math.max(20000, 135000 - (Date.now() - inicioBorrador)), maxRetries: 0 });
        // deno-lint-ignore no-explicit-any
        const t2 = r2.content.filter((b: any) => b.type === "text").map((b: any) => b.text).join("");
        if (/RESPUESTA:/i.test(t2) && revisarBorrador(t2).length < fallasTexto.length) texto = t2;
      } catch (e) { console.error("revisar", e); }
    }
    const parte = (et: string) => {
      const m = new RegExp(`${et}:[ \\t]*([\\s\\S]*?)(?=\\n(?:RESPUESTA|CORRECCIONES|REGLA Y CLASES|COLOR METHOD|FRASE CLAVE|FOCO|POR QUÉ|TAREAS|NOTAS PARA FLOR):|$)`, "i").exec(texto);
      return m ? m[1].trim() : "";
    };
    const no = (s: string) => !s || /^ninguna?\.?$/i.test(s);
    const filas = (et: string) => no(parte(et)) ? [] : parte(et).split("\n").map((l) => l.replace(/^[-•*\s]+/, "").replace(/^\d+[.)]\s+/, "").trim()).filter((l) => l && !/^ninguna?\.?$/i.test(l));
    const sinComillas = (s: string) => String(s || "").trim().replace(/^["“”]+|["“”]+$/g, "").trim();
    // Narrative Flow (22/11): frase || error || corrección || por qué. Sigue leyendo el formato viejo (frase => corrección || por qué).
    const correcciones = filas("CORRECCIONES").map((l) => {
      if (l.includes("=>")) { const [mal, resto = ""] = l.split("=>"); const [bien, por_que = ""] = resto.split("||"); return { mal: sinComillas(mal), bien: sinComillas(bien), por_que: por_que.trim() }; }
      const p = l.split("||").map((x) => x.trim());
      if (p.length >= 4) return { mal: sinComillas(p[0]), error: sinComillas(p[1]), bien: sinComillas(p[2]), por_que: p.slice(3).join(" ").trim() };
      if (p.length === 3) return { mal: sinComillas(p[0]), bien: sinComillas(p[1]), por_que: p[2] };
      return null;
    }).filter((c) => c && c.mal && c.bien).slice(0, 8);
    const clases = filas("REGLA Y CLASES").map((l) => { const [n, q = ""] = l.split("||").map((x) => x.trim()); return { filas: n, texto: q }; }).filter((c) => c.filas && c.texto).slice(0, 4);
    const color = filas("COLOR METHOD").map((l) => { const [mal, bien = "", cat = ""] = l.split("||").map((x) => x.trim()); return { mal: sinComillas(mal), bien: sinComillas(bien), cat }; }).filter((c) => c.mal && c.bien).slice(0, 5);
    const clave = filas("FRASE CLAVE").map((l) => { const [dijo, mejor = "", por_que = ""] = l.split("||").map((x) => x.trim()); return { dijo: sinComillas(dijo), mejor: sinComillas(mejor), por_que }; }).filter((c) => c.dijo && c.mejor).slice(0, 1);
    const tareas = no(parte("TAREAS")) ? [] : parte("TAREAS").split("\n").map((l) => l.replace(/^[-•\d.)\s]+/, "").split("|")).filter((p) => p[0].trim())
      .map(([t, d = ""]) => ({ texto: t.trim(), donde: d.trim() })).slice(0, 4);
    const datos = {
      // Si vino la etiqueta RESPUESTA (aunque vacía) no se cae al texto entero (bug del 21/11: el borrador salía «CORRECCIONES: ninguna»).
      respuesta: parte("RESPUESTA") || (/RESPUESTA:/i.test(texto) ? "" : texto.trim()),
      correcciones,
      clases,
      color,
      clave,
      foco: no(parte("FOCO")) ? "" : parte("FOCO"),
      foco_texto: parte("POR QUÉ"),
      tareas,
      notas: [aviso, revisarBorrador(texto).length ? `⚠️ Revisalo antes de mandar: el borrador ${revisarBorrador(texto).join("; ")}.` : "", parte("NOTAS PARA FLOR")].filter(Boolean).join("\n"),
      transcripcion,
      ia_en: new Date().toISOString(),
    };
    if (!datos.respuesta) {
      // deno-lint-ignore no-explicit-any
      console.error("respuesta vacía", r.stop_reason, JSON.stringify((r as any).usage || {}), texto.slice(0, 600));
      throw new Error(r.stop_reason === "max_tokens" ? "se quedó sin espacio para escribir (max_tokens)" : `la IA no armó la respuesta (${r.stop_reason}; ${texto.slice(0, 160).replace(/\s+/g, " ") || "sin texto"})`);
    }
    if (!imp) await admin.from("borradores").upsert({ tabla, ref, datos, creado: new Date().toISOString() });
    // El mismo borrador queda en las otras entregas, para que Flor lo mande una vez y se cierren todas.
    // deno-lint-ignore no-explicit-any
    (datos as any).grupo = hermanos.length ? [ref, ...hermanos] : undefined;
    if (!imp && hermanos.length) await admin.from("borradores").upsert({ tabla, ref, datos, creado: new Date().toISOString() });
    for (const h of hermanos) {
      await admin.from("borradores").upsert({ tabla, ref: h, datos: { ...datos, unificado_con: ref }, creado: new Date().toISOString() });
    }
    return datos;
}

// "Tu tarea para la semana" de un resumen de clase → una tarea por viñeta o número (texto de Flor, sin tocar).
// Gmail envuelve los links en google.com/url?q=…: se guarda el link directo (28/12).
function linksDirectos(t: string): string {
  return String(t || "").replace(/<?https:\/\/www\.google\.com\/url\?q=([^&\s>]+)[^\s>]*>?/g, (_m, u) => { try { return decodeURIComponent(u); } catch { return u; } });
}
function tareasDelResumen(texto: string): string[] {
  const t = String(texto || "").replace(/\r/g, "");
  const i = t.search(/tu tarea[^\n]*\n/i);
  if (i < 0) return [];
  const resto = t.slice(i).split("\n").slice(1);
  const out: string[] = [];
  let actual = "";
  for (const linea of resto) {
    const l = linea.trim();
    if (/^(nos vemos|un abrazo|flor$|hoja de la clase|beso|lo que sigue$|la estructura que usamos|vocabulario$|tus frases para)/i.test(l)) break;
    // Un título en mayúsculas (LA ESTRUCTURA QUE USAMOS, VOCABULARIO…) cierra la lista de tareas (28/12: entraban las frases del post-it).
    if (/^[A-ZÁÉÍÓÚÜÑ][A-ZÁÉÍÓÚÜÑ0-9\s·:,()-]{5,}$/.test(l)) break;
    const m = /^(?:[-•*]|\d+[.)])\s+(.*)$/.exec(l);
    if (m) { if (actual) out.push(actual); actual = m[1]; }
    else if (l && actual) actual += " " + l;
    else if (l && !actual && !out.length) actual = l;
    else if (!l && actual && !out.length && !/^(?:[-•*]|\d+[.)])/.test(resto.find((x) => x.trim()) || "")) { out.push(actual); actual = ""; }
  }
  if (actual) out.push(actual);
  return out.map((x) => x.replace(/\*/g, "").replace(/\s+/g, " ").trim()).filter((x) => x.length > 3).slice(0, 5);
}

// deno-lint-ignore no-explicit-any
async function esAdmin(db: any, uid: string) {
  const { data } = await db.from("perfiles").select("rol").eq("id", uid).single();
  return data?.rol === "admin";
}

const SUBCARPETA: Record<string, string> = {
  acuerdo: "01", starting: "01", contexto: "01",
  reunion: "02", mail: "02", material: "02",
  sesion: "03",
  audio: "04", tarea: "04", practica: "04", otro: "04",
  weekly: "05", plan: "05", progreso: "05",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "Método no permitido" }, 405);

  const auth = req.headers.get("Authorization") || "";
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } } });
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  // ---------- Drive → app: el Apps Script de Flor avisa los archivos nuevos de las carpetas de las alumnas ----------
  // deno-lint-ignore no-explicit-any
  let body: any;
  try { body = await req.json(); } catch { return json({ error: "Pedido inválido" }, 400); }

  // ---------- paso 2 del borrador (solo lo llama la propia función, con la clave de servicio) ----------
  if (body.modo === "weekly_rearmar") {
    if (!SRK() || req.headers.get("x-interno") !== SRK()) return json({ error: "No autorizado" }, 403);
    const tarea = generarBorrador(admin, "weekly", Number(body.weekly_id), undefined, undefined, undefined, undefined, { tiempoIA: 125000 }).catch((e) => console.error("weekly_rearmar", e));
    // deno-lint-ignore no-explicit-any
    (globalThis as any).EdgeRuntime?.waitUntil?.(tarea);
    return json({ ok: true });
  }

  if (body.modo === "borrador_paso2") {
    if (!SRK() || req.headers.get("x-interno") !== SRK()) return json({ error: "No autorizado" }, 403);
    const q = body, id = Number(q.pedido_id);
    const tarea = (async () => {
      try {
        await generarBorrador(admin, "pedidos", id, undefined, q.quien || undefined, Array.isArray(q.grupo) ? q.grupo : undefined, !!q.sin_clase, { tope: 60000, rapido: !!q.rapido, tiempoIA: 125000 });
        await pedirWeekly(admin, id).catch((e) => console.error("weekly tras entrega", e));
      } catch (e) {
        const m = String((e as Error).message);
        console.error("paso 2", m);
        if (!q.rapido && /time|abort|max_tokens/i.test(m)) { try { await pedirPaso2({ ...q, rapido: true }); return; } catch (_e) { /* sigue abajo */ } }
        await marcarFalla(admin, id, q.grupo, mensajeIA(m)).catch(() => {});
      }
    })();
    // deno-lint-ignore no-explicit-any
    (globalThis as any).EdgeRuntime?.waitUntil?.(tarea);
    return json({ ok: true });
  }

  // ---------- Camino propio a Google para las tareas programadas (Flor, 20/11) ----------
  // Las tareas programadas a veces arrancan sin los conectores de Gmail, Calendar, Drive y Docs.
  // Este camino no depende de ellos: la tarea llama desde Supabase a public.google(accion, params)
  // y acá se reenvía al Apps Script «AT WORK · Drive», que corre con la cuenta de Google de Flor.
  // Solo lectura del Calendar y de Drive, y borradores de Gmail: nunca manda mails.
  if (body.modo === "tareas_google") {
    // El token vive en public.config_tareas (RLS sin políticas: solo lo lee el service role) y lo usa public.google().
    const { data: cfg } = await admin.from("config_tareas").select("valor").eq("clave", "token").maybeSingle();
    const token = cfg?.valor ? String(cfg.valor) : "";
    if (!token || req.headers.get("x-tareas") !== token) return json({ ok: false, error: "token" }, 403);
    const accion = String(body.accion || "");
    if (!["clases", "buscar", "leer", "borrador", "borradores"].includes(accion)) return json({ ok: false, error: "acción no permitida" }, 400);
    const url = Deno.env.get("DRIVE_SCRIPT_URL"), secreto = Deno.env.get("DRIVE_SECRET");
    if (!url || !secreto) return json({ ok: false, error: "falta el Apps Script" }, 500);
    try {
      const r = await fetch(url, { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ ...(body.params || {}), secreto, accion }) });
      const out = await r.json().catch(() => ({ ok: false, error: "respuesta inválida del Apps Script" }));
      return json(out);
    } catch (e) { return json({ ok: false, error: String(e) }, 502); }
  }

  // ---------- Gmail → app: Flor respondió por mail (como siempre) y la app se pone al día sola ----------
  // El Apps Script de Flor manda cada mail suyo con la etiqueta "AT WORK/Enviado a alumnas":
  // { email, asunto, fecha, texto, id, hilo: [ids de los mails del hilo] }.
  // 1) Si el hilo tiene el mail con el que la alumna mandó una tarea (origen mail:<id>) → esa tarea queda respondida.
  // 2) "Re: Your weekly report · semana del DD/MM" → respuesta de Flor en el weekly de esa semana.
  // 3) "Feedback de …" → si tiene una sola tarea pendiente, la cierra; si no, queda como feedback nuevo ya respondido.
  // 0) "Resumen de tu clase · lunes 09/11" → se guarda en resumenes (lo ve la alumna y lo usa Flor AI).
  // Lo demás (recordatorios, etc.) no toca la app.
  if (body.modo === "gmail_enviado") {
    const secreto = Deno.env.get("DRIVE_SECRET");
    if (!secreto || body.secreto !== secreto) return json({ ok: false, error: "secreto" }, 403);
    const email = String(body.email || "").toLowerCase().trim();
    const asunto = String(body.asunto || "").trim();
    const texto = linksDirectos(String(body.texto || "")).trim();
    const fecha = new Date(body.fecha || Date.now());
    if (!email || !texto || !body.id) return json({ ok: false, error: "faltan datos" }, 400);
    // Gmail ignora los puntos: luz.canasal@ y luzcanasal@ son la misma casilla (21/11).
    const { data: pid } = await admin.rpc("perfil_por_mail", { p_email: email });
    const perfil = pid ? { id: pid as string } : (await admin.from("perfiles").select("id").ilike("email", email).maybeSingle()).data;

    // Si este mail ya se cargó (por la tarea de la noche o por una corrida anterior), no se repite.
    if (perfil) {
      const { data: ya } = await admin.from("pedidos").select("id").eq("alumna_id", perfil.id).in("origen", ["gmail:" + body.id, "flor:" + body.id]).limit(1).maybeSingle();
      if (ya) return json({ ok: true, ya: true });
    }

    // 0) resumen de clase
    const rs = /^(re:\s*)?resumen de tu clase/i.test(asunto) ? /(\d{1,2})\/(\d{1,2})/.exec(asunto) : null;
    if (/^(re:\s*)?resumen de tu clase/i.test(asunto)) {
      if (!perfil) return json({ ok: true, que: "resumen", sin_cuenta: true });
      let fechaClase: string | null = null;
      if (rs) {
        const mes = Number(rs[2]); let anio = fecha.getUTCFullYear();
        if (mes > fecha.getUTCMonth() + 2) anio -= 1;
        fechaClase = `${anio}-${String(mes).padStart(2, "0")}-${String(Number(rs[1])).padStart(2, "0")}`;
      }
      const { error } = await admin.from("resumenes").upsert({ alumna_id: perfil.id, fecha: fechaClase || fecha.toISOString().slice(0, 10), asunto, texto, origen: "gmail:" + body.id }, { onConflict: "origen" });
      if (error) return json({ ok: false, error: error.message }, 500);
      // Las tareas de la alumna salen SIEMPRE de "Tu tarea" del último resumen de clase (pedido de Flor, 12/11):
      // reemplazan las pendientes, textuales, para que en su app vea exactamente lo que Flor le pidió.
      const tareas = tareasDelResumen(texto);
      if (tareas.length) {
        const { data: ult } = await admin.from("resumenes").select("fecha").eq("alumna_id", perfil.id).order("fecha", { ascending: false }).limit(1).maybeSingle();
        const esUltimo = !ult?.fecha || !fechaClase || String(ult.fecha) <= fechaClase;
        if (esUltimo) {
          await admin.from("tareas").delete().eq("alumna_id", perfil.id).eq("hecha", false);
          const donde = `Resumen de la clase${rs ? ` del ${String(rs[1]).padStart(2, "0")}/${String(rs[2]).padStart(2, "0")}` : ""}`;
          await admin.from("tareas").insert(tareas.map((t, i) => ({ alumna_id: perfil.id, texto: t, donde, hecha: false, orden: i + 1 })));
        }
      }
      return json({ ok: true, que: "resumen", fecha: fechaClase });
    }

    // Feedback de Flor con «Tu tarea» (Flor, 21/11): sus tareas de la semana se actualizan con lo que Flor le pidió
    // en ESE mail, textual. Se suman a las de la clase (sin repetir); nunca se agrega nada que Flor no haya escrito.
    if (perfil) {
      const nuevas = tareasDelResumen(texto);
      if (nuevas.length) {
        const { data: tiene } = await admin.from("tareas").select("texto").eq("alumna_id", perfil.id).eq("hecha", false);
        const ya = new Set((tiene || []).map((x: { texto: string }) => x.texto.trim().toLowerCase()));
        const dia = `${String(fecha.getUTCDate()).padStart(2, "0")}/${String(fecha.getUTCMonth() + 1).padStart(2, "0")}`;
        const filas = nuevas.filter((t) => !ya.has(t.trim().toLowerCase())).map((t, i) => ({ alumna_id: perfil.id, texto: t, donde: `Feedback de Flor del ${dia}`, hecha: false, orden: 100 + i }));
        if (filas.length) await admin.from("tareas").insert(filas);
      }
    }

    // 1) respuesta en el mismo hilo de una tarea que mandó por mail
    const hilo = (Array.isArray(body.hilo) ? body.hilo : []).map((x: unknown) => "mail:" + String(x));
    if (perfil && hilo.length) {
      const { data: t } = await admin.from("pedidos").select("id,estado").eq("alumna_id", perfil.id).in("origen", hilo).order("creado", { ascending: false }).limit(1).maybeSingle();
      if (t) {
        if (t.estado !== "respondido") await admin.from("pedidos").update({ respuesta: texto, estado: "respondido", respondido_en: fecha.toISOString() }).eq("id", t.id);
        return json({ ok: true, que: "tarea", id: t.id });
      }
    }

    // 1b) borrador que armó la app (mismo asunto que quedó guardado en el pedido)
    if (perfil) {
      const base = asunto.replace(/^(re|rv|fwd?):\s*/i, "").trim();
      // Un feedback para varias entregas: se cierran todas las que tienen este asunto (28/12: cerraba solo una).
      const { data: ts } = await admin.from("pedidos").select("id").eq("alumna_id", perfil.id).eq("estado", "pendiente").eq("mail_asunto", base);
      // deno-lint-ignore no-explicit-any
      const ids = (ts || []).map((p: any) => p.id);
      if (ids.length) {
        await admin.from("pedidos").update({ respuesta: texto, estado: "respondido", respondido_en: fecha.toISOString() }).in("id", ids);
        return json({ ok: true, que: "tarea", ids });
      }
    }

    // 2) weekly
    const w = /weekly report.*semana del (\d{1,2})\/(\d{1,2})/i.exec(asunto);
    if (w && /^re:/i.test(asunto)) {
      const mes = Number(w[2]), dia = Number(w[1]);
      let anio = fecha.getUTCFullYear();
      if (mes > fecha.getUTCMonth() + 2) anio -= 1; // weekly de diciembre respondido en enero
      const semana = `${anio}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
      const { data: r } = await admin.rpc("sync_weekly", { p_email: email, p_semana: semana, p_respuestas: {}, p_enviado: fecha.toISOString(), p_respuesta_flor: texto, p_respondido: fecha.toISOString() });
      return json({ ok: r !== "no_encontrada", que: "weekly", semana, destino: r });
    }

    // 3) feedback suelto
    if (/^(re:\s*)?feedback/i.test(asunto)) {
      if (perfil) {
        // Un solo feedback para varias entregas (Flor, 21/11): se cierran todas las que tenían este asunto.
        const base = asunto.replace(/^(re|rv|fwd?):\s*/i, "").trim().replace(/[%_\\]/g, "\\$&");
        const { data: delMail } = await admin.from("pedidos").select("id").eq("alumna_id", perfil.id).eq("estado", "pendiente").ilike("mail_asunto", base);
        if ((delMail || []).length) {
          // deno-lint-ignore no-explicit-any
          await admin.from("pedidos").update({ respuesta: texto, estado: "respondido", respondido_en: fecha.toISOString() }).in("id", delMail!.map((p: any) => p.id));
          // deno-lint-ignore no-explicit-any
          return json({ ok: true, que: "tarea", ids: delMail!.map((p: any) => p.id) });
        }
        const { data: pend } = await admin.from("pedidos").select("id").eq("alumna_id", perfil.id).eq("estado", "pendiente").lte("creado", fecha.toISOString());
        if ((pend || []).length === 1) {
          await admin.from("pedidos").update({ respuesta: texto, estado: "respondido", respondido_en: fecha.toISOString() }).eq("id", pend![0].id);
          return json({ ok: true, que: "tarea", id: pend![0].id });
        }
      }
      const titulo = asunto.replace(/^re:\s*/i, "").slice(0, 160);
      const { data: r } = await admin.rpc("sync_tarea_mail", { p_email: email, p_origen: "gmail:" + body.id, p_tipo: "tarea", p_titulo: titulo, p_texto: "Feedback que Flor le mandó por mail.", p_respuesta: texto, p_correcciones: [], p_creado: fecha.toISOString(), p_respondido: fecha.toISOString(), p_link: "" });
      return json({ ok: r !== "no_encontrada", que: "feedback", destino: r });
    }
    return json({ ok: true, que: "nada" });
  }
  if (body.modo === "drive_lista" || body.modo === "drive_nuevo") {
    const secreto = Deno.env.get("DRIVE_SECRET");
    if (!secreto || body.secreto !== secreto) return json({ ok: false, error: "secreto" }, 403);
    const carpetaDe = (u: string) => /\/folders\/([\w-]+)/.exec(u || "")?.[1] || /[?&]id=([\w-]+)/.exec(u || "")?.[1] || "";
    const [{ data: ps }, { data: im }] = await Promise.all([
      admin.from("perfiles").select("id,email,nombre,drive_url,rol,activa"),
      admin.from("importacion").select("email,nombre,datos"),
    ]);
    // deno-lint-ignore no-explicit-any
    const conCuenta = new Set((ps || []).map((p: any) => String(p.email || "").toLowerCase()));
    // deno-lint-ignore no-explicit-any
    const alumnas = (ps || []).filter((p: any) => p.rol !== "admin" && p.activa !== false && carpetaDe(p.drive_url)).map((p: any) => ({ email: p.email, nombre: p.nombre, carpeta: carpetaDe(p.drive_url) }))
      // deno-lint-ignore no-explicit-any
      .concat((im || []).filter((i: any) => !conCuenta.has(String(i.email).toLowerCase()) && carpetaDe(i.datos?.drive_url)).map((i: any) => ({ email: i.email, nombre: i.nombre, carpeta: carpetaDe(i.datos.drive_url) })));
    if (body.modo === "drive_lista") return json({ ok: true, alumnas });

    // drive_nuevo: un archivo nuevo → pedido de feedback (sin duplicar: origen = drive:<id>)
    const f = body.archivo || {};
    const email = String(body.email || "").toLowerCase();
    if (!f.id || !email) return json({ ok: false, error: "faltan datos" }, 400);
    const sub = String(f.subcarpeta || "04");
    // Los Google Docs del weekly (05) los arma Flor y se cargan como weekly, no como tarea.
    if (sub === "05" && /google-apps\.document/.test(String(f.mime || ""))) return json({ ok: true, omitido: "weekly_doc" });
    const esAudio = /^(audio|video)\//.test(f.mime || "") || AUDIO.test(f.nombre || "");
    const tipo = sub === "02" ? (esAudio ? "reunion" : "mail") : sub === "05" ? "tarea" : esAudio ? "audio" : "tarea";
    const titulo = (sub === "05" ? "Weekly (desde Drive): " : sub === "02" ? "Material real (desde Drive): " : "Desde Drive: ") + String(f.nombre || "archivo").slice(0, 120);
    const origen = "drive:" + f.id;
    // deno-lint-ignore no-explicit-any
    const perfil = (ps || []).find((p: any) => String(p.email || "").toLowerCase() === email);
    if (perfil) {
      const { data: ya } = await admin.from("pedidos").select("id").eq("origen", origen).maybeSingle();
      if (ya) return json({ ok: true, ya: true });
      const { data: x, error } = await admin.from("pedidos").insert({ alumna_id: perfil.id, tipo, titulo, texto: `Lo subió a su carpeta ${sub} de Drive.`, link: f.link || "", estado: "pendiente", creado: f.creado || new Date().toISOString(), origen }).select("id").single();
      if (error) return json({ ok: false, error: error.message }, 500);
      if (Deno.env.get("ANTHROPIC_API_KEY")) {
        const tarea = borradorDelUltimo(admin, x.id, "drive auto");
        // deno-lint-ignore no-explicit-any
        (globalThis as any).EdgeRuntime?.waitUntil?.(tarea);
      }
      return json({ ok: true, id: x.id });
    }
    const { data: r } = await admin.rpc("sync_tarea_mail", { p_email: email, p_origen: origen, p_tipo: tipo, p_titulo: titulo, p_texto: `Lo subió a su carpeta ${sub} de Drive.`, p_respuesta: null, p_correcciones: [], p_creado: f.creado || new Date().toISOString(), p_respondido: null, p_link: f.link || "" });
    return json({ ok: r !== "no_encontrada", destino: r });
  }

  // ---------- cola de altas (Flor, 09/12): Claude carga una fila en «altas» y un trigger llama acá con un token interno ----------
  // El token vive solo en el vault de la base (alta_token()); nadie lo ve. Hace exactamente el mismo alta que el botón del panel.
  let altaInterna = false, altaId = 0;
  if (body.modo === "alta_interna") {
    const { data: tok } = await admin.rpc("alta_token");
    if (!tok || req.headers.get("x-alta-token") !== tok) return json({ error: "No autorizado" }, 403);
    const { data: a } = await admin.from("altas").select("*").eq("id", Number(body.id)).single();
    if (!a || a.estado !== "pendiente") return json({ ok: false, motivo: "ya_procesada" });
    await admin.from("altas").update({ estado: "procesando" }).eq("id", a.id);
    body = { modo: "invitar", completa: true, email: a.email, nombre: a.nombre, apodo: a.apodo, formato: a.formato, horario: a.horario, gmail_drive: a.gmail_drive, password: "atwork-" + crypto.randomUUID().replace(/-/g, "").slice(0, 8) };
    altaInterna = true; altaId = a.id;
  }

  // ---------- cola de bajas (Flor, 09/12): igual que las altas, pero cierra los accesos ----------
  let bajaInterna = false, bajaId = 0;
  if (body.modo === "baja_interna") {
    const { data: tok } = await admin.rpc("alta_token");
    if (!tok || req.headers.get("x-alta-token") !== tok) return json({ error: "No autorizado" }, 403);
    const { data: b } = await admin.from("bajas").select("*").eq("id", Number(body.id)).single();
    if (!b || b.estado !== "pendiente") return json({ ok: false, motivo: "ya_procesada" });
    await admin.from("bajas").update({ estado: "procesando" }).eq("id", b.id);
    body = { modo: b.reactivar ? "reactivar" : "baja", email: b.email };
    bajaInterna = true; bajaId = b.id;
  }

  const interna = altaInterna || bajaInterna;
  const { data: u } = interna ? { data: null } : await db.auth.getUser(auth.replace("Bearer ", ""));
  if (!interna && !u?.user) return json({ error: "Tienes que iniciar sesión." }, 401);
  const uid = u?.user?.id || "";

  // ---------- baja / reactivar (solo Flor, o la cola de bajas) ----------
  // Baja: la app la bloquea (la cuenta queda suspendida y el perfil inactivo) y goSkalo le quita la comunidad.
  // Su carpeta de Drive no se toca: es su material.
  if (body.modo === "baja" || body.modo === "reactivar") {
    if (!bajaInterna && !(await esAdmin(db, uid))) return json({ error: "Solo Flor puede dar de baja alumnas." }, 403);
    const alta = body.modo === "reactivar";
    const finB = async (r: Response) => {
      if (bajaInterna) { const j = await r.clone().json().catch(() => ({})); await admin.from("bajas").update({ estado: j.ok ? "hecha" : "error", resultado: j }).eq("id", bajaId); }
      return r;
    };
    const email = String(body.email || "").trim().toLowerCase();
    const { data: pf } = await admin.from("perfiles").select("id,nombre,apodo,formato,rol").ilike("email", email).maybeSingle();
    // Alumnas viejas que nunca tuvieron la app: solo se les quita goSkalo.
    if (pf?.rol === "admin") return await finB(json({ error: "Esa cuenta es de Flor: no se da de baja." }, 400));
    let eb: { message: string } | null = null;
    if (pf) {
      await admin.from("perfiles").update({ activa: alta }).eq("id", pf.id);
      ({ error: eb } = await admin.auth.admin.updateUserById(pf.id, { ban_duration: alta ? "none" : "876000h" } as any));
    }
    // goSkalo: baja → workflow «Baja AT WORK (app)» le quita la comunidad; reactivar → el mismo de altas se la vuelve a dar.
    let goskalo = "sin_configurar";
    const clave = alta ? "ghl_alta_webhook" : "ghl_baja_webhook";
    let ghl = Deno.env.get(alta ? "GHL_ALTA_WEBHOOK" : "GHL_BAJA_WEBHOOK") || "";
    if (!ghl) { const { data: c } = await admin.from("config_tareas").select("valor").eq("clave", clave).maybeSingle(); ghl = String(c?.valor || ""); }
    if (ghl) {
      try {
        const r = await fetch(ghl, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, nombre: pf?.nombre || String(body.nombre || ""), apodo: pf?.apodo || "", formato: pf?.formato === "LAB" ? "Lab" : "Private", origen: "app AT WORK", accion: alta ? "alta" : "baja" }) });
        goskalo = r.ok ? "ok" : "error";
      } catch (e) { console.error("ghl baja", e); goskalo = "error"; }
    }
    return await finB(json({ ok: !eb, nombre: pf?.nombre || "", app: !pf ? "no_tenia_app" : eb ? "error: " + eb.message : (alta ? "reactivada" : "bloqueada"), goskalo }));
  }


  // ---------- invitar (solo Flor, o la cola de altas con su token interno) ----------
  if (body.modo === "invitar") {
    if (!altaInterna && !(await esAdmin(db, uid))) return json({ error: "Solo Flor puede invitar alumnas." }, 403);
    // Si vino de la cola de altas, deja anotado el resultado en su fila.
    const fin = async (r: Response) => {
      if (altaInterna) { const j = await r.clone().json().catch(() => ({})); await admin.from("altas").update({ estado: j.ok ? "hecha" : "error", resultado: j }).eq("id", altaId); }
      return r;
    };
    const email = String(body.email || "").trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return await fin(json({ error: "Ese mail no parece válido." }, 400));
    const nombre = String(body.nombre || "").trim();
    if (body.password) {
      if (String(body.password).length < 8) return await fin(json({ error: "La contraseña provisoria tiene que tener al menos 8 caracteres." }, 400));
      const { data, error } = await admin.auth.admin.createUser({ email, password: body.password, email_confirm: true, user_metadata: { nombre } });
      if (error) return await fin(json({ error: /already/i.test(error.message) ? "Ya existe una alumna con ese mail." : error.message }, 400));
      if (nombre && data.user) await admin.from("perfiles").update({ nombre }).eq("id", data.user.id);
      // Su carpeta de Drive: la que puso Flor, la que ya tenía cargada o, si no hay, una nueva con 01 a 05.
      let drive = "";
      if (data.user) {
        const dUrl = String(body.drive_url || "").trim();
        if (/drive\.google\.com/.test(dUrl)) await admin.from("perfiles").update({ drive_url: dUrl }).eq("id", data.user.id);
        const { data: pf } = await admin.from("perfiles").select("drive_url").eq("id", data.user.id).single();
        drive = pf?.drive_url || "";
        const sUrl = Deno.env.get("DRIVE_SCRIPT_URL"), secreto = Deno.env.get("DRIVE_SECRET");
        // La carpeta se comparte con su Gmail si Flor lo cargó (cuando su mail de trabajo no es de Google).
        const gmail = String(body.gmail_drive || "").trim().toLowerCase() || email;
        if (!drive && sUrl && secreto) {
          try {
            const r = await fetch(sUrl, { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ secreto, accion: "crear_carpeta", nombre, email: gmail }) });
            const out = await r.json().catch(() => ({}));
            if (out.ok && out.link) { drive = out.link; await admin.from("perfiles").update({ drive_url: drive }).eq("id", data.user.id); }
          } catch (e) { console.error("crear_carpeta", e); }
        }
      }
      // Alta completa (Flor, 09/12): formato, apodo y horario; acceso a la comunidad en goSkalo; mail de bienvenida.
      if (!body.completa || !data.user) return await fin(json({ ok: true, id: data.user?.id, drive }));
      const formato = body.formato === "LAB" ? "LAB" : "1:1";
      const apodo = String(body.apodo || "").trim() || nombre.split(" ")[0];
      const horario = String(body.horario || "").trim();
      await admin.from("perfiles").update({ formato, apodo: apodo || null, ...(horario ? { horario_clase: horario } : {}) }).eq("id", data.user.id);
      // 1) goSkalo: el workflow «Alta AT WORK» (Inbound Webhook) le da acceso a la comunidad AT WORK.
      let goskalo = "sin_configurar";
      let ghl = Deno.env.get("GHL_ALTA_WEBHOOK") || "";
      if (!ghl) { const { data: c } = await admin.from("config_tareas").select("valor").eq("clave", "ghl_alta_webhook").maybeSingle(); ghl = String(c?.valor || ""); }
      if (ghl) {
        try {
          const r = await fetch(ghl, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, nombre, apodo, formato: formato === "LAB" ? "Lab" : "Private", origen: "app AT WORK" }) });
          goskalo = r.ok ? "ok" : "error";
        } catch (e) { console.error("ghl", e); goskalo = "error"; }
      }
      // 2) Mail de bienvenida desde la cuenta de Flor (ella va en copia oculta: lo pone el Apps Script).
      let mail = "sin_configurar";
      const sUrl2 = Deno.env.get("DRIVE_SCRIPT_URL"), sec2 = Deno.env.get("DRIVE_SECRET");
      if (sUrl2 && sec2) {
        const e = (t: string) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
        const app = "https://app.breakingbarriers.site/app/";
        const btn = (href: string, txt: string) => `<p><a href="${e(href)}" style="background:#82552E;color:#FFF8E7;padding:10px 18px;border-radius:999px;text-decoration:none;font-weight:bold;display:inline-block">${e(txt)}</a></p>`;
        const cierre = formato === "LAB"
          ? "Tu lab es los sábados de 15:30 a 16:30 de Argentina (12:30 México y Costa Rica, 13:30 Colombia). El link está en tu app."
          : (horario ? `Nos vemos en tu primera clase, el ${e(horario)} (hora de Argentina).` : "Nos vemos en tu primera clase, en el día y horario que acordamos.");
        const html = `<div style="font-family:'Open Sans',Arial,sans-serif;font-size:15px;color:#2C1F0E;line-height:1.55;max-width:560px">
<p>Hola ${e(apodo)}!</p>
<p>Qué alegría que empieces AT WORK.</p>
<p><b>Antes que nada, mira este video (10 minutos).</b> Te muestro cómo usar tu plataforma y dónde encuentras cada cosa. Así los pasos de abajo te van a resultar mucho más fáciles.</p>
${btn("https://youtu.be/XEjWve9IzLM", "▶ Ver el video de bienvenida")}
<p>Después, para arrancar son tres pasos:</p>
<p><b>1. Entra a tu app de AT WORK.</b> Ahí está todo tu programa: lo que te toca cada semana, tus clases, tus tareas y cómo hablar conmigo.</p>
${btn(app, "Entrar a mi app")}
<p>Tu usuario: ${e(email)}<br>Tu contraseña provisoria: <b>${e(String(body.password))}</b> (la puedes cambiar adentro)<br>Instálala en tu celular: así la tienes siempre a mano.</p>
${drive ? `<p><b>Tu carpeta personal de Drive:</b> guárdala en favoritos. Ahí van tu Acuerdo de Trabajo, tu Starting Point, tus prácticas y el material de tus clases. No tienes que organizarla: la app te dice qué subir y en qué carpeta. Y lo que subes ahí me llega a mí.</p>${btn(drive, "Abrir mi carpeta")}` : ""}
<p><b>2. Activa tu acceso a las clases</b> (una sola vez). Los videos viven en la comunidad AT WORK. Te va a llegar otro mail con tu acceso: entra una vez y listo. No tienes que buscar las clases ahí: cada vez que la app te mande a una clase, se abre sola.</p>
${btn("https://academy.breakingbarriers.site", "Ir a la comunidad AT WORK")}
<p><b>3. Empieza por «Empieza aquí», en tu app.</b> Son 6 clases cortas y un checklist. Cuando lo termines, me avisas desde la app y arrancamos.</p>
<p>${cierre}</p>
<p>Cualquier duda, me escribes.<br>Flor 🤍</p></div>`;
        try {
          const r = await fetch(sUrl2, { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ secreto: sec2, accion: "mail", para: email, asunto: `Bienvenida a AT WORK, ${apodo} 🤍`, html }) });
          const out = await r.json().catch(() => ({}));
          mail = out.ok ? "ok" : "error";
        } catch (er) { console.error("mail bienvenida", er); mail = "error"; }
      }
      return await fin(json({ ok: true, id: data.user.id, drive, goskalo, mail }));
    }
    const { error } = await admin.auth.admin.inviteUserByEmail(email, { data: { nombre }, redirectTo: body.redirect || undefined });
    if (error) return json({ error: error.message }, 400);
    return json({ ok: true });
  }

  // ---------- drive: copia un archivo subido a la carpeta de Drive de la alumna ----------
  // ---------- copia de seguridad diaria (Flor, 13/11): toda la base de la app en un JSON ----------
  // La dispara la app una vez por día (cualquier usuaria logueada). No devuelve datos: guarda la copia en el
  // almacenamiento privado (_backups/AAAA-MM-DD.json) y la manda a la carpeta de Drive "AT WORK · Copias de la app".
  if (body.modo === "backup") {
    const hoy = new Date().toLocaleDateString("sv-SE", { timeZone: "America/Argentina/Buenos_Aires" });
    const path = `_backups/${hoy}.json`;
    const { data: ya } = await admin.storage.from("atwork").list("_backups", { search: hoy });
    if ((ya || []).some((f: { name: string }) => f.name === `${hoy}.json`)) return json({ ok: true, ya: true });
    const TABLAS = ["perfiles", "weekly", "pedidos", "tareas", "patrones", "documentos", "resumenes", "importacion", "borradores", "fichas", "chats", "mensajes", "programa", "intentos", "hoy_flor", "habitos_flor"];
    const copia: Record<string, unknown> = { fecha: new Date().toISOString(), proyecto: "at-work-app", tablas: {} };
    for (const t of TABLAS) {
      const filas: unknown[] = [];
      for (let desde = 0; ; desde += 1000) {
        const { data, error } = await admin.from(t).select("*").range(desde, desde + 999);
        if (error) { (copia.tablas as Record<string, unknown>)[t] = { error: error.message }; break; }
        filas.push(...(data || []));
        if (!data || data.length < 1000) { (copia.tablas as Record<string, unknown>)[t] = filas; break; }
      }
    }
    const blob = new Blob([JSON.stringify(copia)], { type: "application/json" });
    const { error: eUp } = await admin.storage.from("atwork").upload(path, blob, { contentType: "application/json", upsert: false });
    if (eUp && !/exists/i.test(eUp.message)) return json({ ok: false, motivo: eUp.message });
    let drive = "sin_configurar";
    const url = Deno.env.get("DRIVE_SCRIPT_URL"), secreto = Deno.env.get("DRIVE_SECRET");
    if (url && secreto) {
      const { data: firmada } = await admin.storage.from("atwork").createSignedUrl(path, 600);
      try {
        const r = await fetch(url, { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ secreto, carpeta: "1X68p6bdwMBf4RSVdEMBpJBRSgGbyk408", subcarpeta: "__ninguna__", url: firmada?.signedUrl, nombre: "Copia de la app AT WORK.json" }) });
        const out = await r.json().catch(() => ({}));
        drive = out.ok ? "ok" : String(out.error || "error");
      } catch (_e) { drive = "error"; }
    }
    return json({ ok: true, drive });
  }

  if (body.modo === "drive") {
    const url = Deno.env.get("DRIVE_SCRIPT_URL"), secreto = Deno.env.get("DRIVE_SECRET");
    if (!url || !secreto) return json({ ok: false, motivo: "sin_configurar" });
    const path = String(body.path || "");
    const duena = path.split("/")[0];
    if (!path || (duena !== uid && !(await esAdmin(db, uid)))) return json({ error: "Archivo no válido." }, 403);
    const { data: perfil } = await admin.from("perfiles").select("nombre,drive_url").eq("id", duena).single();
    const carpeta = /\/folders\/([\w-]+)/.exec(perfil?.drive_url || "")?.[1] || /[?&]id=([\w-]+)/.exec(perfil?.drive_url || "")?.[1];
    if (!carpeta) return json({ ok: false, motivo: "sin_carpeta" });
    const { data: firmada } = await admin.storage.from("atwork").createSignedUrl(path, 600);
    if (!firmada?.signedUrl) return json({ ok: false, motivo: "sin_archivo" });
    const sub = SUBCARPETA[String(body.tipo || "otro")] || "04";
    try {
      const r = await fetch(url, { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ secreto, carpeta, subcarpeta: sub, url: firmada.signedUrl, nombre: body.nombre || path.split("/").pop() }) });
      const out = await r.json().catch(() => ({}));
      const estado = out.ok ? "ok" : String(out.error || "error");
      if (body.tabla === "pedidos" && body.id) await admin.from("pedidos").update({ drive: estado }).eq("id", body.id);
      if (body.tabla === "documentos" && body.id) await admin.from("documentos").update({ drive: estado }).eq("id", body.id);
      return json({ ok: !!out.ok, link: out.link || "" });
    } catch (e) {
      console.error(e);
      return json({ ok: false, motivo: "error" });
    }
  }

  // ---------- borrador (solo Flor): lo arma de nuevo y lo guarda ----------
  if (body.modo === "borrador") {
    if (!(await esAdmin(db, uid))) return json({ error: "Solo Flor puede usar esto." }, 403);
    const tabla = body.pedido_id ? "pedidos" : body.weekly_id || body.imp ? "weekly" : "";
    if (!tabla) return json({ error: "Falta el pedido o el weekly." }, 400);
    // Pedidos (archivos, audios, varias entregas): se arma en segundo plano y aparece solo en la Bandeja.
    if (tabla === "pedidos") {
      if (!Deno.env.get("ANTHROPIC_API_KEY")) return json({ error: mensajeIA("FALTA_CLAVE") }, 503);
      const q = { pedido_id: Number(body.pedido_id), grupo: Array.isArray(body.grupo) ? body.grupo.map(Number) : undefined, quien: String(body.quien || "").trim().slice(0, 80) || undefined, sin_clase: !!body.sin_clase };
      const desde = new Date().toISOString();
      // deno-lint-ignore no-explicit-any
      (globalThis as any).EdgeRuntime?.waitUntil?.(borradorEnDosPasos(admin, q, 100000));
      return json({ armando: true, desde });
    }
    try { return json(await generarBorrador(admin, tabla, Number(body.pedido_id || body.weekly_id || 0), body.imp, String(body.quien || "").trim().slice(0, 80) || undefined, Array.isArray(body.grupo) ? body.grupo : undefined, !!body.sin_clase)); }
    catch (e) {
      const m = String((e as Error).message);
      if (m !== "FALTA_CLAVE") console.error(e);
      return json({ error: m === "FALTA_CLAVE" ? "Para los borradores con IA falta cargar ANTHROPIC_API_KEY en Supabase › Edge Functions › Secrets." : m }, m === "FALTA_CLAVE" ? 503 : 500);
    }
  }

  // ---------- auto: la alumna acaba de mandar un pedido o su weekly → se arma el borrador para Flor ----------
  if (body.modo === "auto") {
    const tabla = body.pedido_id ? "pedidos" : body.weekly_id ? "weekly" : "";
    const ref = Number(body.pedido_id || body.weekly_id);
    if (!tabla || !ref) return json({ ok: false });
    const { data: x } = await admin.from(tabla).select("alumna_id").eq("id", ref).single();
    if (!x || (x.alumna_id !== uid && !(await esAdmin(db, uid)))) return json({ ok: false }, 403);
    if (!Deno.env.get("ANTHROPIC_API_KEY")) return json({ ok: false, motivo: "sin_clave" });
    // deno-lint-ignore no-explicit-any
    const tarea = tabla === "pedidos" ? borradorDelUltimo(admin, ref, "auto") : generarBorrador(admin, tabla, ref).catch((e) => console.error("auto", e));
    // deno-lint-ignore no-explicit-any
    (globalThis as any).EdgeRuntime?.waitUntil?.(tarea);
    return json({ ok: true });
  }

  // ---------- avisar: Flor respondió → mail a la alumna (desde la cuenta de Google de Flor, vía el Apps Script) ----------
  if (body.modo === "avisar") {
    if (!(await esAdmin(db, uid))) return json({ ok: false }, 403);
    const url = Deno.env.get("DRIVE_SCRIPT_URL"), secreto = Deno.env.get("DRIVE_SECRET");
    if (!url || !secreto) return json({ ok: false, motivo: "sin_configurar" });
    const { data: a } = await admin.from("perfiles").select("nombre,email").eq("id", body.alumna_id).single();
    if (!a?.email) return json({ ok: false, motivo: "sin_mail" });
    const nombre = String(a.nombre || "").split(" ")[0];
    const app = String(body.link || "https://app.breakingbarriers.site/app/");
    // Recordatorio del weekly (Flor, 23/11): con sus palabras y su apodo.
    if (body.que === "recordar_weekly") {
      const { data: ap } = await admin.from("perfiles").select("apodo").eq("id", body.alumna_id).maybeSingle();
      const quien = String(ap?.apodo || nombre || "").trim();
      const e2 = (t: string) => t.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]!));
      const html2 = `<div style="font-family:'Open Sans',Arial,sans-serif;font-size:15px;color:#2C1F0E;line-height:1.55">
<p>Hola${quien ? " " + e2(quien) : ""}! Cómo estás?</p>
<p>Recuerda que tienes que completar tu Weekly Report de esta semana: son 5 minutos y es clave para poder ir acompañándote en tu proceso.</p>
<p><a href="${app}#weekly" style="background:#d4a37f;color:#1d1814;padding:10px 18px;border-radius:999px;text-decoration:none;font-weight:bold">Completar mi Weekly Report</a></p>
<p>Nos vemos en clase! 💙<br>Flor</p></div>`;
      try {
        const r = await fetch(url, { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ secreto, accion: "mail", para: a.email, asunto: "Tu Weekly Report de esta semana 📝", html: html2 }) });
        const out = await r.json().catch(() => ({}));
        return json({ ok: !!out.ok });
      } catch (e) { console.error(e); return json({ ok: false }); }
    }
    const que = body.que === "weekly" ? "tu Weekly Report" : `tu pedido de feedback${body.titulo ? ` («${body.titulo}»)` : ""}`;
    const asunto = body.que === "weekly" ? "Flor respondió tu Weekly Report" : "Tienes feedback nuevo de Flor";
    const esc = (t: string) => t.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]!));
    const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#2a211b;line-height:1.5">
<p>Hola${nombre ? " " + esc(nombre) : ""}:</p>
<p>Ya te respondí ${esc(que)} en tu espacio de AT WORK.</p>
<p><a href="${app}#${body.que === "weekly" ? "weekly" : "feedback"}" style="background:#d4a37f;color:#1d1814;padding:10px 18px;border-radius:999px;text-decoration:none;font-weight:bold">Ver mi feedback</a></p>
<p>Léelo con calma y haz tu segundo intento.</p><p>Flor</p></div>`;
    try {
      const r = await fetch(url, { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ secreto, accion: "mail", para: a.email, asunto, html }) });
      const out = await r.json().catch(() => ({}));
      return json({ ok: !!out.ok });
    } catch (e) { console.error(e); return json({ ok: false }); }
  }

  // ---------- clases_hoy (solo Flor): las clases del día desde su Google Calendar (vía su Apps Script) ----------
  if (body.modo === "clases_hoy") {
    if (!(await esAdmin(db, uid))) return json({ error: "Solo Flor puede usar esto." }, 403);
    const url = Deno.env.get("DRIVE_SCRIPT_URL"), secreto = Deno.env.get("DRIVE_SECRET");
    if (!url || !secreto) return json({ ok: false, clases: [] });
    const dia = /^\d{4}-\d{2}-\d{2}$/.test(String(body.dia || "")) ? String(body.dia) : new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
    try {
      const r = await fetch(url, { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ secreto, accion: "clases", desde: `${dia}T00:00:00-03:00`, hasta: `${dia}T23:59:59-03:00` }) });
      const out = await r.json().catch(() => ({}));
      if (!out.ok) return json({ ok: false, clases: [], error: out.error || "Tu Apps Script todavía no tiene la versión nueva." });
      return json({ ok: true, dia, clases: out.clases || [] });
    } catch (e) { console.error(e); return json({ ok: false, clases: [] }); }
  }

  // ---------- borradores_gmail (solo Flor): qué borradores de feedback ya hay en su Gmail ----------
  if (body.modo === "borradores_gmail") {
    if (!(await esAdmin(db, uid))) return json({ error: "Solo Flor puede usar esto." }, 403);
    const url = Deno.env.get("DRIVE_SCRIPT_URL"), secreto = Deno.env.get("DRIVE_SECRET");
    if (!url || !secreto) return json({ ok: false, borradores: [] });
    const [{ data: ps }, { data: im }] = await Promise.all([admin.from("perfiles").select("email,rol"), admin.from("importacion").select("email")]);
    // deno-lint-ignore no-explicit-any
    const mails = [...new Set([...(ps || []).filter((p: any) => p.rol !== "admin").map((p: any) => p.email), ...(im || []).map((i: any) => i.email)].filter(Boolean).map((e: string) => e.toLowerCase()))];
    try {
      const r = await fetch(url, { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ secreto, accion: "borradores", mails }) });
      const out = await r.json().catch(() => ({}));
      return json({ ok: !!out.ok, borradores: out.borradores || [] });
    } catch (e) { console.error(e); return json({ ok: false, borradores: [] }); }
  }

  // ---------- borrador_mail (solo Flor): la respuesta completa queda como borrador en su Gmail ----------
  // No se le manda nada a la alumna: Flor lo revisa y lo envía. Al enviarlo, gmail_enviado lo marca respondido.
  if (body.modo === "borrador_mail") {
    if (!(await esAdmin(db, uid))) return json({ error: "Solo Flor puede usar esto." }, 403);
    const url = Deno.env.get("DRIVE_SCRIPT_URL"), secreto = Deno.env.get("DRIVE_SECRET");
    if (!url || !secreto) return json({ error: "Falta conectar tu Apps Script (DRIVE_SCRIPT_URL y DRIVE_SECRET)." }, 503);
    const respuesta = String(body.respuesta || "").replace(/\r/g, "").trim();
    if (!respuesta) return json({ error: "Escribe tu respuesta." }, 400);
    // deno-lint-ignore no-explicit-any
    const corr = (Array.isArray(body.correcciones) ? body.correcciones : []).filter((c: any) => c && String(c.mal || "").trim() && String(c.bien || "").trim());
    const ddmm = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
    const limpiar = (t: string) => String(t || "").replace(/^(weekly|material real)?\s*\(desde drive\):\s*|^desde drive:\s*/i, "").trim();
    let email = "", asunto = "", responder = "", tabla = "", ref = 0;
    let grupo: number[] = [];
    if (body.pedido_id) {
      const { data: x } = await admin.from("pedidos").select("id,alumna_id,titulo,tipo,origen").eq("id", body.pedido_id).single();
      if (!x) return json({ error: "No encontré el pedido." }, 404);
      const { data: a } = await admin.from("perfiles").select("email").eq("id", x.alumna_id).single();
      email = a?.email || ""; tabla = "pedidos"; ref = x.id;
      asunto = `Feedback · ${limpiar(x.titulo) || "tu práctica"}`;
      if (String(x.origen || "").startsWith("mail:")) responder = String(x.origen).slice(5);
      // Varias entregas juntas (Flor, 21/11): un solo mail con un asunto para todas.
      if (Array.isArray(body.grupo) && body.grupo.length > 1) {
        const ids = body.grupo.map(Number).filter((n: number) => n && n !== x.id);
        const { data: gs } = await admin.from("pedidos").select("id,creado,origen").in("id", ids).eq("alumna_id", x.alumna_id).eq("estado", "pendiente");
        // deno-lint-ignore no-explicit-any
        grupo = (gs || []).map((g: any) => g.id);
        if (grupo.length) {
          const { data: c0 } = await admin.from("pedidos").select("creado").eq("id", x.id).single();
          asunto = `Feedback · lo que me mandaste el ${ddmm(String(c0?.creado || new Date().toISOString()).slice(0, 10))}`;
          // deno-lint-ignore no-explicit-any
          const m = (gs || []).find((g: any) => String(g.origen || "").startsWith("mail:"));
          if (!responder && m) responder = String(m.origen).slice(5);
        }
      }
    } else if (body.weekly_id) {
      const { data: x } = await admin.from("weekly").select("id,alumna_id,semana").eq("id", body.weekly_id).single();
      if (!x) return json({ error: "No encontré el weekly." }, 404);
      const { data: a } = await admin.from("perfiles").select("email").eq("id", x.alumna_id).single();
      email = a?.email || ""; tabla = "weekly"; ref = x.id;
      asunto = `Re: Your weekly report · semana del ${ddmm(String(x.semana))} 📝`;
    } else if (body.imp?.email && body.imp?.semana) {
      email = String(body.imp.email); asunto = `Re: Your weekly report · semana del ${ddmm(String(body.imp.semana))} 📝`;
    } else if (body.imp_pedido?.email) {
      email = String(body.imp_pedido.email);
      asunto = `Feedback · ${limpiar(body.imp_pedido.titulo) || "tu práctica"}`;
      if (String(body.imp_pedido.origen || "").startsWith("mail:")) responder = String(body.imp_pedido.origen).slice(5);
    } else return json({ error: "Falta qué estás respondiendo." }, 400);
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error: "Esa alumna no tiene un mail válido cargado." }, 400);

    // Lo que armó la IA y Flor no edita en la Bandeja (el error de cada frase, Color Method, frase clave, segundo intento): sale del borrador guardado.
    let extra: any = {};
    if (tabla && ref) { const { data: b0 } = await admin.from("borradores").select("datos").eq("tabla", tabla).eq("ref", ref).maybeSingle(); extra = b0?.datos || {}; }
    // deno-lint-ignore no-explicit-any
    for (const c of corr as any[]) { if (!c.error) { const o = (extra.correcciones || []).find((x: any) => String(x.mal).trim() === String(c.mal).trim()); if (o?.error) c.error = o.error; } }
    const color = tabla === "pedidos" ? (extra.color || []) : [];
    const clave = tabla === "pedidos" ? (extra.clave || []) : [];
    const clases = tabla === "pedidos" ? (extra.clases || []) : [];
    const segundo = tabla === "pedidos" ? (extra.tareas || []) : [];

    // El cuerpo, con el formato de Flor (22/11): su respuesta, después Narrative Flow, Color Method y el segundo intento, y su cierre.
    const ps = respuesta.split(/\n{2,}/);
    const cierre = ps.length > 1 && ps[ps.length - 1].length <= 160 ? ps.pop()! : "";
    // deno-lint-ignore no-explicit-any
    const lineas: string[] = [];
    if (corr.length) {
      lineas.push("NARRATIVE FLOW · Find the mistake first:\n" + corr.map((c: any, i: number) => `${i + 1}. "${String(c.mal).trim()}"`).join("\n"));
      lineas.push("NOW CHECK:\n" + corr.map((c: any, i: number) => `${i + 1}. ${c.error ? String(c.error).trim() + " → " : ""}${String(c.bien).trim()}.${c.por_que ? " " + String(c.por_que).trim() : ""}`.replace(/\.\./g, ".")).join("\n"));
      // deno-lint-ignore no-explicit-any
      if (clases.length) lineas.push(clases.map((c: any) => `→ ${c.filas}: ${c.texto}`).join("\n"));
    }
    // deno-lint-ignore no-explicit-any
    if (color.length) lineas.push("COLOR METHOD · Level up:\n" + color.map((c: any) => `"${c.mal}" → ${c.bien} (${c.cat})`).join("\n"));
    // deno-lint-ignore no-explicit-any
    if (clave.length) lineas.push("YOUR KEY SENTENCE:\n" + clave.map((c: any) => `"${c.dijo}" → "${c.mejor}". ${c.por_que}`).join("\n"));
    // deno-lint-ignore no-explicit-any
    if (segundo.length) lineas.push("YOUR SECOND TRY:\n" + segundo.map((t: any, i: number) => `${i + 1}. ${t.texto}`).join("\n"));
    const texto = [...ps, ...lineas, cierre].filter(Boolean).join("\n\n").replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g, "$1: $2");
    const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
    // Links que se tocan (Flor, 13/11): [nombre](url) y las URL sueltas se convierten en <a>.
    const nombreLink = (u: string) => /academy\./.test(u) ? "Abrir la clase" : /docs\.google\.com\/document/.test(u) ? "Abrir el documento" : /drive\.google/.test(u) ? "Abrir en Drive" : /app\.breakingbarriers\.site/.test(u) ? "Abrir en tu app" : "Abrir el link";
    const a = (u: string, t: string) => `<a href="${u}" style="color:#82552E;font-weight:bold">${t}</a>`;
    const links = (h: string) => h
      .replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g, (_m, t, u) => a(u, t))
      .replace(/(^|[\s(:])(https:\/\/[^\s<)\]]+[^\s<).,;:!?\]])/g, (_m, pre, u) => pre + a(u, nombreLink(u)));
    const p = (t: string) => `<p>${links(esc(t)).replace(/\n/g, "<br>")}</p>`;
    // Tablas con el branding de las hojas de clase de Flor (marrón, terracota, crema; errores en rojo, correcciones en verde).
    const BR = "#82552E", TE = "#C68C6C", CR = "#FFF8E7", OL = "#6B6B4C", RO = "#C0392B", VE = "#1E8449";
    const td = `style="border:1px solid ${TE};padding:6px 8px;vertical-align:top;font-size:14px;color:#2C1F0E"`;
    const th = `style="border:1px solid ${TE};padding:6px 8px;vertical-align:top;font-size:14px;background:${CR};color:${BR};font-weight:bold;text-align:left"`;
    const tabla2 = (cab: string[], filas: string[][]) => `<table style="border-collapse:collapse;width:100%;margin:6px 0 12px 0"><tr>${cab.map((c) => `<th ${th}>${c}</th>`).join("")}</tr>${filas.map((f) => `<tr>${f.map((c) => `<td ${td}>${c}</td>`).join("")}</tr>`).join("")}</table>`;
    const tit = (t: string, s = "") => `<p style="font-size:18px;font-weight:bold;color:${BR};margin:22px 0 6px 0">${t}${s ? ` <span style="font-size:13px;color:${TE}">${s}</span>` : ""}</p>`;
    const sub = (t: string) => `<p style="font-size:15px;font-weight:bold;color:${OL};margin:12px 0 4px 0">${t}</p>`;
    const rojo = (t: string) => `<b style="color:${RO}">${esc(t)}</b>`, verde = (t: string) => `<b style="color:${VE}">${esc(t)}</b>`;
    const partes: string[] = [];
    if (corr.length) {
      partes.push(tit("Narrative Flow", "find the mistake first"));
      // deno-lint-ignore no-explicit-any
      partes.push(tabla2(["What you said", "The mistake", "Correction", "Gap or Fossilized?"], corr.map((c: any) => [`"${esc(String(c.mal).trim())}"`, "", "", ""])));
      partes.push(sub("Now check"));
      // deno-lint-ignore no-explicit-any
      partes.push(tabla2(["What you said", "The mistake", "Correction", "Why"], corr.map((c: any) => [`"${esc(String(c.mal).trim())}"`, c.error ? rojo(String(c.error)) : "", verde(String(c.bien).trim()), links(esc(String(c.por_que || "").trim()))])));
      partes.push(`<p style="font-size:14px"><b>Rule to remember:</b> <b>Gap</b> = you didn't know the rule → watch the class. <b>Fossilized</b> = you know it, but it slips out → it goes away with practice.</p>`);
      // deno-lint-ignore no-explicit-any
      if (clases.length) partes.push(`<p style="font-size:14px">${clases.map((c: any) => `<b style="color:${BR}">→ ${esc(String(c.filas))}</b>: ${links(esc(String(c.texto)))}`).join("<br>")}</p>`);
    }
    if (color.length) {
      partes.push(tit("Color Method", "level up"));
      // deno-lint-ignore no-explicit-any
      partes.push(tabla2(["What you said", "A more professional way", "Category", "LA USO / LA ENTIENDO / LA DESCUBRO"], color.map((c: any) => [`"${esc(c.mal)}"`, verde(c.bien), esc(c.cat || ""), ""])));
    }
    if (clave.length) {
      partes.push(sub("Your key sentence"));
      // deno-lint-ignore no-explicit-any
      partes.push(tabla2(["What you said", "Try it like this", "Why"], clave.map((c: any) => [`"${esc(c.dijo)}"`, verde(`"${c.mejor}"`), links(esc(c.por_que || ""))])));
    }
    if (segundo.length) {
      partes.push(tit("Your second try"));
      // deno-lint-ignore no-explicit-any
      partes.push(`<ol style="font-size:15px;padding-left:22px">${segundo.map((t: any) => `<li style="margin-bottom:4px">${links(esc(String(t.texto)))}</li>`).join("")}</ol>`);
    }
    const html = `<div style="font-family:'Open Sans',Arial,sans-serif;font-size:15px;color:#2C1F0E;line-height:1.55;max-width:680px">\n${ps.map(p).join("\n")}\n${partes.join("\n")}\n${cierre ? p(cierre) : ""}\n</div>`;
    const enviar = body.enviar === true;

    try {
      // Emojis (Flor, 24/11: «les llegan rotos a mis alumnas»): en el HTML cada emoji viaja como entidad (&#128153;),
      // que se ve bien aunque el Apps Script tenga que usar la vía vieja de Gmail (la que los rompe).
      const htmlSeguro = html.replace(/[\u{10000}-\u{10FFFF}]/gu, (c) => `&#${c.codePointAt(0)};`);
      const r = await fetch(url, { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ secreto, accion: "borrador", enviar, para: email, asunto, texto, html: htmlSeguro, responder }) });
      const out = await r.json().catch(() => ({}));
      if (!out.ok) return json({ error: `No se pudo ${enviar ? "enviar el mail" : "armar el borrador en Gmail"} (${String(out.error || r.status).slice(0, 120)}). Si todavía no publicaste la versión nueva del Apps Script, publícala y prueba de nuevo.` }, 502);
      // Si se pidió enviar y el Apps Script todavía es el viejo, solo armó el borrador: se avisa en vez de marcarlo respondido.
      if (enviar && !out.enviado) return json({ ok: true, link: out.link || "", asunto, reemplazado: !!out.reemplazado, aviso: "Lo dejé como borrador en tu Gmail: para enviar directo desde la app falta publicar la versión nueva de tu Apps Script." });
      const ahora = new Date().toISOString();
      if (enviar) {
        // Enviado (Flor, 22/11: "saltarme un paso"): queda respondido en la app al instante, con sus tareas del segundo intento.
        const asuntoFinal = String(out.asunto || asunto).replace(/^(re|rv|fwd?):\s*/i, "").trim();
        if (tabla === "pedidos") {
          await admin.from("pedidos").update({ estado: "respondido", respuesta, correcciones: corr, respondido_en: ahora, mail_borrador: ahora, mail_asunto: asuntoFinal }).eq("id", ref);
          if (grupo.length) await admin.from("pedidos").update({ estado: "respondido", respuesta, correcciones: [], respondido_en: ahora, mail_borrador: ahora, mail_asunto: asuntoFinal }).in("id", grupo);
          const { data: pe } = await admin.from("pedidos").select("alumna_id").eq("id", ref).single();
          const dd = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
          // deno-lint-ignore no-explicit-any
          for (const [i, t] of (segundo as any[]).entries()) await admin.from("tareas").insert({ alumna_id: pe?.alumna_id, texto: String(t.texto), donde: `Feedback del ${ddmm(dd)}`, hecha: false, orden: i + 1 });
        }
        if (tabla === "weekly") await admin.from("weekly").update({ respuesta_flor: respuesta, respondido_en: ahora, mail_borrador: ahora }).eq("id", ref);
        return json({ ok: true, enviado: true, asunto: asuntoFinal });
      }
      if (tabla === "pedidos") await admin.from("pedidos").update({ mail_borrador: ahora, mail_asunto: String(out.asunto || asunto).replace(/^(re|rv|fwd?):\s*/i, "").trim() }).in("id", [ref, ...grupo]);
      if (tabla === "weekly") await admin.from("weekly").update({ mail_borrador: ahora }).eq("id", ref);
      if (tabla) {
        const { data: b } = await admin.from("borradores").select("datos").eq("tabla", tabla).eq("ref", ref).maybeSingle();
        await admin.from("borradores").upsert({ tabla, ref, datos: { ...(b?.datos || {}), respuesta, correcciones: corr }, creado: ahora });
        for (const h of grupo) await admin.from("borradores").upsert({ tabla, ref: h, datos: { ...(b?.datos || {}), respuesta, correcciones: corr, unificado_con: ref, grupo: [ref, ...grupo] }, creado: ahora });
      }
      return json({ ok: true, link: out.link || "", asunto, reemplazado: !!out.reemplazado });
    } catch (e) { console.error(e); return json({ error: "No pude conectar con tu Gmail. Prueba de nuevo en un rato." }, 502); }
  }

  // ---------- escuchar: la alumna sube un audio para que Flor AI le dé feedback ya ----------
  if (body.modo === "escuchar") {
    const path = String(body.path || "");
    if (!path || (path.split("/")[0] !== uid && !(await esAdmin(db, uid)))) return json({ error: "Archivo no válido." }, 403);
    const { data: f } = await admin.storage.from("atwork").createSignedUrl(path, 900);
    if (!f?.signedUrl) return json({ error: "No encontré el audio." }, 404);
    try { return json({ transcripcion: await transcribir(f.signedUrl) }); }
    catch (e) {
      const sin = String((e as Error).message) === "SIN_TRANSCRIPCION";
      if (!sin) console.error(e);
      return json({ error: sin ? "Flor AI todavía no puede escuchar audios. Mándaselo a Flor con «Enviar a Flor»." : "No pude escuchar tu audio esta vez. Prueba de nuevo en un rato o mándaselo a Flor." }, sin ? 503 : 500);
    }
  }

  // ---------- chat con Flor AI ----------
  const mensaje = String(body.mensaje || "").trim();
  if (!mensaje || !body.chat_id) return json({ error: "Falta el mensaje." }, 400);
  if (mensaje.length > 40000) return json({ error: "El mensaje es muy largo. Pégalo en partes." }, 400);

  const { data: chat } = await db.from("chats").select("*").eq("id", body.chat_id).single();
  if (!chat) return json({ error: "No encontré esta conversación." }, 404);

  // Límite diario por alumna, para cuidar tu gasto.
  const desde = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const { data: misChats } = await db.from("chats").select("id").eq("alumna_id", uid);
  const ids = (misChats || []).map((c: { id: number }) => c.id);
  const { count } = await db.from("mensajes").select("id", { count: "exact", head: true })
    .in("chat_id", ids.length ? ids : [0]).eq("rol", "user").gte("creado", desde);
  if (!(await esAdmin(db, uid)) && (count || 0) >= LIMITE) return json({ error: "Llegaste al límite de mensajes de hoy. Mañana seguimos. Si es urgente, mándaselo a Flor desde Pedir feedback." }, 429);

  const { data: hist } = await db.from("mensajes").select("rol,contenido").eq("chat_id", chat.id).order("id", { ascending: false }).limit(40);
  const previos = (hist || []).reverse();
  await db.from("mensajes").insert({ chat_id: chat.id, rol: "user", contenido: mensaje });
  if (!previos.length) await db.from("chats").update({ titulo: mensaje.slice(0, 60) }).eq("id", chat.id);

  const [flor, prog, ctx] = await Promise.all([prompt("flor-ai.md"), programaVigente(admin), contexto(db, admin, uid)]);
  const messages = [...previos.map((m: { rol: string; contenido: string }) => ({ role: m.rol, content: m.contenido })), { role: "user", content: mensaje }];
  const params = {
    model: MODEL,
    max_tokens: 16000,
    output_config: { effort: EFFORT },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: [
      { type: "text", text: flor + "\n\n" + prog + "\n\n" + METODO_CHAT, cache_control: { type: "ephemeral" } },
      { type: "text", text: `${ctx}\n\nEs un chat en vivo dentro de su app: empieza tu respuesta visible enseguida.` },
    ],
    messages,
  };

  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(ctrl) {
      let completo = "";
      try {
        // deno-lint-ignore no-explicit-any
        const s = ia().beta.messages.stream(params as any);
        for await (const ev of s) {
          if (ev.type === "content_block_delta" && ev.delta.type === "text_delta") {
            completo += ev.delta.text;
            ctrl.enqueue(enc.encode(ev.delta.text));
          }
        }
        const final = await s.finalMessage();
        if (final.stop_reason === "refusal" && !completo) {
          completo = "No puedo ayudarte con esto. Si es algo del programa, escríbele a Flor.";
          ctrl.enqueue(enc.encode(completo));
        }
      } catch (e) {
        console.error(e);
        const aviso = String((e as Error).message) === "FALTA_CLAVE"
          ? "Flor AI todavía no está encendida. Mientras tanto, mándale tu consulta a Flor desde Pedir feedback."
          : "\n\n_Se cortó la conexión con Flor AI. Intenta de nuevo en un momento._";
        completo += aviso;
        ctrl.enqueue(enc.encode(aviso));
      }
      if (completo.trim()) await db.from("mensajes").insert({ chat_id: chat.id, rol: "assistant", contenido: completo });
      ctrl.close();
    },
  });
  return new Response(stream, { headers: { ...CORS, "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-cache" } });
});
