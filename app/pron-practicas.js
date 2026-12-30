// AT WORK · Pronunciación: práctica de la palabra y la frase (M4).
// ¿Vibra o no vibra?, la -ED, la -S, sufijos, letras mudas, acento de palabra, connected speech y acento de frase.
// Palabras sueltas: audio nativo de Oxford. Formas con -ED/-S y frases: voz en inglés del dispositivo + link a videos reales.
(function () {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const SIGLA = ['rip', 'who', 'pet', 'sin', 'cap']; // la primera grabación es la sigla deletreada: va la segunda
  const AUD = (w, v) => `https://ssl.gstatic.com/dictionary/static/sounds/oxford/${w.toLowerCase()}--_${v}_${SIGLA.includes(w.toLowerCase()) ? 2 : 1}.mp3`;
  const yg = (t) => `https://youglish.com/pronounce/${encodeURIComponent(t.replace(/[.?!,]/g, ''))}/english`;
  let rep = null;
  // Si el audio de un acento no está, prueba con el otro (US ↔ UK).
  function oxford(w) {
    try { if (rep) rep.pause(); } catch (e) {}
    const v1 = 'us', v2 = 'us'; // solo americano (Flor, 15/12)
    const probar = (vv, ultimo) => { const a = new Audio(AUD(w, vv)); rep = a; if (!ultimo) a.onerror = () => probar(v2, true); const tocar = () => { if (rep === a) a.play().catch(() => {}); }; if (window.ATW_DESPIERTA) window.ATW_DESPIERTA().then(tocar); else tocar(); };
    probar(v1, true);
  }
  // Voz del dispositivo: busca una voz en inglés (americana o británica).
  function voz() {
    const vs = (window.speechSynthesis && speechSynthesis.getVoices()) || [];
    return vs.find((v) => /en[-_]US/i.test(v.lang) && /Google|Samantha|Natural|Premium|Enhanced/i.test(v.name)) || vs.find((v) => /en[-_](US|GB)/i.test(v.lang)) || vs.find((v) => /^en/i.test(v.lang));
  }
  if (window.speechSynthesis) { speechSynthesis.getVoices(); speechSynthesis.onvoiceschanged = () => speechSynthesis.getVoices(); }
  function decir(t, lento) {
    if (!window.speechSynthesis) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(t); const v = voz(); if (v) u.voice = v; u.lang = (v && v.lang) || 'en-US'; u.rate = lento ? 0.7 : 0.98;
    speechSynthesis.speak(u);
  }
  // En iPhone/iPad el dictado se traba dentro de la app: ahí no se usa (Flor, 12/12).
  const esIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const SR = esIOS ? null : (window.SpeechRecognition || window.webkitSpeechRecognition);
  function escuchar() {
    return new Promise((ok, mal) => {
      if (!SR) return mal(new Error('sin-dictado'));
      const r = new SR(); r.lang = 'en-US'; r.interimResults = false; r.maxAlternatives = 3; let listo = false;
      r.onresult = (e) => { listo = true; ok([...e.results[0]].map((a) => a.transcript.trim())); };
      r.onerror = (e) => { if (!listo) mal(new Error(e.error || 'error')); };
      r.onend = () => { clearTimeout(corte); if (!listo) mal(new Error('silencio')); };
      const corte = setTimeout(() => { try { r.stop(); } catch (e) {} }, 8000);
      r.start();
    });
  }
  const norm = (s) => String(s).toLowerCase().replace(/’/g, "'").replace(/[^a-z0-9' ]/g, ' ').replace(/\s+/g, ' ').trim();
  const mezclar = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
  // Escenas reales dentro de la app: reproductor de YouGlish (recortes de videos reales en el momento justo de la frase).
  let ygListo = null, ygN = 0;
  function cargarYG() {
    if (ygListo) return ygListo;
    ygListo = new Promise((ok) => {
      if (window.YG && window.YG.Widget) return ok();
      window.onYouglishAPIReady = () => ok();
      const s = document.createElement('script'); s.src = 'https://youglish.com/public/emb/widget.js'; s.async = true; document.head.appendChild(s);
    });
    return ygListo;
  }
  // Clips reales de YouTube, recortados al momento en que dicen la frase (elegidos y guardados en pron-clips.js).
  const clipDe = (q, acc) => (window.ATW_CLIPS || {})[q + '|' + (acc || '')];
  // Reproductor de YouTube sin barra ni controles: solo se ve y se escucha el pedacito de la frase.
  let ytListo = null, ytN = 0;
  function cargarYT() {
    if (ytListo) return ytListo;
    ytListo = new Promise((ok) => {
      if (window.YT && window.YT.Player) return ok();
      const prev = window.onYouTubeIframeAPIReady; window.onYouTubeIframeAPIReady = () => { if (prev) prev(); ok(); };
      const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; document.head.appendChild(s);
    });
    return ytListo;
  }
  async function abrirEscena(btn) {
    const c = clipDe(btn.dataset.q, btn.dataset.acc); if (!c) return;
    let box = btn.nextElementSibling;
    if (!box || !box.classList.contains('yg-box')) { box = document.createElement('div'); box.className = 'yg-box'; btn.after(box); }
    if (box.dataset.abierto) { try { box._p && box._p.destroy(); } catch (e) {} box.innerHTML = ''; delete box.dataset.abierto; btn.textContent = btn.dataset.lbl; return; }
    box.dataset.abierto = '1'; btn.dataset.lbl = btn.dataset.lbl || btn.textContent; btn.textContent = '✕ Cerrar';
    const id = 'ytc' + ++ytN;
    box.innerHTML = `<div class="vid clip"><div id="${id}"></div><div class="clip-tapa"></div></div><div class="row clip-ctl"><button type="button" class="btn sm clip-otra">▶ Otra vez</button><button type="button" class="btn ghost sm clip-lento">🐢 Más lento</button></div>${c.t ? `<p class="small muted">«${esc(c.t)}»</p>` : ''}`;
    await cargarYT();
    let vel = 1, timer = null;
    const p = new window.YT.Player(id, {
      videoId: c.v, host: 'https://www.youtube-nocookie.com',
      playerVars: { start: c.s, end: c.e, autoplay: 1, controls: 0, disablekb: 1, fs: 0, rel: 0, modestbranding: 1, playsinline: 1, iv_load_policy: 3, cc_load_policy: 1, cc_lang_pref: 'en' },
      events: {
        onStateChange: (e) => {
          clearInterval(timer);
          if (e.data === window.YT.PlayerState.PLAYING) timer = setInterval(() => { try { if (p.getCurrentTime() >= c.e) { p.pauseVideo(); p.seekTo(c.s, true); p.pauseVideo(); } } catch (x) {} }, 200);
          if (e.data === window.YT.PlayerState.ENDED) { p.seekTo(c.s, true); p.pauseVideo(); }
        }
      }
    });
    box._p = p;
    const otra = () => { try { p.setPlaybackRate(vel); p.seekTo(c.s, true); p.playVideo(); } catch (x) {} };
    box.querySelector('.clip-otra').onclick = () => { vel = 1; otra(); };
    box.querySelector('.clip-lento').onclick = () => { vel = 0.75; otra(); };
  }
  const escena = (q, acc, lbl) => (clipDe(q, acc) ? `<button type="button" class="linkbtn small esc-btn" data-q="${esc(q)}"${acc ? ` data-acc="${esc(acc)}"` : ''}>${lbl || '🎬 Verlo en una escena real'}</button>` : '');
  const OX_OK = new Set(['called', 'planned', 'agreed', 'decided', 'fixed', 'changed', 'finished', 'wanted', 'closed', 'works']);
  const play = (w) => `<button type="button" class="pa pa-ox" data-w="${esc(w)}" aria-label="Escuchar ${esc(w)}">▶</button>`;
  const say = (t, lbl) => `<button type="button" class="pa pa-tts" data-t="${esc(t)}" aria-label="Escuchar">${lbl || '▶'}</button>`;

  // ---------- Contenido ----------
  const VIBRA = [['stop', 0], ['call', 1], ['work', 0], ['plan', 1], ['check', 0], ['change', 1], ['laugh', 0], ['love', 1], ['price', 0], ['size', 1], ['wish', 0], ['need', 1], ['help', 0], ['agree', 1], ['fix', 0], ['job', 1]];
  // En la práctica de la -ED solo van las que tienen audio real de Oxford (OX_OK): sin voces sintéticas (Flor, 15/12).
  const ED = [['worked', 0], ['called', 1], ['needed', 2], ['stopped', 0], ['planned', 1], ['started', 2], ['helped', 0], ['agreed', 1], ['decided', 2], ['fixed', 0], ['changed', 1], ['reported', 2], ['finished', 0], ['delivered', 1], ['updated', 2], ['asked', 0], ['explained', 1], ['wanted', 2], ['discussed', 0], ['closed', 1]];
  const ES = [['meetings', 1], ['reports', 0], ['changes', 2], ['cups', 0], ['plans', 1], ['emails', 1], ['budgets', 0], ['offices', 2], ['works', 0], ['calls', 1], ['boxes', 2], ['clients', 0], ['goals', 1], ['processes', 2], ['months', 0], ['days', 1], ['wishes', 2], ['helps', 0], ['pages', 2], ['agrees', 1]];
  // palabra, terminación, opción correcta, opción incorrecta, explicación
  const SUF = [
    ['decision', '-sion', '/ʒən/ (vibra)', '/ʃən/', 'Después de vocal, -sion vibra: decision, revision, vision.'],
    ['revision', '-sion', '/ʒən/ (vibra)', '/ʃən/', 'Después de vocal, -sion vibra.'],
    ['discussion', '-ssion', '/ʃən/', '/ʒən/ (vibra)', 'Con ss, o después de consonante, suena /ʃən/: discussion, extension.'],
    ['information', '-tion', '/ʃən/', '/sion/ como en español', '-tion siempre suena /ʃən/, nunca «sion».'],
    ['solution', '-tion', '/ʃən/', '/sion/ como en español', '-tion siempre suena /ʃən/.'],
    ['future', '-ture', '/tʃər/', '/tur/', '-ture suena /tʃər/, como «cher» débil: future, culture, picture.'],
    ['culture', '-ture', '/tʃər/', '/tur/', '-ture suena /tʃər/.'],
    ['measure', '-sure', '/ʒər/ (vibra)', '/sur/', 'Después de vocal, -sure suena /ʒər/: measure, pleasure, exposure.'],
    ['pressure', '-ssure', '/ʃər/', '/ʒər/ (vibra)', 'Con ss suena /ʃər/: pressure, assure.'],
    ['message', '-age', '/ɪdʒ/', '/eɪdʒ/', '-age sin fuerza suena /ɪdʒ/: message, average, percentage.'],
    ['average', '-age', '/ɪdʒ/', '/eɪdʒ/', '-age sin fuerza suena /ɪdʒ/.'],
    ['various', '-ous', '/əs/', '/ous/', '-ous es débil, /əs/: various, serious, previous.'],
    ['serious', '-ous', '/əs/', '/ous/', '-ous es débil, /əs/.'],
    ['possible', '-ible', '/əbl/', '/ible/', '-ible es débil, /əbl/: possible, flexible, responsible.'],
    ['flexible', '-ible', '/əbl/', '/ible/', '-ible es débil, /əbl/.'],
    ['financial', '-cial', '/ʃəl/', '/sial/', '-cial y -tial suenan /ʃəl/: financial, essential, potential.'],
    ['essential', '-tial', '/ʃəl/', '/sial/', '-tial suena /ʃəl/.'],
    ['professional', '-al', '/əl/', '/al/ con fuerza', '-al es débil: professional, critical, final.'],
    ['critical', '-al', '/əl/', '/al/ con fuerza', '-al es débil.'],
    ['criticism', '-ism', '/ɪzəm/', '/ismo/', '-ism suena /ɪzəm/, con z y la m al final: criticism, tourism.']
  ];
  const MUDAS = [['doubt', 'b', ['b', 'd', 't']], ['debt', 'b', ['b', 't', 'd']], ['climb', 'b', ['b', 'm', 'l']], ['muscle', 'c', ['c', 's', 'l']], ['Wednesday', 'd', ['d', 'n', 's']], ['handsome', 'd', ['d', 'h', 's']], ['light', 'gh', ['gh', 't', 'l']], ['thought', 'gh', ['gh', 'th', 't']], ['hour', 'h', ['h', 'r', 'u']], ['honest', 'h', ['h', 't', 's']], ['know', 'k', ['k', 'w', 'n']], ['knowledge', 'k', ['k', 'd', 'w']], ['calm', 'l', ['l', 'm', 'c']], ['talk', 'l', ['l', 'k', 't']], ['could', 'l', ['l', 'd', 'c']], ['autumn', 'n', ['n', 'm', 't']], ['column', 'n', ['n', 'm', 'l']], ['psychology', 'p', ['p', 's', 'y']], ['receipt', 'p', ['p', 't', 'c']], ['listen', 't', ['t', 's', 'n']], ['castle', 't', ['t', 's', 'l']], ['often', 't', ['t', 'f', 'n']], ['guess', 'u', ['u', 'g', 's']], ['guide', 'u', ['u', 'g', 'd']], ['write', 'w', ['w', 'r', 't']], ['answer', 'w', ['w', 's', 'r']]];
  // palabra con sílabas separadas por ·, índice de la sílaba fuerte
  const ACENTO = [['de·vel·op', 1], ['cal·en·dar', 0], ['com·mit·tee', 1], ['in·for·ma·tion', 2], ['pho·to·graph', 0], ['pho·tog·ra·pher', 1], ['e·con·o·my', 1], ['ec·o·nom·ic', 2], ['a·nal·y·sis', 1], ['an·a·lyze', 0], ['ca·reer', 1], ['dead·line', 0], ['man·ag·er', 0], ['in·ter·est·ing', 0], ['de·ter·mine', 1], ['ho·tel', 1], ['ad·vice', 1], ['im·por·tant', 1]];
  // frase, palabra, opciones de acento, correcta
  const VN = [['There was an increase in sales.', 'increase', ['IN-crease', 'in-CREASE'], 0, 'Sustantivo: la fuerza va adelante.'], ['We need to increase the budget.', 'increase', ['IN-crease', 'in-CREASE'], 1, 'Verbo: la fuerza va atrás.'], ['Can you record the meeting?', 'record', ['REC-ord', 're-CORD'], 1, 'Verbo: re-CORD.'], ['I keep a record of every call.', 'record', ['REC-ord', 're-CORD'], 0, 'Sustantivo: REC-ord.'], ['I will present the results.', 'present', ['PRES-ent', 'pre-SENT'], 1, 'Verbo: pre-SENT.'], ['It was a great present.', 'present', ['PRES-ent', 'pre-SENT'], 0, 'Sustantivo: PRES-ent.'], ['We conducted a survey.', 'conducted', ['CON-duct-ed', 'con-DUCT-ed'], 1, 'Verbo: con-DUCT.'], ['His conduct was professional.', 'conduct', ['CON-duct', 'con-DUCT'], 0, 'Sustantivo: CON-duct.'], ['Do you object to the plan?', 'object', ['OB-ject', 'ob-JECT'], 1, 'Verbo: ob-JECT.'], ['Sales will decrease next year.', 'decrease', ['DE-crease', 'de-CREASE'], 1, 'Verbo: de-CREASE.']];
  // se escribe, lo que dice la voz (como se dice rápido), cómo suena (para ver), fenómeno, qué pasa
  const CS = [
    ['I\'m going to send it.', 'I\'m gonna send it.', 'I\'m GONNA send it', 'Formas débiles', 'going to se achica a «gonna».'],
    ['What do you think?', 'Whaddaya think?', 'WHADDAYA think?', 'Asimilación', 'what do you se funde en «whaddaya».'],
    ['Did you get my email?', 'Didja get my email?', 'DIDJA get my email?', 'Asimilación', 'la d + you se mezclan: «didja».'],
    ['Would you like a cup of coffee?', 'Wouldja like a cuppa coffee?', 'WOULDJA like a CUPPA coffee?', 'Asimilación y formas débiles', 'would you → «wouldja»; cup of → «cuppa».'],
    ['Let me get back to you.', 'Lemme get back ta ya.', 'LEMME get back TA YA', 'Formas débiles', 'let me → «lemme»; to you → «ta ya».'],
    ['I don\'t know.', 'I dunno.', 'I DUNNO', 'Reducción', 'don\'t know se reduce a «dunno».'],
    ['I want to join the call.', 'I wanna join the call.', 'I WANNA join the call', 'Formas débiles', 'want to → «wanna».'],
    ['I have got to leave at five.', 'I gotta leave at five.', 'I GOTTA leave at five', 'Formas débiles', 'have got to → «gotta».'],
    ['Give me a minute.', 'Gimme a minute.', 'GIMME a minute', 'Asimilación', 'give me → «gimme».'],
    ['Do you want to grab a coffee?', 'D\'ya wanna grab a coffee?', 'D\'YA WANNA grab a coffee?', 'Formas débiles', 'do you → «d\'ya»; want to → «wanna».'],
    ['What are you working on?', 'Whatcha working on?', 'WHATCHA working on?', 'Asimilación', 'what are you → «whatcha».'],
    ['It\'s kind of urgent.', 'It\'s kinda urgent.', 'it\'s KINDA urgent', 'Formas débiles', 'kind of → «kinda».'],
    ['It\'s a lot of work.', 'It\'s a lotta work.', 'it\'s a LOTTA work', 'Formas débiles y T suave', 'a lot of → «a lotta» (en americano, casi «a lodda»).'],
    ['Next week works for me.', 'Nex week works for me.', 'NEX‿WEEK works for me', 'Elisión', 'la t de next desaparece entre dos consonantes.'],
    ['Last month was better.', 'Las month was better.', 'LAS‿MONTH was better', 'Elisión', 'la t de last desaparece antes de m.'],
    ['Turn it off.', 'Turn it off.', 'tur‿ni‿toff', 'Unión', 'la consonante final se pega a la vocal que sigue.'],
    ['Pick it up on Tuesday.', 'Pick it up on Tuesday.', 'pi‿ki‿tu‿pon Tuesday', 'Unión', 'cada consonante se pega a la vocal siguiente.'],
    ['Can I have a look at it?', 'Can I have a look at it?', 'c\'nai have a loo‿ka‿tit?', 'Unión y formas débiles', 'can se debilita y look at it se une en una sola tira.']
  ];
  const FRASE = [['We need to finish the report by Friday.', ['need', 'finish', 'report', 'Friday']], ['Can you send me the latest numbers?', ['send', 'latest', 'numbers']], ['I think we should move the meeting.', ['think', 'move', 'meeting']], ['The budget is higher than last year.', ['budget', 'higher', 'last', 'year']], ['Let\'s talk about it tomorrow.', ['talk', 'tomorrow']], ['We didn\'t get the approval.', ['didn\'t', 'approval']], ['Could you share your screen?', ['share', 'screen']], ['The client wants a new proposal.', ['client', 'wants', 'new', 'proposal']]];

  // Palabras que se tocan y se escuchan dentro de la explicación (Flor, 30/12).
  const oir = (w, t) => `<u class="oir-w" role="button" tabindex="0" data-w="${w.toLowerCase()}" data-v="us">${t || w}</u>`;
  const oirs = (ws) => ws.split(' ').map((w) => oir(w)).join(', ');
  // Sustantivo y verbo: grabaciones americanas de Wikimedia Commons (Dvortygirl), donde está claro cuál es cuál.
  const NV = [['increase', 'IN-crease', 'aumento', 'in-CREASE', 'aumentar', 'a/a2', 'e/e1'], ['record', 'REC-ord', 'registro', 're-CORD', 'grabar', 'f/f3', 'b/bd'], ['object', 'OB-ject', 'objeto', 'ob-JECT', 'oponerse', '0/03', '6/66']];
  const nvUrl = (w, k, d) => `https://upload.wikimedia.org/wikipedia/commons/transcoded/${d}/En-us-${w}-${k}.ogg/En-us-${w}-${k}.ogg.mp3`;
  const nvBtn = (w, k, d, txt) => `<span class="pw"><b>${txt}</b><button type="button" class="pa-url" data-u="${nvUrl(w, k, d)}" aria-label="Escuchar ${w}, ${k === 'noun' ? 'sustantivo' : 'verbo'}">▶</button></span>`;
  const fila = (t, x) => `<li><b>${t}</b><span>${x}</span></li>`;
  const M = {
    vibra: { grupo: 'La palabra', titulo: '¿Vibra o no vibra?', sub: 'Sonidos sonoros y sordos', ej: 'love · laugh',
      teoria: `<p>Pon la mano en la garganta y di una s larga: no vibra. Ahora una z larga: vibra. Esa es la diferencia entre un sonido <b>sordo</b> y uno <b>sonoro</b>.</p>
<p><span class="k">Sordos (no vibran):</span> p, t, k, f, s, sh /ʃ/, ch /tʃ/, th /θ/, h.<br><span class="k">Sonoros (vibran):</span> b, d, g, v, z, /ʒ/, j /dʒ/, th /ð/, m, n, ng, l, r, w, y y todas las vocales.</p>
<p><span class="k">Por qué importa:</span> el último sonido de la palabra decide cómo suena la -ED y la -S. Y antes de un sonido sonoro la vocal se alarga: <i>bet</i> / <i>bed</i>.</p>`,
      items: () => mezclar(VIBRA).map(([w, ok]) => ({ txt: `<b>${esc(w)}</b>`, oir: { ox: w }, op: ['No vibra (sordo)', 'Vibra (sonoro)'], ok, exp: ok ? 'Termina en un sonido sonoro: vibra.' : 'Termina en un sonido sordo: no vibra.' })), preg: '¿El último sonido vibra?' },
    ed: { grupo: 'La palabra', titulo: 'La -ED', sub: '/t/, /d/ o /ɪd/', ej: 'worked · called · needed',
      teoria: `<p>La -ED tiene tres sonidos y casi nunca suena «ed».</p><p><span class="k">/ɪd/</span> (una sílaba más) si el verbo termina en t o d: <i>started, needed</i>.<br><span class="k">/t/</span> si termina en un sonido sordo: <i>worked, stopped, fixed</i>.<br><span class="k">/d/</span> si termina en un sonido sonoro: <i>called, planned, agreed</i>.</p>`,
      elige: ED, items: (son) => mezclar(son ? ED.filter(([w]) => OX_OK.has(w)) : ED).map(([w, ok]) => ({ txt: `<b>${esc(w)}</b>`, oir: { tts: w, mudo: !son }, op: ['/t/', '/d/', '/ɪd/'], ok, exp: ['Termina en sonido sordo: /t/, sin sílaba extra.', 'Termina en sonido sonoro: /d/, sin sílaba extra.', 'Termina en t o d: /ɪd/, una sílaba más.'][ok] })), preg: '¿Cómo suena la -ED?' },
    es: { grupo: 'La palabra', titulo: 'La -S y la -ES', sub: '/s/, /z/ o /ɪz/', ej: 'reports · meetings · changes',
      teoria: `<p>La -S del plural, de la tercera persona y del posesivo tiene tres sonidos.</p><p><span class="k">/ɪz/</span> (una sílaba más) después de s, z, sh, ch, j: <i>changes, offices, boxes</i>.<br><span class="k">/s/</span> después de un sonido sordo: <i>reports, cups, months</i>.<br><span class="k">/z/</span> después de un sonido sonoro: <i>meetings, plans, calls</i>.</p>`,
      elige: ES, items: (son) => mezclar(son ? ES.filter(([w]) => OX_OK.has(w)) : ES).map(([w, ok]) => ({ txt: `<b>${esc(w)}</b>`, oir: { tts: w, mudo: !son }, op: ['/s/', '/z/', '/ɪz/'], ok, exp: ['Después de un sonido sordo: /s/.', 'Después de un sonido sonoro: /z/, vibra.', 'Después de s, z, sh, ch o j: /ɪz/, una sílaba más.'][ok] })), preg: '¿Cómo suena la -S?' },
    sufijos: { grupo: 'La palabra', titulo: 'Los sufijos', sub: '-tion, -ture, -age, -ous…', ej: 'information · future',
      teoria: `<p>Los finales de palabra en inglés casi nunca suenan como se escriben, y casi nunca llevan la fuerza. Eso es lo que más delata el español.</p><p>-tion /ʃən/ · -sion /ʒən/ o /ʃən/ · -ture /tʃər/ · -sure /ʒər/ · -age /ɪdʒ/ · -ous /əs/ · -ible /əbl/ · -cial y -tial /ʃəl/ · -al /əl/ · -ism /ɪzəm/</p>`,
      items: () => mezclar(SUF).map(([w, s, ok, mal, exp]) => { const op = mezclar([ok, mal]); return { txt: `<b>${esc(w)}</b> <span class="muted small">(${esc(s)})</span>`, oir: { ox: w }, op, ok: op.indexOf(ok), exp }; }), preg: '¿Cómo suena el final?' },
    mudas: { grupo: 'La palabra', titulo: 'Letras mudas', sub: 'Se escriben, no suenan', ej: 'doubt · listen',
      teoria: `<p>Muchas palabras tienen letras que se escriben y no se dicen. Si las pronuncias, cuesta reconocer la palabra. Algunas siguen una regla y las puedes identificar. Otras no tienen regla: son pocas, y se aprenden de memoria.</p>
<h3>Con regla: así las reconoces</h3><p class="small muted">Toca cada palabra subrayada para escucharla, y repítela.</p><ul class="dates">
${fila('MB al final', 'La B no suena: ' + oirs('climb comb thumb') + '. Ojo: en ' + oir('number') + ' sí suena, porque la M y la B están en sílabas distintas.')}
${fila('BT', 'La B no suena delante de T: ' + oirs('debt doubt subtle') + '.')}
${fila('SC + E o I', 'La C no suena: ' + oirs('science scene') + '.')}
${fila('GN', 'La G no suena, al principio ni al final: ' + oirs('design sign foreign campaign') + '.')}
${fila('GH', 'No suena después de vocal: ' + oirs('right thought though') + '. Ojo: en ' + oirs('enough rough tough') + ' suena como una F.')}
${fila('KN al principio', 'La K no suena: ' + oirs('know knew knowledge') + '.')}
${fila('AL + K, F o M', 'La L no suena: ' + oirs('talk walk half calm') + '.')}
${fila('MN al final', 'La N no suena: ' + oirs('column autumn') + '.')}
${fila('PS al principio', 'La P no suena: ' + oirs('psychology') + '.')}
${fila('STEN y STLE', 'La T no suena: ' + oirs('listen castle') + '. En ' + oir('often') + ', las dos formas están bien.')}
${fila('GU + vocal', 'La U no suena: ' + oirs('guess guide') + '.')}
${fila('WR al principio', 'La W no suena: ' + oirs('write wrong') + '.')}
${fila('WHO', 'La W no suena y la H sí: ' + oirs('who whole') + '.')}</ul>
<h3>Sin regla: apréndelas de memoria</h3><ul class="dates">
${fila('H', oirs('hour honest honor') + '. Por eso llevan AN: an hour. En casi todas las demás, la H sí suena.')}
${fila('L', oirs('could would should'))}${fila('D', oirs('Wednesday handsome') + '. Wednesday tiene dos sílabas.')}${fila('P', oirs('receipt cupboard'))}${fila('T', oirs('mortgage Christmas'))}${fila('W', oirs('two answer'))}${fila('U', oirs('building'))}${fila('C', oirs('muscle'))}</ul>
<p><span class="k">El truco para todas:</span> busca la palabra en un diccionario con fonética y mira lo que está entre barras. Lo que no está ahí, no suena. Receipt: /rɪˈsiːt/. ¿Ves alguna p? Entonces no la dices.</p>
<h3>Antes del video: qué significa lo que vas a oír</h3><ul class="dates">${fila('Silent letter', 'Letra muda.')}${fila('Rule y exception', 'Regla y excepción.')}${fila('Syllable', 'Sílaba.')}</ul>`,
      items: () => mezclar(MUDAS).map(([w, ok, op]) => { const o = mezclar(op); return { txt: `<b>${esc(w)}</b>`, oir: { ox: w }, op: o, ok: o.indexOf(ok), exp: `En ${w}, la ${ok} no suena.` }; }), preg: '¿Qué letra no suena?' },
    acento: { grupo: 'La palabra', titulo: 'Acento en las palabras', sub: 'Dónde va la fuerza', ej: 'de-VEL-op',
      teoria: `<p>Puedes decir bien todos los sonidos y que igual no te entiendan, si pones la fuerza en la sílaba equivocada. En cada palabra hay <b>una sola sílaba fuerte</b>: es más larga y más clara. Las otras son cortas y rápidas.</p>
<h3>Los tres patrones</h3><ul class="dates">
${fila('Fuerte al principio', oir('customer', 'CUS-to-mer') + ', ' + oir('manager', 'MAN-a-ger'))}
${fila('Fuerte en el medio', oir('decision', 'de-CI-sion') + ', ' + oir('important', 'im-POR-tant'))}
${fila('Fuerte al final', oir('understand', 'un-der-STAND') + ', ' + oir('engineer', 'en-gi-NEER'))}</ul>
<h3>Sustantivo o verbo: escucha la diferencia</h3><p>Algunas palabras se escriben igual y cambian la fuerza. El sustantivo la lleva adelante. El verbo, atrás. Toca una y después la otra.</p>
<ul class="dates">${NV.map(([w, n, nt, v, vt, dn, dv]) => fila(w, `${nvBtn(w, 'noun', dn, n)} sustantivo: ${nt} &nbsp; ${nvBtn(w, 'verb', dv, v)} verbo: ${vt}`)).join('')}</ul>
<p>We saw an <b>IN</b>crease in sales. We need to in<b>CREASE</b> sales.</p>
<h3>Palabras que engañan</h3><p>Las usamos todo el tiempo y no suenan como se leen. Primero dilas tú y después tócalas.</p><ul class="dates">
${fila(oir('focus'), 'FOH-kəs')}${fila(oir('says'), 'sez, una sílaba')}${fila(oir('said'), 'sed, una sílaba')}${fila(oir('busy'), 'BIZ-ee')}${fila(oir('business'), 'BIZ-nis, dos sílabas')}${fila(oir('colleague'), 'KOL-eeg, con la fuerza al principio')}</ul>
<h3>Antes del video: qué significa lo que vas a oír</h3><ul class="dates">
${fila('Syllable', 'Sílaba.')}${fila('Stressed', 'Con fuerza: larga y más alta.')}${fila('Unstressed', 'Sin fuerza: corta, rápida y más baja.')}${fila('Stress pattern', 'El dibujo de la palabra. DA-da-da es fuerte al principio; da-DA-da, fuerte en el medio.')}</ul>
<p class="small muted">Audio de increase, record y object: Dvortygirl, Wikimedia Commons, CC BY-SA 3.0 y dominio público.</p>`,
      items: () => mezclar(ACENTO).map(([w, ok]) => { const s = w.split('·'); return { txt: `<b>${esc(s.join(''))}</b>`, oir: { ox: s.join('') }, op: s.map((x, i) => s.map((y, j) => (i === j ? y.toUpperCase() : y)).join('-')), ok, exp: `La fuerza va en ${s[ok].toUpperCase()}.` }; }).concat(mezclar(VN).map(([f, w, op, ok, exp]) => ({ txt: esc(f), oir: { tts: f }, op, ok, exp }))), preg: '¿Dónde va la fuerza?' },
    connected: { grupo: 'La frase', titulo: 'Connected speech', sub: 'Cómo se unen las palabras', ej: 'turn it off', tipo: 'dictado',
      teoria: `<p>Cuando hablan rápido, las palabras no se dicen una por una: se unen. Por eso en una reunión entiendes cada palabra escrita, pero no cuando la escuchas.</p>
<p><span class="k">Unión:</span> consonante + vocal se pegan: <i>turn it off</i> → tur-ni-toff.<br><span class="k">Formas débiles:</span> to, of, can, for, and se achican: <i>going to</i> → gonna, <i>a cup of</i> → a cuppa.<br><span class="k">Elisión:</span> un sonido desaparece: <i>next week</i> → nex week.<br><span class="k">Asimilación:</span> dos sonidos se mezclan: <i>did you</i> → didja.<br><span class="k">T suave (americano):</span> entre vocales suena casi como una d rápida: <i>a lot of</i> → a lodda.</p>
<p class="small muted">Primero ves cómo se escribe y cómo suena, y lo escuchas en escenas reales. Después te pones a prueba: la dices rápido tú y comparas.</p>` },
    frase: { grupo: 'La frase', titulo: 'Qué palabras van fuertes y cuáles no', sub: 'Content words y function words', ej: 'We NEED to FINISH…', tipo: 'tap',
      teoria: `<p>En inglés, no todas las palabras de una frase suenan igual de fuerte. Unas llevan el mensaje y se dicen completas. Otras solo unen, y se dicen tan rápido que casi no se oyen. Por eso, a veces, sientes que se comieron palabras.</p>
<h3>Content words: van fuertes</h3><p>Son las que tienen el significado. Si dijeras solo estas, te entenderían igual.</p><ul class="dates">
${fila('Sustantivos', oirs('report client budget'))}${fila('Verbos principales', oirs('finish send need'))}${fila('Adjetivos y adverbios', oirs('new urgent important'))}${fila('Negaciones', 'not, don’t, can’t, won’t')}${fila('Palabras para preguntar', oirs('what when why'))}</ul>
<h3>Function words: van débiles</h3><p>Son las que unen a las otras. Se dicen cortas, bajitas y rápidas.</p><ul class="dates">
${fila('Artículos', 'a, an, the')}${fila('Preposiciones', 'to, of, for, at, with')}${fila('Auxiliares', 'is, are, was, have, can, will')}${fila('Pronombres', 'I, you, he, it, them')}${fila('Conectores', 'and, but, if')}</ul>
<h3>Cómo las distingues</h3><p>Imagina que mandas la frase en un mensaje muy corto y solo puedes dejar lo indispensable. Lo que dejas son las content words.</p>
<p>We <b>NEED</b> to <b>FINISH</b> the <b>REPORT</b> by <b>FRIDAY</b>. → Need, finish, report, Friday. ¿Se entiende? Esas llevan la fuerza.</p>
<p><span class="k">Ojo con can y can’t:</span> can va débil, casi «kən». Can’t va fuerte. I can <b>SEND</b> it: puedo. I <b>CAN’T SEND</b> it: no puedo. Si dices can con fuerza, pueden entender lo contrario.</p>
<h3>Antes del video: qué significa lo que vas a oír</h3><ul class="dates">
${fila('Stressed', 'Con fuerza: suena más larga y más alta.')}${fila('Unstressed', 'Sin fuerza: suena corta y más baja.')}${fila('Pitch', 'El tono de la voz. High es alto y low es bajo.')}${fila('Reduced', 'Achicada: pierde un sonido o cambia la vocal. Can pasa a «kən».')}${fila('Auxiliary o helping verb', 'El verbo que ayuda al principal: can, have, is.')}</ul>` }
  };

  // ---------- Acentos ----------
  // id, nombre, códigos de voz, YouGlish (null si no tiene), por qué cuesta, rasgos [qué pasa, ejemplo], expresiones típicas
  const AC = [
    ['in', 'Indio', ['en-IN'], null, 'Es uno de los acentos que más vas a escuchar en empresas globales (tecnología, finanzas, servicios compartidos) y de los que más cuestan: el ritmo es distinto al americano y al británico, y algunas consonantes suenan más duras.',
      [['Ritmo parejo', 'Cada sílaba tiene casi la misma fuerza, como en español. Las palabras chicas no se debilitan tanto: suena más «golpeado» y rápido.'], ['T y D «duras»', 'La lengua se curva hacia atrás: la t y la d suenan más fuertes y secas que en el americano (data, today).'], ['V y W parecidas', 'Muchas veces suenan igual: very y wary, vest y west.'], ['TH como t o d', 'think suena «tink» y this suena «dis».'], ['R suave y vocales claras', 'La r se toca levemente con la lengua y las vocales son más puras, sin schwa.'], ['Entonación', 'Sube y baja dentro de la frase de otra manera; a veces suena a pregunta cuando no lo es.']],
      ['Please do the needful. (= Por favor, encárgate.)', 'Kindly revert by Monday. (= Respóndeme antes del lunes.)', 'Can we prepone the meeting? (= adelantar la reunión)', 'I have a doubt about the report. (= tengo una pregunta)', 'He is out of station this week. (= está de viaje)'],
      ['Can we prepone the meeting to Tuesday?', 'I have a doubt about the data in this report.', 'Kindly revert with the updated numbers.', 'We will do the needful and get back to you.']],
    ['us', 'Americano', ['en-US'], 'us', 'Es el que más escuchas en series y en reuniones con Estados Unidos. Cuesta porque une mucho las palabras y suaviza la T.',
      [['La R siempre suena', 'También después de vocal: car, work, better.'], ['T suave', 'Entre vocales suena como una d rápida: water → «wader», a lot of → «a lodda».'], ['Se come sonidos', 'gonna, wanna, kinda: las formas débiles son la regla en el habla rápida.'], ['La /æ/', 'can\'t, ask, plan con la a nasal y abierta.']],
      ['Let\'s touch base next week.', 'I\'ll circle back on that.', 'Can you loop me in?'],
      ['I\'m gonna get back to you later today.', 'Let\'s touch base next week about the budget.', 'Can you loop me in on that email?', 'We got a lot of work to do.']],
    ['gb', 'Británico', ['en-GB'], 'uk', 'Es el que suele aparecer en Europa y en empresas con sede en Londres. Cuesta porque la R desaparece y la T a veces se corta.',
      [['La R no suena después de vocal', 'car suena «ca», work suena «wɜːk», better suena «betta».'], ['T clara o cortada', 'Se pronuncia bien clara (better) o se corta en la garganta: bottle → «bo\'le».'], ['La /ɑː/ larga', 'can\'t, ask, plant con una a larga y de atrás.'], ['Más formal y con rodeos', 'Mucho «I was wondering if…», «would you mind…».']],
      ['I was wondering if you could…', 'Shall we crack on?', 'Cheers! (= gracias)'],
      ['I was wondering if you could send me the report.', 'Shall we crack on with the next point?', 'That\'s quite a good idea, actually.', 'Would you mind sharing your screen?']],
    ['au', 'Australiano', ['en-AU'], 'aus', 'Aparece en empresas de minería, energía y servicios con Asia-Pacífico. Cuesta porque las vocales cambian bastante y la frase sube al final.',
      [['Vocales corridas', 'day suena casi como «die», mate como «mite».'], ['Frase que sube al final', 'Muchas afirmaciones terminan subiendo, como si fueran preguntas.'], ['R muda', 'Como el británico: la r después de vocal no suena.'], ['Palabras acortadas', 'arvo (afternoon), brekkie (breakfast), no worries.']],
      ['No worries. (= no hay problema)', 'See you this arvo. (= esta tarde)', 'How are you going? (= ¿cómo estás?)'],
      ['No worries, I\'ll send it this afternoon.', 'How are you going with the project?', 'Let\'s have a chat later today.', 'The data looks great, mate.']],
    ['ie', 'Irlandés', ['en-IE'], 'ie', 'Muy presente en empresas de tecnología con oficinas en Dublín. Cuesta por el ritmo cantado y la TH.',
      [['Ritmo cantado', 'La entonación sube y baja más que en el británico.'], ['TH como t o d', 'three suena «tree», that suena «dat».'], ['La R sí suena', 'Como el americano: car, work.']],
      ['Grand. (= bien, perfecto)', 'I\'m after sending it. (= acabo de mandarlo)'],
      ['That\'s grand, I\'ll send it now.', 'I think the three of us should meet.', 'We\'re after finishing the report.']]
  ];
  const NONAT = `<p>Muchas de tus reuniones son con colegas que <b>tampoco son nativos</b>: brasileños, franceses, alemanes, chinos, indios. Ahí la clave no es «entender el acento perfecto», sino:</p><ul class="dates"><li><b>Buscar las palabras clave</b><span>Escucha los sustantivos y verbos con fuerza, no cada palabra.</span></li><li><b>Pedir que repitan sin culpa</b><span>Sorry, could you say that again? · Just to make sure I got it right, you mean…?</span></li><li><b>Confirmar por escrito</b><span>Let me summarize what we agreed in an email.</span></li></ul>`;
  const vozDe = (codigos) => { const vs = (window.speechSynthesis && speechSynthesis.getVoices()) || []; for (const c of codigos) { const v = vs.find((x) => x.lang.replace('_', '-').toLowerCase() === c.toLowerCase()); if (v) return v; } return null; };
  function decirCon(t, v, lento) { if (!window.speechSynthesis || !v) return false; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.voice = v; u.lang = v.lang; u.rate = lento ? 0.75 : 1; speechSynthesis.speak(u); return true; }

  M.acentos = { grupo: 'Acentos', titulo: 'Acentos de reunión', sub: 'Indio, americano, británico…', ej: 'do the needful', tipo: 'acentos',
    teoria: `<p>Entender a un colega no depende solo de tu inglés: depende de cuánto escuchaste <b>su</b> acento. El oído se entrena. Elige el acento de las personas con las que trabajas, lee por qué cuesta, escúchalo y ponlo a prueba.</p><p class="small muted">Todo lo que escuchas acá son personas reales: recortes cortos de videos con hablantes de cada acento.</p>` };

  // Lo que se busca en las escenas reales de cada acento (palabras cortas y frecuentes, para que haya muchos recortes).
  const AC_Q = { in: ['ideas change states', 'invest in your human capital', 'more than a billion people', 'growth and democracy'], us: ['get back to you', 'a lot of', 'water', 'better'], gb: ['I was wondering', 'quite', 'water', 'better'], au: ['no worries', 'today', 'mate', 'how are you going'], ie: ['grand', 'three', 'think'] };
  function acentosHTML() {
    return `${AC.map(([id, n, cod, ygc, por, rasgos, expr]) => `<details class="card acento" data-ac="${id}"><summary><h3>${esc(n)}</h3></summary>
<p>${esc(por)}</p><h4>Cómo reconocerlo</h4><ul class="dates">${rasgos.map(([a, b]) => `<li><b>${esc(a)}</b><span>${esc(b)}</span></li>`).join('')}</ul>
<h4>Expresiones que vas a escuchar</h4><ul>${expr.map((e) => `<li>${esc(e)}</li>`).join('')}</ul>
<h4>Escúchalo en personas reales</h4>
<p class="small muted">${id === 'in' ? 'Nandan Nilekani, empresario indio, en su charla TED (la misma de tu clase Your Key Speaker).' : 'Recortes cortos de videos reales con personas de este acento.'} Toca una frase: se ve solo ese pedacito. Escúchala dos o tres veces y repítela imitando el ritmo.</p>
${(AC_Q[id] || []).filter((q) => clipDe(q, ygc || id)).length ? `<div class="frases">${(AC_Q[id] || []).filter((q) => clipDe(q, ygc || id)).map((q) => `<div class="fr"><span><i>${esc((clipDe(q, ygc || id).t) || q)}</i></span>${escena(q, ygc || id, '🎬 Escuchar')}</div>`).join('')}</div>` : '<p class="small muted">Estamos sumando las escenas de este acento.</p>'}
<p class="small muted">Si en tu trabajo tienes colegas con este acento, elige a uno como tu Key Speaker.</p></details>`).join('')}
<section class="card"><h3>Colegas que no son nativos</h3>${NONAT}</section>`;
  }
  function acentosMount() {}

  // ---------- Vistas ----------
  function cards(solo) {
    // Connected speech queda oculto hasta tener los clips reales bien cortados (Flor, 12/12).
    return ['La palabra', 'La frase'].map((g, k) => solo && g !== solo ? '' : `<section class="card"><span class="eyebrow">${k ? 'Clase 5' : 'Clase 4'}</span><h3>${k ? 'La frase: qué palabras llevan la fuerza' : 'La palabra: letras mudas, finales y acento'}</h3><div class="sonidos">${Object.entries(M).filter(([id, m]) => m.grupo === g && id !== 'connected' && id !== 'acentos').map(([id, m]) => `<a class="sonido" href="#pronuncia/${id}"><b>${esc(m.titulo)}</b><span class="small muted">${esc(m.sub)}</span><span class="small muted"><i>${esc(m.ej)}</i></span></a>`).join('')}</div></section>`).join('');
  }
  function html(id) {
    const m = M[id];
    const zona = m.tipo === 'acentos' ? acentosHTML() : m.tipo === 'dictado'
      ? `<section class="card"><span class="eyebrow">Escucha, escribe y repite</span><div id="pz"></div></section>`
      : m.tipo === 'tap'
        ? `<section class="card"><span class="eyebrow">Practica</span><h3>Toca las palabras que llevan fuerza</h3><div id="pz"></div></section>`
        : `<section class="card"><span class="eyebrow">Practica</span><h3>${esc(m.preg)}</h3><div id="pz">${eleccion(m)}</div></section>`;
    return `<div class="head"><div><p><a class="linkbtn small" href="#pronuncia">← Practica tu pronunciación</a></p><span class="eyebrow">${esc(m.grupo)} · Módulo 4</span><h1>${esc(m.titulo)}</h1></div></div>
<section class="card"><span class="eyebrow">Cómo funciona</span>${m.teoria}${window.ATW_PRONVID ? window.ATW_PRONVID.mas(id) : ''}</section>${window.ATW_PRONVID ? window.ATW_PRONVID.html(id) : ''}${zona}`;
  }

  // La -ED y la -S: la alumna elige practicar con sonido (solo palabras con audio real) o sin sonido (todas) (Flor, 15/12).
  const eleccion = (m) => {
    if (!m.elige) return '<div class="row"><button type="button" class="btn" id="pz-go">Empezar</button></div>';
    const con = m.elige.filter(([w]) => OX_OK.has(w)).length;
    return `<p class="muted small">¿Cómo quieres practicar?</p><div class="row">${con >= 5 ? `<button type="button" class="btn" id="pz-son">🔊 Con sonido · ${con} palabras</button>` : ''}<button type="button" class="btn${con >= 5 ? ' ghost' : ''}" id="pz-go">Sin sonido · ${m.elige.length} palabras</button></div>`;
  };
  function quiz(zona, items) {
    let i = 0, bien = 0;
    const ronda = () => {
      if (i >= items.length) {
        zona.innerHTML = `<h3>${bien} de ${items.length}</h3><p class="muted small">${bien / items.length >= 0.8 ? '¡Muy bien! Ahora dilas en voz alta, de a una.' : 'Vuelve a leer «Cómo funciona» y juega otra vez: con cada vuelta tu oído se acostumbra.'}</p><div class="row"><button type="button" class="btn ghost" id="pz-otra">Otra vez</button></div>`;
        $('#pz-otra', zona).onclick = () => quiz(zona, items.map((x) => x).sort(() => Math.random() - 0.5));
        return;
      }
      const it = items[i];
      const ox = it.oir.mudo ? null : (it.oir.ox || (it.oir.tts && OX_OK.has(it.oir.tts.toLowerCase()) ? it.oir.tts : null));
      const oir = ox ? play(ox) : '';
      zona.innerHTML = `<p class="small muted">${i + 1} de ${items.length}</p><p class="pz-txt">${it.txt} ${oir}</p><div class="opciones">${it.op.map((o, k) => `<button type="button" class="btn ghost op" data-k="${k}">${esc(o)}</button>`).join('')}</div><p class="small" id="pz-fb"></p>`;
      if (ox) oxford(ox);
      $$('.op', zona).forEach((b) => (b.onclick = () => {
        $$('.op', zona).forEach((x) => (x.disabled = true));
        const k = +b.dataset.k, si = k === it.ok;
        if (si) bien++;
        b.classList.add(si ? 'si' : 'no'); if (!si) $$('.op', zona)[it.ok].classList.add('si');
        const real = it.oir.tts ? `<div>${escena(it.oir.tts.split(' ').length > 3 ? it.oir.tts.replace(/[.?!]/g, '').split(' ').filter((w) => w.length > 3).slice(0, 2).join(' ') : it.oir.tts.replace(/[.?!]/g, ''), null, '🎬 Escúchala en una escena real')}</div>` : '';
        $('#pz-fb', zona).innerHTML = (si ? '✓ ' : '') + esc(it.exp) + real + ` <button type="button" class="linkbtn small" id="pz-sig">Siguiente →</button>`;
        $('#pz-sig', zona).onclick = () => { i++; ronda(); };
      }));
    };
    ronda();
  }

  // Lo que se busca en las escenas reales de cada frase de connected speech (en el mismo orden que CS).
  const CS_Q = ['going to send', 'what do you think', 'did you get my', 'cup of coffee', 'get back to you', 'I don\'t know', 'want to join', 'got to go', 'give me a minute', 'do you want to', 'what are you working on', 'kind of', 'a lot of work', 'next week', 'last month', 'turn it off', 'pick it up', 'have a look at it'];
  function dictado(zona) {
    // Ejemplos (escrito vs. cómo suena) con escenas reales, después la práctica.
    zona.innerHTML = `<h3>Escúchalo en personas reales</h3><p class="muted small">Arriba, cómo se escribe; abajo, cómo suena cuando hablan rápido. Toca «Escena real» y escucha cómo lo dicen personas nativas en videos reales. Repítela imitando el ritmo.</p>
<div class="csl">${CS.map(([f, voz, suena, fen, que], k) => `<div class="cs"><span class="tag">${esc(fen)}</span><span class="cs-esc">${esc(f)}</span><span class="cs-sue">${esc(suena)}</span><span class="small muted">${esc(que)}</span>${escena(CS_Q[k] || f, null, '🎬 Escena real')}</div>`).join('')}</div>
<div class="row"><button type="button" class="btn" id="pz-prueba">Ponte a prueba</button></div>`;
    $('#pz-prueba', zona).onclick = () => prueba(zona);
  }
  function prueba(zona) {
    const orden = mezclar(CS.map((x, k) => k)); let i = 0;
    const ronda = () => {
      const k = orden[i % orden.length], [f, voz, suena, fen, que] = CS[k];
      zona.innerHTML = `<p class="small muted">Frase ${i % orden.length + 1} de ${orden.length}</p><h3>¿Cómo suena rápido?</h3><p class="pz-txt">${esc(f)}</p><p class="muted small">Dila en voz alta como la dirías rápido, uniendo y achicando lo que se pueda. Después mira cómo suena y compara con la escena real.</p>
<div class="row"><button type="button" class="btn" id="pz-ver">Ver cómo suena</button></div><div id="pz-fb" class="small"></div>`;
      const mostrar = () => {
        $('#pz-fb', zona).innerHTML = `<p>Así suena: <b class="cs-sue">${esc(suena)}</b> <span class="muted">· ${esc(fen)}: ${esc(que)}</span></p><div>${escena(CS_Q[k] || f, null, '🎬 Escúchala en una escena real')}</div>
${SR ? `<div class="row"><button type="button" class="btn ghost sm" id="pz-mic">🎤 Dila tú, unida</button><span id="pz-mr"></span></div>` : '<p class="muted">Repítela en voz alta tres veces, uniendo las palabras como la escuchaste.</p>'}
<div class="row"><button type="button" class="btn sm" id="pz-sig">Siguiente frase →</button></div>`;
        $('#pz-sig', zona).onclick = () => { i++; ronda(); };
        const mic = $('#pz-mic', zona);
        if (mic) mic.onclick = async () => {
          mic.disabled = true; $('#pz-mr', zona).textContent = 'Te escucho…';
          try { const a = await escuchar(); const okk = a.some((x) => norm(x) === norm(f)); $('#pz-mr', zona).innerHTML = okk ? '✓ Se entendió perfecto' : `Entendió: <b>${esc(a[0])}</b>. Prueba otra vez, uniendo las palabras.`; }
          catch (e) { $('#pz-mr', zona).textContent = 'No te escuché. Toca y dila otra vez.'; }
          mic.disabled = false;
        };
      };
      $('#pz-ver', zona).onclick = mostrar;
    };
    ronda();
  }

  function tap(zona) {
    const items = mezclar(FRASE); let i = 0;
    const ronda = () => {
      const [f, fuertes] = items[i % items.length];
      const pal = f.replace(/[.?!]/g, '').split(' ');
      const clave = new Set(fuertes.map((x) => x.toLowerCase()));
      zona.innerHTML = `<p class="small muted">Frase ${i % items.length + 1} de ${items.length}</p><div class="tapw">${pal.map((w, k) => `<button type="button" class="tw" data-k="${k}" aria-pressed="false">${esc(w)}</button>`).join('')}</div><div class="row"><button type="button" class="btn" id="pz-ver">Ver</button></div><div id="pz-fb" class="small"></div>`;
      $$('.tw', zona).forEach((b) => (b.onclick = () => b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true')));
      $('#pz-ver', zona).onclick = () => {
        let ok = 0, mal = 0;
        $$('.tw', zona).forEach((b) => { const w = pal[+b.dataset.k].toLowerCase(), es = clave.has(w), marc = b.getAttribute('aria-pressed') === 'true'; b.disabled = true; b.classList.add(es ? 'fuerte' : 'debil'); if (es && marc) ok++; if (marc !== es) mal++; });
        $('#pz-fb', zona).innerHTML = `<p>${mal === 0 ? '✓ ¡Perfecto!' : 'Mira las que llevan fuerza (en color).'} Ahora dila en voz alta destacando solo esas: <b>${esc(pal.map((w) => (clave.has(w.toLowerCase()) ? w.toUpperCase() : w.toLowerCase())).join(' '))}</b></p><div>${escena(f.replace(/[.?!]/g, '').split(' ').slice(0, 4).join(' '), null, '🎬 Escucha la fuerza en una escena real')}</div><div class="row"><button type="button" class="btn sm" id="pz-sig">Siguiente →</button></div>`;
        $('#pz-sig', zona).onclick = () => { i++; ronda(); };
      };
    };
    ronda();
  }

  function mount(id) {
    const m = M[id], zona = $('#pz');
    if (!window.__atwPracClick) {
      window.__atwPracClick = 1;
      document.addEventListener('click', (e) => {
        const nv = e.target.closest('.pa-url'); if (nv) { try { if (rep) rep.pause(); } catch (x) {} const a = new Audio(nv.dataset.u); rep = a; const tocar = () => { if (rep === a) a.play().catch(() => {}); }; if (window.ATW_DESPIERTA) window.ATW_DESPIERTA().then(tocar); else tocar(); return; }
        const o = e.target.closest('.pa-ox'); if (o) return oxford(o.dataset.w);
        const s = e.target.closest('.esc-btn'); if (s) return abrirEscena(s);
      });
    }
    if (m.tipo === 'acentos') return acentosMount();
    if (m.tipo === 'dictado') return dictado(zona);
    if (m.tipo === 'tap') return tap(zona);
    if ($('#pz-go')) $('#pz-go').onclick = () => quiz(zona, m.items(false));
    if ($('#pz-son')) $('#pz-son').onclick = () => quiz(zona, m.items(true));
  }

  window.ATW_PRAC = { tiene: (id) => !!M[id] && id !== 'connected' && id !== 'acentos', html, mount, cards, palabras: () => [...new Set(VIBRA.map((x) => x[0]).concat(SUF.map((x) => x[0]), MUDAS.map((x) => x[0]), ACENTO.map((x) => x[0].split('·').join(''))))] };
})();
