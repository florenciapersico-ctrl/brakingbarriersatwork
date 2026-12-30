// AT WORK · «Mi programa»: las clases grabadas de Flor dentro de la app, con su playbook y cómo llevarlas al trabajo (Flor, 30/12).
// #programa = la lista · #clase/7.1 = una clase (el id es el de Mi camino).
// Los links de los videos NO están acá: viven en la tabla clases_video y solo los lee una alumna activa con sesión.
// Cualquier link a la academia de una clase que ya está en la app se abre acá adentro. Si no está, sigue yendo a la academia.
// Para sumar una clase: fila en clases_video (id de camino.js + id del archivo de Drive) y su línea en APLICA.
(function () {
  const P = window.PROGRAMA; if (!P || !P.camino) return;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const BASE = 'https://mcjjzpuvvorugqpjyxza.supabase.co/rest/v1/clases_video?select=id,drive_id', LLAVE = 'sb_publishable_I6ulHDbrqfG0maZOEil_Yw_zUZYVy7n';

  // id: [de qué trata, en una línea; qué hacer esta semana con eso en su trabajo; con qué coach]
  const APLICA = {
    '2.1': ['El método con el que vas a trabajar todo el programa: producir, detectar, corregir y aplicar.', 'Después de tu próxima reunión en inglés, hazte tres preguntas: ¿sabía qué quería decir?, ¿me salió en inglés?, ¿me animé a decirlo? Anota cuál fue. Con eso ya sabes qué practicar.'],
    '3.1': ['Armas la base con la que tus coaches van a practicar contigo: tu rol, con quién hablas y en qué situaciones.', 'Completa tu contexto con las 3 situaciones en inglés que más se repiten en tu semana. No las difíciles: las que se repiten.'],
    '3.2': ['Cómo funciona tu sistema de práctica, en cuatro etapas simples.', 'Elige una sola situación real de esta semana y pásala por las cuatro etapas. Una, completa, vale más que cinco a medias.'],
    '3.3': ['Practicas una conversación real antes de que suceda.', 'Mira tu calendario, elige la próxima reunión en inglés y ensáyala 10 minutos el día anterior. Pídele al coach que te interrumpa.', 'Role Play'],
    '4.1': ['Entiendes de dónde vienen tus errores y los corriges tú.', 'Toma un mail que ya enviaste esta semana y pásalo por el coach. Quédate solo con los 2 errores que más se repiten.', 'Narrative Flow'],
    '4.2': ['Pasas las palabras que ya entiendes a las que de verdad usas cuando hablas.', 'Elige 3 expresiones, no 20, y úsalas en tus mensajes de esta semana. La que te salió natural ya es tuya.', 'Color Method'],
    '5.1': ['De qué se trata el módulo: comunicarte aunque no tengas todo preparado.', 'Piensa en la última vez que te trabaste. ¿Te faltó una palabra, perdiste el hilo o te frenó un error? Eso te dice qué clase del módulo mirar con más atención.'],
    '5.2': ['Una estructura simple para decir tus ideas sin perderte en una frase eterna.', 'En tu próximo update, di primero lo principal, en una sola frase. Después el porqué y, al final, qué sigue.', 'Role Play'],
    '5.3': ['Qué hacer cuando no te sale una palabra, sin quedarte en blanco.', 'Elige 5 palabras de tu trabajo que siempre se te escapan y prepárate cómo explicarías cada una con palabras fáciles.', 'Role Play'],
    '6.1': ['Ordenas tu mensaje antes de hablar: qué quieres decir y para qué.', 'Antes de tu próxima reunión, escribe tu mapa en 4 líneas: mensaje principal, puntos clave, qué necesitas y próximo paso. Llévalo como mapa, no como guion.', 'Role Play'],
    '6.2': ['Cómo participar, interrumpir, pedir que te aclaren algo y recuperar tu turno.', 'Elige dos frases de la clase, una para pedir que te repitan y otra para tomar la palabra. Usa al menos una en tu próxima reunión.', 'Role Play'],
    '7.1': ['Cómo decir números, porcentajes y cambios sin trabarte.', 'Toma un reporte real tuyo y di 3 cifras en voz alta: cuánto es, cuánto cambió y qué significa. Grábate y escúchate.', 'Role Play'],
    '7.2': ['Preparas tu presentación mientras miras la clase: audiencia, mensaje, apertura y slides.', 'Trabaja con una presentación que tengas de verdad. Si solo haces una cosa, que sea esta: escribe tu apertura y dila en voz alta 3 veces.', 'Role Play'],
    '7.3': ['Guías a tu audiencia, manejas interrupciones y respondes preguntas.', 'Escribe las 3 preguntas que más miedo te da que te hagan y practica cómo responderías cada una. Una respuesta puede ser: «Let me check and get back to you».', 'Role Play'],
    '8.2': ['Cómo mantener viva una conversación: reaccionas, agregas algo tuyo y vuelves a preguntar.', 'Llega 2 minutos antes a tu próxima llamada y haz una pregunta que no sea de trabajo. Cuando te respondan, reacciona, agrega algo tuyo y pregunta otra vez.', 'Role Play'],
    '9.1': ['Cómo sacarle provecho al módulo: trabajas solo lo que hoy te frena.', 'Anota los 2 o 3 errores que ya sabes que cometes y empieza por la clase que trabaja el primero.'],
    '9.2': ['Los tiempos verbales como un solo sistema: cómo se construye cada uno.', 'Escribe 3 frases sobre tu trabajo: algo que haces siempre, algo que estás haciendo hoy y algo que ya terminaste.', 'Narrative Flow'],
    '9.5': ['Los verbos irregulares agrupados por cómo suenan, para que los recuerdes.', 'Marca los 10 que usas en tu trabajo y di una frase real con cada uno, en pasado. Los demás pueden esperar.'],
    '9.6': ['Cuándo usar cada tiempo verbal, visto en una línea de tiempo.', 'Cuenta en un minuto un proyecto tuyo: cómo empezó, en qué está hoy y qué ya lograste. Grábate y fíjate si cambiaste de tiempo donde tocaba.', 'Narrative Flow'],
    '9.3': ['Cómo hablar del futuro según lo que quieres decir: un plan, una decisión, una fecha o una predicción.', 'Mira tu semana y di 4 frases: una reunión ya agendada, un plan, algo que decides ahora y una fecha límite.', 'Narrative Flow'],
    '10.1': ['Qué va después de cada verbo: to, -ing o una preposición.', 'Busca en tus mails de la semana 3 verbos seguidos de otro verbo y revisa si los usaste bien.', 'Narrative Flow'],
    '10.2': ['Las frases que armas en español con palabras en inglés, y cómo se dicen de verdad.', 'Arma tu lista con tus 3 calcos, no los de una lista ajena, y pégala donde escribes tus mails.', 'Narrative Flow'],
    '11.1': ['Los errores chiquitos con la -s, los incontables y los artículos.', 'Relee tu último mail buscando una sola cosa: la -s de he, she e it. La semana que viene, los artículos.', 'Narrative Flow'],
    '11.2': ['Cómo unir dos ideas en una sola frase con who, which y that.', 'Presenta en una frase a alguien de tu equipo y un proyecto tuyo: «She is the person who…», «It\'s a project that…».', 'Color Method'],
    '11.3': ['Cómo sonar tan firme o tan suave como quieres: might, should, must, have to.', 'Antes de pedir algo por mensaje, decide si es una posibilidad, una recomendación o una obligación. Después elige el verbo.', 'Role Play'],
    '12.1': ['Preguntas directas e indirectas, y cuándo conviene cada una.', 'Prepara 2 preguntas para tu próxima reunión. Dilas primero directas y después suaves: «Could you tell me…?».', 'Role Play'],
    '12.2': ['Condicionales para explicar procesos, riesgos, propuestas y aprendizajes.', 'Piensa en un riesgo real de tu proyecto y dilo así: «If this happens, we\'ll…». Úsalo en tu próximo update.', 'Role Play'],
    '12.3': ['Cómo contar lo que otra persona dijo, sin mezclar say y tell.', 'Después de tu próxima reunión, cuéntale a una colega en 3 frases qué dijo cada persona.', 'Role Play'],
    '12.5': ['Cómo hablar de procesos y problemas sin señalar a nadie.', 'Escribe el estado de un proceso tuyo en 3 frases sin decir quién lo hizo: «The report was sent…».', 'Narrative Flow']
  };

  // Clases publicadas, en el orden de Mi camino. El Módulo 4 vive en Pronunciación.
  const T = {}, ORDEN = [], POR_LINK = {};
  const clave = (u) => { const m = /(?:posts|lessons)\/([0-9a-f-]{36})/.exec(u || ''); return m ? m[1] : ''; };
  P.camino.forEach((m) => m.semanas.forEach((s) => s.tareas.forEach((t) => {
    if (!/clase/.test(t.tipo) || t.pronto || !(t.link || t.onb)) return;
    T[t.id] = { t, m }; ORDEN.push(t.id);
    (t.onb ? ['LAB', '1:1'].map((f) => P.onbLinks[f][t.onb]) : [t.link]).forEach((u) => { if (clave(u)) POR_LINK[clave(u)] = t.id; });
  })));
  const nombre = (t) => t.texto.replace(/^Ver la clase «(.+)»$/, '$1').replace(/^M\d(\.\d+)? · /, '').replace(/ \+ .*/, '');
  const academia = (t) => t.link || (P.onbLinks['1:1'] || {})[t.onb] || '';

  // ---------- Videos ----------
  let videos = null, pidiendo = null;
  const sesion = () => { try { const x = JSON.parse(localStorage.getItem('sb-mcjjzpuvvorugqpjyxza-auth-token')); return x && x.access_token; } catch (e) { return ''; } };
  function traer() {
    if (videos) return Promise.resolve(videos);
    const tok = sesion(); if (!tok) return Promise.resolve({});
    return pidiendo || (pidiendo = fetch(BASE, { headers: { apikey: LLAVE, Authorization: 'Bearer ' + tok } })
      .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then((l) => { pidiendo = null; const o = {}; l.forEach((x) => (o[x.id] = x.drive_id)); if (l.length) videos = o; return o; })
      .catch(() => { pidiendo = null; return {}; }));
  }

  // ---------- Pantallas ----------
  const PRON = [['ipa', 'Clase 1 · Entender los sonidos y el IPA'], ['vocales', 'Clase 2 · Las vocales'], ['consonantes', 'Clase 3 · Las consonantes'], ['palabra', 'Clase 4 · La palabra: finales, letras mudas y acento'], ['frase', 'Clase 5 · La frase: qué palabras van fuertes'], ['semana', 'Tu práctica de cada semana · 10 minutos']];
  const fila = (href, tit, sub) => `<a class="pc-fila" href="${href}"><b>${esc(tit)}</b>${sub ? `<span class="small muted">${esc(sub)}</span>` : ''}</a>`;
  function lista() {
    const mods = P.modulos.map((mod) => {
      if (mod.n === 4) return [mod, PRON.map(([h, t]) => fila('#pronuncia/' + h, t)).join('')];
      const ids = ORDEN.filter((id) => { const x = /Módulo (\d)/.exec(T[id].t.donde); return (x ? +x[1] : 0) === mod.n; });
      return [mod, ids.map((id) => fila('#clase/' + id, nombre(T[id].t), (APLICA[id] || [])[0])).join('')];
    }).filter(([, h]) => h);
    return `<div class="pc-pag"><div class="head"><div><span class="eyebrow">Todas tus clases, en un solo lugar</span><h1>Mi programa</h1></div></div>
<p class="muted intro">Aquí encuentras cualquier clase cuando la necesites, con su material. No tienes que verlas todas de corrido: la que te toca ahora está en <a href="#camino">Mi camino</a>.</p>
${mods.map(([mod, h]) => `<section class="card"><span class="eyebrow">${mod.n ? 'Módulo ' + mod.n : 'Para empezar'}</span><h2>${esc(mod.n ? mod.nombre : 'Tu método')}</h2>${mod.n ? `<p class="muted small">${esc(mod.logro)}</p>` : ''}<div class="pc-lista">${h}</div></section>`).join('')}</div>`;
  }
  function clase(id) {
    const { t } = T[id], [de, aplica, coach] = APLICA[id] || [], i = ORDEN.indexOf(id), sig = ORDEN[i + 1];
    const mod = /Módulo \d/.exec(t.donde), que = t.wsNombre || (/playbook/.test(t.tipo) || t.sube === 'playbook' ? 'tu playbook' : 'tu worksheet');
    return `<div class="pc-pag" data-clase="${esc(id)}"><div class="head"><div><p><a class="linkbtn small" href="#programa">← Mi programa</a></p><span class="eyebrow">${esc(mod ? mod[0] : 'Tu método')}</span><h1>${esc(nombre(t))}</h1></div></div>
${de ? `<p class="muted intro">${esc(de)}</p>` : ''}
<section class="card"><div class="pc-video" id="pc-video"><p class="muted">Cargando tu clase…</p></div></section>
${t.ws ? `<section class="card"><span class="eyebrow">Tu material</span><p>Tenlo abierto mientras miras la clase y ve completándolo con tu caso.</p><div class="row"><a class="btn" href="${esc(t.ws)}" target="_blank" rel="noopener">⬇ Abrir ${esc(que)}</a>${t.sube === 'no' ? '' : '<a class="btn ghost" href="#feedback">Mandárselo a Flor</a>'}</div></section>` : ''}
${aplica ? `<section class="card feature"><span class="eyebrow">Llévalo a tu trabajo esta semana</span><p>${esc(aplica)}</p></section>` : ''}
${coach ? practica(id, coach) : ''}
${(t.cb || []).length ? `<section class="card"><details><summary>Si necesitas repasar la teoría</summary><ul class="dates">${t.cb.map((x) => `<li><a href="${esc(x.u)}" target="_blank" rel="noopener">${esc(x.t)}</a></li>`).join('')}</ul></details></section>` : ''}
<section class="card"><p>¿Ya la viste? Márcala en Mi camino, así sabes siempre cuál sigue.</p><div class="row"><a class="btn" href="#camino">Ir a Mi camino</a>${sig ? `<a class="btn ghost" href="#clase/${sig}">Siguiente: ${esc(nombre(T[sig].t))}</a>` : ''}</div></section></div>`;
  }
  // ---------- Practícalo con tu situación real: escribe su caso y la app le arma el mensaje para el coach ----------
  const LS = 'atw-casos-v1';
  const casos = () => { try { return JSON.parse(localStorage.getItem(LS)) || {}; } catch (e) { return {}; } };
  const PIDE = {
    'Role Play': ['¿Qué situación tienes esta semana? ¿Con quién hablas y qué quieres lograr?', 'Ej.: el jueves le cuento a mi jefa por qué se atrasó un proyecto y necesito que apruebe una semana más.', 'Haz de la otra persona. Empieza la escena, hazme una pregunta por vez e interrúmpeme alguna vez, como en una reunión de verdad. No me corrijas durante la escena. Al final dime qué me salió bien y una sola cosa para mejorar, y hagamos un segundo intento.'],
    'Narrative Flow': ['Pega aquí algo que hayas escrito o dicho en inglés esta semana.', 'Ej.: un mail, un mensaje, o cómo contarías un avance de tu proyecto.', 'Muéstrame dónde están mis errores, sobre todo los que tienen que ver con esta clase, para que los corrija yo. Después dime cuáles son los 2 que más me conviene entrenar.'],
    'Color Method': ['Pega aquí algo que vayas a decir o escribir en inglés esta semana.', 'Ej.: la apertura de tu presentación o un mail para un cliente.', 'Ayúdame a que suene más profesional sin dejar de sonar a mí. Quiero quedarme con 3 expresiones que pueda usar esta misma semana.']
  };
  function practica(id, coach) {
    const [preg, ej] = PIDE[coach];
    return `<section class="card"><span class="eyebrow">Practícalo con tu situación real</span><p><label for="pc-caso"><b>${esc(preg)}</b></label></p>
<textarea id="pc-caso" rows="4" placeholder="${esc(ej)}">${esc(casos()[id] || '')}</textarea>
<p class="small muted">Si es confidencial, cambia nombres y cifras. Lo que escribes queda en tu dispositivo.</p>
<div class="row"><button type="button" class="btn" id="pc-copiar" data-id="${esc(id)}">Copiar para mi coach ${esc(coach)}</button></div>
<p class="small" id="pc-ok" role="status"></p>
<p class="small muted">Abre tu Claude, pégalo en un chat nuevo y practica 10 minutos. ¿Todavía no instalaste tus coaches? <a href="#coaches">Hazlo aquí</a>.</p></section>`;
  }
  document.addEventListener('input', (e) => {
    if (e.target.id !== 'pc-caso') return;
    const c = casos(); c[ruta()[1]] = e.target.value; try { localStorage.setItem(LS, JSON.stringify(c)); } catch (x) {}
  });
  document.addEventListener('click', async (e) => {
    const b = e.target.closest && e.target.closest('#pc-copiar'); if (!b) return;
    const id = b.dataset.id, [de, , coach] = APLICA[id], caja = document.getElementById('pc-caso'), ok = document.getElementById('pc-ok'), caso = caja.value.trim();
    if (!caso) { ok.textContent = 'Primero escribe tu situación, aunque sea en una línea. En español está bien.'; caja.focus(); return; }
    const txt = `${coach}\n\nAcabo de ver la clase «${nombre(T[id].t)}» de AT WORK. ${de}\n\n${coach === 'Role Play' ? 'Mi situación real' : 'Mi texto'}:\n${caso}\n\n${PIDE[coach][2]}`;
    try { await navigator.clipboard.writeText(txt); ok.innerHTML = '✓ <b>Copiado.</b> Pégalo en un chat nuevo de tu Claude. Después cuéntale a Flor en tu weekly cómo te fue.'; }
    catch (x) { ok.innerHTML = 'Copia este mensaje y pégalo en tu Claude:'; const t = document.createElement('textarea'); t.rows = 8; t.readOnly = true; t.value = txt; ok.after(t); t.select(); }
  });

  function montarVideo(id) {
    traer().then((v) => {
      const z = document.getElementById('pc-video'); if (!z || ruta()[1] !== id) return;
      const a = academia(T[id].t);
      z.innerHTML = v[id] ? `<iframe src="https://drive.google.com/file/d/${esc(v[id])}/preview" title="${esc(nombre(T[id].t))}" sandbox="allow-scripts allow-same-origin allow-presentation" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen></iframe>${a ? `<p class="small muted">¿No se ve el video? <a href="${esc(a)}" target="_blank" rel="noopener" data-afuera="1">Ábrelo en la academia</a>.</p>` : ''}`
        : `<p>Esta clase la ves en la academia.</p><div class="row">${a ? `<a class="btn" href="${esc(a)}" target="_blank" rel="noopener" data-afuera="1">Ver la clase</a>` : ''}</div>`;
    });
  }

  // ---------- Rutas: la app dibuja lo suyo y acá se reemplaza solo en estas dos direcciones ----------
  const ruta = () => location.hash.replace(/^#/, '').split('/');
  const mia = () => { const [a, b] = ruta(); return a === 'programa' || (a === 'clase' && !!T[b]); };
  let hash = '';
  function pintar() {
    const v = document.querySelector('.view'); if (!v || !mia()) return;
    const [a, b] = ruta();
    if (!v.querySelector('.pc-pag') || hash !== location.hash) {
      hash = location.hash; v.innerHTML = a === 'programa' ? lista() : clase(b);
      if (a === 'clase') montarVideo(b);
      window.scrollTo(0, 0);
    }
    const tit = document.getElementById('tbt'); if (tit && tit.textContent !== 'Mi programa') tit.textContent = 'Mi programa';
  }
  const ICONO = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 9.5v5l4.5-2.5z"/></svg>';
  function menu() {
    document.querySelectorAll('nav.main a[data-v="camino"], nav.tabbar a[data-v="camino"]').forEach((c) => {
      const nav = c.parentElement;
      if (!nav.querySelector('[data-pc]')) c.insertAdjacentHTML('afterend', `<a href="#programa" data-pc="1">${ICONO}<span>Mi programa</span></a>`);
      const l = nav.querySelector('[data-pc]');
      if (mia()) { nav.querySelectorAll('[aria-current]').forEach((x) => { if (x !== l) x.removeAttribute('aria-current'); }); if (!l.hasAttribute('aria-current')) l.setAttribute('aria-current', 'page'); }
      else if (l.hasAttribute('aria-current')) l.removeAttribute('aria-current');
    });
  }
  const todo = () => { menu(); pintar(); };
  window.addEventListener('hashchange', () => { if (!mia()) hash = ''; todo(); });
  const raiz = document.getElementById('root'); if (raiz) new MutationObserver(todo).observe(raiz, { childList: true, subtree: true });
  todo();

  // «Ver clase» en cualquier parte de la app (Mi semana, Mi camino, Flor AI): si la clase está acá, se abre acá.
  document.addEventListener('click', (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    const a = e.target.closest && e.target.closest('a[href*="academy.breakingbarriers.site"]'); if (!a || a.dataset.afuera) return;
    const id = POR_LINK[clave(a.getAttribute('href'))]; if (!id || !APLICA[id]) return;
    e.preventDefault(); e.stopPropagation(); location.hash = '#clase/' + id;
  }, true);

  window.ATW_CLASES = { ids: ORDEN, aplica: APLICA };
})();
