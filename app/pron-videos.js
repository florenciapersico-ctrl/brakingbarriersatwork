// AT WORK · Pronunciación: los videos de cada sonido, dentro de la app (30/12).
// Serie «English Pronunciation Tips» de BBC Learning English, incrustada desde YouTube.
// El marco va con sandbox sin ventanas nuevas: la alumna no sale nunca de la app (Flor, 30/12).
(function () {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // sonido: [símbolo, palabra de ejemplo, id de YouTube]
  const V = {
    i: [['/iː/', 'sea', 'RZmGzSb-6OM']],
    I: [['/ɪ/', 'tip', 'TNFKG0yvDx4']],
    e: [['/e/', 'bed', 'hLN1cdSTDo8']],
    ae: [['/æ/', 'back', 'qVhaIHk88a8']],
    v: [['/ʌ/', 'love', 'PZwKFFp7V50']],
    a: [['/ɑː/', 'start', 'uDHMuMQdBNw']],
    o: [['/ɒ/', 'lot', 'MAk-XtHsyzM']],
    oo: [['/ɔː/', 'law', 'KHllC40_u1Q']],
    u: [['/ʊ/', 'good', 'eJ7dM_LU9t4']],
    uu: [['/uː/', 'two', 'mnKEGLuEzV4']],
    er: [['/ɜː/', 'learn', 'zSJJWHymEPw']],
    schwa: [['/ə/', 'the, of', 'wg0P0oYkniE']],
    dip: [['/əʊ/', 'show', 'r1BRCG0P9C8'], ['/eɪ/', 'day', '5FMPlqlFt9g'], ['/aʊ/', 'now', '9WDnVMQIaTs'], ['/aɪ/', 'price', 'Hb8COxAtl14'], ['/ɔɪ/', 'choice', 'lFRrEI85IcM'], ['/ɪə/', 'hear', 'vC0h4S0YPJc'], ['/eə/', 'fair', '0J7-5maJJIk'], ['/ʊə/', 'tour', 'nHSqluHrD-U']],
    pb: [['/p/', 'pan', 'AZRREr7DqqM'], ['/b/', 'back', 'yP7aCKO6bTE']],
    td: [['/t/', 'get', '0T1QYByMxrs'], ['/d/', 'did', 'qA5ZYC89oso']],
    kg: [['/k/', 'came', 'd1jyIpAmLe8'], ['/g/', 'get', '9eAqj9EfeK0']],
    fv: [['/f/', 'coffee', 'vE12RFyH-hY'], ['/v/', 'view', 'mO04G0v5a_c']],
    bv: [['/v/', 'view', 'mO04G0v5a_c'], ['/b/', 'back', 'yP7aCKO6bTE']],
    th: [['/θ/', 'think', 'b4Aj3k65HSo'], ['/ð/', 'this', 'tu1t3Fn5Lw8']],
    sz: [['/s/', 'soon', 'QtH3vRXmvvo'], ['/z/', 'zero', 'o1ZvmX80t7Q']],
    sh: [['/ʃ/', 'ship', 'NF92RdZC6wE'], ['/tʃ/', 'teacher', 'PykxZ5kkrjs']],
    j: [['/dʒ/', 'age', '0IeQmGdo7gQ'], ['/j/', 'yet', '_Fi9E6Yw-qg']],
    zh: [['/ʒ/', 'pleasure', 'bTxeAiBF61I']],
    l: [['/l/', 'light', 'CwWLgmMk0Z0']],
    r: [['/r/', 'right', 'Lxuo14hjP_8']],
    h: [['/h/', 'hot', 'DM_gN6imoC8']],
    n: [['/n/', 'nice', 'qkgucMjv4T0'], ['/ŋ/', 'thanks', 'rgWse3tloTw'], ['/m/', 'more', '0Te4Us8Tsv8']],
    w: [['/w/', 'wet', 'HzhPB1hXG-o']],
    intro: [['', '', 'fdRmGvmeY1U']],
    vibra: [['/s/', 'no vibra', 'QtH3vRXmvvo'], ['/z/', 'vibra', 'o1ZvmX80t7Q']]
  };
  // La explicación de Flor, más completa, para los sonidos que no tienen clase grabada.
  const MAS = {
    o: `<p>Di una o del español, abre más la boca, como si fueras a decir una a, y córtala. Es cortita. En el inglés americano se abre todavía más y suena casi como una a. Las dos están bien: elige la que más escuchas en tu trabajo.</p>`,
    dip: `<p>En español también los tienes: en aire, en hoy, en auto. La primera vocal es fuerte y la segunda es suave. El que más nos cuesta es el de go, know y phone, porque lo decimos como una o cortita. Empieza relajada y termina con un poquito de trompita.</p><p>Y uno que cambia todo el mensaje: <i>I want to join</i> es quiero sumarme; <i>I won't join</i> es no me voy a sumar.</p>`,
    sz: `<p>Apoya los dedos en tu garganta y di ssss. Ahora zzzz. ¿Sentiste cómo vibra? La boca hace lo mismo; solo cambia si vibra o no. Y cambia la palabra: price es precio, prize es premio. En español casi no usamos la /z/, por eso se nos apaga al final de is, was o because.</p>`,
    th: `<p>En think y thanks no vibra. En this y the, sí. Si la lengua corta el aire, three se convierte en tree. Si se queda adentro, <i>I think</i> se convierte en <i>I sink</i>: me hundo. Hazlo lento y frente a un espejo. Al principio vas a exagerar, y está bien.</p>`,
    bv: `<p>En español suenan igual. En inglés, no. Para la /v/ apoyas los dientes de arriba sobre el labio de abajo y dejas que vibre: vvvvery. Un truco: en la /v/, frente al espejo, se tienen que ver los dientes.</p>`,
    sh: `<p>En share el aire sigue, como cuando pides silencio. En chair se corta. Fíjate cuál es la tuya: ¿dices chare en vez de share?</p>`,
    j: `<p>La j de job no tiene nada que ver con nuestra jota. La y de yes es suave, casi una i. Fíjate cuál es la tuya: ¿dices yob en vez de job?</p>`,
    mudas: `<p>No confíes en la letra. Escucha la palabra antes de leerla.</p><ul class="dates">
<li><b>B</b><span>doubt, debt, subtle, climb. En number y member sí suena.</span></li>
<li><b>C y D</b><span>scenario, science, muscle. Wednesday y handsome. Wednesday tiene dos sílabas.</span></li>
<li><b>GH</b><span>right, highlight, thought, though. En enough, rough y tough suena /f/.</span></li>
<li><b>H</b><span>hour, honest, honour, y llevan AN: an hour. En casi todas las demás, la h sí suena.</span></li>
<li><b>K y N</b><span>know, knew, knowledge. Column y autumn.</span></li>
<li><b>L</b><span>talk, walk, could, would, should, half.</span></li>
<li><b>P y T</b><span>receipt, psychology, cupboard. Listen, mortgage, Christmas. En often, las dos formas están bien.</span></li>
<li><b>U y W</b><span>guess, guidelines, building. Write, wrong, answer, two. En who y whole, la h sí suena.</span></li></ul>
<p><span class="k">El truco para todas:</span> busca la palabra en un diccionario con fonética y mira lo que está entre barras. Lo que no está ahí, no suena. Receipt: /rɪˈsiːt/. ¿Ves alguna p? Entonces no la dices.</p>`
  };
  const src = (id) => `https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1&iv_load_policy=3&cc_load_policy=1&cc_lang_pref=en`;
  const marco = (id, t) => `<iframe src="${src(id)}" title="${esc(t)}" loading="lazy" sandbox="allow-scripts allow-same-origin allow-presentation" allow="encrypted-media; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
  const titulo = ([s, ej]) => `Cómo se dice ${s}, como en ${ej}`;
  function html(id) {
    const vs = V[id]; if (!vs) return '';
    if (id === 'intro') return `<section class="card pron-video"><span class="eyebrow">Míralo</span><h3>Una introducción corta</h3><p class="muted small">Es en inglés y dura un minuto y medio.</p><div class="vid">${marco(vs[0][2], 'Introducción a la pronunciación')}</div><p class="small muted">Video de BBC Learning English.</p></section>`;
    return `<section class="card pron-video"><span class="eyebrow">Míralo</span><h3>Mira la boca y repite</h3><p class="muted small">El video es en inglés británico; los audios de la práctica son en americano. Fíjate en la posición de la boca y repite en voz alta.</p>
${vs.length > 1 ? `<div class="row pv-ops" role="group" aria-label="Elige el sonido">${vs.map((v, k) => `<button type="button" class="btn sm${k ? ' ghost' : ''} pv-op" aria-pressed="${!k}" data-id="${id}" data-k="${k}">${esc(v[0])} ${esc(v[1])}</button>`).join('')}</div>` : ''}
<div class="vid">${marco(vs[0][2], titulo(vs[0]))}</div><p class="small muted">Video de BBC Learning English.</p></section>`;
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('.pv-op'); if (!b) return;
    const v = V[b.dataset.id][+b.dataset.k], card = b.closest('.pron-video');
    card.querySelectorAll('.pv-op').forEach((x) => { x.classList.toggle('ghost', x !== b); x.setAttribute('aria-pressed', x === b); });
    card.querySelector('.vid').innerHTML = marco(v[2], titulo(v));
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
