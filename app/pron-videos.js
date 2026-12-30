// AT WORK · Pronunciación: los videos de cada sonido, dentro de la app (30/12).
// Todo en inglés americano, una sola versión (Flor, 30/12). Canal Sounds American, incrustado desde YouTube.
// El marco va con sandbox sin ventanas nuevas: la alumna no sale nunca de la app (Flor, 30/12).
(function () {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Solo el pedacito donde muestran la boca y hacen el sonido, menos de un minuto cada uno (Flor, 30/12).
  // sonido: [símbolo, palabra de ejemplo, id de YouTube, segundo de inicio, segundo de fin]
  const V = {
    i: [['/iː/', 'be', 'PIu5WDIco0I', 58, 106]],
    I: [['/ɪ/', 'it', 'Ok_HG-0lNCA', 62, 105]],
    e: [['/ɛ/', 'bed', 'OLG3cCLcNiI', 65, 115]],
    ae: [['/æ/', 'cat', 'mynucZiy-Ug', 59, 107]],
    v: [['/ʌ/', 'us', 'X1utTZqC3AI', 64, 106]],
    a: [['/ɑr/', 'car', 'x6E2L2vLH78', 130, 173]],
    o: [['/ɑ/', 'got', 'R5CY1UniS68', 60, 105]],
    oo: [['/ɔ/', 'on', 'pr_KAu-_Hmo', 61, 111], ['/ɔr/', 'sport', 'ZbDrxmP4_S4', 164, 207]],
    u: [['/ʊ/', 'put', 'moLTR-dLQQY', 75, 116]],
    uu: [['/uː/', 'blue', 'lkM6CKBM2ns', 73, 114]],
    er: [['/ɝ/', 'first', '6ppOrwjvslc', 218, 268], ['/ɚ/', 'after', 'AzNRoSGBh44', 146, 196]],
    schwa: [['/ə/', 'ago', 'm1mDSUSwNls', 60, 101]],
    dip: [['/oʊ/', 'go', '4kPJLHiiGdU', 77, 122], ['/eɪ/', 'make', '0RXzfRcjk-s', 70, 119], ['/aʊ/', 'cloud', '-V690OA75bA', 186, 235], ['/aɪ/', 'like', '8uD-GuuSgyk', 187, 234], ['/ɔɪ/', 'boy', 'ZfjPBN22mK8', 187, 232]],
    pb: [['/p/', 'pie', 'V_n_rUKQSew', 133, 164], ['/b/', 'boy', 'LbCOXRz7Uf8', 123, 154]],
    td: [['/t/', 'toy', 'mLlotV_0dRI', 185, 218], ['/d/', 'dog', 'N73xPe0x79g', 120, 154], ['T suave', 'water', '9b-UIkuwOdU', 173, 218]],
    kg: [['/k/', 'key', 'zxrveu6yu6E', 145, 180], ['/g/', 'gift', 'vP5XKYvxe0Q', 234, 266]],
    fv: [['/f/', 'fun', '05f62-73nrY', 181, 228], ['/v/', 'very', 'U5Oro6v0klg', 180, 232]],
    bv: [['/v/', 'very', 'U5Oro6v0klg', 180, 232], ['/b/', 'boy', 'LbCOXRz7Uf8', 123, 154], ['Compáralos', '', 'U5Oro6v0klg', 332, 357]],
    th: [['/θ/', 'think', 'qC0l6GQZtM4', 73, 123], ['/ð/', 'this', 'EZb_EWVCUoE', 91, 138]],
    sz: [['/s/', 'sun', '6hWPXaPXrnQ', 153, 209], ['/z/', 'zoo', 'ky7Jh9Bbjts', 209, 266]],
    sh: [['/ʃ/', 'show', 'wINb4HFguck', 164, 219], ['/tʃ/', 'chair', 'WoyI_omRpcw', 212, 256], ['Compáralos', '', 'wINb4HFguck', 228, 264]],
    j: [['/dʒ/', 'job', 'zJJ3hhHtjtI', 192, 239], ['/j/', 'yes', '1G8SCotE2yg', 169, 222], ['Compáralos', '', '1G8SCotE2yg', 232, 262]],
    zh: [['/ʒ/', 'vision', 'k8ImSmVOSVA', 179, 234]],
    l: [['/l/', 'let', 'JamM8TgB_AA', 77, 133]],
    r: [['/r/', 'run', 'q5a2-KuHkBU', 83, 141]],
    h: [['/h/', 'home', 'dV6At0g4n78', 216, 257]],
    n: [['/n/', 'nice', '1eyr7O4TFmI', 118, 163], ['/ŋ/', 'thing', '5xVq8T88oJw', 175, 217], ['/m/', 'map', 'tkiN8BsBEfA', 79, 112]],
    w: [['/w/', 'way', 'nMB5mX_PGHQ', 153, 218], ['Compárala con la V', '', 'nMB5mX_PGHQ', 223, 257]],
    vibra: [['/s/', 'no vibra', '6hWPXaPXrnQ', 169, 209], ['/z/', 'vibra', 'ky7Jh9Bbjts', 220, 266]],
    es: [['-S y -ES', 'cats, dogs, horses', 'hde9Sg75Nn4', 95, 155]],
    // Acento, letras mudas y frase: los eligió Flor (30/12), porque es la explicación que más le gustó, aunque el canal venda cursos.
    acento: [['Las sílabas fuertes son largas', '', '08qBN29mIBs', 13, 60], ['Practícalo', 'decided', '08qBN29mIBs', 163, 188]],
    mudas: [['La B', 'debt, doubt', 'OtT3GIO0Tqg', 172, 186], ['La G', 'design, campaign', 'OtT3GIO0Tqg', 665, 681], ['La L', 'should, walk, half', '3MHvhZI6S_Q', 93, 108], ['La P', 'psychic, receipt', '3MHvhZI6S_Q', 221, 245], ['La T', 'listen', '3MHvhZI6S_Q', 391, 413], ['La W', 'two, answer, wrong', '3MHvhZI6S_Q', 558, 579]],
    frase: [['Cuáles van fuertes y cuáles no', '', '2mS7w_np2Nw', 53, 104], ['Escucha el contraste', 'I can go tomorrow', '2mS7w_np2Nw', 199, 235]]
  };
  // Las reglas las explica Flor, con sus clases ya grabadas (30/12): [título, subtítulo, id del video en su Drive].
  const FLOR = {
    ipa: [['El alfabeto fonético (IPA)', '', '1EUYFlRRWBSILswt2VLst9HM79QK6SfkC']],
    ed: [['La -ED en pasado', '', '1aQupU9HJaVulMCuJIBcE477RuICr4kNW']],
    sufijos: [['-AL', '', '15d7VmzU-pceOjTFOM3vHxrcCqEeUnJzK'], ['-CIAL, -TIAL', '', '11nQoxUr9NIBbBTplsQxVtODAA_5X_rf0'], ['-SION', '', '1rr8W0DrLAxdbW2s_amWFtv2mxF4PeRmS'], ['-AGE', '', '1-cTz9Folom4hVa1VLF_0Qj0YQc-Cbw1O'], ['-IBLE', '', '1Q25kLZ8xoh8ugfDOL-PdE1NnlnWmwDbH'], ['-OUS', '', '1fmyqVaFN1GM2Fh-7nyaO14HtHQ-rrj5U'], ['-TURE', '', '17P1UPgiWsBBHRPdgWNPhJFBu8prfvb8R'], ['-SURE', '', '1_e7Bi2PdcfPv2-x-ZQLAK83aEjHm9S6f'], ['-ISM', '', '16bOSEJQ1Oj25PeKGMWT7erTrAwdjsqb0']]
  };
  // Las vocales que Flor ya tiene grabadas van debajo del clip corto (Flor, 30/12). La O de hot y los diptongos solo tienen clip.
  const VOCAL = {
    i: '1pXdh_V5mzpwJXT6D8s6uwr6PbWOV5l3p', I: '1pXdh_V5mzpwJXT6D8s6uwr6PbWOV5l3p', e: '1o0aXhAnfQGgGa84EB2x2W2jSydx7AliL', a: '1nGcEBnpAVLaS8zAVwAr9IibX3J8GkUdV',
    v: '1rBe1f4ftd8M7lLlLPc7ZZzfT2TR9h89g', ae: '1PjGvrgOYsh8C36YiX73AravCIPILvrxz', oo: '1EpwrWdOiUOue4zjlRZMnzQIVJTQwyaCh',
    er: '17MTKERDDlCd8pfNDU5J_aXD_00kOKw9H', schwa: '1HmB4xsLcw-qarw8z3jI2hYadO0QDAKbC', u: '1R58Ka2WqXiaROECnYZUhZB_MNb5iwZrL', uu: '1R58Ka2WqXiaROECnYZUhZB_MNb5iwZrL'
  };
  // Sin videos de profes o academias que compitan con Flor (30/12).
  const RE = 'Rachel\'s English', CANAL = { '2mS7w_np2Nw': RE, '08qBN29mIBs': RE, OtT3GIO0Tqg: RE, '3MHvhZI6S_Q': RE };
  const GUIA = {
    acento: 'Dos clips cortos. Fíjate en el contraste: una sílaba larga y las otras, cortas y rápidas.',
    mudas: 'Clips de segundos, uno por letra. Escucha, repite y sigue.',
    frase: 'Dos clips cortos. Fíjate en las palabras pequeñas: the, a, can. Casi no se oyen, y por eso las otras se destacan.'
  };
  const PALABRA = ['es', 'acento', 'mudas', 'frase'];
  const oir = (w) => `<u class="oir-w" role="button" tabindex="0" data-w="${w.toLowerCase()}" data-v="us">${w}</u>`;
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
    mudas: `<p>No confíes en la letra. Toca cada palabra subrayada: escúchala y repítela.</p><ul class="dates">
<li><b>B</b><span>${oir('doubt')}, ${oir('debt')}, ${oir('subtle')}, ${oir('climb')}. En number y member sí suena.</span></li>
<li><b>C y D</b><span>${oir('scenario')}, ${oir('science')}, ${oir('muscle')}. ${oir('Wednesday')} y ${oir('handsome')}. Wednesday tiene dos sílabas.</span></li>
<li><b>GH</b><span>${oir('right')}, ${oir('highlight')}, ${oir('thought')}, ${oir('though')}. En ${oir('enough')}, ${oir('rough')} y ${oir('tough')} suena /f/.</span></li>
<li><b>H</b><span>${oir('hour')}, ${oir('honest')}, ${oir('honor')}, y llevan AN: an ${oir('hour')}. En casi todas las demás, la h sí suena.</span></li>
<li><b>K y N</b><span>${oir('know')}, ${oir('knew')}, ${oir('knowledge')}. ${oir('Column')} y ${oir('autumn')}.</span></li>
<li><b>L</b><span>${oir('talk')}, ${oir('walk')}, ${oir('could')}, ${oir('would')}, ${oir('should')}, ${oir('half')}.</span></li>
<li><b>P y T</b><span>${oir('receipt')}, ${oir('psychology')}, ${oir('cupboard')}. ${oir('Listen')}, ${oir('mortgage')}, ${oir('Christmas')}. En ${oir('often')}, las dos formas están bien.</span></li>
<li><b>U y W</b><span>${oir('guess')}, guidelines, ${oir('building')}. ${oir('Write')}, ${oir('wrong')}, ${oir('answer')}, ${oir('two')}. En ${oir('who')} y ${oir('whole')}, la h sí suena.</span></li></ul>
<p><span class="k">El truco para todas:</span> busca la palabra en un diccionario con fonética y mira lo que está entre barras. Lo que no está ahí, no suena. Receipt: /rɪˈsiːt/. ¿Ves alguna p? Entonces no la dices.</p>`
  };
  const ytb = (v) => `https://www.youtube-nocookie.com/embed/${v[2]}?start=${v[3]}&end=${v[4]}&rel=0&playsinline=1&iv_load_policy=3&cc_load_policy=1&cc_lang_pref=es`;
  const drv = (v) => `https://drive.google.com/file/d/${v[2]}/preview`;
  const marco = (src, t) => `<iframe src="${src}" title="${esc(t)}" loading="lazy" sandbox="allow-scripts allow-same-origin allow-presentation" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
  const titulo = ([s, ej]) => (ej ? `${s} · ${ej}` : s);
  function html(id) {
    const f = FLOR[id], vs = V[id];
    if (f) {
      return `<section class="card pron-video"><span class="eyebrow">Te lo explica Flor</span>${f.length > 1 ? `<h3>Elige el final que quieres ver</h3><div class="row pv-ops" role="group" aria-label="Elige el video">${f.map((v, k) => `<button type="button" class="btn sm${k ? ' ghost' : ''} pv-op" aria-pressed="${!k}" data-id="${id}" data-k="${k}">${esc(v[0])}</button>`).join('')}</div>` : `<h3>${esc(f[0][0])}</h3>`}<div class="vid">${marco(drv(f[0]), f[0][0])}</div></section>`;
    }
    if (!vs) return '';
    return `<section class="card pron-video"><span class="eyebrow">Míralo</span><h3>${PALABRA.includes(id) ? 'Mira y repite' : 'Mira la boca y repite'}</h3><p class="muted small">${GUIA[id] ? GUIA[id] : vs.length > 1 ? 'Clips cortos, uno por sonido. Míralos seguidos y nota qué cambia.' : 'Un clip corto. Mira, repite en voz alta y pasa a la práctica.'}</p>
<div class="pv-grid">${vs.map((v) => `<div class="pv-clip"><p><b>${esc(titulo(v))}</b></p><div class="vid">${marco(ytb(v), titulo(v))}</div><button type="button" class="linkbtn small pv-otra">↻ Verlo otra vez</button></div>`).join('')}</div><p class="small muted pv-canal">Fragmento del canal ${CANAL[vs[0][2]] || 'Sounds American'}, en YouTube.</p></section>${VOCAL[id] ? `
<section class="card pron-video"><span class="eyebrow">Te lo explica Flor</span><h3>La explicación completa, en español</h3><p class="muted small">Para cuando quieras entenderlo más a fondo. Si en el video aparece también la versión británica, quédate con la americana: es la que practicas aquí.</p><div class="vid">${marco(drv([0, 0, VOCAL[id]]), 'Flor explica este sonido')}</div></section>` : ''}`;
  }
  document.addEventListener('click', (e) => {
    const o = e.target.closest && e.target.closest('.pv-otra');
    if (o) { const f = o.parentElement.querySelector('iframe'); f.src = f.src; return; }
    const b = e.target.closest && e.target.closest('.pv-op'); if (!b) return;
    const v = FLOR[b.dataset.id][+b.dataset.k], card = b.closest('.pron-video');
    card.querySelectorAll('.pv-op').forEach((x) => { x.classList.toggle('ghost', x !== b); x.setAttribute('aria-pressed', x === b); });
    card.querySelector('.vid').innerHTML = marco(drv(v), v[0]);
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
  window.ATW_PRONVID = { html, mas: (id) => MAS[id] || '', ids: () => V, flor: () => FLOR, vocal: () => VOCAL };
})();
