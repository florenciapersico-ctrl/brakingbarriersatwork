// AT WORK · Pronunciación: los videos de cada sonido, dentro de la app (30/12).
// Todo en inglés americano, una sola versión (Flor, 30/12). Canal Sounds American, incrustado desde YouTube.
// El marco va con sandbox sin ventanas nuevas: la alumna no sale nunca de la app (Flor, 30/12).
(function () {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // sonido: [símbolo, palabra de ejemplo, id de YouTube]
  const V = {
    i: [['/iː/', 'be', 'PIu5WDIco0I']],
    I: [['/ɪ/', 'it', 'Ok_HG-0lNCA']],
    e: [['/ɛ/', 'bed', 'OLG3cCLcNiI']],
    ae: [['/æ/', 'cat', 'mynucZiy-Ug']],
    v: [['/ʌ/', 'us', 'X1utTZqC3AI']],
    a: [['/ɑr/', 'car', 'x6E2L2vLH78']],
    o: [['/ɑ/', 'got', 'R5CY1UniS68']],
    oo: [['/ɔ/', 'on', 'pr_KAu-_Hmo'], ['/ɔr/', 'sport', 'ZbDrxmP4_S4']],
    u: [['/ʊ/', 'put', 'moLTR-dLQQY']],
    uu: [['/uː/', 'blue', 'lkM6CKBM2ns']],
    er: [['/ɝ/', 'first', '6ppOrwjvslc'], ['/ɚ/', 'after', 'AzNRoSGBh44']],
    schwa: [['/ə/', 'ago', 'm1mDSUSwNls']],
    dip: [['/oʊ/', 'go', '4kPJLHiiGdU'], ['/eɪ/', 'make', '0RXzfRcjk-s'], ['/aʊ/', 'cloud', '-V690OA75bA'], ['/aɪ/', 'like', '8uD-GuuSgyk'], ['/ɔɪ/', 'boy', 'ZfjPBN22mK8']],
    pb: [['/p/', 'pie', 'V_n_rUKQSew'], ['/b/', 'boy', 'LbCOXRz7Uf8']],
    td: [['/t/', 'toy', 'mLlotV_0dRI'], ['/d/', 'dog', 'N73xPe0x79g'], ['T suave', 'water', '9b-UIkuwOdU']],
    kg: [['/k/', 'key', 'zxrveu6yu6E'], ['/g/', 'gift', 'vP5XKYvxe0Q']],
    fv: [['/f/', 'fun', '05f62-73nrY'], ['/v/', 'very', 'U5Oro6v0klg']],
    bv: [['/v/', 'very', 'U5Oro6v0klg'], ['/b/', 'boy', 'LbCOXRz7Uf8']],
    th: [['/θ/', 'think', 'qC0l6GQZtM4'], ['/ð/', 'this', 'EZb_EWVCUoE']],
    sz: [['/s/', 'sun', '6hWPXaPXrnQ'], ['/z/', 'zoo', 'ky7Jh9Bbjts']],
    sh: [['/ʃ/', 'show', 'wINb4HFguck'], ['/tʃ/', 'chair', 'WoyI_omRpcw']],
    j: [['/dʒ/', 'job', 'zJJ3hhHtjtI'], ['/j/', 'yes', '1G8SCotE2yg']],
    zh: [['/ʒ/', 'vision', 'k8ImSmVOSVA']],
    l: [['/l/', 'let', 'JamM8TgB_AA']],
    r: [['/r/', 'run', 'q5a2-KuHkBU']],
    h: [['/h/', 'home', 'dV6At0g4n78']],
    n: [['/n/', 'nice', '1eyr7O4TFmI'], ['/ŋ/', 'thing', '5xVq8T88oJw'], ['/m/', 'map', 'tkiN8BsBEfA']],
    w: [['/w/', 'way', 'nMB5mX_PGHQ']],
    vibra: [['/s/', 'no vibra', '6hWPXaPXrnQ'], ['/z/', 'vibra', 'ky7Jh9Bbjts']],
    es: [['-s', 'reports, plans', 'hde9Sg75Nn4']],
    ed: [['-ed', 'worked, called, needed', 'gftHWQ6CLu8']],
    mudas: [['Parte 1', 'B, C, D…', 'OtT3GIO0Tqg'], ['Parte 2', 'L, W…', '3MHvhZI6S_Q']],
    acento: [['¿Sustantivo o verbo?', 'project, present', 'piVzK2SXgqM'], ['Tres sílabas', 'dónde va la fuerza', '08qBN29mIBs']],
    frase: [['Las palabras débiles', 'to, of, can', '2mS7w_np2Nw']]
  };
  // Las terminaciones, el acento y las letras mudas no llevan posición de boca. Canal de cada video que no es Sounds American.
  const CANAL = { gftHWQ6CLu8: 'Rachel\'s English', OtT3GIO0Tqg: 'Rachel\'s English', '3MHvhZI6S_Q': 'Rachel\'s English', '08qBN29mIBs': 'Rachel\'s English', '2mS7w_np2Nw': 'Rachel\'s English', piVzK2SXgqM: 'American English' };
  const canal = (id) => `Video del canal ${CANAL[id] || 'Sounds American'}.`;
  const PALABRA = ['es', 'ed', 'mudas', 'acento', 'frase', 'vibra'];
  // La explicación de Flor, más completa, para los sonidos que no tienen clase grabada.
  const MAS = {
    o: `<p>Está en palabras que dices todos los días: job, project, problem. Si redondeas los labios, como en la o del español, suena a otra vocal.</p>`,
    dip: `<p>En español también los tienes: en aire, en hoy, en auto. La primera vocal es fuerte y la segunda es suave. El que más nos cuesta es el de go, know y phone, porque lo decimos como una o cortita. Empieza con una o y termina con un poquito de trompita.</p><p>Y uno que cambia todo el mensaje: <i>I want to join</i> es quiero sumarme; <i>I won't join</i> es no me voy a sumar.</p>`,
    sz: `<p>Apoya los dedos en tu garganta y di ssss. Ahora zzzz. ¿Sentiste cómo vibra? La boca hace lo mismo; solo cambia si vibra o no. Y cambia la palabra: price es precio, prize es premio. En español casi no usamos la /z/, por eso se nos apaga al final de is, was o because.</p>`,
    th: `<p>En think y thanks no vibra. En this y the, sí. Si la lengua corta el aire, three se convierte en tree. Si se queda adentro, <i>I think</i> se convierte en <i>I sink</i>: me hundo. Hazlo lento y frente a un espejo. Al principio vas a exagerar, y está bien.</p>`,
    bv: `<p>En español suenan igual. En inglés, no. Para la /v/ apoyas los dientes de arriba sobre el labio de abajo y dejas que vibre: vvvvery. Un truco: en la /v/, frente al espejo, se tienen que ver los dientes.</p>`,
    sh: `<p>En share el aire sigue, como cuando pides silencio. En chair se corta. Fíjate cuál es la tuya: ¿dices chare en vez de share?</p>`,
    j: `<p>La j de job no tiene nada que ver con nuestra jota. La y de yes es suave, casi una i. Fíjate cuál es la tuya: ¿dices yob en vez de job?</p>`,
    acento: `<p><span class="k">Palabras que engañan:</span> las usamos todo el tiempo y no suenan como se leen. <i>Focus</i>: FOH-kəs. <i>Says</i>: sez. <i>Said</i>: sed. <i>Busy</i>: BIZ-ee. <i>Business</i>: BIZ-nis, dos sílabas. <i>Colleague</i>: KOL-eeg, con la fuerza al principio.</p>`,
    mudas: `<p>No confíes en la letra. Escucha la palabra antes de leerla.</p><ul class="dates">
<li><b>B</b><span>doubt, debt, subtle, climb. En number y member sí suena.</span></li>
<li><b>C y D</b><span>scenario, science, muscle. Wednesday y handsome. Wednesday tiene dos sílabas.</span></li>
<li><b>GH</b><span>right, highlight, thought, though. En enough, rough y tough suena /f/.</span></li>
<li><b>H</b><span>hour, honest, honor, y llevan AN: an hour. En casi todas las demás, la h sí suena.</span></li>
<li><b>K y N</b><span>know, knew, knowledge. Column y autumn.</span></li>
<li><b>L</b><span>talk, walk, could, would, should, half.</span></li>
<li><b>P y T</b><span>receipt, psychology, cupboard. Listen, mortgage, Christmas. En often, las dos formas están bien.</span></li>
<li><b>U y W</b><span>guess, guidelines, building. Write, wrong, answer, two. En who y whole, la h sí suena.</span></li></ul>
<p><span class="k">El truco para todas:</span> busca la palabra en un diccionario con fonética y mira lo que está entre barras. Lo que no está ahí, no suena. Receipt: /rɪˈsiːt/. ¿Ves alguna p? Entonces no la dices.</p>`
  };
  const src = (id) => `https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1&iv_load_policy=3&cc_load_policy=1&cc_lang_pref=es`;
  const marco = (id, t) => `<iframe src="${src(id)}" title="${esc(t)}" loading="lazy" sandbox="allow-scripts allow-same-origin allow-presentation" allow="encrypted-media; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
  const titulo = ([s, ej]) => `${s}, como en ${ej}`;
  function html(id) {
    const vs = V[id]; if (!vs) return '';
    return `<section class="card pron-video"><span class="eyebrow">Míralo</span><h3>${PALABRA.includes(id) ? 'Mira y repite' : 'Mira la boca y repite'}</h3><p class="muted small">En inglés americano. No hace falta verlo entero: mira la explicación, repite en voz alta y pasa a la práctica.</p>
${vs.length > 1 ? `<div class="row pv-ops" role="group" aria-label="Elige el sonido">${vs.map((v, k) => `<button type="button" class="btn sm${k ? ' ghost' : ''} pv-op" aria-pressed="${!k}" data-id="${id}" data-k="${k}">${esc(v[0])} ${esc(v[1])}</button>`).join('')}</div>` : ''}
<div class="vid">${marco(vs[0][2], titulo(vs[0]))}</div><p class="small muted pv-canal">${canal(vs[0][2])}</p></section>`;
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('.pv-op'); if (!b) return;
    const v = V[b.dataset.id][+b.dataset.k], card = b.closest('.pron-video');
    card.querySelectorAll('.pv-op').forEach((x) => { x.classList.toggle('ghost', x !== b); x.setAttribute('aria-pressed', x === b); });
    card.querySelector('.vid').innerHTML = marco(v[2], titulo(v)); card.querySelector('.pv-canal').textContent = canal(v[2]);
  });
  // Los audios del diccionario arrancan casi sin silencio: si el parlante o los auriculares están «dormidos»,
  // se pierde el comienzo y job suena «ob» (Flor, 30/12). Se despierta la salida de audio un instante antes.
  const IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let ctx = null, hasta = 0;
  window.ATW_DESPIERTA = () => {
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume();
      const ya = Date.now() < hasta, o = ctx.createOscillator(), g = ctx.createGain();
      g.gain.value = 0.0001; o.frequency.value = 30; o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 8); hasta = Date.now() + 7500;
      return new Promise((ok) => setTimeout(ok, ya || IOS ? 0 : 350)); // en iPhone no se demora: el audio tiene que salir con el toque
    } catch (e) { return Promise.resolve(); }
  };
  window.ATW_PRONVID = { html, mas: (id) => MAS[id] || '', ids: () => V };
})();
