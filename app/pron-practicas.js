// AT WORK · Pronunciación: práctica de la palabra y la frase (M4).
// ¿Vibra o no vibra?, la -ED, la -S, sufijos, letras mudas, acento de palabra, connected speech y acento de frase.
// Palabras sueltas: audio nativo de Oxford. Formas con -ED/-S y frases: voz en inglés del dispositivo + link a videos reales.
(function () {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const AUD = (w, v) => `https://ssl.gstatic.com/dictionary/static/sounds/oxford/${w.toLowerCase()}--_${v}_1.mp3`;
  const yg = (t) => `https://youglish.com/pronounce/${encodeURIComponent(t.replace(/[.?!,]/g, ''))}/english`;
  let rep = null;
  function oxford(w) { try { if (rep) rep.pause(); } catch (e) {} rep = new Audio(AUD(w, Math.random() < 0.5 ? 'us' : 'gb')); rep.play().catch(() => {}); }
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
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  function escuchar() {
    return new Promise((ok, mal) => {
      if (!SR) return mal(new Error('sin-dictado'));
      const r = new SR(); r.lang = 'en-US'; r.interimResults = false; r.maxAlternatives = 3; let listo = false;
      r.onresult = (e) => { listo = true; ok([...e.results[0]].map((a) => a.transcript.trim())); };
      r.onerror = (e) => { if (!listo) mal(new Error(e.error || 'error')); };
      r.onend = () => { if (!listo) mal(new Error('silencio')); };
      r.start();
    });
  }
  const norm = (s) => String(s).toLowerCase().replace(/’/g, "'").replace(/[^a-z0-9' ]/g, ' ').replace(/\s+/g, ' ').trim();
  const mezclar = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
  const play = (w) => `<button type="button" class="pa pa-ox" data-w="${esc(w)}" aria-label="Escuchar ${esc(w)}">▶</button>`;
  const say = (t, lbl) => `<button type="button" class="pa pa-tts" data-t="${esc(t)}" aria-label="Escuchar">${lbl || '▶'}</button>`;

  // ---------- Contenido ----------
  const VIBRA = [['stop', 0], ['call', 1], ['work', 0], ['plan', 1], ['check', 0], ['change', 1], ['laugh', 0], ['love', 1], ['price', 0], ['size', 1], ['wish', 0], ['need', 1], ['help', 0], ['agree', 1], ['fix', 0], ['job', 1]];
  const ED = [['worked', 0], ['called', 1], ['needed', 2], ['stopped', 0], ['planned', 1], ['started', 2], ['helped', 0], ['agreed', 1], ['decided', 2], ['fixed', 0], ['changed', 1], ['reported', 2], ['finished', 0], ['delivered', 1], ['updated', 2], ['asked', 0], ['explained', 1], ['wanted', 2], ['discussed', 0], ['closed', 1]];
  const ES = [['meetings', 1], ['reports', 0], ['changes', 2], ['cups', 0], ['plans', 1], ['emails', 1], ['budgets', 0], ['offices', 2], ['works', 0], ['calls', 1], ['boxes', 2], ['clients', 0], ['goals', 1], ['processes', 2], ['months', 0], ['days', 1], ['wishes', 2], ['helps', 0], ['pages', 2], ['agrees', 1]];
  // palabra, terminación, opción correcta, opción incorrecta, explicación
  const SUF = [
    ['decision', '-sion', '/ʒən/ (vibra)', '/ʃən/', 'Después de vocal, -sion vibra: decision, revision, vision.'],
    ['revision', '-sion', '/ʒən/ (vibra)', '/ʃən/', 'Después de vocal, -sion vibra.'],
    ['discussion', '-ssion', '/ʃən/', '/ʒən/ (vibra)', 'Con ss, o después de consonante, suena /ʃən/: discussion, extension.'],
    ['information', '-tion', '/ʃən/', '/sion/ como en español', '-tion siempre suena /ʃən/, nunca «sion».'],
    ['solution', '-tion', '/ʃən/', '/sion/ como en español', '-tion siempre suena /ʃən/.'],
    ['future', '-ture', '/tʃə/', '/tur/', '-ture suena /tʃə/, como «cha» débil: future, culture, picture.'],
    ['culture', '-ture', '/tʃə/', '/tur/', '-ture suena /tʃə/.'],
    ['measure', '-sure', '/ʒə/ (vibra)', '/sur/', 'Después de vocal, -sure suena /ʒə/: measure, pleasure, exposure.'],
    ['pressure', '-ssure', '/ʃə/', '/ʒə/ (vibra)', 'Con ss suena /ʃə/: pressure, assure.'],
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
  // frase, fenómeno, cómo suena
  const CS = [
    ['Turn it off.', 'Unión', 'tur-ni-toff'], ['Can I have a look at it?', 'Unión y formas débiles', 'c\'nai have a loo-ka-tit'], ['I\'ll check it out.', 'Unión', 'che-ki-tout'],
    ['I\'m going to send it.', 'Formas débiles', 'I\'m gonna send it'], ['What do you think?', 'Asimilación', 'whaddaya think'], ['I don\'t know.', 'Reducción', 'I dunno'],
    ['Next week works for me.', 'Elisión', 'nex week'], ['Let me get back to you.', 'Formas débiles', 'lemme get back t\'you'], ['Did you get my email?', 'Asimilación', 'didja get my email'],
    ['Would you like a cup of coffee?', 'Asimilación y formas débiles', 'wouldja like a cuppa coffee'], ['It\'s a lot of work.', 'T suave (americano)', 'it\'s a lodda work'], ['We need to talk about it.', 'Unión y formas débiles', 'we need t\'talk a-bou-dit'],
    ['Could you send it to me?', 'Asimilación', 'couldja send it t\'me'], ['Last month was better.', 'Elisión y T suave', 'las month was bedder'], ['Pick it up on Tuesday.', 'Unión', 'pi-ki-tu-pon Tuesday']
  ];
  const FRASE = [['We need to finish the report by Friday.', ['need', 'finish', 'report', 'Friday']], ['Can you send me the latest numbers?', ['send', 'latest', 'numbers']], ['I think we should move the meeting.', ['think', 'move', 'meeting']], ['The budget is higher than last year.', ['budget', 'higher', 'last', 'year']], ['Let\'s talk about it tomorrow.', ['talk', 'tomorrow']], ['We didn\'t get the approval.', ['didn\'t', 'approval']], ['Could you share your screen?', ['share', 'screen']], ['The client wants a new proposal.', ['client', 'wants', 'new', 'proposal']]];

  const M = {
    vibra: { grupo: 'La palabra', titulo: '¿Vibra o no vibra?', sub: 'Sonidos sonoros y sordos', ej: 'love · laugh',
      teoria: `<p>Pon la mano en la garganta y di una s larga: no vibra. Ahora una z larga: vibra. Esa es la diferencia entre un sonido <b>sordo</b> y uno <b>sonoro</b>.</p>
<p><span class="k">Sordos (no vibran):</span> p, t, k, f, s, sh /ʃ/, ch /tʃ/, th /θ/, h.<br><span class="k">Sonoros (vibran):</span> b, d, g, v, z, /ʒ/, j /dʒ/, th /ð/, m, n, ng, l, r, w, y y todas las vocales.</p>
<p><span class="k">Por qué importa:</span> el último sonido de la palabra decide cómo suena la -ED y la -S. Y antes de un sonido sonoro la vocal se alarga: <i>bet</i> / <i>bed</i>.</p>`,
      items: () => mezclar(VIBRA).map(([w, ok]) => ({ txt: `<b>${esc(w)}</b>`, oir: { ox: w }, op: ['No vibra (sordo)', 'Vibra (sonoro)'], ok, exp: ok ? 'Termina en un sonido sonoro: vibra.' : 'Termina en un sonido sordo: no vibra.' })), preg: '¿El último sonido vibra?' },
    ed: { grupo: 'La palabra', titulo: 'La -ED', sub: '/t/, /d/ o /ɪd/', ej: 'worked · called · needed',
      teoria: `<p>La -ED tiene tres sonidos y casi nunca suena «ed».</p><p><span class="k">/ɪd/</span> (una sílaba más) si el verbo termina en t o d: <i>started, needed</i>.<br><span class="k">/t/</span> si termina en un sonido sordo: <i>worked, stopped, fixed</i>.<br><span class="k">/d/</span> si termina en un sonido sonoro: <i>called, planned, agreed</i>.</p>`,
      items: () => mezclar(ED).map(([w, ok]) => ({ txt: `<b>${esc(w)}</b>`, oir: { tts: w }, op: ['/t/', '/d/', '/ɪd/'], ok, exp: ['Termina en sonido sordo: /t/, sin sílaba extra.', 'Termina en sonido sonoro: /d/, sin sílaba extra.', 'Termina en t o d: /ɪd/, una sílaba más.'][ok] })), preg: '¿Cómo suena la -ED?' },
    es: { grupo: 'La palabra', titulo: 'La -S y la -ES', sub: '/s/, /z/ o /ɪz/', ej: 'reports · meetings · changes',
      teoria: `<p>La -S del plural, de la tercera persona y del posesivo tiene tres sonidos.</p><p><span class="k">/ɪz/</span> (una sílaba más) después de s, z, sh, ch, j: <i>changes, offices, boxes</i>.<br><span class="k">/s/</span> después de un sonido sordo: <i>reports, cups, months</i>.<br><span class="k">/z/</span> después de un sonido sonoro: <i>meetings, plans, calls</i>.</p>`,
      items: () => mezclar(ES).map(([w, ok]) => ({ txt: `<b>${esc(w)}</b>`, oir: { tts: w }, op: ['/s/', '/z/', '/ɪz/'], ok, exp: ['Después de un sonido sordo: /s/.', 'Después de un sonido sonoro: /z/, vibra.', 'Después de s, z, sh, ch o j: /ɪz/, una sílaba más.'][ok] })), preg: '¿Cómo suena la -S?' },
    sufijos: { grupo: 'La palabra', titulo: 'Los sufijos', sub: '-tion, -ture, -age, -ous…', ej: 'information · future',
      teoria: `<p>Los finales de palabra en inglés casi nunca suenan como se escriben, y casi nunca llevan la fuerza. Eso es lo que más delata el español.</p><p>-tion /ʃən/ · -sion /ʒən/ o /ʃən/ · -ture /tʃə/ · -sure /ʒə/ · -age /ɪdʒ/ · -ous /əs/ · -ible /əbl/ · -cial y -tial /ʃəl/ · -al /əl/ · -ism /ɪzəm/</p>`,
      items: () => mezclar(SUF).map(([w, s, ok, mal, exp]) => { const op = mezclar([ok, mal]); return { txt: `<b>${esc(w)}</b> <span class="muted small">(${esc(s)})</span>`, oir: { ox: w }, op, ok: op.indexOf(ok), exp }; }), preg: '¿Cómo suena el final?' },
    mudas: { grupo: 'La palabra', titulo: 'Letras mudas', sub: 'Se escriben, no suenan', ej: 'doubt · listen',
      teoria: `<p>Muchas palabras tienen letras que se escriben pero no se pronuncian: la b de <i>doubt</i>, la t de <i>listen</i>, la k de <i>know</i>, la l de <i>talk</i>. Si las pronuncias, la palabra se vuelve difícil de reconocer.</p>`,
      items: () => mezclar(MUDAS).map(([w, ok, op]) => { const o = mezclar(op); return { txt: `<b>${esc(w)}</b>`, oir: { ox: w }, op: o, ok: o.indexOf(ok), exp: `En ${w}, la ${ok} no suena.` }; }), preg: '¿Qué letra no suena?' },
    acento: { grupo: 'La palabra', titulo: 'Acento en las palabras', sub: 'Dónde va la fuerza', ej: 'de-VEL-op',
      teoria: `<p>Puedes decir todos los sonidos bien y que igual no te entiendan si pones la fuerza en la sílaba equivocada. La sílaba fuerte es más larga y más clara; las otras se debilitan (muchas veces en schwa).</p><p><span class="k">Ojo con los pares:</span> muchas palabras son sustantivo con la fuerza adelante y verbo con la fuerza atrás: an IN-crease / to in-CREASE.</p>`,
      items: () => mezclar(ACENTO).map(([w, ok]) => { const s = w.split('·'); return { txt: `<b>${esc(s.join(''))}</b>`, oir: { ox: s.join('') }, op: s.map((x, i) => s.map((y, j) => (i === j ? y.toUpperCase() : y)).join('-')), ok, exp: `La fuerza va en ${s[ok].toUpperCase()}.` }; }).concat(mezclar(VN).map(([f, w, op, ok, exp]) => ({ txt: esc(f), oir: { tts: f }, op, ok, exp }))), preg: '¿Dónde va la fuerza?' },
    connected: { grupo: 'La frase', titulo: 'Connected speech', sub: 'Cómo se unen las palabras', ej: 'turn it off', tipo: 'dictado',
      teoria: `<p>Cuando hablan rápido, las palabras no se dicen una por una: se unen. Por eso en una reunión entiendes cada palabra escrita, pero no cuando la escuchas.</p>
<p><span class="k">Unión:</span> consonante + vocal se pegan: <i>turn it off</i> → tur-ni-toff.<br><span class="k">Formas débiles:</span> to, of, can, for, and se achican: <i>going to</i> → gonna, <i>a cup of</i> → a cuppa.<br><span class="k">Elisión:</span> un sonido desaparece: <i>next week</i> → nex week.<br><span class="k">Asimilación:</span> dos sonidos se mezclan: <i>did you</i> → didja.<br><span class="k">T suave (americano):</span> entre vocales suena casi como una d rápida: <i>a lot of</i> → a lodda.</p>
<p class="small muted">Escuchas la frase, escribes lo que entendiste y la repites. El link «en videos reales» te muestra a personas nativas diciéndola.</p>` },
    frase: { grupo: 'La frase', titulo: 'Acento de frase', sub: 'Qué palabras llevan la fuerza', ej: 'We NEED to FINISH…', tipo: 'tap',
      teoria: `<p>En una frase no todas las palabras pesan igual. Llevan la fuerza las palabras con contenido: sustantivos, verbos principales, adjetivos, adverbios y las negaciones. Las pequeñas (the, a, to, of, can, is, you) se dicen rápido y débiles.</p><p>Si le das la misma fuerza a todo, el mensaje se pierde. Si destacas las palabras clave, te entienden aunque tengas acento.</p>` }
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
    teoria: `<p>Entender a un colega no depende solo de tu inglés: depende de cuánto escuchaste <b>su</b> acento. El oído se entrena. Elige el acento de las personas con las que trabajas, lee por qué cuesta, escúchalo y ponlo a prueba.</p><p class="small muted">Las frases se escuchan con las voces en inglés de tu celular o tu computadora: en el celular suele haber más acentos. Los links «en videos reales» te muestran a personas de ese acento.</p>` };

  function acentosHTML() {
    return `<section class="card"><span class="eyebrow">¿Qué acento es?</span><h3>Pon a prueba tu oído</h3><p class="muted small">Escuchas una frase y eliges de qué acento es.</p><div id="ac-juego"><div class="row"><button type="button" class="btn" id="ac-go">Empezar</button></div></div></section>
${AC.map(([id, n, cod, ygc, por, rasgos, expr, frases]) => `<details class="card acento" data-ac="${id}"><summary><h3>${esc(n)}</h3><span class="small muted ac-voz" data-cod="${esc(cod.join(','))}"></span></summary>
<p>${esc(por)}</p><h4>Cómo reconocerlo</h4><ul class="dates">${rasgos.map(([a, b]) => `<li><b>${esc(a)}</b><span>${esc(b)}</span></li>`).join('')}</ul>
<h4>Expresiones que vas a escuchar</h4><ul>${expr.map((e) => `<li>${esc(e)}</li>`).join('')}</ul>
<h4>Escúchalo</h4><div class="frases">${frases.map((f) => `<div class="fr"><span>${esc(f)}</span><button type="button" class="pa ac-say" data-cod="${esc(cod.join(','))}" data-t="${esc(f)}">▶</button><button type="button" class="pa ac-say" data-lento="1" data-cod="${esc(cod.join(','))}" data-t="${esc(f)}">🐢</button>${ygc ? `<a class="small" href="${yg(f.split(' ').slice(0, 4).join(' '))}${ygc ? '/' + ygc : ''}" target="_blank" rel="noopener">▶ en videos reales</a>` : ''}</div>`).join('')}</div>
${id === 'in' ? '<p class="small">Para escuchar a una persona real: <a href="https://www.ted.com/talks/nandan_nilekani_ideas_for_india_s_future" target="_blank" rel="noopener">la charla TED de Nandan Nilekani</a>, la misma de tu clase Your Key Speaker. Escucha 30 segundos, dos veces, y después haz shadowing.</p>' : ''}
<p class="small muted">Practica: escucha cada frase, escríbela y repítela imitando el ritmo. Si en tu trabajo tienes colegas con este acento, elige a uno como tu Key Speaker.</p></details>`).join('')}
<section class="card"><h3>Colegas que no son nativos</h3>${NONAT}</section>`;
  }

  function acentosMount() {
    const marcar = () => $$('.ac-voz').forEach((s) => { s.textContent = vozDe(s.dataset.cod.split(',')) ? '✓ Tu dispositivo tiene esta voz' : 'Tu dispositivo no tiene esta voz: usa los videos reales'; });
    marcar(); setTimeout(marcar, 800); setTimeout(marcar, 2500);
    if (window.speechSynthesis && speechSynthesis.addEventListener) speechSynthesis.addEventListener('voiceschanged', marcar);
    $$('.ac-say').forEach((b) => (b.onclick = () => { const v = vozDe(b.dataset.cod.split(',')); if (!decirCon(b.dataset.t, v, !!b.dataset.lento)) b.insertAdjacentHTML('afterend', '<span class="small muted"> (sin voz en este dispositivo)</span>'); }));
    const z = $('#ac-juego');
    $('#ac-go').onclick = function jugar() {
      const disp = AC.filter((a) => vozDe(a[2]));
      if (disp.length < 2) { z.innerHTML = '<p class="muted small">Tu dispositivo tiene una sola voz en inglés, así que este juego no funciona acá. Pruébalo desde el celular (Android o iPhone suelen tener varios acentos) o escucha los videos reales de cada acento.</p>'; return; }
      let i = 0, bien = 0; const rondas = Array.from({ length: 8 }, () => { const a = disp[Math.floor(Math.random() * disp.length)]; return { a, f: a[7][Math.floor(Math.random() * a[7].length)] }; });
      const ronda = () => {
        if (i >= rondas.length) { z.innerHTML = `<h3>${bien} de ${rondas.length}</h3><p class="muted small">Cuantos más acentos escuches, más fácil se vuelve. Abre el acento de tus colegas y escucha sus frases.</p><div class="row"><button type="button" class="btn ghost" id="ac-go">Otra vez</button></div>`; $('#ac-go').onclick = jugar; return; }
        const r = rondas[i], op = mezclar(disp.slice(0, 4).includes(r.a) ? disp.slice(0, 4) : [r.a].concat(disp.filter((x) => x !== r.a).slice(0, 3)));
        z.innerHTML = `<p class="small muted">${i + 1} de ${rondas.length}</p><div class="row"><button type="button" class="btn ghost" id="ac-oir">▶ Escuchar</button></div><div class="opciones">${op.map((a) => `<button type="button" class="btn ghost op" data-id="${a[0]}">${esc(a[1])}</button>`).join('')}</div><p class="small" id="ac-fb"></p>`;
        const oir = () => decirCon(r.f, vozDe(r.a[2])); $('#ac-oir').onclick = oir; oir();
        $$('.op', z).forEach((b) => (b.onclick = () => { $$('.op', z).forEach((x) => (x.disabled = true)); const si = b.dataset.id === r.a[0]; if (si) bien++; b.classList.add(si ? 'si' : 'no'); $('#ac-fb').innerHTML = `${si ? '✓ ¡Bien!' : 'Era <b>' + esc(r.a[1]) + '</b>.'} «${esc(r.f)}» <button type="button" class="linkbtn small" id="ac-sig">Siguiente →</button>`; $('#ac-sig').onclick = () => { i++; ronda(); }; }));
      };
      ronda();
    };
  }

  // ---------- Vistas ----------
  function cards() {
    return ['La palabra', 'La frase', 'Acentos'].map((g) => `<section class="card"><h3>${g}</h3><div class="sonidos">${Object.entries(M).filter(([, m]) => m.grupo === g).map(([id, m]) => `<a class="sonido" href="#pronuncia/${id}"><b>${esc(m.titulo)}</b><span class="small muted">${esc(m.sub)}</span><span class="small muted"><i>${esc(m.ej)}</i></span></a>`).join('')}</div></section>`).join('');
  }
  function html(id) {
    const m = M[id];
    const zona = m.tipo === 'acentos' ? acentosHTML() : m.tipo === 'dictado'
      ? `<section class="card"><span class="eyebrow">Escucha, escribe y repite</span><div id="pz"></div></section>`
      : m.tipo === 'tap'
        ? `<section class="card"><span class="eyebrow">Practica</span><h3>Toca las palabras que llevan fuerza</h3><div id="pz"></div></section>`
        : `<section class="card"><span class="eyebrow">Practica</span><h3>${esc(m.preg)}</h3><div id="pz"><div class="row"><button type="button" class="btn" id="pz-go">Empezar</button></div></div></section>`;
    return `<div class="head"><div><p><a class="linkbtn small" href="#pronuncia">← Practica tu pronunciación</a></p><span class="eyebrow">${esc(m.grupo)} · Módulo 4</span><h1>${esc(m.titulo)}</h1></div></div>
<section class="card"><span class="eyebrow">Cómo funciona</span>${m.teoria}</section>${zona}`;
  }

  function quiz(zona, items) {
    let i = 0, bien = 0;
    const ronda = () => {
      if (i >= items.length) {
        zona.innerHTML = `<h3>${bien} de ${items.length}</h3><p class="muted small">${bien / items.length >= 0.8 ? '¡Muy bien! Ahora dilas en voz alta, de a una.' : 'Vuelve a leer «Cómo funciona» y juega otra vez: con cada vuelta tu oído se acostumbra.'}</p><div class="row"><button type="button" class="btn ghost" id="pz-otra">Otra vez</button></div>`;
        $('#pz-otra', zona).onclick = () => quiz(zona, items.map((x) => x).sort(() => Math.random() - 0.5));
        return;
      }
      const it = items[i];
      const oir = it.oir.ox ? play(it.oir.ox) : say(it.oir.tts);
      zona.innerHTML = `<p class="small muted">${i + 1} de ${items.length}</p><p class="pz-txt">${it.txt} ${oir}</p><div class="opciones">${it.op.map((o, k) => `<button type="button" class="btn ghost op" data-k="${k}">${esc(o)}</button>`).join('')}</div><p class="small" id="pz-fb"></p>`;
      if (it.oir.ox) oxford(it.oir.ox); else decir(it.oir.tts);
      $$('.op', zona).forEach((b) => (b.onclick = () => {
        $$('.op', zona).forEach((x) => (x.disabled = true));
        const k = +b.dataset.k, si = k === it.ok;
        if (si) bien++;
        b.classList.add(si ? 'si' : 'no'); if (!si) $$('.op', zona)[it.ok].classList.add('si');
        $('#pz-fb', zona).innerHTML = (si ? '✓ ' : '') + esc(it.exp) + ` <button type="button" class="linkbtn small" id="pz-sig">Siguiente →</button>`;
        $('#pz-sig', zona).onclick = () => { i++; ronda(); };
      }));
    };
    ronda();
  }

  function dictado(zona) {
    const items = mezclar(CS); let i = 0;
    const ronda = () => {
      const [f, fen, suena] = items[i % items.length];
      zona.innerHTML = `<p class="small muted">Frase ${i % items.length + 1} de ${items.length} · ${esc(fen)}</p>
<div class="row">${say(f, '▶ Escuchar')} ${say(f, '🐢 Más lento').replace('data-t', 'data-lento="1" data-t')}</div>
<div class="field"><label for="pz-in" class="small">Escribe lo que escuchaste</label><input id="pz-in" type="text" autocomplete="off" autocapitalize="off" spellcheck="false"></div>
<div class="row"><button type="button" class="btn" id="pz-ver">Ver si está bien</button><button type="button" class="linkbtn small" id="pz-skip">No la entiendo, mostrámela</button></div><div id="pz-fb" class="small"></div>`;
      decir(f);
      const mostrar = (ok) => {
        $('#pz-fb', zona).innerHTML = `<p>${ok ? '✓ ¡Exacto!' : 'Era:'} <b>${esc(f)}</b></p><p class="muted">Así suena rápido: <i>${esc(suena)}</i> · <a href="${yg(f)}" target="_blank" rel="noopener">▶ en videos reales</a></p>
${SR ? `<div class="row"><button type="button" class="btn ghost sm" id="pz-mic">🎤 Repetirla</button><span id="pz-mr"></span></div>` : '<p class="muted">Repítela en voz alta tres veces, primero lento y después a tu ritmo.</p>'}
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
      $('#pz-ver', zona).onclick = () => { const v = norm($('#pz-in', zona).value); if (!v) return; const ok = v === norm(f) || v.replace(/'/g, '') === norm(f).replace(/'/g, ''); mostrar(ok); };
      $('#pz-in', zona).onkeydown = (e) => { if (e.key === 'Enter') $('#pz-ver', zona).click(); };
      $('#pz-skip', zona).onclick = () => mostrar(false);
    };
    ronda();
  }

  function tap(zona) {
    const items = mezclar(FRASE); let i = 0;
    const ronda = () => {
      const [f, fuertes] = items[i % items.length];
      const pal = f.replace(/[.?!]/g, '').split(' ');
      const clave = new Set(fuertes.map((x) => x.toLowerCase()));
      zona.innerHTML = `<p class="small muted">Frase ${i % items.length + 1} de ${items.length}</p><div class="row">${say(f, '▶ Escuchar')}</div><div class="tapw">${pal.map((w, k) => `<button type="button" class="tw" data-k="${k}" aria-pressed="false">${esc(w)}</button>`).join('')}</div><div class="row"><button type="button" class="btn" id="pz-ver">Ver</button></div><div id="pz-fb" class="small"></div>`;
      $$('.tw', zona).forEach((b) => (b.onclick = () => b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true')));
      $('#pz-ver', zona).onclick = () => {
        let ok = 0, mal = 0;
        $$('.tw', zona).forEach((b) => { const w = pal[+b.dataset.k].toLowerCase(), es = clave.has(w), marc = b.getAttribute('aria-pressed') === 'true'; b.disabled = true; b.classList.add(es ? 'fuerte' : 'debil'); if (es && marc) ok++; if (marc !== es) mal++; });
        $('#pz-fb', zona).innerHTML = `<p>${mal === 0 ? '✓ ¡Perfecto!' : 'Mira las que llevan fuerza (en color).'} Ahora dila en voz alta destacando solo esas: <b>${esc(pal.map((w) => (clave.has(w.toLowerCase()) ? w.toUpperCase() : w.toLowerCase())).join(' '))}</b></p><div class="row"><a class="small" href="${yg(f)}" target="_blank" rel="noopener">▶ en videos reales</a></div><div class="row"><button type="button" class="btn sm" id="pz-sig">Siguiente →</button></div>`;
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
        const o = e.target.closest('.pa-ox'); if (o) return oxford(o.dataset.w);
        const t = e.target.closest('.pa-tts'); if (t) decir(t.dataset.t, !!t.dataset.lento);
      });
    }
    if (m.tipo === 'acentos') return acentosMount();
    if (m.tipo === 'dictado') return dictado(zona);
    if (m.tipo === 'tap') return tap(zona);
    $('#pz-go').onclick = () => quiz(zona, m.items());
  }

  window.ATW_PRAC = { tiene: (id) => !!M[id], html, mount, cards, palabras: () => [...new Set(VIBRA.map((x) => x[0]).concat(SUF.map((x) => x[0]), MUDAS.map((x) => x[0]), ACENTO.map((x) => x[0].split('·').join(''))))] };
})();
