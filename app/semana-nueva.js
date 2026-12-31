// AT WORK · Mi semana en tres pasos, menú de cinco y Weekly de tres preguntas (Flor, 30/12). VERSIÓN DE PRUEBA.
// Solo se prende en la demo con ?demo&nuevo: las alumnas no la ven. Para publicarla hace falta el ok de Flor.
(function () {
  const DB = window.DB, P = window.PROGRAMA, C = window.ATW_CLASES;
  if (!DB || !DB.demo || !/[?&]nuevo\b/.test(location.search) || !P || !C) return;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ruta = () => location.hash.replace(/^#/, '').split('/')[0] || 'semana';
  const $ = (s, r) => (r || document).querySelector(s);
  const KEY = 'atw-nuevo-v1';
  const leer = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const guardar = (x) => { try { localStorage.setItem(KEY, JSON.stringify(Object.assign(leer(), x))); } catch (e) {} };
  document.body.classList.add('nuevo');

  // ---------- Menú: cinco lugares ----------
  const I = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const MENU = [
    ['semana', 'Mi semana', I('<path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>'), ['semana']],
    ['programa', 'AT WORK', I('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 9.5v5l4.5-2.5z"/>'), ['programa', 'clase', 'camino']],
    ['biblioteca', 'Biblioteca', I('<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11M9 8h6"/>'), ['biblioteca', 'clarity', 'pronuncia', 'entrena']],
    ['coaches', 'Mis coaches', I('<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>'), ['coaches']],
    ['conflor', 'Flor', I('<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.5 4-7 8-7s7 2.5 8 7"/>'), ['conflor', 'weekly', 'feedback', 'flor', 'clases', 'lab', 'progreso', 'empieza']]
  ];
  function menu() {
    document.querySelectorAll('nav.main, nav.tabbar').forEach((n) => {
      if (!n.querySelector('.sn')) n.insertAdjacentHTML('afterbegin', MENU.map(([r, t, ic]) => `<a class="sn" href="#${r}" data-sn="${r}">${ic}<span>${t}</span></a>`).join(''));
      n.querySelectorAll('.sn').forEach((a) => {
        const on = MENU.find((m) => m[0] === a.dataset.sn)[3].includes(ruta());
        if (on && !a.hasAttribute('aria-current')) a.setAttribute('aria-current', 'page'); else if (!on && a.hasAttribute('aria-current')) a.removeAttribute('aria-current');
      });
    });
  }

  // ---------- Compartir en la comunidad de WhatsApp (siempre opcional) ----------
  const mandar = async (texto, msg) => {
    let ok = true; try { await navigator.clipboard.writeText(texto); } catch (e) { ok = false; }
    window.open('https://wa.me/?text=' + encodeURIComponent(texto), '_blank', 'noopener');
    if (msg) msg.innerHTML = 'En WhatsApp, elige el grupo Wins y envía.' + (ok ? ' También quedó copiado, por si prefieres pegarlo.' : '') + ` ¿Todavía no estás en la comunidad? <a href="${esc(P.comunidad)}" target="_blank" rel="noopener">Únete aquí</a>.`;
  };

  // ---------- Mi semana ----------
  let yo = null, tareas = [], prog = null;
  function donde() {
    const h = yo.camino_hecho || [], ids = C.ids.filter((id) => C.modulo(id) > 0), st = leer();
    const id = st.clase || ids.find((x) => !h.includes(x)) || ids[ids.length - 1], n = C.modulo(id), del = ids.filter((x) => C.modulo(x) === n);
    return { id, n, pos: del.indexOf(id) + 1, tot: del.length, mod: (P.modulos.find((m) => m.n === n) || {}).nombre || '' };
  }
  const AVISO = '<p class="small muted">Versión de prueba, solo para ti, Flor. <button type="button" class="linkbtn" id="sn-cero">Empezar de cero</button></p>';
  const paso = (i, tit, min, cuerpo, ok, act, res) => `<section class="card sn-paso${ok ? ' ok' : ''}${act ? ' act' : ''}"><div class="sn-n" aria-hidden="true">${ok ? '✓' : i}</div><div class="sn-c"><h2>${tit}<span class="small muted"> · ${min}</span></h2>${ok ? `<p class="muted">${res} <button type="button" class="linkbtn" data-sn-volver="${i}">Volver a abrir</button></p>` : cuerpo}</div></section>`;
  function semana() {
    const d = donde(), st = leer(), ok = [st.p1, st.p2, st.p3], act = ok.findIndex((x) => !x), [, gen, coach] = C.aplica[d.id] || [];
    const mias = tareas.filter((t) => !t.hecha && !/^ver la clase/i.test(t.texto)), una = mias[0], otras = mias.slice(1), texto = una ? una.texto : gen;
    const lab = yo.formato === 'LAB' && prog && prog.proximo_lab, hoy = new Date().getHours();
    return `<div class="pc-pag sn-pag"><div class="head"><div><span class="eyebrow">Módulo ${d.n} · clase ${d.pos} de ${d.tot}</span><h1>${hoy < 13 ? 'Buen día' : hoy < 20 ? 'Buenas tardes' : 'Buenas noches'}, ${esc((yo.apodo || yo.nombre).split(' ')[0])}.</h1><p class="muted intro">${act < 0 ? '' : 'Tres pasos y tu semana está hecha. Puedes hacerlos en días distintos.'}</p></div></div>
<div class="sn-barra" role="img" aria-label="${ok.filter(Boolean).length} de 3 pasos hechos">${ok.map((x) => `<i class="${x ? 'on' : ''}"></i>`).join('')}</div>
${act < 0 ? `<section class="card feature"><span class="eyebrow">Tu semana está hecha</span><h2>Lo hiciste. Los tres pasos.</h2><p>El lunes te espera la siguiente clase. Si hoy tienes ganas de más, usa lo que practicaste en una reunión real: eso vale más que otra clase.</p><div class="row"><a class="btn" href="#weekly">Ver mi Weekly</a></div></section>` : ''}
${paso(1, 'Mira', 'tu clase', `<p><b>${esc(C.nombre(d.id))}</b></p><p class="muted">${esc((C.aplica[d.id] || [])[0] || '')}</p><div class="row"><a class="btn${act === 0 ? '' : ' ghost'}" href="#clase/${d.id}">Ver la clase</a><button type="button" class="btn ghost" data-sn-ok="1">Ya la vi</button></div>`, st.p1, act === 0, esc(C.nombre(d.id)) + '.')}
${paso(2, 'Practica', '10 minutos', `${una ? '<p class="small muted">Te la dejó Flor</p>' : ''}<p><b>${esc(texto)}</b></p>${coach ? `<div class="row"><button type="button" class="btn${act === 1 ? '' : ' ghost'}" id="sn-prompt">Copiar mi prompt para ${esc(coach)}</button><button type="button" class="btn ghost" data-sn-ok="2">Ya practiqué</button></div><p class="small" id="sn-msg" role="status"></p><p class="small muted">Ya tiene tu trabajo y esta práctica. En tu Claude, abre un chat nuevo, escribe <b>/</b>, elige ${esc(coach)} y pégalo.</p>` : '<div class="row"><button type="button" class="btn ghost" data-sn-ok="2">Ya practiqué</button></div>'}${otras.length ? `<details class="sn-mas"><summary class="small">Flor también te dejó (${otras.length})</summary><ul>${otras.map((t) => `<li>${esc(t.texto)}</li>`).join('')}</ul></details>` : ''}`, st.p2, act === 1, 'Práctica hecha.')}
${paso(3, 'Cuéntame', 'una o dos líneas', `<p><label for="sn-win">¿Cómo te fue? ¿Qué te salió mejor que antes?</label></p><textarea id="sn-win" rows="3" placeholder="Ej.: no me salió una palabra, la expliqué de otra forma y seguí.">${esc(st.win || '')}</textarea><p class="small muted">Queda listo en tu Weekly del lunes, así no empiezas de cero.</p><div class="row"><button type="button" class="btn${act === 2 ? '' : ' ghost'}" id="sn-win-ok">Guardar</button></div><p class="small" id="sn-wa-msg" role="status"></p>`, st.p3, act === 2, `«${esc(st.win || '')}» <button type="button" class="linkbtn" id="sn-wa">Compartirlo en Wins</button> ·`)}
<p class="small" id="sn-wa-res" role="status"></p>
<section class="card sn-pie">${yo.foco_titulo ? `<p><span class="eyebrow">Tu foco, lo eligió Flor</span><br><b>${esc(yo.foco_titulo)}</b></p>` : ''}${lab ? `<p><span class="eyebrow">Tu próximo lab</span><br><b>${esc(lab.fecha || lab.titulo || 'Sábado')}</b>${lab.link ? ` · <a href="${esc(lab.link)}" target="_blank" rel="noopener">Entrar</a>` : ' · <a href="#lab">Ver</a>'}</p>` : `<p><span class="eyebrow">Tu próximo encuentro 1:1</span><br><b>${esc(yo.horario_clase || 'En tu horario fijo')}</b></p>`}<p><span class="eyebrow">¿Te perdiste?</span><br><a href="#flor">Pregúntale a Flor AI</a></p></section>${AVISO}</div>`;
  }

  // ---------- Biblioteca y Flor ----------
  const fila = ([h, t, s]) => `<a class="accion" href="${/^http/.test(h) ? h + '" target="_blank" rel="noopener' : '#' + h}"><b>${t}</b><span>${s}</span></a>`;
  const pagina = (eb, t, intro, l) => `<div class="pc-pag sn-pag"><div class="head"><div><span class="eyebrow">${eb}</span><h1>${t}</h1></div></div><p class="muted intro">${intro}</p><div class="sn-lista">${l.map(fila).join('')}</div></div>`;
  const biblioteca = () => pagina('Para consultar', 'Biblioteca', 'No es para verla entera. Entra cuando dudes de algo puntual.', [
    ['clarity', 'Clarity Bank', 'Gramática en corto, con las clases de Flor.'],
    ['pronuncia', 'Pronunciación', 'Tus sonidos, con las palabras de tu trabajo.'],
    ['entrena', 'Entrena y descubre', '15 preguntas para ver qué te conviene repasar.']]);
  const conflor = () => pagina('Flor y tus compañeras', 'Flor', 'Todo lo que le mandas, todo lo que te responde y la comunidad.', [
    ['weekly', 'Weekly report', 'Todos los lunes. Tres preguntas.'],
    [P.comunidad, 'Comunidad', 'El WhatsApp donde comparten sus wins y se conocen.'],
    ['feedback', 'Pedir feedback', 'Mándale un audio, un mail o una reunión real.'],
    ['clases', 'Mis 1:1', 'El resumen y el material de cada encuentro.'],
    ...(yo.formato === 'LAB' ? [['lab', 'Mi lab', 'El link, el horario y el Playbook.']] : []),
    ['progreso', 'Mi progreso', 'Tu antes y ahora, y tus wins.'],
    ['flor', 'Flor AI', 'Para ubicarte: qué te toca y por dónde seguir.'],
    ['empieza', 'Ayuda', 'Preguntas frecuentes, tus links y tu onboarding.']]);

  // ---------- Weekly: tres preguntas. Dónde está lo completa la app ----------
  function weekly() {
    const f = $('#wform'); if (!f || f.dataset.sn) return; f.dataset.sn = '1';
    const T = { wins: ['1 · Tu win', '¿Qué te salió mejor que antes?'], situacion: ['2 · Tu próxima situación', '¿Qué situación real de tu trabajo quieres practicar esta semana?'], necesito: ['3 · Qué necesitas de mí', '¿Hay algo que te esté frenando?'] };
    f.querySelectorAll('textarea[data-k]').forEach((t) => {
      const c = t.closest('.field'), x = T[t.dataset.k]; if (!x) { c.style.display = 'none'; return; }
      $('label', c).textContent = x[0]; $('small', c).textContent = x[1];
    });
    const d = donde(); 
    const win = leer().win; if (win && !$('#w-wins').value) $('#w-wins').value = win;
    if (!$('#w-donde').value) $('#w-donde').value = `Módulo ${d.n} · clase ${d.pos} de ${d.tot} · ${C.nombre(d.id)}`;
    const eb = f.querySelectorAll('.eyebrow'), p = $('p.muted.small', f); eb[0].textContent = 'Todos los lunes · tres preguntas'; if (eb[1]) eb[1].style.display = 'none';
    if (p) p.textContent = 'Corto está bien. Si te animas, escribe las dos primeras en inglés: son las que compartes en la comunidad.';
    const c = $('#w-compartir'); if (c) c.closest('label').style.display = 'none';
    f.insertAdjacentHTML('beforeend', `<div class="sn-tambien"><b>¿Lo compartes en la comunidad?</b><p class="small muted">Tu win y lo que vas a practicar, ya armado para WhatsApp.</p><div class="row"><button type="button" class="btn ghost" id="sn-lunes">Compartir en WhatsApp</button></div><p class="small" id="sn-lunes-msg" role="status"></p></div>`);
    const i = $('.view .intro'); if (i) i.textContent = 'Flor lo lee siempre y te responde con tu próximo paso.';
  }
  // ---------- AT WORK: suma lo que hoy está solo en Mi camino ----------
  function programa() {
    const v = $('.view'); if (!v || v.dataset.sn === location.hash || !$('.pc-mod', v)) return; if ($('.sn-tambien', v)) return;
    const i = $('.intro', v); if (i) i.innerHTML = 'Todo tu recorrido, módulo por módulo. Lo que te toca ahora está en <a href="#semana">Mi semana</a>.';
    const h = yo.camino_hecho || [];
    v.querySelectorAll('details.pc-mod').forEach((m) => {
      const n = /Módulo (\d)/.exec(($('.eyebrow', m) || {}).textContent || ''); if (!n) return;
      const l = ((P.camino.find((x) => x.n === +n[1]) || {}).semanas || []).flatMap((s) => s.tareas).filter((t) => !/clase|orientacion|habito/.test(t.tipo) && !t.pronto && !/^2\./.test(t.id));
      if (l.length) $('.pc-lista', m).insertAdjacentHTML('beforeend', `<div class="sn-tambien"><span class="eyebrow">También en este módulo</span>${l.map((t) => `<p class="small">${h.includes(t.id) ? '✓' : '○'} ${esc(t.texto)}</p>`).join('')}</div>`);
    });
  }

  const PAG = { semana: ['Mi semana', semana], biblioteca: ['Biblioteca', biblioteca], conflor: ['Flor', conflor] };
  let hash = '';
  function pintar(ya) {
    menu(); if (!yo) return;
    const v = $('.view'), r = ruta(); if (!v) return;
    if (PAG[r]) {
      if (ya || !$('.sn-pag', v) || hash !== r) { const nueva = hash !== r; hash = r; v.innerHTML = PAG[r][1](); if (nueva) window.scrollTo(0, 0); }
      const t = $('#tbt'); if (t && t.textContent !== PAG[r][0]) t.textContent = PAG[r][0];
    } else hash = '';
    if (r === 'weekly') weekly();
    if (r === 'programa') programa();
  }
  document.addEventListener('click', async (e) => {
    const q = (s) => e.target.closest && e.target.closest(s); let b;
    if ((b = q('[data-sn-ok]'))) { const d = donde(); guardar({ ['p' + b.dataset.snOk]: 1, clase: d.id }); pintar(true); }
    else if ((b = q('[data-sn-volver]'))) { guardar({ ['p' + b.dataset.snVolver]: 0 }); pintar(true); }
    else if (q('#sn-prompt')) {
      const d = donde(), una = tareas.find((t) => !t.hecha && !/^ver la clase/i.test(t.texto)), x = C.prompt(d.id, yo.trabajo, una && una.texto), m = $('#sn-msg');
      try { await navigator.clipboard.writeText(x); m.innerHTML = '✓ <b>Copiado.</b> Pégalo en un chat nuevo de tu Claude.'; }
      catch (z) { m.innerHTML = 'Copia este prompt:<br><textarea rows="6" readonly></textarea>'; $('textarea', m).value = x; }
    } else if (q('#sn-win-ok')) {
      const x = $('#sn-win').value.trim(); if (!x) { $('#sn-wa-msg').textContent = 'Con una línea alcanza. En español está bien.'; $('#sn-win').focus(); return; }
      guardar({ win: x, p3: 1, clase: donde().id }); pintar(true);
    } else if (q('#sn-wa')) { mandar('My win: ' + (leer().win || ''), $('#sn-wa-res'));
    } else if (q('#sn-lunes')) {
      const v = (k) => ($('#w-' + k) || {}).value || '', g = (l, x) => (x.trim() ? `*${l}* ${x.trim()}\n` : '');
      const x = g('My win:', v('wins')) + g('This week I’m practicing:', v('situacion')), m = $('#sn-lunes-msg');
      if (!x) { m.textContent = 'Completa tu win o tu próxima situación y lo armamos solo.'; return; }
      mandar(x.trim(), m);
    } else if (q('#sn-cero')) { localStorage.removeItem(KEY); location.hash = '#semana'; pintar(true); }
  });
  Promise.all([DB.miPerfil(), DB.tareas(), DB.programa()]).then(([p, t, g]) => { yo = p; tareas = t; prog = g; pintar(true); }).catch(() => {});
  new MutationObserver(() => pintar()).observe(document.getElementById('root'), { childList: true, subtree: true });
  window.addEventListener('hashchange', () => pintar());
  if (!location.hash) location.hash = '#semana';
  menu();
})();
