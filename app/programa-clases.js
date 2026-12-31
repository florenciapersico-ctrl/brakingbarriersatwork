// Pestaña «AT WORK» (antes «Mi programa»): el onboarding y las clases grabadas de Flor dentro de la app, con su playbook y cómo llevarlas al trabajo (Flor, 30/12).
// Un solo onboarding para todas: lo único que cambia según el formato (1:1 o Lab) es Start Here, cómo se ven con Flor y el acuerdo.
// #programa = la lista · #clase/7.1 = una clase (el id es el de Mi camino).
// Los links de los videos NO están acá: viven en la tabla clases_video y solo los lee una alumna activa con sesión.
// Cualquier link a la academia de una clase que ya está en la app se abre acá adentro. Nunca se manda a la academia a ver una clase.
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
  // ---------- Onboarding: uno solo. FMT = lo que cambia entre 1:1 y Lab ----------
  const ONB = [
    ['onb1', 'Start here!', 'Cómo funciona AT WORK, cómo es tu semana y qué pasa en tu primer encuentro con Flor.', 0],
    ['onb2', 'Cómo vamos a trabajar juntas y tu Acuerdo de Trabajo', 'Cuándo y cómo nos vemos, y el acuerdo que firmas antes de empezar.', 1],
    ['onb4', 'Tu Starting Point', 'La foto de tu inglés de hoy, para compararla dentro de cinco meses.', 4],
    ['onb5', 'Cómo sostener tu proceso', 'Cómo seguir adelante también en las semanas difíciles, y por qué anotar tus wins.', 5],
    ['onb6', 'Checklist final', 'La última revisión antes de empezar el Módulo 1.', 6]
  ];
  ONB.forEach(([id, texto, , n]) => {
    T[id] = { t: { id, texto, tipo: 'clase', donde: 'Onboarding', sube: 'no' }, onb: true };
    ['LAB', '1:1'].forEach((f) => { const k = clave(P.onboardingPorFormato[f].clases[n][1]); if (k) POR_LINK[k] = id; });
  });
  T['2.1'].t.ws = 'https://drive.google.com/file/d/1QxTTcGwsQK1KLaGF78JXmi2IJc6eAJ6D/view'; T['2.1'].t.wsNombre = 'tu método en una página'; T['2.1'].t.sube = 'no';
  T.onb4.t.ws = 'https://drive.google.com/file/d/1-tLloi_jW2giYUn4TVXF8tpmnQeKEvV8/view'; T.onb4.t.wsNombre = 'tu documento Starting Point'; T.onb4.t.sube = 'no';
  const PASOS = ['onb1', 'onb2', '2.1', 'onb4', 'onb5', 'onb6'];
  ORDEN.splice(0, ORDEN.length, ...PASOS, ...ORDEN.filter((x) => x !== '2.1'));
  const FMT = {
    '1:1': { nombre: 'Private', acuerdo: 'https://app.breakingbarriers.site/app/material/Acuerdo-de-Trabajo-AT-WORK-Private.pdf' },
    LAB: { nombre: 'Lab', acuerdo: 'https://app.breakingbarriers.site/app/material/Acuerdo-de-Trabajo-AT-WORK-Lab.pdf' }
  };
  // Qué tilde de Mi camino marca cada clase como hecha
  const HECHA = { onb1: '1.1', onb2: '1.2', onb4: '1.3', onb5: '1.1', onb6: '1.1' }, PRONHECHA = { ipa: 'm4ipa', vocales: 'm4voc', consonantes: 'm4con', palabra: 'm4pal', frase: 'm4fra' };

  // Link de Drive o Docs → descarga directa (Word o PDF), sin pasar por la vista previa
  const bajar = (u) => { let m = /drive\.google\.com\/file\/d\/([^/]+)/.exec(u); if (m) return 'https://drive.google.com/uc?export=download&id=' + m[1]; m = /docs\.google\.com\/document\/d\/([^/]+)/.exec(u); return m ? `https://docs.google.com/document/d/${m[1]}/export?format=docx` : u; };

  const nombre = (t) => t.texto.replace(/^Ver la clase «(.+)»$/, '$1').replace(/^M\d(\.\d+)? · /, '').replace(/ \+ .*/, '');

  // Clarity Bank: temas por clave, y cada lección vieja de la academia → su tema acá adentro
  const TEMAS = {}, CB_DE = {};
  (P.clarity || []).forEach(([, , l]) => l.forEach((x) => { TEMAS[x.k] = x; CB_DE[x.k] = x.k; (x.cb || []).forEach((c) => (CB_DE[c] = x.k)); }));
  const temaDeLink = (u) => CB_DE[(P.clarityClaves || {})[clave(u)]];
  const tema = (x) => `<details class="pc-repaso" data-k="${x.k}"><summary><b>${esc(x.t)}</b></summary><p>${esc(x.r)}</p><ul class="pc-ej">${x.e.map(([m, b]) => `<li><span class="pc-mal">✗ ${esc(m)}</span><span class="pc-bien">✓ ${esc(b)}</span></li>`).join('')}</ul><div class="pc-video"></div>${(x.w || []).length ? `<div class="row">${x.w.map(([n, l]) => `<a class="btn ghost sm" href="${esc(l)}" target="_blank" rel="noopener">${esc(n)}</a>`).join('')}</div>` : ''}${(x.en || []).length ? `<p class="small muted">Lo trabajas a fondo en ${x.en.filter((i) => T[i]).map((i) => `<a href="#clase/${i}">${esc(nombre(T[i].t))}</a>`).join(' · ')}</p>` : ''}</details>`;

  // ---------- Videos ----------
  let videos = null, pidiendo = null;
  // La sesión dura una hora y la app la renueva sola al abrir. Hay que esperar esa renovación: si no, el pedido falla (Flor, 30/12).
  const guardada = () => { try { return JSON.parse(localStorage.getItem('sb-mcjjzpuvvorugqpjyxza-auth-token')) || {}; } catch (e) { return {}; } };
  const pausa = (ms) => new Promise((k) => setTimeout(k, ms));
  async function sesion() {
    for (let i = 0; i < 40; i++) { const s = guardada(); if (!s.access_token) return null; if (!s.expires_at || s.expires_at * 1000 > Date.now() + 5000) return s; await pausa(250); }
    return guardada();
  }
  async function pedir(url) {
    for (let i = 0; i < 4; i++) {
      const s = await sesion(); if (!s) throw new Error('sin sesión');
      try { const q = await fetch(typeof url === 'function' ? url(s) : url, { headers: { apikey: LLAVE, Authorization: 'Bearer ' + s.access_token } }); if (q.ok) return await q.json(); } catch (e) {}
      await pausa(700 * (i + 1));
    }
    throw new Error('no respondió');
  }
  // Devuelve los videos, o null si no se pudieron pedir (no es lo mismo que no tener video)
  function traer() {
    if (videos) return Promise.resolve(videos);
    return pidiendo || (pidiendo = pedir(BASE)
      .then((l) => { pidiendo = null; if (!l.length) return null; videos = {}; l.forEach((x) => (videos[x.id] = x.drive_id)); return videos; })
      .catch(() => { pidiendo = null; return null; }));
  }

  // Su perfil: formato (1:1 o LAB) y qué ya tildó. Flor (admin) puede ver los dos onboardings.
  let yo = null, verComo = '';
  function perfil() {
    if (!guardada().user) return Promise.resolve(yo);
    return pedir((s) => BASE.replace(/clases_video.*/, 'perfiles?select=rol,formato,camino_hecho&id=eq.' + s.user.id)).then((l) => { if (l[0]) yo = l[0]; return yo; }).catch(() => yo);
  }
  // «Llévalo a tu trabajo» pensado para ella (tabla practica_clase). Flor ve la versión de todas.
  let propia = {}, deTodas = null;
  function traerPropia() {
    if (!guardada().access_token || !yo) return Promise.resolve(false);
    const adm = yo.rol === 'admin';
    return pedir(BASE.replace(/clases_video.*/, 'practica_clase?select=clase,texto' + (adm ? ',visible,perfiles(apodo)&order=clase' : '')))
      .then((l) => {
        if (adm) { deTodas = {}; l.forEach((x) => (deTodas[x.clase] = deTodas[x.clase] || []).push([(x.perfiles || {}).apodo || '', x.texto, x.visible])); }
        else { propia = {}; l.forEach((x) => (propia[x.clase] = x.texto)); }
        return true;
      }).catch(() => false);
  }
  const formato = () => verComo || (yo && (yo.formato === 'LAB' ? 'LAB' : '1:1')) || '';
  const hechas = () => (yo && yo.rol !== 'admin' && yo.camino_hecho) || [];
  const hecha = (id) => hechas().includes(HECHA[id] || id);
  const selector = () => (yo && yo.rol === 'admin' ? `<p class="small muted">Solo lo ves tú, Flor: ver el onboarding como ${['1:1', 'LAB'].map((f) => `<button type="button" class="linkbtn" data-vercomo="${f}">${formato() === f ? '<b>' + FMT[f].nombre + '</b>' : FMT[f].nombre}</button>`).join(' · ')}</p>` : '');
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-vercomo]'); if (b) { verComo = b.dataset.vercomo; dibujar(); } });

  // ---------- Pantallas ----------
  const PRON = [['ipa', 'Clase 1 · Entender los sonidos y el IPA'], ['vocales', 'Clase 2 · Las vocales'], ['consonantes', 'Clase 3 · Las consonantes'], ['palabra', 'Clase 4 · La palabra: finales, letras mudas y acento'], ['frase', 'Clase 5 · La frase: qué palabras van fuertes'], ['semana', 'Tu práctica de cada semana · 10 minutos']];
  const fila = (href, tit, sub, ok) => `<a class="pc-fila" href="${href}"><b>${ok ? '<span class="pc-ok" aria-label="Hecha">✓</span> ' : ''}${esc(tit)}</b>${sub ? `<span class="small muted">${esc(sub)}</span>` : ''}</a>`;
  const deQue = (id) => (APLICA[id] || (ONB.find((o) => o[0] === id) || []).slice(2))[0];
  const modDe = (id) => { const x = /Módulo (\d)/.exec(T[id].t.donde); return x ? +x[1] : 0; };
  function lista() {
    const h = hechas(), prox = h.length || (yo && yo.rol !== 'admin') ? ORDEN.find((id) => !hecha(id)) : '';
    const abierto = prox ? modDe(prox) : 0;
    const secs = P.modulos.map((mod) => {
      const n = mod.n;
      let filas, tot, ok;
      if (n === 4) { filas = PRON.map(([r, t]) => fila('#pronuncia/' + r, t, '', h.includes(PRONHECHA[r]))).join(''); tot = 5; ok = Object.values(PRONHECHA).filter((x) => h.includes(x)).length; }
      else { const ids = ORDEN.filter((id) => modDe(id) === n); filas = ids.map((id, i) => fila('#clase/' + id, (n ? '' : (i + 1) + '. ') + nombre(T[id].t), deQue(id), hecha(id))).join(''); tot = ids.length; ok = ids.filter(hecha).length; }
      const cab = `<span class="eyebrow">${n ? 'Módulo ' + n : 'Para empezar'}</span><h2>${esc(n ? mod.nombre : 'Tu onboarding')}</h2><span class="muted small">${esc(n ? mod.logro : 'Seis pasos cortos para que entiendas cómo funciona todo y dejes tu punto de partida grabado.')}</span>`;
      if (!filas) return `<section class="card">${cab}<p class="muted small">Muy pronto. Cuando esté lista la primera clase, aparece aquí.</p></section>`;
      return `<details class="card pc-mod"${n === abierto ? ' open' : ''}><summary>${cab}<span class="small pc-cuenta">${ok ? (ok >= tot ? '✓ Completo' : ok + ' de ' + tot + ' hechas') : tot + (n ? ' clases' : ' pasos')}</span></summary>${n ? '' : selector()}<div class="pc-lista">${filas}</div></details>`;
    });
    return `<div class="pc-pag"><div class="head"><div><span class="eyebrow">Todo tu recorrido, en un solo lugar</span><h1>AT WORK</h1></div></div>
<p class="muted intro">Aquí está el programa completo: tu onboarding y todas las clases, con su material y cómo llevarlas a tu trabajo. Cuando dudes de una regla puntual, usa el <a href="#clarity">Clarity Bank</a>. ¿No sabes qué te toca esta semana? Eso está en <a href="#camino">Mi camino</a>.</p>
${prox ? `<section class="card feature"><span class="eyebrow">Sigue por aquí</span><h2>${esc(nombre(T[prox].t))}</h2><p>${esc(deQue(prox) || '')}</p><div class="row"><a class="btn" href="#clase/${prox}">Abrir</a></div></section>` : ''}
${secs.join('')}</div>`;
  }

  // ---------- Los pasos del onboarding: qué hacer después de cada video ----------
  function pasoOnb(id) {
    const f = formato(), O = P.onboardingPorFormato[f];
    const li = (l) => `<ul class="dates">${l.map(([a, b]) => `<li><b>${esc(a)}</b> · ${esc(b)}</li>`).join('')}</ul>`;
    if (id === 'onb1') return `<section class="card"><span class="eyebrow">Antes de seguir</span><p>Ve los pasos en orden y aplica cada uno antes de pasar al siguiente. Entender cómo funciona todo lleva una o dos semanas, y es normal.</p><p class="small muted">Cuando el video dice «debajo de este video tienes el link», todos tus links están en <a href="#empieza">Ayuda</a>.</p></section>`;
    if (id === 'onb2') {
      const l = O.links.filter((x) => /^https/.test(x[2]) && !/WhatsApp|onboarding/i.test(x[0])), com = O.links.find((x) => /Comunidad/.test(x[0]));
      return `<section class="card"><span class="eyebrow">Así es tu semana</span>${li(O.semana)}${l.length ? `<div class="row">${l.filter((x, i) => l.findIndex((y) => y[2] === x[2]) === i).map((x) => `<a class="btn ghost" href="${esc(x[2])}" target="_blank" rel="noopener">${/meet\.google/.test(x[2]) ? 'Entrar a mi lab' : 'Agendar mi 1:1'}</a>`).join('')}</div>` : ''}</section>
<section class="card feature"><span class="eyebrow">Tu Acuerdo de Trabajo</span><p>Léelo con calma, fírmalo y mándaselo a Flor desde aquí. Si algo no te queda claro, pregúntale antes de firmarlo.</p><div class="row"><a class="btn" href="${esc(bajar(FMT[f].acuerdo))}" target="_blank" rel="noopener">⬇ Descargar mi acuerdo</a><a class="btn ghost" href="#feedback">Mandárselo a Flor</a></div></section>
${com ? `<section class="card"><span class="eyebrow">Tu comunidad</span><p>Únete y preséntate: tu nombre, de dónde eres, a qué te dedicas y una situación de tu trabajo en inglés que quieras mejorar.</p><div class="row"><a class="btn ghost" href="${esc(com[2])}" target="_blank" rel="noopener">Unirme a la comunidad</a></div></section>` : ''}`;
    }
    if (id === 'onb4') return `<section class="card feature"><span class="eyebrow">Ahora te toca a ti</span><ol class="pc-pasos"><li>Completa tu documento Starting Point.</li><li>Grábate 3 minutos en inglés contando una situación real de tu trabajo. Sin guion y sin repetirla: queremos tu inglés de hoy, no el mejor.</li><li>Mándale las dos cosas a Flor.</li></ol><div class="row"><a class="btn" href="#feedback">Mandárselo a Flor</a></div></section>`;
    if (id === 'onb5') return `<section class="card feature"><span class="eyebrow">Hazlo esta semana</span><p>Busca un win real, aunque sea chiquito. «Me hice el tiempo para mi onboarding» también cuenta. Escríbelo en la comunidad y en tu primer Weekly Report.</p></section><section class="card"><span class="eyebrow">Reserva tu tiempo</span><p>Abre tu calendario ahora y reserva 2 o 3 bloques de 30 minutos por semana para AT WORK. Si no están en el calendario, no pasan.</p></section>`;
    return `<section class="card feature"><span class="eyebrow">Último paso</span><p>Repasa tu lista y tilda lo que ya hiciste. Cada punto tiene su link, por si te falta algo.</p><div class="row"><a class="btn" href="#empieza">Abrir mi checklist</a></div></section><section class="card"><span class="eyebrow">${esc(O.arranque[0])}</span><p>${esc(O.arranque[1])}</p></section>`;
  }

  // ---------- Los tres coaches: su skill de Claude, cómo instalarla y cómo usarla, en la misma clase ----------
  const SKILL = {
    '3.3': ['Role Play', 'at-work-role-play', ' En el video me ves usarlo en ChatGPT, porque lo grabé antes. El método es el mismo, pero ahora practicas en Claude: no necesitas ChatGPT.', [
      'La primera vez, pégale tu <b>My Professional Context</b> (el de la primera clase del módulo). Así ya sabe quién eres, en qué trabajas y con quién hablas.',
      'Cuéntale tu situación. Por ejemplo: <i>«Mañana tengo mi weekly con mi manager. Tengo que explicarle que el proyecto está atrasado. Haz de mi manager.»</i>',
      'Responde como te salga, sin preparar la respuesta. Puedes escribir, dictar o hablar. Para hablar, usa la app de Claude en tu celular. No te corrige durante la escena.',
      'Al terminar, escribe <i>«pasemos a Narrative Flow»</i> y sigues en el mismo chat, sin copiar nada.']],
    '4.1': ['Narrative Flow', 'at-work-narrative-flow', '', [
      'Si vienes de un Role Play, quédate en ese chat y escribe <i>«pasemos a Narrative Flow»</i>. Si no, pega un texto tuyo: un mail, un mensaje o el transcript de una reunión.',
      'Te muestra tus frases con errores en una tabla, sin la respuesta. <b>Corrígelas tú</b>, una por una: ahí es donde aprendes.',
      'En cada error pregúntate: ¿no conocía la regla, o la conocía y se me escapó igual? Se entrenan distinto.',
      'Quédate con 2 errores, no con todos, y anótalos en tu Error Radar.']],
    '4.2': ['Color Method', 'at-work-color-method', '', [
      'Pega un texto tuyo que ya corregiste. También puedes pegar el transcript de alguien que hable como te gustaría hablar a ti.',
      'Te muestra expresiones y te pregunta por cada una: ¿la usas, la entiendes o la descubres?',
      'Elige 3 de las que <b>entiendes pero no usas</b>. Esas son las que más rápido vas a sumar.',
      'Vuelve a Role Play y úsalas en la misma situación. Recién cuando te salgan solas, pasa a otras.']]
  };
  const btnSkill = (id) => `<a class="btn" href="../coaches/${SKILL[id][1]}.zip" download>⬇ Descargar mi skill ${esc(SKILL[id][0])}</a>`;
  const skillAntes = (id) => `<section class="card feature"><span class="eyebrow">Antes de mirar el video</span><p>${esc(SKILL[id][0])} vive en tu Claude: es una <b>skill</b> que instalas una sola vez. En el video te explico el método que hay detrás. Para practicar, usas tu skill.${esc(SKILL[id][2])}</p><div class="row">${btnSkill(id)}<button type="button" class="btn ghost" data-ir="pc-instalar">Cómo instalarla</button></div></section>`;
  const skillDespues = (id) => { const [n, zip, , usar] = SKILL[id]; return `<section class="card" id="pc-instalar"><span class="eyebrow">Instálala una sola vez · 5 minutos</span><h2>Tu skill ${esc(n)} en Claude</h2>
<ol class="pc-pasos"><li><b>Descárgala</b> desde la computadora. Es un archivo .zip: no lo abras ni lo descomprimas.</li><li>Entra a <a href="https://claude.ai" target="_blank" rel="noopener">claude.ai</a>. En <b>Ajustes › Capacidades</b>, revisa que esté encendida la <b>ejecución de código y creación de archivos</b>. Sin eso no funciona.</li><li>Ve a <b>Ajustes › Skills</b>, toca <b>Añadir › Subir skill</b> y elige el archivo <code>${zip}.zip</code> de tu carpeta de Descargas. En algunas cuentas, Skills aparece en la columna de la izquierda, dentro de <b>Plugins</b> o <b>Personalizar</b>.</li><li><b>Pruébala:</b> abre un chat nuevo, escribe <b>/</b> y elige <b>${esc(n)}</b>.</li></ol>
<div class="row">${btnSkill(id)}<button type="button" class="btn ghost" id="pc-verskill">▶ Mira cómo lo hago yo</button><a class="btn ghost" href="coaches-instructivo.html">Guía con imágenes</a></div><div class="pc-video" id="pc-skillvideo"></div></section>
<section class="card"><span class="eyebrow">Cómo usarla cada vez</span><h2>Chat nuevo, escribe / y elige ${esc(n)}</h2><ol class="pc-pasos">${usar.map((x) => `<li>${x}</li>`).join('')}</ol></section>`; };
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-ir],#pc-verskill'); if (!b) return;
    if (b.dataset.ir) { const z = document.getElementById(b.dataset.ir); if (z) z.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    traer().then((v) => { const z = document.getElementById('pc-skillvideo'); if (z) z.innerHTML = v && v.skills ? marco(v.skills, 'Cómo instalar tus skills en Claude') : '<p class="muted">No pudimos cargar el video. Usa la guía con imágenes.</p>'; });
  });
  function repaso(id) {
    const l = Object.values(TEMAS).filter((x) => (x.en || []).includes(id)); if (!l.length) return '';
    return `<section class="card"><span class="eyebrow">Si necesitas repasar la teoría</span><p>Abre solo el tema que te haga dudar. Se ve aquí mismo.</p><div class="pc-lista">${l.map(tema).join('')}</div><p class="small"><a href="#clarity">Ver todo el Clarity Bank</a></p></section>`;
  }
  // ---------- Clarity Bank (#clarity y #clarity/tema) ----------
  let patrones = [];
  const paraElla = () => { const n = {}; patrones.forEach((p) => Object.values(TEMAS).forEach((x) => { if (x.p && x.p.test(p)) n[x.k] = (n[x.k] || 0) + 1; })); return Object.keys(n).sort((a, b) => n[b] - n[a]).slice(0, 4).map((k) => TEMAS[k]); };
  function clarity() {
    const mios = paraElla(), k = ruta()[1];
    return `<div class="pc-pag"><div class="head"><div><span class="eyebrow">Tu banco de gramática</span><h1>Clarity Bank</h1></div></div>
<p class="muted intro">Para cuando dudas de algo puntual: la idea en una línea, cómo se dice bien y un video corto. No es para verlo entero.</p>
<label class="pc-buscar"><span class="small muted">¿Qué te hizo dudar?</span><input type="search" id="pc-q" placeholder="Ej.: since, must, reported…" autocomplete="off"></label>
${mios.length ? `<section class="card feature" id="pc-mios"><span class="eyebrow">Para ti · por lo que Flor vio en tus prácticas</span><p>Empieza por aquí. Con uno por semana alcanza.</p><div class="row">${mios.map((x) => `<a class="btn" href="#clarity/${x.k}">${esc(x.t)}</a>`).join('')}</div></section>` : ''}
${P.clarity.map(([g, d, l]) => `<details class="card pc-mod pc-grupo"${l.some((x) => x.k === k) ? ' open' : ''}><summary><h2>${esc(g)}</h2><span class="muted small">${esc(d)}</span><span class="small pc-cuenta">${l.length} temas</span></summary><div class="pc-lista">${l.map(tema).join('')}</div></details>`).join('')}
<p class="muted" id="pc-nada" hidden>No encontré ese tema. Pregúntaselo a <a href="#flor">Flor AI</a>.</p></div>`;
  }
  const llano = (x) => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  document.addEventListener('input', (e) => {
    if (e.target.id !== 'pc-q') return;
    const q = llano(e.target.value.trim()); let hay = 0;
    document.querySelectorAll('.pc-grupo').forEach((g) => { let n = 0; g.querySelectorAll('.pc-repaso').forEach((d) => { const ok = !q || llano(d.textContent).includes(q); d.style.display = ok ? '' : 'none'; if (ok) n++; }); g.style.display = n ? '' : 'none'; g.open = !!q && !!n; hay += n; });
    const m = document.getElementById('pc-mios'); if (m) m.style.display = q ? 'none' : ''; document.getElementById('pc-nada').hidden = !!hay;
  });
  function abrirTema() { const d = document.querySelector(`.pc-repaso[data-k="${ruta()[1]}"]`); if (d) { d.open = true; setTimeout(() => d.scrollIntoView({ block: 'start' }), 50); } }
  function traerPatrones() {
    if (!guardada().access_token || !yo || yo.rol === 'admin') return Promise.resolve(false);
    return pedir(BASE.replace(/clases_video.*/, 'patrones?select=patron,estado'))
      .then((l) => { const n = l.filter((x) => !/resuelto/i.test(x.estado || '')).map((x) => x.patron), c = String(n) !== String(patrones); patrones = n; return c; }).catch(() => false);
  }
  // Prompt listo para pegar en su coach: su trabajo (fila «_rol» de practica_clase) + la práctica de esta clase.
  function prompt(id, rol, texto) {
    const [de, gen, coach] = APLICA[id] || []; if (!coach) return '';
    return `${coach}\n\n${rol ? 'Mi trabajo: ' + rol : 'Usa mi My Professional Context para saber en qué trabajo y con quién hablo.'}\n\nAcabo de ver la clase «${nombre(T[id].t)}» de AT WORK. ${de}\n\nEsto es lo que quiero practicar hoy:\n${texto || gen}\n\n${coach === 'Role Play' ? 'Arma la escena con mi trabajo: que las personas y los temas se parezcan a los míos. ' + ((PREG[id] || [])[2] ? PREG[id][2] + ' ' : '') : 'Primero pídeme que te escriba mi texto, sin ayudarme. '}${PIDE[coach][2]}`;
  }
  const verPrompt = (x) => `<details class="pc-prompt"><summary class="small">Ver el prompt</summary><p class="small" style="white-space:pre-wrap">${esc(x)}</p></details>`;
  function llevalo(id) {
    const gen = (APLICA[id] || [])[1], coach = (APLICA[id] || [])[2]; if (!gen) return '';
    const todas = (deTodas || {})[id] || [], roles = Object.fromEntries((deTodas || {})._rol || []), mio = prompt(id, propia._rol, propia[id]);
    return `<section class="card feature"><span class="eyebrow">Llévalo a tu trabajo esta semana${propia[id] ? ' · pensado para ti' : ''}</span><p>${esc(propia[id] || gen)}</p>${mio ? `<div class="row"><button type="button" class="btn" data-prompt="${esc(id)}">Copiar mi prompt para ${esc(coach)}</button></div><p class="small" role="status"></p><p class="small muted">Ya tiene tu trabajo y esta práctica. En tu Claude, abre un chat nuevo, escribe <b>/</b>, elige ${esc(coach)} y pégalo.${SKILL[id] ? '' : ' ¿Todavía no instalaste tus coaches? <a href="#coaches" style="color:inherit">Hazlo aquí</a>.'}</p>${verPrompt(mio)}` : ''}</section>${todas.length ? `<section class="card"><details><summary>Solo lo ves tú, Flor: qué le decimos a cada una en esta clase (${todas.length})</summary><ul class="dates">${todas.map(([n, t, v]) => `<li><b>${esc(n)}</b><div>${v ? '' : '(oculto) '}${esc(t)}${coach ? verPrompt(prompt(id, roles[n], t)) : ''}</div></li>`).join('')}</ul><p class="small muted">Las demás ven la versión general, con su propio trabajo en el prompt.</p></details></section>` : ''}`;
  }
  document.addEventListener('click', async (e) => {
    const b = e.target.closest && e.target.closest('[data-prompt]'); if (!b) return;
    const ok = b.closest('section').querySelector('[role=status]'), d = b.closest('section').querySelector('.pc-prompt');
    try { await navigator.clipboard.writeText(prompt(b.dataset.prompt, propia._rol, propia[b.dataset.prompt])); ok.innerHTML = '✓ <b>Copiado.</b> Pégalo en un chat nuevo de tu Claude.'; }
    catch (x) { d.open = true; ok.textContent = 'Copia el prompt de aquí abajo y pégalo en tu Claude.'; }
  });
  function clase(id) {
    const { t, onb } = T[id], [, aplica, coach] = APLICA[id] || [], de = deQue(id), paso = PASOS.indexOf(id), i = ORDEN.indexOf(id), sig = ORDEN[i + 1];
    const mod = /Módulo \d/.exec(t.donde), que = t.wsNombre || (/playbook/.test(t.tipo) || t.sube === 'playbook' ? 'tu playbook' : 'tu worksheet');
    return `<div class="pc-pag" data-clase="${esc(id)}"><div class="head"><div><p><a class="linkbtn small" href="#programa">← AT WORK</a></p><span class="eyebrow">${esc(mod ? mod[0] : `Tu onboarding · Paso ${paso + 1} de ${PASOS.length}`)}</span><h1>${esc(nombre(t))}</h1></div></div>
${de ? `<p class="muted intro">${esc(de)}</p>` : ''}
${SKILL[id] ? skillAntes(id) : ''}${paso >= 0 ? selector() : ''}
<section class="card"><div class="pc-video" id="pc-video"><p class="muted">Cargando tu clase…</p></div></section>
${t.ws ? `<section class="card"><span class="eyebrow">Tu material</span><p>Tenlo abierto mientras miras la clase y ve completándolo con tu caso.</p><div class="row"><a class="btn" href="${esc(bajar(t.ws))}" target="_blank" rel="noopener">⬇ Descargar ${esc(que)}</a>${t.slides ? `<a class="btn ghost" href="${esc(bajar(t.slides))}" target="_blank" rel="noopener">⬇ Las slides de la clase</a>` : ''}${t.sube === 'no' ? '' : '<a class="btn ghost" href="#feedback">Mandárselo a Flor</a>'}</div></section>` : ''}
${onb ? pasoOnb(id) : ''}${SKILL[id] ? skillDespues(id) : ''}
<div id="pc-aplica">${llevalo(id)}</div>
${coach ? practica(id, coach) : ''}
${repaso(id)}
<section class="card">${paso >= 0 ? `<div class="row"><a class="btn" href="#clase/${sig}">${paso < PASOS.length - 1 ? 'Siguiente paso' : 'Empezar el Módulo 1'}: ${esc(nombre(T[sig].t))}</a></div>` : `<p>¿Ya la viste? Márcala en Mi camino, así sabes siempre cuál sigue.</p><div class="row"><a class="btn" href="#camino">Ir a Mi camino</a>${sig ? `<a class="btn ghost" href="#clase/${sig}">Siguiente: ${esc(nombre(T[sig].t))}</a>` : ''}</div>`}</section></div>`;
  }
  // ---------- Practícalo con tu situación real: escribe su caso y la app le arma el mensaje para el coach ----------
  const LS = 'atw-casos-v1';
  const casos = () => { try { return JSON.parse(localStorage.getItem(LS)) || {}; } catch (e) { return {}; } };
  const PIDE = {
    'Role Play': ['¿Qué situación tienes esta semana? ¿Con quién hablas y qué quieres lograr?', 'Ej.: el jueves le cuento a mi jefa por qué se atrasó un proyecto y necesito que apruebe una semana más.', 'Haz de la otra persona. Empieza la escena, hazme una pregunta por vez e interrúmpeme alguna vez, como en una conversación de verdad. No me corrijas durante la escena. Al final dime qué me salió bien y una sola cosa para mejorar, y hagamos un segundo intento.'],
    'Narrative Flow': ['Pega aquí algo que hayas escrito o dicho en inglés esta semana.', 'Ej.: un mail, un mensaje, o cómo contarías un avance de tu proyecto.', 'Muéstrame dónde están mis errores, sobre todo los que tienen que ver con esta clase, para que los corrija yo. Después dime cuáles son los 2 que más me conviene entrenar.'],
    'Color Method': ['Pega aquí algo que vayas a decir o escribir en inglés esta semana.', 'Ej.: la apertura de tu presentación o un mail para un cliente.', 'Ayúdame a que suene más profesional sin dejar de sonar a mí. Quiero quedarme con 3 expresiones que pueda usar esta misma semana.']
  };
  // La pregunta de cada clase: [qué contar, ejemplo, cómo armar la escena]. Sin línea acá, usa la general del coach.
  const PREG = {
    '5.2': ['¿Qué idea tienes que explicar esta semana, y a quién?', 'Ej.: por qué nos conviene cambiar de proveedor, a mi jefa.', 'Pídeme que te explique mi idea en menos de un minuto. Si me voy por las ramas, pregúntame: «So, what\'s your main point?».'],
    '5.3': ['¿Qué tienes que explicar, y qué 3 palabras vas a tener prohibidas?', 'Ej.: explicar un envío atrasado sin decir warehouse, delay ni customs.', 'Pídeme que te lo explique. Si digo una de mis palabras prohibidas, frena y pídeme que la diga de otra forma.'],
    '6.1': ['¿Qué reunión tienes, y qué quieres que pase cuando termine?', 'Ej.: el jueves hablo con mi jefa y quiero que apruebe una semana más.', 'Abre la reunión y deja que yo dé mi mensaje. Al final dime si te quedó claro qué necesito.'],
    '6.2': ['¿En qué reunión te cuesta más participar? ¿Qué pasa ahí?', 'Ej.: en la weekly con el equipo global. Hablan rápido y no encuentro el momento.', 'Haz de dos colegas que hablan seguido y casi no me dejan espacio. Tengo que interrumpir, pedir que repitan y recuperar mi turno.'],
    '7.1': ['¿Qué números tienes que contar esta semana?', 'Ej.: los costos subieron de 2 a 2,5 millones. Puedes cambiar las cifras.', 'Pregúntame por mis números: cuánto es, cuánto cambió y por qué. Pídeme que repita uno.'],
    '7.2': ['¿Qué presentación tienes, para quién, y qué quieres que decidan?', 'Ej.: los resultados del trimestre, a dos directores, para que aprueben el presupuesto.', 'Haz de mi audiencia. Escucha mi apertura y dime si te quedó claro de qué voy a hablar y qué quiero de ti.'],
    '7.3': ['¿Qué presentas, y qué 3 preguntas te preocupa que te hagan?', 'Ej.: presento el avance del proyecto. Me preocupa que pregunten por qué costó más.', 'Hazme esas tres preguntas y otras dos que no me espere, de a una. Interrúmpeme una vez mientras presento.'],
    '8.2': ['¿Con quién vas a conversar un rato antes de una reunión o en un evento?', 'Ej.: con un cliente de Estados Unidos, dos minutos antes de empezar la llamada.', 'Haz de alguien con quien me cruzo por mi trabajo, unos minutos antes de una reunión o en un evento. Empieza con small talk. Si no te pregunto nada de vuelta, deja que la conversación se apague.'],
    '9.2': ['Escribe 3 frases de tu trabajo: algo que haces siempre, algo que estás haciendo hoy y algo que ya terminaste.', 'Ej.: I send the report every Monday…'],
    '9.6': ['Cuenta un proyecto tuyo: cómo empezó, en qué está hoy y qué ya lograste.', 'Ej.: We started in May. Now we are testing…'],
    '9.3': ['Cuenta tu semana: una reunión ya agendada, un plan, algo que decides ahora y una fecha límite.', 'Ej.: I\'m meeting the client on Thursday…'],
    '10.1': ['Escribe 4 frases de tu trabajo: una con want, una con need, una con enjoy y una con decide.', 'Ej.: I need to finish the budget. I enjoy working with…'],
    '10.2': ['Escribe 3 frases que sueles decir y que sospechas que vienen del español.', 'Ej.: I am agree. It depends of the client.'],
    '11.1': ['Pega aquí un mail que hayas enviado esta semana.', 'Cualquiera sirve, aunque sea corto.'],
    '11.2': ['Escribe quién es cada persona de tu equipo y de qué se trata tu proyecto, en frases separadas.', 'Ej.: Ana works in finance. She approves the budget.'],
    '11.3': ['¿Qué tienes que pedir, recomendar o exigir esta semana?', 'Ej.: necesito que el equipo entregue el viernes sí o sí.', 'Resístete un poco a lo que te pido, para que yo tenga que elegir con cuánta fuerza decirlo.'],
    '12.1': ['¿Qué necesitas averiguar esta semana, y a quién se lo vas a preguntar?', 'Ej.: a la fábrica, cuándo sale el pedido y quién lo aprobó.', 'Respóndeme corto y sin dar todos los datos, para que yo tenga que seguir preguntando.'],
    '12.2': ['¿Qué riesgo o qué propuesta tienes que plantear?', 'Ej.: si no sumamos a alguien, el proyecto se atrasa un mes.', 'Pregúntame varias veces «What happens if…?», con escenarios distintos.'],
    '12.3': ['¿Qué te dijo alguien en tu última reunión? Ahora cuéntaselo a tu jefa, o a alguien que no estuvo.', 'Ej.: el proveedor dijo que entregaba el lunes y me preguntó si podíamos esperar.', 'No estuviste en esa reunión y quieres saber qué dijo cada persona. Pregúntame «What did they say?» y «Did they ask about…?».'],
    '12.5': ['Cuenta en qué está un proceso o un problema, sin decir quién lo hizo.', 'Ej.: The report was sent on Monday, but the numbers were not updated…']
  };
  function practica(id, coach) {
    const [preg, ej] = PREG[id] || PIDE[coach];
    return `<section class="card"><details><summary><b>¿Tienes otra situación esta semana? Practica con esa</b></summary><p><label for="pc-caso"><b>${esc(preg)}</b></label></p>
<textarea id="pc-caso" rows="4" placeholder="${esc(ej)}">${esc(casos()[id] || '')}</textarea>
<p class="small muted">Si es confidencial, cambia nombres y cifras. Lo que escribes queda en tu dispositivo.</p>
<div class="row"><button type="button" class="btn" id="pc-copiar" data-id="${esc(id)}">Copiar para mi coach ${esc(coach)}</button></div>
<p class="small" id="pc-ok" role="status"></p>
<p class="small muted">En tu Claude, abre un chat nuevo, escribe <b>/</b>, elige ${esc(coach)} y pega el mensaje. Con 10 minutos alcanza.</p></details></section>`;
  }
  document.addEventListener('input', (e) => {
    if (e.target.id !== 'pc-caso') return;
    const c = casos(); c[ruta()[1]] = e.target.value; try { localStorage.setItem(LS, JSON.stringify(c)); } catch (x) {}
  });
  document.addEventListener('click', async (e) => {
    const b = e.target.closest && e.target.closest('#pc-copiar'); if (!b) return;
    const id = b.dataset.id, [de, , coach] = APLICA[id], caja = document.getElementById('pc-caso'), ok = document.getElementById('pc-ok'), caso = caja.value.trim();
    if (!caso) { ok.textContent = 'Primero escribe tu situación, aunque sea en una línea. En español está bien.'; caja.focus(); return; }
    const txt = `${coach}\n\nAcabo de ver la clase «${nombre(T[id].t)}» de AT WORK. ${de}\n\n${coach === 'Role Play' ? 'Mi situación real' : 'Mi texto'}:\n${caso}\n\n${propia[id] ? 'Flor me sugirió practicar esto: ' + propia[id] + '\n\n' : ''}${(PREG[id] || [])[2] ? PREG[id][2] + ' ' : ''}${PIDE[coach][2]}`;
    try { await navigator.clipboard.writeText(txt); ok.innerHTML = '✓ <b>Copiado.</b> Pégalo en un chat nuevo de tu Claude. Después cuéntale a Flor en tu weekly cómo te fue.'; }
    catch (x) { ok.innerHTML = 'Copia este mensaje y pégalo en tu Claude:'; const t = document.createElement('textarea'); t.rows = 8; t.readOnly = true; t.value = txt; ok.after(t); t.select(); }
  });

  const marco = (v, tit) => `<iframe src="https://drive.google.com/file/d/${esc(v)}/preview" title="${esc(tit)}" sandbox="allow-scripts allow-same-origin allow-presentation" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen></iframe>`;
  document.addEventListener('toggle', (e) => {
    const d = e.target; if (!d.matches || !d.matches('.pc-repaso')) return;
    const z = d.querySelector('.pc-video'); if (!d.open) { z.innerHTML = ''; return; } // al cerrar, se corta el sonido
    d.parentElement.querySelectorAll('.pc-repaso[open]').forEach((x) => { if (x !== d) x.open = false; });
    const x = TEMAS[d.dataset.k]; if (!x) return;
    if (x.v) traer().then((v) => {
      if (!d.open) return;
      z.innerHTML = !v ? OTRA : v[x.v] ? marco(v[x.v], x.t) + '<p class="small muted">Con Flor</p>' : ''; // nunca se manda a la academia
    });
  }, true);
  const OTRA = '<p>El video no cargó.</p><div class="row"><button type="button" class="btn" data-otravez="1">Probar otra vez</button></div>';
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-otravez]'); if (!b) return;
    const d = b.closest('.pc-repaso'); if (d) { d.open = false; setTimeout(() => { d.open = true; }, 50); return; }
    b.disabled = true; b.textContent = 'Cargando…'; montarVideo(ruta()[1]);
  });
  function montarVideo(id) {
    traer().then((v) => {
      const z = document.getElementById('pc-video'); if (!z || ruta()[1] !== id) return;
      const k = v && (v[id] || v[id + '-' + formato()]);
      // Nunca se manda a la academia: o se ve acá, o se puede volver a pedir
      z.innerHTML = k ? marco(k, nombre(T[id].t)) : v ? '<p class="muted">El video de esta clase llega muy pronto. Mientras tanto, puedes trabajar con el material de abajo.</p>' : OTRA;
    });
  }

  // ---------- Rutas: la app dibuja lo suyo y acá se reemplaza solo en estas dos direcciones ----------
  const ruta = () => location.hash.replace(/^#/, '').split('/');
  const mia = () => { const [a, b] = ruta(); return a === 'programa' || a === 'clarity' || (a === 'clase' && !!T[b]); };
  let hash = '';
  function dibujar() {
    const v = document.querySelector('.view'), [a, b] = ruta(); if (!v || !mia()) return;
    if (a === 'clase' && T[b].onb && !formato()) { v.innerHTML = '<div class="pc-pag"><p class="muted">Cargando tu onboarding…</p></div>'; return; }
    v.innerHTML = a === 'programa' ? lista() : a === 'clarity' ? clarity() : clase(b);
    if (a === 'clarity' && b) abrirTema();
    if (a === 'clase') montarVideo(b);
  }
  function pintar() {
    const v = document.querySelector('.view'), [a, b] = ruta(); if (!v || !mia()) return;
    if (v.querySelector('#pc-q') && hash !== location.hash && a === 'clarity' && b) { hash = location.hash; const g = document.querySelector(`.pc-repaso[data-k="${b}"]`); if (g) { g.closest('.pc-grupo').open = true; abrirTema(); } }
    else if (!v.querySelector('.pc-pag') || hash !== location.hash) {
      hash = location.hash; dibujar(); window.scrollTo(0, 0);
      // Con su perfil al día: qué ya hizo y su formato. Solo se vuelve a dibujar si algo cambió.
      const antes = JSON.stringify(yo), h = hash;
      perfil().then((p) => {
        if (location.hash !== h) return;
        if (!p && T[ruta()[1]] && T[ruta()[1]].onb) { const z = document.querySelector('.view .pc-pag'); if (z) z.innerHTML = '<p class="muted">No pudimos cargar tu onboarding. Actualiza la página y prueba otra vez.</p>'; return; }
        if (ruta()[0] === 'clarity') traerPatrones().then((c) => { if (c && location.hash === h && !(document.getElementById('pc-q') || {}).value) dibujar(); });
        if (ruta()[0] === 'clase') traerPropia().then((ok) => { const z = document.getElementById('pc-aplica'); if (ok && z && location.hash === h) z.innerHTML = llevalo(ruta()[1]); });
        if (JSON.stringify(p) !== antes && (ruta()[0] === 'programa' || PASOS.includes(ruta()[1]))) dibujar();
      });
    }
    const tit = document.getElementById('tbt'); if (tit && tit.textContent !== (a === 'clarity' ? 'Clarity Bank' : 'AT WORK')) tit.textContent = a === 'clarity' ? 'Clarity Bank' : 'AT WORK';
  }
  const ICONO = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 9.5v5l4.5-2.5z"/></svg>';
  const ICONO2 = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11M9 8h6"/></svg>';
  function menu() {
    document.querySelectorAll('nav.main a[data-v="camino"], nav.tabbar a[data-v="camino"]').forEach((c) => {
      const nav = c.parentElement;
      if (!nav.querySelector('[data-pc]')) { c.insertAdjacentHTML('beforebegin', `<a href="#programa" data-pc="1">${ICONO}<span>AT WORK</span></a>`); if (!nav.matches('.tabbar')) c.insertAdjacentHTML('afterend', `<a href="#clarity" data-pc="2">${ICONO2}<span>Clarity Bank</span></a>`); }
      const act = mia() ? nav.querySelector(`[data-pc="${ruta()[0] === 'clarity' ? 2 : 1}"]`) : null;
      if (mia()) nav.querySelectorAll('[aria-current]').forEach((x) => { if (x !== act) x.removeAttribute('aria-current'); });
      nav.querySelectorAll('[data-pc]').forEach((l) => { if (l === act) { if (!l.hasAttribute('aria-current')) l.setAttribute('aria-current', 'page'); } else if (l.hasAttribute('aria-current')) l.removeAttribute('aria-current'); });
    });
    // En el celular, Clarity Bank está en Más, primero
    const m = ruta()[0] === 'mas' && document.querySelector('.view a.accion'); if (m && !document.querySelector('.view a.accion[href="#clarity"]')) m.insertAdjacentHTML('beforebegin', '<a class="accion" href="#clarity"><b>Clarity Bank</b><span>Gramática en corto, para cuando dudas de algo.</span></a>');
  }

  // «Tus clases anteriores» → «Mis 1:1» (Flor, 30/12). En Lab también: su 1:1 es una vez por mes; los labs están en Mi lab.
  function misUnoAUno() {
    document.querySelectorAll('a[href="#clases"]').forEach((a) => a.querySelectorAll('span,b').forEach((x) => { if (x.textContent === 'Tus clases anteriores') x.textContent = 'Mis 1:1'; else if (x.textContent === 'El resumen y el material de cada clase.') x.textContent = 'El resumen, el material y las tareas de cada 1:1 con Flor.'; }));
    if (ruta()[0] !== 'clases') return;
    const t = document.getElementById('tbt'), h = document.querySelector('.view .head h1'); if (t && t.textContent !== 'Mis 1:1') t.textContent = 'Mis 1:1';
    if (h && h.textContent !== 'Mis 1:1') h.textContent = 'Mis 1:1';
    // En Lab esta página mostraba los labs, que ya están en Mi lab: acá quedan solo sus 1:1 del mes.
    const e = h && h.parentElement.querySelector('.eyebrow'); if (!e || e.textContent !== 'Tus labs') return;
    e.textContent = 'Una vez por mes, solas tú y Flor';
    const v = document.querySelector('.view'), i = v.querySelector('.intro'); if (i) i.textContent = 'Cada 1:1 queda guardado aquí: lo que trabajamos, el material y lo que te quedó para hacer.';
    v.querySelectorAll('section.card,details.card').forEach((c) => { const q = c.querySelector('h2,h3,summary,.eyebrow'); if (/\blabs?\b/i.test((c.querySelector('.eyebrow') || {}).textContent + ' ' + (q || {}).textContent)) c.style.display = 'none'; });
    const l = P.onboardingPorFormato.LAB.links.find((x) => /arranque/.test(x[0]));
    (i || h).insertAdjacentHTML('afterend', `<section class="card feature"><span class="eyebrow">Tu 1:1 de este mes</span><p>Son 45 minutos para trabajar tu situación real más importante. Trae una reunión, una presentación o algo que te haya costado.</p><div class="row"><a class="btn" href="${esc(l[2])}" target="_blank" rel="noopener">Agendar mi 1:1</a><a class="btn ghost" href="#lab">Ver mis labs</a></div></section>`);
  }
  // Mi progreso (Flor, 30/12): objetivo → sus wins → antes y ahora → qué está entrenando. Sin contadores.
  function miProgreso() {
    const v = document.querySelector('.view'); if (ruta()[0] !== 'progreso' || !v || v.querySelector('[data-pcp]')) return;
    const c = [...v.children], por = (re) => c.find((x) => re.test(((x.querySelector('.eyebrow') || {}).textContent || '') + ' ' + ((x.querySelector('h2,h3') || {}).textContent || '')));
    const obj = por(/tu objetivo/i), wins = por(/tus wins/i), antes = c.find((x) => /\bg-2\b/.test(x.className)), evid = c.find((x) => x.querySelector('.md-tot')), corr = por(/correcciones/i);
    if (!wins || !corr) return;
    (obj || c[0]).dataset.pcp = '1';
    (obj || c[0]).after(wins); if (antes) wins.after(antes);
    if (evid) evid.style.display = 'none';
    const eb = wins.querySelector('.eyebrow'); if (eb) eb.textContent = 'Tus wins';
    corr.classList.add('pc-entrena');
    const h = corr.querySelector('h3'), p = corr.querySelector('p.muted'), sec = corr.querySelector('.hab-sec');
    if (p && /Cuando tengas dos/.test(p.textContent)) { if (h) h.textContent = 'Lo que estás entrenando'; p.textContent = 'Los patrones que Flor detectó en tus prácticas. Cuando uno deja de aparecer, pasa a Resuelto.'; if (sec) sec.remove(); }
    v.append(corr);
  }
  // Cómo funciona → Ayuda: para quien ya terminó el onboarding, primero lo que se busca (links y preguntas).
  function ayuda() {
    const v = document.querySelector('.view');
    if (ruta()[0] !== 'empieza' || !v || v.querySelector('[data-pcp]')) return;
    const c = [...v.children], ya = c.find((x) => x.matches('.feature') && /Ya terminaste tu onboarding/i.test(x.textContent)); if (!ya) return;
    const con = (re) => c.find((x) => x !== ya && re.test((x.querySelector('h3') || {}).textContent || ''));
    const h1 = v.querySelector('.head h1'), links = c.find((x) => /\bg-2\b/.test(x.className)), preg = con(/pregunta/i), cel = con(/celular/i), check = con(/checklist/i), video = con(/plataforma/i);
    c[0].dataset.pcp = '1'; if (h1) h1.textContent = 'Ayuda'; const t = document.getElementById('tbt'); if (t) t.textContent = 'Ayuda';
    ya.style.display = 'none'; const pie = v.querySelector('.head .pill,.head .chip,.head .tag'); if (pie) pie.style.display = 'none';
    [links, preg, cel].forEach((x) => { if (x) v.append(x); });
    v.insertAdjacentHTML('beforeend', '<details class="card pc-mod" id="pc-guardado"><summary><h2>Tu onboarding</h2><span class="muted small">Ya lo hiciste. Queda aquí por si quieres volver a mirar algo.</span></summary><p><a href="#programa">Ver los pasos del onboarding</a></p></details>');
    const g = document.getElementById('pc-guardado'); [check, video].forEach((x) => { if (x) g.append(x); });
  }
  const renombrarAyuda = () => document.querySelectorAll('a[href="#empieza"]').forEach((a) => a.querySelectorAll('span,b').forEach((x) => { if (x.textContent === 'Cómo funciona') x.textContent = 'Ayuda'; }));
  // ---------- Mi camino: lo que ya hizo, lo que entregó y qué le devolvió Flor (Flor, 30/12) ----------
  const TIPO = { tarea: 'Worksheet', playbook: 'Playbook', audio: 'Audio', reunion: 'Reunión', presentacion: 'Presentación', mail: 'Mail', otro: 'Entrega' };
  const dia = (s) => new Date(s).toLocaleDateString('es', { day: 'numeric', month: 'long' });
  let entregas = null, pidio = false;
  function camino() {
    if (ruta()[0] !== 'camino') { pidio = false; return; }
    const v = document.querySelector('.view'), st = v && v.querySelector('.stepper'); if (!st || !window.DB) return;
    v.querySelectorAll('ol.pasos li').forEach((l) => { if (/en la academia/.test(l.textContent)) l.innerHTML = '<b>Ver clase</b> abre la clase aquí mismo.'; });
    if (!pidio) { pidio = true; window.DB.pedidos().then((l) => { entregas = l; const x = document.getElementById('pc-hecho'); if (x) x.remove(); camino(); }).catch(() => {}); }
    if (document.getElementById('pc-hecho') || !entregas) return;
    const n = v.querySelectorAll('input[data-cam]:checked').length, esp = entregas.filter((x) => x.estado === 'pendiente').length;
    const li = (x) => `<li><span><b>${esc(x.titulo || TIPO[x.tipo] || 'Entrega')}</b><br><span class="small muted">${esc(TIPO[x.tipo] || 'Entrega')} · ${dia(x.creado)}</span></span>${x.estado === 'respondido' ? '<a class="pc-est ok" href="#feedback">✓ Ver el feedback</a>' : '<span class="pc-est">Esperando feedback</span>'}</li>`;
    st.closest('section').insertAdjacentHTML('afterend', `<section class="card" id="pc-hecho"><h3>Lo que ya hiciste</h3><p class="muted">${n} ${n === 1 ? 'paso completo' : 'pasos completos'} · ${entregas.length} ${entregas.length === 1 ? 'entrega' : 'entregas'}${esp ? ` · ${esp} esperando feedback` : ''}</p>${entregas.length ? `<ul class="pc-ent">${entregas.slice(0, 4).map(li).join('')}</ul>${entregas.length > 4 ? `<details><summary class="small">Ver las otras ${entregas.length - 4}</summary><ul class="pc-ent">${entregas.slice(4).map(li).join('')}</ul></details>` : ''}` : '<p class="small">Cuando subas tu primer worksheet, lo ves aquí con la respuesta de Flor.</p>'}</section>`);
  }
  document.addEventListener('change', (e) => { if (e.target.matches && e.target.matches('input[data-cam]')) setTimeout(() => { const x = document.getElementById('pc-hecho'); if (x) { x.remove(); camino(); } }, 300); });

  const todo = () => { menu(); camino(); misUnoAUno(); miProgreso(); ayuda(); renombrarAyuda(); pintar(); };
  window.addEventListener('hashchange', () => { if (!mia()) hash = ''; todo(); });
  const raiz = document.getElementById('root'); if (raiz) new MutationObserver(todo).observe(raiz, { childList: true, subtree: true });
  todo();

  // «Ver clase» en cualquier parte de la app (Mi semana, Mi camino, Flor AI): si la clase está acá, se abre acá.
  document.addEventListener('click', (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    const a = e.target.closest && e.target.closest('a[href*="academy.breakingbarriers.site"]'); if (!a || a.dataset.afuera) return;
    const cbk = temaDeLink(a.getAttribute('href')); if (cbk) { e.preventDefault(); e.stopPropagation(); location.hash = '#clarity/' + cbk; return; }
    const id = POR_LINK[clave(a.getAttribute('href'))]; if (!id || !T[id]) return;
    e.preventDefault(); e.stopPropagation(); location.hash = '#clase/' + id;
  }, true);

  window.ATW_CLASES = { ids: ORDEN, aplica: APLICA, nombre: (id) => nombre(T[id].t), modulo: modDe, prompt };
})();
