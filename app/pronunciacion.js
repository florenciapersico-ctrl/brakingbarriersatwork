// AT WORK · Practica tu pronunciación (M4 Understand & Be Understood).
// Escuchar con audio nativo (Oxford, solo americano), entrenar el oído con pares,
// decirlo y ver si se entiende (dictado del navegador) y grabarse. Sin servidor: todo en el navegador.
(function () {
  // En estas, la primera grabación de Oxford es la sigla deletreada (R.I.P., W.H.O.): la palabra es la segunda (Flor, 30/12).
  const SIGLA = ['rip', 'who', 'pet', 'sin', 'cap'];
  const AUD = (w, v) => `https://ssl.gstatic.com/dictionary/static/sounds/oxford/${w}--_${v}_${SIGLA.includes(w) ? 2 : 1}.mp3`;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const LS = 'atw-pron-v1';
  const VID = window.ATW_PRONVID; // videos y explicación dentro de la app (pron-videos.js)
  const guardado = () => { try { return JSON.parse(localStorage.getItem(LS)) || {}; } catch (e) { return {}; } };
  const guardar = (o) => { try { localStorage.setItem(LS, JSON.stringify(Object.assign(guardado(), o))); } catch (e) {} };

  // ---------- Contenido ----------
  // id, grupo, símbolo, nombre, ejemplo, cómo se hace, pares (a, b), palabras del trabajo, clase del M4
  const S = [
    ['i', 'Vocales', '/iː/', 'La I larga', 'sheep', 'Sonrisa, labios estirados y el sonido largo, como si lo sostuvieras.', [['sheep', 'ship'], ['beat', 'bit'], ['feel', 'fill'], ['seat', 'sit'], ['heat', 'hit']], ['team', 'meeting', 'need', 'agree', 'keep', 'speak'], '1.03'],
    ['I', 'Vocales', '/ɪ/', 'La I corta', 'ship', 'Corta y relajada, entre una i y una e del español. Los labios no se estiran.', [['ship', 'sheep'], ['bit', 'beat'], ['fill', 'feel'], ['sit', 'seat'], ['hit', 'heat']], ['business', 'minute', 'quick', 'big', 'list', 'fifty'], '1.03'],
    ['e', 'Vocales', '/ɛ/', 'La E corta', 'pen', 'Como la e del español, un poquito más abierta y corta.', [['pet', 'pat'], ['men', 'man'], ['said', 'sad'], ['pen', 'pan'], ['met', 'mat']], ['help', 'send', 'next', 'check', 'letter', 'ready'], '1.05'],
    ['ae', 'Vocales', '/æ/', 'La A nasal', 'cat', 'Boca bien abierta, mandíbula abajo, entre una a y una e. Suena un poco nasal.', [['cat', 'cut'], ['bag', 'bug'], ['bat', 'but'], ['ran', 'run'], ['hat', 'hut']], ['plan', 'manager', 'happy', 'back', 'fact', 'actually'], '1.06'],
    ['v', 'Vocales', '/ʌ/', 'La A corta', 'cup', 'Una a corta y relajada, con la boca a medio abrir. Es la de budget y month.', [['but', 'bat'], ['bug', 'bag'], ['cut', 'cat'], ['luck', 'lock'], ['shut', 'shot']], ['budget', 'month', 'money', 'Monday', 'company', 'up'], '1.07'],
    ['a', 'Vocales', '/ɑr/', 'La A con R', 'car', 'Una a larga y abierta, que sale de atrás, y enseguida la r americana: la lengua se curva y no toca nada. La r siempre suena.', [['heart', 'hut'], ['cart', 'cut'], ['dark', 'duck'], ['march', 'match'], ['bark', 'back']], ['start', 'target', 'part', 'large', 'market', 'charge'], '1.08'],
    ['o', 'Vocales', '/ɑ/', 'La O de hot', 'hot', 'Se escribe con o, pero suena casi como una a. Boca bien abierta, mandíbula abajo y labios sin redondear.', [['cot', 'cut'], ['lock', 'luck'], ['shot', 'shut'], ['cop', 'cup'], ['not', 'nut']], ['job', 'project', 'problem', 'office', 'stop', 'possible'], '1.09'],
    ['oo', 'Vocales', '/ɔ/', 'La O larga', 'walk', 'Una o larga, con los labios redondos y hacia afuera.', [['walk', 'work'], ['short', 'shirt'], ['born', 'burn'], ['ward', 'word'], ['form', 'firm']], ['call', 'talk', 'report', 'important', 'quarter', 'board'], '1.10'],
    ['u', 'Vocales', '/ʊ/', 'La U corta', 'good', 'Una u corta y floja: los labios casi no se redondean.', [['full', 'fool'], ['pull', 'pool'], ['look', 'luck'], ['book', 'buck']], ['good', 'book', 'look', 'should', 'could', 'put'], '1.11'],
    ['uu', 'Vocales', '/uː/', 'La U larga', 'food', 'Una u larga, con los labios bien redondos, como un beso.', [['fool', 'full'], ['pool', 'pull']], ['new', 'do', 'room', 'move', 'soon', 'school'], '1.11'],
    ['er', 'Vocales', '/ɝ/', 'La e larga de work', 'work', 'Es una vocal con la r adentro: labios relajados y la lengua curvada hacia atrás, sin tocar nada. La r suena todo el tiempo. Que work no suene a walk.', [['work', 'walk'], ['shirt', 'short'], ['burn', 'born'], ['word', 'ward'], ['firm', 'form']], ['work', 'first', 'person', 'early', 'learn', 'turn'], '1.13'],
    ['schwa', 'Vocales', '/ə/', 'La schwa', 'about', 'El sonido más común del inglés: una vocal débil, corta y relajada, en las sílabas sin fuerza. La boca casi no se mueve.', [], ['about', 'today', 'support', 'account', 'agenda', 'problem'], '1.14'],
    ['dip', 'Vocales', '/eɪ/ /oʊ/', 'Los diptongos', 'day', 'Dos vocales que se deslizan una en la otra. Si cortas el deslizamiento, late suena a let y note a not.', [['late', 'let'], ['wait', 'wet'], ['sale', 'sell'], ['note', 'not'], ['coat', 'cot'], ['road', 'rod']], ['day', 'time', 'know', 'now', 'choice', 'here'], '1.15'],
    ['pb', 'Consonantes', '/p/ /b/', 'P y B', 'pea', 'La p va con un soplido de aire al principio (pon la mano delante de la boca). La b vibra en la garganta.', [['pea', 'bee'], ['pear', 'bear'], ['pull', 'bull'], ['rip', 'rib'], ['rope', 'robe']], ['project', 'plan', 'people', 'budget', 'board', 'problem'], '2.03'],
    ['td', 'Consonantes', '/t/ /d/', 'T y D', 'ten', 'La lengua toca atrás de los dientes de arriba, no los dientes. La t va con aire; la d vibra, también al final (need, could).', [['ten', 'den'], ['town', 'down'], ['tie', 'die'], ['write', 'ride'], ['bat', 'bad']], ['team', 'today', 'data', 'deadline', 'update', 'need'], '2.03'],
    ['kg', 'Consonantes', '/k/ /g/', 'K y G', 'coat', 'La k va con aire; la g vibra. Al final de la palabra, la g sigue vibrando: bag no es back.', [['coat', 'goat'], ['cold', 'gold'], ['class', 'glass'], ['back', 'bag'], ['pick', 'pig']], ['call', 'client', 'cost', 'goal', 'agree', 'big'], '2.03'],
    ['fv', 'Consonantes', '/f/ /v/', 'F y V', 'fan', 'Los dientes de arriba tocan el labio de abajo. La f es solo aire; la v es lo mismo, pero vibra.', [['fan', 'van'], ['fine', 'vine'], ['safe', 'save'], ['few', 'view'], ['leaf', 'leave']], ['value', 'review', 'very', 'available', 'provide', 'deliver'], '2.05'],
    ['bv', 'Consonantes', '/b/ /v/', 'B y V', 'very', 'En inglés son dos sonidos distintos: la b con los dos labios, la v con los dientes sobre el labio. Si dices b, very suena a berry.', [['very', 'berry'], ['vest', 'best'], ['vote', 'boat'], ['van', 'ban'], ['vet', 'bet']], ['very', 'value', 'review', 'video', 'level', 'available'], '2.05'],
    ['th', 'Consonantes', '/θ/ /ð/', 'La TH', 'think', 'La punta de la lengua entre los dientes y soplas. /θ/ es solo aire (think); /ð/ vibra (this).', [['think', 'sink'], ['thank', 'tank'], ['three', 'tree'], ['thing', 'sing'], ['they', 'day'], ['then', 'den']], ['think', 'thanks', 'three', 'month', 'growth', 'together'], '2.04'],
    ['sz', 'Consonantes', '/s/ /z/', 'S, Z y la S inicial', 'zip', 'La z es una s que vibra, como una abeja: is, was, please. Y nunca pongas una e antes de s + consonante: speak, no espeak.', [['sip', 'zip'], ['sue', 'zoo'], ['bus', 'buzz'], ['price', 'prize'], ['rice', 'rise']], ['speak', 'start', 'schedule', 'strategy', 'staff', 'business'], '2.03'],
    ['sh', 'Consonantes', '/ʃ/ /tʃ/', 'SH y CH', 'share', 'La sh es un shhh suave y continuo, sin golpe. La ch empieza con un golpe de t: chair. Si dices ch, share suena a chair.', [['share', 'chair'], ['sheep', 'cheap'], ['wash', 'watch'], ['cash', 'catch'], ['she', 'see'], ['ship', 'sip']], ['share', 'session', 'decision', 'usually', 'check', 'change'], '2.06'],
    ['j', 'Consonantes', '/dʒ/ /j/', 'J y Y', 'job', 'La j del inglés es como una ch que vibra: job, manager. La y de yes es suave, sin golpe: si la endureces, yes suena a Jess.', [['cheap', 'jeep'], ['choke', 'joke'], ['rich', 'ridge'], ['yet', 'jet'], ['yolk', 'joke']], ['job', 'manager', 'budget', 'project', 'yes', 'year'], '2.06'],
    ['zh', 'Consonantes', '/ʒ/', 'La /ʒ/ de pleasure', 'pleasure', 'Es una sh que vibra, suave y continua, sin golpe. No es una y, ni una s, ni la j de job.', [['lesion', 'legion'], ['leisure', 'ledger']], ['pleasure', 'usually', 'decision', 'vision', 'casual', 'television'], '2.06'],
    ['l', 'Consonantes', '/l/', 'La L', 'light', 'Al principio es clara, como en español (light). Al final, la lengua va más atrás y suena más oscura (feel, call).', [['light', 'right'], ['lane', 'rain'], ['lock', 'rock'], ['fly', 'fry'], ['play', 'pray']], ['level', 'call', 'feel', 'deal', 'email', 'plan'], '2.07'],
    ['r', 'Consonantes', '/r/', 'La R', 'right', 'La lengua no toca nada y no vibra: se curva hacia atrás. Nada de erre fuerte del español.', [['right', 'light'], ['rain', 'lane'], ['rock', 'lock'], ['fry', 'fly'], ['pray', 'play']], ['report', 'result', 'review', 'ready', 'priority', 'around'], '2.08'],
    ['h', 'Consonantes', '/h/', 'La H', 'hold', 'Un soplido suave, como empañar un vidrio. Ni muda ni la j fuerte del español.', [['hold', 'old'], ['hear', 'ear'], ['heat', 'eat'], ['hate', 'eight'], ['hair', 'air'], ['hand', 'and']], ['help', 'how', 'have', 'handle', 'half', 'hire'], '2.08'],
    ['n', 'Consonantes', '/n/ /ŋ/', 'N y NG', 'sing', 'La ng se hace atrás, en la garganta, sin una g al final: sing, no sing-g. Y la m final cierra los labios: team, no tin.', [['thin', 'thing'], ['ban', 'bang'], ['sin', 'sing'], ['ran', 'rang'], ['win', 'wing']], ['meeting', 'morning', 'working', 'planning', 'long', 'team'], '2.08'],
    ['w', 'Consonantes', '/w/', 'La W', 'week', 'Labios redondos, como para decir u, y abres: week. Sin g delante (no gweek) y sin confundirla con la v.', [['west', 'vest'], ['wine', 'vine'], ['wet', 'vet'], ['worse', 'verse']], ['week', 'would', 'work', 'quarter', 'question', 'wait'], '2.08']
  ];
  // La frase trampa de cada sonido: una frase de trabajo cargada del sonido y las palabras que el dictado tiene que escuchar.
  const TRAMPA = {
    i: ['We need to meet the team this week to agree on the key deal.', ['need', 'meet', 'team', 'week', 'agree', 'key', 'deal']],
    I: ['This is a big business risk, so let\'s fix it with a quick little win.', ['this', 'big', 'business', 'risk', 'fix', 'quick', 'little', 'win']],
    e: ['Let\'s check the help desk, send the next letter and get everything ready.', ['check', 'help', 'desk', 'send', 'next', 'letter', 'get', 'ready']],
    ae: ['The manager has a plan to back the app, and that is actually a fact.', ['manager', 'plan', 'back', 'app', 'actually', 'fact']],
    v: ['Our budget is up this month, but the money comes in on Monday for the company.', ['budget', 'up', 'month', 'but', 'money', 'comes', 'monday', 'company']],
    a: ['Let\'s start with the large market part and the target chart.', ['start', 'large', 'market', 'part', 'target', 'chart']],
    o: ['The job is a top project, but the office has a lot of problems.', ['job', 'top', 'project', 'office', 'lot', 'problems']],
    oo: ['I\'ll call the board about the important report for the quarter.', ['call', 'board', 'important', 'report', 'quarter']],
    u: ['Could you look at the good book? We should put it in full.', ['could', 'look', 'good', 'book', 'should', 'put', 'full']],
    uu: ['The new group will move to the blue room soon, so do it by noon.', ['new', 'group', 'move', 'blue', 'room', 'soon', 'do', 'noon']],
    er: ['Her first work trip was on Thursday, and she learned one word worth the research.', ['her', 'first', 'work', 'thursday', 'learned', 'word', 'worth', 'research']],
    schwa: ['Today we can talk about the agenda and support the account team.', ['today', 'about', 'agenda', 'support', 'account']],
    dip: ['Wait, I\'ll take the late train home today and phone you about the sale.', ['wait', 'take', 'late', 'train', 'home', 'today', 'phone', 'sale']],
    pb: ['Please put the big budget problem on the board before the people panic.', ['please', 'put', 'big', 'budget', 'problem', 'board', 'before', 'people']],
    td: ['The team needs to update the data today and decide by the deadline.', ['team', 'needs', 'update', 'data', 'today', 'decide', 'deadline']],
    kg: ['The client called to go over the cost and the big goal, and agreed.', ['client', 'called', 'go', 'cost', 'big', 'goal', 'agreed']],
    fv: ['We value your feedback, so please review the files and save the final version.', ['value', 'feedback', 'review', 'files', 'save', 'final', 'version']],
    bv: ['The board gave a very good review of the best video, but the vote was over.', ['board', 'gave', 'very', 'review', 'best', 'video', 'but', 'vote', 'over']],
    th: ['I think they both thank you for the growth this month.', ['think', 'they', 'both', 'thank', 'growth', 'this', 'month']],
    sz: ['Please speak to the staff and start the schedule, since the size of the strategy changes.', ['please', 'speak', 'staff', 'start', 'schedule', 'since', 'size', 'strategy']],
    sh: ['She should share the session check and change the plan for each chart.', ['she', 'should', 'share', 'session', 'check', 'change', 'each', 'chart']],
    j: ['Yes, the manager just asked the junior team to adjust the budget this year.', ['yes', 'manager', 'just', 'junior', 'adjust', 'budget', 'year']],
    zh: ['It is usually a pleasure to share the vision behind the decision.', ['usually', 'pleasure', 'vision', 'decision']],
    l: ['Let\'s look at the deal: I feel we should call all the clients later.', ['look', 'deal', 'feel', 'call', 'all', 'clients', 'later']],
    r: ['The report is ready, so please review the results and the priority right now.', ['report', 'ready', 'review', 'results', 'priority', 'right']],
    h: ['Hi, how can I help you handle half of the hiring here?', ['hi', 'how', 'help', 'handle', 'half', 'hiring', 'here']],
    n: ['The morning meeting is long, so we are planning on working with the team.', ['morning', 'meeting', 'long', 'planning', 'working', 'team']],
    w: ['We would like to wait a week for the quarterly question on Wednesday.', ['we', 'would', 'wait', 'week', 'quarterly', 'question', 'wednesday']]
  };

  const NIVELES = ['Lento', 'Normal', 'Rápido'];
  const SON = S.map(([id, grupo, ipa, nombre, ej, como, pares, palabras, clase]) => ({ id, grupo, ipa, nombre, ej, como, pares, palabras, clase }));
  const POR_ID = Object.fromEntries(SON.map((s) => [s.id, s]));
  // El test usa 10 palabras de la industria de cada una (pron-industria.js, Flor 30/12). También puede marcar estas páginas:
  const IND = window.ATW_INDUSTRIA;
  const OTRAS = { acento: { id: 'acento', ipa: '/ˈ/', nombre: 'La sílaba fuerte', ej: 'IN-voice' }, mudas: { id: 'mudas', ipa: '(b)', nombre: 'Las letras mudas', ej: 'debt' }, es: { id: 'es', ipa: '/s/ /z/', nombre: 'La -S final', ej: 'customs' } };
  const ficha = (id) => POR_ID[id] || OTRAS[id];
  const propio = () => { const yo = window.ATW_YO; return (yo && window.ATW_ALUMNAS && window.ATW_ALUMNAS[yo.id] || {}).pron || {}; };
  const miIndustria = () => guardado().industria || propio().industria || '';

  // ---------- Audio y voz ----------
  let reproductor = null, sonarN = 0;
  const sonar = (w, v) => new Promise((ok) => {
    try { if (reproductor) reproductor.pause(); } catch (e) {}
    // Solo audio americano en toda la práctica (Flor, 15/12).
    const v1 = 'us', v2 = 'us';
    const turno = ++sonarN;
    const probar = (vv, ultimo) => {
      if (turno !== sonarN) return ok(); // ya se pidió otra palabra: no reproducir esta tarde
      const a = new Audio(AUD(w.toLowerCase(), vv)); reproductor = a;
      a.onended = () => ok();
      a.onerror = () => ok();
      const tocar = () => { if (turno !== sonarN) return ok(); a.play().catch((e) => { if (e && e.name === 'NotAllowedError') ok(); }); };
      if (window.ATW_DESPIERTA) window.ATW_DESPIERTA().then(tocar); else tocar();
    };
    probar(v1, false);
  });
  // En iPhone/iPad el dictado del navegador se traba o queda bloqueado dentro de la app (Flor, 12/12):
  // ahí se practica grabándose y escuchándose, que sí funciona.
  const esIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const SR = esIOS ? null : (window.SpeechRecognition || window.webkitSpeechRecognition);
  function escuchar() {
    return new Promise((ok, mal) => {
      if (!SR) return mal(new Error('sin-dictado'));
      const r = new SR(); r.lang = 'en-US'; r.interimResults = false; r.maxAlternatives = 5;
      let listo = false;
      r.onresult = (e) => { listo = true; ok([...e.results[0]].map((a) => a.transcript.trim())); };
      r.onerror = (e) => { if (!listo) mal(new Error(e.error || 'error')); };
      r.onend = () => { clearTimeout(corte); if (!listo) mal(new Error('silencio')); };
      const corte = setTimeout(() => { try { r.stop(); } catch (e) {} }, 8000); // nunca queda colgado en «Te escucho…»
      r.start();
    });
  }
  // Para frases: escucha seguido y no corta en las pausas; termina cuando ella toca «Ya terminé» (Flor, 15/12).
  let srLargo = null;
  function escucharLargo() {
    return new Promise((ok, mal) => {
      if (!SR) return mal(new Error('sin-dictado'));
      const r = new SR(); r.lang = 'en-US'; r.continuous = true; r.interimResults = true; r.maxAlternatives = 1;
      let finales = [], parcial = '', error = null; srLargo = r;
      r.onresult = (e) => { finales = []; parcial = ''; for (const x of e.results) { if (x.isFinal) finales.push(x[0].transcript.trim()); else parcial += x[0].transcript; } };
      r.onerror = (e) => { if (e.error !== 'no-speech' && e.error !== 'aborted') error = e.error; };
      r.onend = () => { clearTimeout(corte); srLargo = null; const t = (finales.join(' ') + ' ' + parcial).trim(); t ? ok([t]) : mal(new Error(error || 'silencio')); };
      const corte = setTimeout(() => { try { r.stop(); } catch (e) {} }, 30000);
      r.start();
    });
  }
  const limpio = (s) => s.toLowerCase().replace(/[^a-z' ]/g, '').trim();

  // ---------- Vistas ----------
  const pill = (w) => `<span class="pw"><b>${esc(w)}</b><button type="button" class="pa" data-w="${esc(w)}" data-v="us" aria-label="Escuchar ${esc(w)}">▶</button></span>`;

  function inicio() {
    const g = guardado();
    // Práctica a medida (practica-alumnas.js): si no hizo el test, arranca con los sonidos que vio con Flor (15/12).
    const yo = window.ATW_YO, propio = (yo && window.ATW_ALUMNAS && window.ATW_ALUMNAS[yo.id] || {}).pron;
    const misIds = g.mios || (propio && propio.sonidos) || [];
    const mios = misIds.map(ficha).filter(Boolean);
    const tarjeta = (s) => `<a class="sonido${misIds.includes(s.id) ? ' mio' : ''}" href="#pronuncia/${s.id}"><span class="ipa">${esc(s.ipa)}</span><b>${esc(s.nombre)}</b><span class="small muted">${esc(s.ej)}</span></a>`;
    return `<div class="head"><div><span class="eyebrow">Módulo 4 · Understand &amp; Be Understood</span><h1>Practica tu pronunciación</h1></div></div>
<p class="muted intro">No tienes que hacer todo esto. Haz el test con 10 palabras de tu industria y practica solo los 3 sonidos que te marque, o los que te dé Flor. El resto lo haces a tu ritmo. Escuchas a personas nativas, entrenas el oído, lo dices en voz alta y ves si se entiende. No buscamos sonar nativas: buscamos que te entiendan a la primera.</p>
${propio && propio.palabras ? `<section class="card feature" id="mis-pal"><span class="eyebrow">${esc(propio.titulo || 'Lo que vimos con Flor')}</span><h2>Tus palabras de clase</h2><p class="muted small">${esc(propio.texto || '')}</p>
${propio.palabras.map((w) => `<div class="row grab-pal"><span class="pw"><b>${esc(w)}</b><button type="button" class="pa" data-w="${esc(w)}" data-v="us" aria-label="Escuchar ${esc(w)}">▶</button></span>${(propio.notas || {})[w] ? `<span class="small muted">${esc(propio.notas[w])}</span>` : ''}<button type="button" class="btn sm grab-rec">● Grabarme</button><button type="button" class="btn ghost sm grab-cmp" data-w="${esc(w)}" hidden>⇄ Comparar</button><audio class="grab-audio" controls hidden></audio></div>`).join('')}
${(propio.frases || []).length ? `<h3>Tus frases de clase</h3><p class="muted small">Dila 5 veces en voz alta, grábate y escúchate. Toca una palabra para oír el modelo.</p>${propio.frases.map((f) => `<div class="grab-pal"><p class="trampa">${f.split(' ').map((p) => `<u class="oir-w" role="button" tabindex="0" data-w="${esc(limpio(p))}" data-v="us">${esc(p)}</u>`).join(' ')}</p><div class="row"><button type="button" class="btn sm grab-rec">● Grabarme</button><audio class="grab-audio" controls hidden></audio></div></div>`).join('')}` : ''}</section>` : ''}
${tarjetaSemana()}
<section class="card${mios.length ? '' : ' feature'}"><span class="eyebrow">${mios.length ? (g.mios ? 'Tus sonidos para practicar' : 'Los sonidos que vimos con Flor') : 'Empieza por acá · 5 minutos'}</span>
${mios.length
    ? `<h2>${g.mios ? 'Estos son tus 3 sonidos' : 'Empieza por estos 3 sonidos'}</h2><div class="sonidos mini">${mios.map(tarjeta).join('')}</div><div class="row"><a class="btn ghost sm" href="#pronuncia/test">${g.mios ? 'Volver a hacer el test' : 'Hacer el test con palabras de tu industria'}</a></div>`
    : `<h2>¿Qué sonidos te cuestan?</h2><p class="muted">Diez palabras de tu industria. Las dices, las escuchas en americano y comparas. Al final te digo qué 3 sonidos practicar primero.</p><div class="row"><a class="btn" href="#pronuncia/test">Hacer el test</a></div>`}
</section>
<section class="card"><span class="eyebrow">Clase 1</span><h3>Entender los sonidos y el IPA</h3><p class="muted small">Qué son esos símbolos entre barras y cómo te ayudan a decir bien cualquier palabra nueva.</p><div class="row"><a class="btn sm" href="#pronuncia/ipa">Ver la clase</a></div></section>
${[['Vocales', 'Clase 2', 'Los sonidos vocálicos'], ['Consonantes', 'Clase 3', 'Los sonidos consonánticos']].map(([gr, n, tit]) => `<section class="card"><span class="eyebrow">${n}</span><h3>${tit}</h3><p class="muted small">No hace falta hacerlos todos ni en orden. Empieza por los 3 que te dio el test. Cada sonido tiene su explicación, su video y su práctica.</p><div class="sonidos">${SON.filter((s) => s.grupo === gr).map(tarjeta).join('')}</div></section>`).join('')}
${window.ATW_PRAC ? window.ATW_PRAC.cards() : ''}
<section class="card"><h3>Cómo practicar cada sonido</h3><ul class="dates">
<li><b>1 · Escucha</b><span>Toca ▶: es la grabación del diccionario Oxford, en inglés americano.</span></li>
<li><b>2 · Entrena el oído</b><span>Escuchas una palabra de un par y eliges cuál fue. Si tu oído no lo distingue, tu boca tampoco lo va a producir.</span></li>
<li><b>3 · Dilo</b><span>La app te tira una palabra al azar: te grabas, te escuchas al lado del modelo y pruebas las veces que quieras.</span></li>
<li><b>4 · Grábate</b><span>Te grabas y te escuchas al lado del modelo, desde la conciencia y no desde la exigencia.</span></li>
<li><b>5 · La frase trampa</b><span>Una frase de trabajo llena del sonido, en lento, normal y rápido. Pasas de nivel cuando el dictado la entiende entera. En iPhone: te grabas en cada velocidad y te escuchas.</span></li></ul></section>`;
  }

  function sonido(s) {
    const pares = s.pares.length ? s.pares : [];
    const lista = [...new Set(pares.flat().concat(s.palabras))];
    return `<div class="head"><div><p><a class="linkbtn small" href="#pronuncia">← Todos los sonidos</a></p><span class="eyebrow">${esc(s.grupo)} · Módulo 4</span><h1><span class="ipa big">${esc(s.ipa)}</span> ${esc(s.nombre)}</h1></div></div>
<section class="card"><span class="eyebrow">1 · Cómo se hace</span><p>${esc(s.como)}</p>${VID ? VID.mas(s.id) : ''}<p class="small muted">Ejemplo: ${pill(s.ej)}</p></section>
${VID ? VID.html(s.id) : ''}
${pares.length ? `<section class="card"><span class="eyebrow">Los pares que cambian el mensaje</span><div class="pares">${pares.map(([a, b]) => `<div class="par">${pill(a)}<span class="muted">·</span>${pill(b)}</div>`).join('')}</div></section>
<section class="card" id="juego"><span class="eyebrow">2 · Entrena el oído</span><h3>¿Cuál dijo?</h3><p class="muted small">Toca «Escuchar», después elige la palabra. Diez rondas, con voz americana.</p><div id="juego-zona"><div class="row"><button type="button" class="btn" id="j-empezar">Empezar</button></div></div></section>` : ''}
${IND && IND.con(miIndustria(), s.id).length ? `<section class="card"><span class="eyebrow">Palabras de tu industria con este sonido</span><div class="pares">${IND.con(miIndustria(), s.id).map(pill).join('')}</div></section>` : ''}
<section class="card"><span class="eyebrow">Tus palabras del trabajo</span><div class="pares">${s.palabras.map(pill).join('')}</div></section>
<section class="card" id="decir"><span class="eyebrow">3 · Dilo y mira si se entiende</span>
${pares.length ? `<h3>¿Cuál dijiste?</h3><p class="muted small">La app te tira una palabra al azar. Escucha el modelo, grábate diciéndola y escúchate: puedes probar las veces que quieras. Cuando te suene clara, márcala y sigue. Diez palabras.</p>
<div id="r-zona"><div class="row"><button type="button" class="btn" id="r-empezar">Empezar</button></div></div>
<details class="libre"><summary class="small">Práctica libre: elige tú la palabra</summary>` : ''}
${SR ? `<p class="muted small">Elige una palabra, toca el micrófono y dila en voz alta. El dictado te muestra qué entendió.</p>
<div class="row"><select id="d-pal">${lista.map((w) => `<option>${esc(w)}</option>`).join('')}</select><button type="button" class="btn" id="d-mic">🎤 Decirla</button></div><div id="d-res" class="small"></div>`
    : `<p class="muted small">Elige una palabra, escucha el modelo, grábate diciéndola y escúchate. ¿Suena igual? Si no, vuelve al paso 1 y prueba otra vez.</p>
<div class="row"><select id="d-pal">${lista.map((w) => `<option>${esc(w)}</option>`).join('')}</select><button type="button" class="btn ghost" id="d-oir">▶ Modelo</button></div>
<div class="row"><button type="button" class="btn grab-rec">● Grabarme</button><audio class="grab-audio" controls hidden></audio></div>`}
${pares.length ? '</details>' : ''}
</section>
<section class="card" id="grabar"><span class="eyebrow">4 · Grábate y compárate</span><p class="muted small">Con cada palabra del trabajo: escucha el modelo, grábate y escúchate. Repite las veces que quieras. Tu grabación no se guarda ni se envía: queda solo en tu celular mientras estás en esta página.</p>
${s.palabras.map((w) => `<div class="row grab-pal"><span class="pw"><b>${esc(w)}</b><button type="button" class="pa" data-w="${esc(w)}" data-v="us" aria-label="Escuchar ${esc(w)}">▶</button></span><button type="button" class="btn sm grab-rec">● Grabarme</button><button type="button" class="btn ghost sm grab-cmp" data-w="${esc(w)}" hidden>⇄ Comparar</button><audio class="grab-audio" controls hidden></audio></div>`).join('')}</section>
${TRAMPA[s.id] && !SR ? `<section class="card" id="trampa"><span class="eyebrow">5 · La frase trampa</span><h3>Tres velocidades</h3><p class="muted small">Una frase de trabajo llena de este sonido. Dila lento, después normal y después rápido: grábate en cada velocidad y escúchate. Que se escuchen bien las palabras subrayadas. Cuando llegues a rápido, grábala y mándala a la comunidad.</p>
<p class="trampa">${TRAMPA[s.id][0].split(' ').map((p) => (TRAMPA[s.id][1].includes(limpio(p)) ? `<u class="oir-w" role="button" tabindex="0" data-w="${esc(limpio(p))}" data-v="us">${esc(p)}</u>` : esc(p))).join(' ')}</p>
<p class="small muted">🔊 Toca cada palabra subrayada para escucharla.</p>
<div class="row"><button type="button" class="btn grab-rec">● Grabarme</button><audio class="grab-audio" controls hidden></audio></div></section>` : ''}
${TRAMPA[s.id] && SR ? `<section class="card" id="trampa"><span class="eyebrow">5 · La frase trampa</span><h3>Tres velocidades</h3><p class="muted small">Una frase de trabajo llena de este sonido. Elige la velocidad, léela en voz alta con «Decirla» y toca «Ya terminé»: te dice qué palabras se entendieron y puedes escucharte. Cuando la digas rápida y clara, grábala y mándala a la comunidad.</p>
<div class="niveles" id="t-niv"></div><p class="trampa" id="t-frase"></p><div class="row"><button type="button" class="btn" id="t-mic">🎤 Decirla</button><audio id="t-audio" controls hidden></audio></div><p id="t-res" class="small"></p></section>` : ''}`;
  }

  // Clase 1: la introducción al IPA, sin salir de la app (Flor, 30/12).
  function ipa() {
    return `<div class="head"><div><p><a class="linkbtn small" href="#pronuncia">← Practica tu pronunciación</a></p><span class="eyebrow">Clase 1 · Módulo 4</span><h1>Entender los sonidos y el IPA</h1></div></div>
${VID ? VID.html('ipa') : ''}
<section class="card"><p>En español lees casi todo como se escribe. En inglés, no: hay 26 letras y unos 40 sonidos. Por eso, si te guías por la letra, te confundes. Escucha estas tres. Las tres tienen <b>ea</b> y suenan distinto:</p><div class="pares">${pill('team')}${pill('head')}${pill('great')}</div>
<p>El IPA es el alfabeto que muestra cómo suena una palabra, no cómo se escribe. Es lo que ves entre barras en el diccionario: <span class="ipa">/tiːm/</span>. No tienes que memorizarlo. Tienes que saber leer cuatro pistas.</p></section>
<section class="card"><span class="eyebrow">Las 4 pistas</span><ul class="dates">
<li><b>Los dos puntitos /ː/</b><span>El sonido es largo. Sheep /ʃiːp/, larga. Ship /ʃɪp/, corta.</span></li>
<li><b>La rayita /ˈ/</b><span>La sílaba que sigue es la fuerte. Report /rɪˈpɔːrt/: re-PORT.</span></li>
<li><b>La e al revés /ə/</b><span>Es la schwa, la vocal más común del inglés. Va en las sílabas débiles y casi no se oye. About /əˈbaʊt/.</span></li>
<li><b>Lo que no está</b><span>Si la letra no aparece entre las barras, no suena. Receipt /rɪˈsiːt/: no hay ninguna p.</span></li></ul>
<div class="pares">${['sheep', 'ship', 'report', 'about', 'receipt'].map(pill).join('')}</div></section>
<section class="card"><span class="eyebrow">Vocales y consonantes</span><p>En las <b>vocales</b> el aire sale libre. Lo que cambia es la forma de la boca, y si el sonido es largo o corto. En las <b>consonantes</b> algo frena el aire: los labios, los dientes o la lengua. Y muchas vienen en pares: la boca hace lo mismo, y una vibra y la otra no.</p>
<p>Pon la mano en la garganta y di sssss. Ahora zzzzz. ¿Sentiste la vibración? Eso es todo.</p></section>
<section class="card"><span class="eyebrow">Ponlo en práctica</span><p>Haz primero el test con palabras de tu industria: te dice qué 3 sonidos practicar. Después entra a cada uno y, antes de tocar ▶, lee el símbolo y prueba cómo sonaría la palabra. Recién ahí escúchala. ¿Sonaba distinto a como la decías? Esa es la que vas a practicar.</p><div class="row"><a class="btn" href="#pronuncia/test">Hacer el test</a></div></section>`;
  }

  // Clases 2, 3 y 4: a donde lleva Mi camino (Flor, 30/12).
  const CLASES = {
    vocales: ['Clase 2', 'Las vocales', 'Vocales', 'Empieza por los sonidos que te marcó el test. En cada uno: lee cómo se hace, mira el video, entrena el oído y grábate. Cuando te salga en la frase trampa, pasa al siguiente.'],
    consonantes: ['Clase 3', 'Las consonantes', 'Consonantes', 'Si no sabes por dónde empezar, ve primero a la TH, a B y V, y a SH y CH. No hace falta hacerlas todas de una vez.'],
    palabra: ['Clase 4', 'La palabra', null, 'Los finales, las letras que no suenan y dónde va la fuerza. Empieza por la -ED y la -S: las usas en todos tus updates.']
  };
  function clase(id) {
    const [n, tit, gr, txt] = CLASES[id], g = guardado(), mis = g.mios || [];
    return `<div class="head"><div><p><a class="linkbtn small" href="#pronuncia">← Practica tu pronunciación</a></p><span class="eyebrow">${n} · Módulo 4</span><h1>${tit}</h1></div></div><p class="muted intro">${txt}</p>
${gr ? `<section class="card"><div class="sonidos">${SON.filter((s) => s.grupo === gr).map((s) => `<a class="sonido${mis.includes(s.id) ? ' mio' : ''}" href="#pronuncia/${s.id}"><span class="ipa">${esc(s.ipa)}</span><b>${esc(s.nombre)}</b><span class="small muted">${esc(s.ej)}</span></a>`).join('')}</div></section>` : window.ATW_PRAC ? window.ATW_PRAC.cards('La palabra') : ''}`;
  }

  function test() {
    const ind = miIndustria(), propias = propio().test;
    return `<div class="head"><div><p><a class="linkbtn small" href="#pronuncia">← Practica tu pronunciación</a></p><span class="eyebrow">Test · 10 palabras de tu industria</span><h1>¿Qué sonidos te cuestan?</h1></div></div>
<section class="card" id="t-zona"><p class="muted">Son palabras que usas o escuchas en tu trabajo. Primero la dices tú, como te salga. Después la escuchas y comparas. No es un examen: es para saber qué te conviene practicar.</p>
${propias ? '' : `<p><label for="t-ind"><b>¿En qué área trabajas?</b></label></p><div class="row"><select id="t-ind"><option value="">Elige tu área</option>${IND.lista().map(([id, n]) => `<option value="${id}"${id === ind ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></div>`}
<div class="row"><button type="button" class="btn" id="t-empezar"${propias || ind ? '' : ' disabled'}>Empezar</button></div></section>`;
  }

  // Grabarse y escucharse (funciona en todos los celulares, iPhone incluido). La grabación no se guarda ni se envía.
  function grabador(rec, audio, alGrabar) {
    if (!navigator.mediaDevices || !window.MediaRecorder) { rec.disabled = true; rec.textContent = 'Tu navegador no permite grabar'; return; }
    let mr = null, partes = [];
    rec.onclick = async () => {
      if (mr && mr.state === 'recording') { mr.stop(); return; }
      try {
        const st = await navigator.mediaDevices.getUserMedia({ audio: true });
        mr = new MediaRecorder(st); partes = [];
        mr.ondataavailable = (e) => partes.push(e.data);
        mr.onstop = () => { st.getTracks().forEach((t) => t.stop()); audio.src = URL.createObjectURL(new Blob(partes, { type: mr.mimeType })); audio.hidden = false; const cmp = rec.parentElement.querySelector('.grab-cmp'); if (cmp) cmp.hidden = false; rec.textContent = '● Grabarme de nuevo'; rec.classList.remove('grabando'); if (alGrabar) alGrabar(); };
        mr.start(); rec.textContent = '■ Terminar'; rec.classList.add('grabando');
      } catch (e) { rec.textContent = 'Activa el micrófono para grabarte'; }
    };
  }

  // Mismo «Siguiente →» que en las prácticas de la -ED, la -S, etc.
  const sig = (ultima) => ` <button type="button" class="linkbtn small" id="pz-sig">${ultima ? 'Ver mi resultado →' : 'Siguiente →'}</button>`;

  // ---------- Juegos ----------
  function juego(zona, rondas, alTerminar) {
    let i = 0, bien = 0, errores = [];
    const ronda = () => {
      if (i >= rondas.length) return alTerminar(bien, errores);
      const r = rondas[i], ok = Math.random() < 0.5 ? r.a : r.b, op = Math.random() < 0.5 ? [r.a, r.b] : [r.b, r.a];
      // En los pares mínimos siempre voz americana: en británico cup y cap suenan casi igual para nuestro oído (Flor, 12/12).
      const voz = 'us';
      zona.innerHTML = `<p class="small muted">${i + 1} de ${rondas.length}</p><div class="row"><button type="button" class="btn ghost" id="z-oir">▶ Escuchar</button></div><div class="opciones">${op.map((w) => `<button type="button" class="btn ghost op" data-w="${esc(w)}">${esc(w)}</button>`).join('')}</div><p id="z-fb" class="small"></p>`;
      const oir = () => sonar(ok, voz);
      $('#z-oir', zona).onclick = oir; oir();
      $$('.op', zona).forEach((b) => (b.onclick = () => {
        $$('.op', zona).forEach((x) => (x.disabled = true));
        const acierto = b.dataset.w === ok;
        if (acierto) bien++; else errores.push(r);
        b.classList.add(acierto ? 'si' : 'no');
        i++;
        // El feedback queda a la vista hasta que la alumna toca «Siguiente», como en la -ED (Flor, 15/12).
        $('#z-fb', zona).innerHTML = (acierto ? '✓ ¡Bien!' : `Era <b>${esc(ok)}</b>. Escúchalas de nuevo: ${pill(r.a)} ${pill(r.b)}`) + sig(i >= rondas.length);
        $('#pz-sig', zona).onclick = ronda;
      }));
    };
    ronda();
  }

  function montar(s) {
    if (!window.__atwPronClick) { window.__atwPronClick = 1; document.addEventListener('click', (e) => { const b = e.target.closest('.pa, .oir-w'); if (b) sonar(b.dataset.w, b.dataset.v); }); }
    // «⇄ Comparar»: suena el modelo y enseguida su grabación, para escuchar las dos seguidas (Flor, 15/12).
    if (!window.__atwCmp) { window.__atwCmp = 1; document.addEventListener('click', async (e) => {
      const b = e.target.closest('.grab-cmp'); if (!b) return;
      const a = b.parentElement.querySelector('audio'); if (!a || !a.src) return;
      b.disabled = true; b.textContent = '▶ Modelo…';
      await sonar(b.dataset.w, 'us');
      b.textContent = '▶ Tú…'; a.currentTime = 0;
      await new Promise((ok) => { a.onended = ok; a.play().catch(ok); });
      b.disabled = false; b.textContent = '⇄ Comparar';
    }); }
    // Inicio con práctica a medida: sus palabras de clase para grabarse.
    $$('#mis-pal .grab-rec').forEach((rec) => grabador(rec, rec.parentElement.querySelector('.grab-audio')));
    if (!s) return;
    const jz = $('#juego-zona');
    const empezar = () => {
      const rondas = Array.from({ length: 10 }, (_, k) => { const [a, b] = s.pares[k % s.pares.length]; return { a, b }; }).sort(() => Math.random() - 0.5);
      juego(jz, rondas, (bien) => {
        jz.innerHTML = `<h3>${bien} de 10</h3><p class="muted small">${bien >= 8 ? 'Tu oído ya distingue este sonido. Ahora dilo en voz alta (paso 3).' : 'Es normal: tu oído se está acostumbrando. Escucha los pares de arriba varias veces y vuelve a jugar.'}</p><div class="row"><button type="button" class="btn ghost" id="j-otra">Jugar otra vez</button></div>`;
        $('#j-otra').onclick = empezar;
      });
    };
    if (jz) $('#j-empezar').onclick = empezar;
    const rz = $('#r-zona');
    const ruleta = () => {
      let i = 0, bien = 0;
      const marcas = [];
      const ronda = () => {
        if (i >= 10) {
          rz.innerHTML = `<h3>${bien} de 10 se entienden</h3><p class="muted small">${bien >= 8 ? '¡Se entiende claro! Llévalo a una frase del trabajo.' : 'Tranquila, es normal. Mira cómo se hace (paso 1), escucha los pares y vuelve a jugar.'}</p><div class="row"><button type="button" class="btn ghost" id="r-otra">Jugar otra vez</button></div>`;
          $('#r-otra').onclick = ruleta; return;
        }
        const [a, b] = s.pares[Math.floor(Math.random() * s.pares.length)];
        const w = Math.random() < 0.5 ? a : b, otra = w === a ? b : a;
        // Cada palabra: grabarse y escucharse todas las veces que quiera; el dictado es opcional y también repetible (Flor, 15/12).
        rz.innerHTML = `<p class="small muted">${i + 1} de 10</p><div class="dots">${Array.from({ length: 10 }, (_, k) => `<i class="${k < marcas.length ? (marcas[k] ? 'si' : 'no') : ''}"></i>`).join('')}</div>
<p class="tirada">${esc(w)}</p><div class="row"><button type="button" class="pa btn ghost" data-w="${esc(w)}" data-v="us">▶ Escuchar el modelo</button></div>
<div class="row"><button type="button" class="btn" id="r-rec">● Grabarme</button><button type="button" class="btn ghost sm grab-cmp" data-w="${esc(w)}" hidden>⇄ Comparar</button><audio id="r-audio" controls hidden></audio></div>
${SR ? '<div class="row"><button type="button" class="btn ghost sm" id="r-mic">🎤 Probar con el dictado</button></div>' : ''}<p id="r-fb" class="small"></p>
<div class="row" id="r-marca" hidden><button type="button" class="btn sm" id="r-si">✓ Se entiende · Siguiente</button><button type="button" class="btn ghost sm" id="r-no">Todavía no · Siguiente</button></div>`;
        const fb = $('#r-fb'), marca = $('#r-marca');
        const seguir = (ok) => { if (ok) bien++; marcas.push(ok); i++; ronda(); };
        $('#r-si').onclick = () => seguir(true); $('#r-no').onclick = () => seguir(false);
        grabador($('#r-rec'), $('#r-audio'), () => { marca.hidden = false; fb.innerHTML = '<span class="muted">Escúchate y compárala con el modelo. Puedes grabarte de nuevo las veces que quieras.</span>'; });
        const m = $('#r-mic');
        if (m) m.onclick = async () => {
          m.disabled = true; fb.innerHTML = '<span class="muted">Te escucho… di <b>' + esc(w) + '</b></span>';
          try {
            const alts = await escuchar(), top = limpio(alts[0] || '').split(' ');
            fb.innerHTML = top.includes(limpio(w)) ? '✓ ¡Te entendió! Súper.'
              : top.includes(limpio(otra)) ? `Entendió <b>${esc(otra)}</b>. Nos pasa a todas: escucha las dos ${pill(w)} ${pill(otra)} y prueba otra vez.`
              : `Entendió <b>${esc(alts[0] || '…')}</b>. Escucha el modelo y prueba otra vez.`;
          } catch (e) { fb.innerHTML = 'El dictado no te escuchó. Grábate y escúchate: eso funciona siempre.'; }
          m.disabled = false; m.textContent = '🎤 Probar otra vez con el dictado'; marca.hidden = false;
        };
      };
      ronda();
    };
    if (rz) $('#r-empezar').onclick = ruleta;
    const tf = $('#t-frase');
    if (tf) {
      const [frase, claves] = TRAMPA[s.id];
      const prog = guardado().trampa || {};
      let max = prog[s.id] || 0, nivel = Math.min(max, 2), falta = null;
      const pintar = () => {
        $('#t-niv').innerHTML = NIVELES.map((n, k) => `<button type="button" class="btn ghost" data-n="${k}" aria-pressed="${k === nivel}">${n}</button>`).join('');
        tf.innerHTML = frase.split(' ').map((p) => { const k = limpio(p); return claves.includes(k) ? `<u class="oir-w ${falta ? (falta.includes(k) ? 'no' : 'si') : ''}" role="button" tabindex="0" data-w="${esc(k)}" data-v="us">${esc(p)}</u>` : esc(p); }).join(' ');
        $$('#t-niv [data-n]').forEach((b) => (b.onclick = () => { nivel = +b.dataset.n; falta = null; $('#t-res').textContent = ''; pintar(); }));
      };
      pintar();
      // Un solo botón: graba y, a la vez, el dictado escucha. Termina cuando ella toca «Ya terminé» (Flor, 15/12).
      let mr = null;
      $('#t-mic').onclick = async () => {
        const m = $('#t-mic'), res = $('#t-res'), au = $('#t-audio');
        if (srLargo || (mr && mr.state === 'recording')) { try { srLargo && srLargo.stop(); } catch (e) {} try { mr && mr.state === 'recording' && mr.stop(); } catch (e) {} return; }
        m.textContent = '■ Ya terminé'; m.classList.add('grabando'); au.hidden = true; falta = null; pintar();
        res.innerHTML = `<span class="muted">Te escucho… dila ${['despacio, sosteniendo cada sonido', 'a tu ritmo normal', 'rápido, como en una reunión'][nivel]} y toca «Ya terminé» cuando acabes.</span>`;
        // grabación (para escucharse)
        const grabado = (async () => {
          if (!navigator.mediaDevices || !window.MediaRecorder) return;
          try {
            const st = await navigator.mediaDevices.getUserMedia({ audio: true }), partes = [];
            mr = new MediaRecorder(st); mr.ondataavailable = (e) => partes.push(e.data);
            await new Promise((ok) => { mr.onstop = ok; mr.start(); });
            st.getTracks().forEach((t) => t.stop());
            au.src = URL.createObjectURL(new Blob(partes, { type: mr.mimeType })); au.hidden = false;
          } catch (e) {}
        })();
        let alts = null, err = null;
        try { alts = await escucharLargo(); } catch (e) { err = e; }
        try { if (mr && mr.state === 'recording') mr.stop(); } catch (e) {}
        await grabado;
        m.textContent = '🎤 Decirla de nuevo'; m.classList.remove('grabando');
        if (alts) {
          const oido = limpio(alts[0] || '').split(' ');
          falta = claves.filter((k) => !oido.includes(k));
          if (!falta.length) {
            max = Math.max(max, Math.min(nivel + 1, 2)); prog[s.id] = max; guardar({ trampa: prog });
            res.innerHTML = nivel < 2 ? `✓ ¡Perfecta! Se entendió todo. Escúchate y prueba en <b>${NIVELES[nivel + 1]}</b>.` : '✓ Rápida y clarísima. Escúchate, y grábala para mandarla a la comunidad. Te reto.';
          } else res.innerHTML = `Entendió: <i>${esc(alts[0] || '…')}</i><br>Las palabras en rojo no las escuchó. Escúchate, toca esas palabras para oír el modelo y prueba otra vez.`;
        } else res.innerHTML = err && err.message === 'not-allowed' ? 'El dictado no funciona en este navegador, pero te grabó: escúchate abajo.' : 'El dictado no te escuchó bien, pero te grabó: escúchate y prueba otra vez.';
        pintar();
      };
    }
    const mic = $('#d-mic');
    if (mic) mic.onclick = async () => {
      const w = $('#d-pal').value, res = $('#d-res');
      mic.disabled = true; res.innerHTML = '<span class="muted">Te escucho… di <b>' + esc(w) + '</b></span>';
      try {
        const alts = await escuchar();
        const ok = alts.some((a) => limpio(a).split(' ').includes(limpio(w)));
        res.innerHTML = ok ? `✓ Entendió <b>${esc(alts[0])}</b>. ¡Se entiende claro!`
          : `Entendió <b>${esc(alts[0] || '…')}</b>. Escucha el modelo ${pill(w)}, mira cómo se hace (paso 1) y prueba otra vez.`;
      } catch (e) {
        res.innerHTML = e.message === 'not-allowed' ? 'El dictado no funciona en este navegador. Usa «Grabarme» (paso 4) para escucharte.' : 'No te escuché. Toca el micrófono y di la palabra un poco más fuerte.';
      }
      mic.disabled = false;
    };
    const oirM = $('#d-oir');
    if (oirM) oirM.onclick = () => sonar($('#d-pal').value, 'us');
    $$('.grab-rec').forEach((rec) => grabador(rec, rec.parentElement.querySelector('.grab-audio')));
  }

  function montarTest() {
    const sel = $('#t-ind'), zona = $('#t-zona');
    if (sel) sel.onchange = () => { $('#t-empezar').disabled = !sel.value; };
    $('#t-empezar').onclick = () => {
      const clave = sel ? sel.value : 'propias';
      if (sel) guardar({ industria: clave });
      const lista = sel ? IND.test(clave) : propio().test;
      const visto = {}, falla = {}; let i = 0, bien = 0;
      const paso = () => {
        if (i >= lista.length) return fin();
        const [w, suena, pistas] = lista[i];
        zona.innerHTML = `<p class="small muted">${i + 1} de ${lista.length}</p><h2>${esc(w)}</h2>
<p><b>1 · Dila en voz alta</b> antes de escucharla. Si puedes, grábate.</p><div class="row"><button type="button" class="btn sm" id="t-rec">● Grabarme</button><audio id="t-aud" controls hidden></audio></div>
<p><b>2 · Escúchala</b> y compara.</p><div class="row"><button type="button" class="btn ghost" id="t-oir">▶ Escuchar</button></div>
<div id="t-comp" hidden><p class="muted">Suena <b>${esc(suena)}</b></p><p><b>3 · ¿Qué dijiste distinto?</b> Marca todo lo que notes.</p>
<div class="opciones">${pistas.map(([id, t]) => `<button type="button" class="btn ghost op" data-s="${id}" aria-pressed="false">${esc(t)}</button>`).join('')}<button type="button" class="btn ghost op" data-s="" aria-pressed="false">Nada, me sonó igual</button></div>
<div class="row" style="margin-top:16px"><button type="button" class="btn" id="t-sig" disabled>${i + 1 === lista.length ? 'Ver mis 3 sonidos' : 'Siguiente →'}</button></div></div>`;
        grabador($('#t-rec'), $('#t-aud'));
        $('#t-oir').onclick = () => { sonar(w, 'us'); $('#t-comp').hidden = false; };
        const ops = $$('.op', zona), elegida = (b) => b.getAttribute('aria-pressed') === 'true';
        const marcar = (b, si) => { b.classList.toggle('ghost', !si); b.setAttribute('aria-pressed', si); };
        ops.forEach((b) => (b.onclick = () => {
          const si = !elegida(b);
          marcar(b, si);
          if (si) ops.filter((x) => (b.dataset.s ? !x.dataset.s : x !== b)).forEach((x) => marcar(x, false));
          $('#t-sig').disabled = !ops.some(elegida);
        }));
        $('#t-sig').onclick = () => {
          const m = ops.filter((x) => elegida(x) && x.dataset.s).map((x) => x.dataset.s);
          pistas.forEach(([id]) => (visto[id] = (visto[id] || 0) + 1));
          m.forEach((id) => (falla[id] = (falla[id] || 0) + 1));
          if (!m.length) bien++;
          i++; paso();
        };
      };
      const fin = () => {
        // Primero lo que más veces marcó; si empatan, lo que marcó en mayor proporción.
        const orden = Object.keys(falla).sort((x, y) => falla[y] - falla[x] || falla[y] / visto[y] - falla[x] / visto[x]);
        const mios = orden.concat(['schwa', 'er', 'th'].filter((x) => !orden.includes(x))).slice(0, 3);
        const g = guardado(), antes = g.primera && g.primera.clave === clave ? g.primera : null;
        guardar({ mios, test: new Date().toISOString(), puntaje: bien, primera: antes || { clave, bien } });
        zona.innerHTML = `<h3>${bien} de ${lista.length} te sonaron igual</h3>${antes ? `<p>La primera vez fueron <b>${antes.bien}</b>.</p>` : ''}<p>${orden.length >= 3 ? 'Estos son los 3 sonidos que te conviene practicar primero:' : orden.length ? 'Empieza por lo que marcaste. El resto te lo sugiero porque ayuda mucho a la claridad:' : 'No marcaste ninguna diferencia. Igual te sugiero estos, porque ayudan mucho a la claridad:'}</p>
<div class="sonidos mini">${mios.map(ficha).map((x) => `<a class="sonido mio" href="#pronuncia/${x.id}"><span class="ipa">${esc(x.ipa)}</span><b>${esc(x.nombre)}</b><span class="small muted">${esc(x.ej)}</span></a>`).join('')}</div>
<p class="small muted">Con estos 3 sonidos se arma tu práctica de cada semana. Cuéntale a Flor en tu weekly cuáles son.</p><div class="row"><a class="btn" href="#pronuncia/semana">Empezar mi práctica de la semana</a><a class="btn ghost" href="#pronuncia/${mios[0]}">Ver cómo se hace ${esc(ficha(mios[0]).nombre)}</a></div>`;
      };
      paso();
    };
  }

  // ---------- Práctica semanal (Flor, 30/12) ----------
  // Mismos sonidos durante 3 semanas y palabras nuevas cada lunes: primero de su industria, después de trabajo en general.
  // Las que marcó «Todavía no» vuelven la semana siguiente. Se arma sola y queda en el navegador de la alumna.
  const BANCO = window.ATW_PALABRAS, POR_SONIDO = 3, SEMANAS = 3;
  const lunes = (d = new Date()) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() - (d.getDay() + 6) % 7); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
  const misSonidos = () => { const g = guardado(); return (g.mios || propio().sonidos || []).filter((x) => ficha(x)); };
  function bancoDe(son) {
    const ind = miIndustria(), deTest = IND.test(ind).filter((w) => w[2].some((c) => c[0] === son)).map((w) => [w[0], (w[2].find((c) => c[0] === son) || [])[1]]);
    const base = POR_ID[son] ? POR_ID[son].palabras.map((w) => [w, '']) : [];
    const vistos = {}, sal = [];
    // Las del test van al final: ya las conoce.
    [[BANCO.industria(ind, son), 0], [BANCO.general(son), 1], [base, 2], [deTest, 3]].forEach(([l, orden]) => l.forEach(([w, pista]) => { if (!vistos[w]) { vistos[w] = 1; sal.push([w, pista || '', orden]); } }));
    return sal;
  }
  function semana() {
    const g = guardado(), sons = misSonidos(), hoy = lunes(), s = g.sem;
    if (!sons.length) return null;
    if (s && s.lunes === hoy && s.sons.join() === sons.join() && s.ind === miIndustria()) return s;
    const mismaTanda = s && s.sons.join() === sons.join(), vistas = Object.assign({}, g.semVistas), n = (g.semN || 0) + 1;
    const vuelven = Object.entries(g.semVuelven || {});
    const lista = [];
    sons.forEach((son) => {
      const banco = bancoDe(son).filter(([w]) => !lista.some((x) => x[0] === w)), mias = [];
      // Hasta 1 por sonido de las que le costaron; el resto, nuevas.
      const vuelve = vuelven.filter(([w, x]) => x === son && (n - (vistas[w] || 0) > 1 || !(g.semRep || {})[w])).map(([w]) => banco.find((b) => b[0] === w)).filter(Boolean).sort((p, q) => (vistas[p[0]] || 0) - (vistas[q[0]] || 0))[0];
      if (vuelve) mias.push([vuelve[0], son, vuelve[1], 1]);
      banco.filter(([w]) => !mias.some((x) => x[0] === w)).map((b) => [Math.random(), b])
        .sort((p, q) => (vistas[p[1][0]] || 0) - (vistas[q[1][0]] || 0) || p[1][2] - q[1][2] || p[0] - q[0])
        .slice(0, POR_SONIDO - mias.length).forEach(([, [w, pista]]) => mias.push([w, son, pista, 0]));
      lista.push(...mias);
    });
    lista.forEach(([w]) => (vistas[w] = n));
    // Se cuentan las semanas en que practicó, no las que pasaron.
    const practico = s && Object.keys(s.hechas).length > 0;
    const nueva = { lunes: hoy, sons, ind: miIndustria(), n: mismaTanda ? s.n + (practico && s.lunes !== hoy ? 1 : 0) : 1, lista, hechas: {} };
    guardar({ sem: nueva, semVistas: vistas, semN: n, semRep: Object.fromEntries(lista.filter((x) => x[3]).map((x) => [x[0], 1])) });
    return nueva;
  }
  const hechasDe = (s) => s.lista.filter(([w]) => s.hechas[w]).length;
  function tarjetaSemana() {
    const s = semana(); if (!s) return '';
    const h = hechasDe(s), t = s.lista.length;
    return `<section class="card feature"><span class="eyebrow">Tu práctica de esta semana · 10 minutos</span><h2>${h >= t ? '¡Práctica de la semana lista!' : h ? `Vas ${h} de ${t}` : `${t} palabras con tus ${s.sons.length} sonidos`}</h2><p class="muted">${h >= t ? 'El lunes tienes palabras nuevas. Mientras tanto, usa una de estas en una reunión real.' : 'Palabras de tu trabajo que cambian todos los lunes. Los sonidos son los mismos por unas semanas, para que de verdad se te queden.'}</p><div class="row"><a class="btn" href="#pronuncia/semana">${h >= t ? 'Volver a escucharlas' : h ? 'Seguir' : 'Empezar'}</a></div></section>`;
  }
  function vistaSemana() {
    const cab = `<div class="head"><div><p><a class="linkbtn small" href="#pronuncia">← Practica tu pronunciación</a></p><span class="eyebrow">Módulo 4 · 10 minutos por semana</span><h1>Tu práctica de esta semana</h1></div></div>`;
    const s = semana();
    if (!s) return `${cab}<section class="card"><h3>Primero, tus sonidos</h3><p class="muted">Haz el test con 10 palabras de tu industria. Con eso se arma tu práctica de cada semana.</p><div class="row"><a class="btn" href="#pronuncia/test">Hacer el test</a></div></section>`;
    return `${cab}<p class="muted intro">Tus sonidos: ${s.sons.map((x) => `<a href="#pronuncia/${x}">${esc(ficha(x).nombre)}</a>`).join(' · ')}. Dila, escúchala, grábate y compara. Puedes parar y seguir otro día.</p><section class="card" id="sem-zona"></section>`;
  }
  function montarSemana() {
    const zona = $('#sem-zona'); if (!zona) return;
    const s = semana();
    const marcar = (w, son, si) => {
      s.hechas[w] = si ? 'si' : 'no';
      const v = Object.assign({}, guardado().semVuelven); if (si) delete v[w]; else v[w] = son;
      guardar({ sem: s, semVuelven: v });
    };
    const fin = () => {
      const faltan = s.lista.filter(([w]) => s.hechas[w] === 'no'), eje = s.sons[(s.n - 1) % s.sons.length];
      zona.innerHTML = `<h2>${s.lista.length - faltan.length} de ${s.lista.length} te salieron</h2>
<p>${faltan.length ? `Estas pueden volver en las próximas semanas, para que las practiques otra vez: <b>${faltan.map(([w]) => esc(w)).join(', ')}</b>.` : '¡Todas! El lunes tienes palabras nuevas.'}</p>
<h3>Ahora llévalas a tu trabajo</h3><p>Elige una y úsala esta semana en una reunión o en una llamada. Antes, dila dentro de una frase tuya, en voz alta. Una sola, pero de verdad.</p>
<div class="pares">${s.lista.map(([w]) => pill(w)).join('')}</div>
${s.n >= SEMANAS ? `<p><b>Ya practicaste ${s.n} semanas con estos sonidos.</b> Repite el test y mira cuánto cambió: si ya te salen, te marca otros.</p><div class="row"><a class="btn" href="#pronuncia/test">Repetir el test</a></div>` : `<div class="row"><a class="btn" href="#pronuncia/${eje}">Practicar ${esc(ficha(eje).nombre)}</a></div>`}
<div class="row"><button type="button" class="btn ghost sm" id="sem-otra">Repasar las ${s.lista.length} otra vez</button></div>`;
      $('#sem-otra').onclick = () => { let i = 0; const sig = () => (i < s.lista.length ? paso(s.lista[i++], i, sig) : fin()); sig(); };
    };
    const paso = ([w, son, pista, vuelve], n, sigue) => {
      const f = ficha(son);
      zona.innerHTML = `<p class="small muted">${n} de ${s.lista.length} · ${esc(f.nombre)}${vuelve ? ' · esta te costó antes' : ''}</p><p class="tirada">${esc(w)}</p>
<p class="muted small">${esc(pista ? pista.charAt(0).toUpperCase() + pista.slice(1) : f.como || 'Fíjate dónde va la fuerza.')}</p>
<div class="row"><button type="button" class="btn ghost" id="sem-oir">▶ Escuchar</button></div>
<div class="row grab-pal"><button type="button" class="btn" id="sem-rec">● Grabarme</button><button type="button" class="btn ghost sm grab-cmp" data-w="${esc(w)}" hidden>⇄ Comparar</button><audio class="grab-audio" controls hidden></audio></div>
<div class="row" style="margin-top:16px"><button type="button" class="btn sm" id="sem-si">✓ Me sale</button><button type="button" class="btn ghost sm" id="sem-no">Todavía no</button></div>`;
      $('#sem-oir').onclick = () => sonar(w, 'us');
      const rec = $('#sem-rec'); grabador(rec, rec.parentElement.querySelector('audio'));
      $('#sem-si').onclick = () => { marcar(w, son, true); sigue(); };
      $('#sem-no').onclick = () => { marcar(w, son, false); sigue(); };
    };
    const seguir = () => { const i = s.lista.findIndex(([w]) => !s.hechas[w]); if (i < 0) return fin(); paso(s.lista[i], i + 1, seguir); };
    seguir();
  }

  window.ATW_PRON = {
    html(id) { if (id === 'test') return test(); if (id === 'semana') return vistaSemana(); if (id === 'ipa') return ipa(); if (CLASES[id]) return clase(id); if (window.ATW_PRAC && window.ATW_PRAC.tiene(id)) return window.ATW_PRAC.html(id); return POR_ID[id] ? sonido(POR_ID[id]) : inicio(); },
    mount(id) { if (id === 'test') { montar(); return montarTest(); } if (id === 'semana') { montar(); return montarSemana(); } montar(POR_ID[id]); if (window.ATW_PRAC && window.ATW_PRAC.tiene(id)) window.ATW_PRAC.mount(id); },
    palabras: () => [...new Set(SON.flatMap((s) => [s.ej].concat(s.pares.flat(), s.palabras)).concat(IND ? IND.palabras() : [], BANCO.todas()))]
  };
})();
