// AT WORK · app de alumnas. Una vista por vez, según el #hash de la URL.
(function () {
  const P = window.PROGRAMA, DB = window.DB;
  const root = document.getElementById('root');
  const IA = DB.demo || !!(window.ATW_CONFIG || {}).FLOR_AI_ACTIVA; // Flor AI dentro de la app
  const st = { perfil: null, programa: {}, admin: false, chat: null, pendiente: null, enviando: false };

  // ---------- utilidades ----------
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Links de Gmail en la cuenta de Flor (con «u/0» se abría la primera cuenta del navegador, que puede no ser la suya).
  const gmLink = (l) => String(l || '').replace('https://mail.google.com/mail/u/0/', 'https://mail.google.com/mail/?authuser=florenciapersico%40breakingbarriers.site');
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const fecha = (iso, opt = { day: 'numeric', month: 'short' }) => { if (!iso) return ''; const d = new Date(iso.length === 10 ? iso + 'T12:00:00' : iso); return d.toLocaleDateString('es', opt); };
  const url = (u) => (/^https?:\/\//i.test(u || '') ? u : '');
  let tt;
  function toast(msg, err) {
    let t = $('.toast'); if (!t) { t = document.createElement('div'); document.body.appendChild(t); }
    t.className = 'toast' + (err ? ' err' : ''); t.textContent = msg; t.hidden = false;
    clearTimeout(tt); tt = setTimeout(() => { t.hidden = true; }, err ? 6000 : 2800);
  }
  async function intentar(fn, okMsg) {
    try { const r = await fn(); if (okMsg) toast(okMsg); return r; } catch (e) { console.error(e); toast(e.message || 'Algo falló. Intenta de nuevo.', true); throw e; }
  }

  // Nombre claro para cada link (Flor, 13/11: todo link de un feedback se tiene que poder tocar y llevar a algún lado).
  function rotuloLink(u) {
    return /wa\.me/.test(u) ? 'WhatsApp de Flor' : /academy\./.test(u) ? 'Abrir la clase' : /docs\.google\.com\/document/.test(u) ? 'Abrir el documento'
      : /docs\.google\.com\/presentation/.test(u) ? 'Abrir la presentación' : /docs\.google\.com\/spreadsheets/.test(u) ? 'Abrir la planilla'
      : /drive\.google/.test(u) ? 'Abrir en Drive' : /meet\.google/.test(u) ? 'Entrar a la reunión' : /app\.breakingbarriers\.site/.test(u) ? 'Abrir en tu app' : 'Abrir el link';
  }
  // Markdown chico y seguro para las respuestas de Flor AI (negrita, listas, títulos, tablas).
  function inline(s) {
    const lk = (u, t) => /^#[a-z]+$/.test(u) ? `<a href="${u}">${t}</a>` : `<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
    return esc(s)
      .replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+|#[a-z]+)\)/g, (_, t, u) => lk(u, t))
      .replace(/(^|[\s(:])(https:\/\/[^\s<)\]]+[^\s<).,;:!?\]])/g, (_, a, u) => a + lk(u, rotuloLink(u)))
      .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[^*])\*(?!\s)(.+?)\*/g, '$1<i>$2</i>').replace(/`([^`]+)`/g, '<code>$1</code>');
  }
  const linkear = (t) => inline(t);
  // Tareas (Flor, 17/11): el link largo no se muestra en el texto; va abajo como botón corto («Abrir la clase ↗»).
  function desenvolver(u) { try { const x = new URL(u); if (/(^|\.)google\.[a-z.]+$/.test(x.hostname) && x.pathname === '/url' && x.searchParams.get('q')) return x.searchParams.get('q'); } catch (e) {} return u; }
  function tareaHTML(s) {
    const urls = [];
    let t = String(s || '').replace(/\s*:?\s*\(?(https?:\/\/[^\s)<\]]+[^\s)<\].,;:!?])\)?/g, (_, u) => { urls.push(desenvolver(u)); return '\u0001'; });
    t = t.replace(/\s*\u0001+\s*$/, '').replace(/([^.!?:;,\s])\s*\u0001+\s*/g, '$1. ').replace(/\s*\u0001+\s*/g, ' ')
      .replace(/\s+([.,;!?])/g, '$1').replace(/\s{2,}/g, ' ').trim();
    if (urls.length && /[\p{L}\p{N}"»)]$/u.test(t)) t += '.';
    const vistos = [...new Set(urls)].filter((u) => /^https:\/\//i.test(u));
    return { txt: inline(t), links: vistos.length ? '<span class="tlinks">' + vistos.map((u) => `<a class="tlink" href="${esc(u)}" target="_blank" rel="noopener">${rotuloLink(u)} ↗</a>`).join('') + '</span>' : '' };
  }
  const tareaLinea = (s) => { const r = tareaHTML(s); return r.txt + (r.links ? ' ' + r.links : ''); };
  // Nombre corto y simpático para el saludo: su apodo (lo carga Flor en la ficha) o su primer nombre.
  function apodoDe(p) { return String((p && (p.apodo || p.nombre)) || '').trim().split(' ')[0]; }
  function md(txt) {
    const L = String(txt || '').replace(/\r/g, '').split('\n'); let h = '', i = 0;
    while (i < L.length) {
      const l = L[i];
      if (/^\s*\|/.test(l)) {
        const rows = []; while (i < L.length && /^\s*\|/.test(L[i])) rows.push(L[i++]);
        const cells = (r) => r.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
        const body = rows.filter((r) => !/^\s*\|?\s*:?-{2,}/.test(r));
        const [head, ...rest] = body;
        h += '<div class="tbl"><table><thead><tr>' + cells(head).map((c) => '<th>' + inline(c) + '</th>').join('') + '</tr></thead><tbody>' +
          rest.map((r) => '<tr>' + cells(r).map((c) => '<td>' + inline(c) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
        continue;
      }
      if (/^\s*[-*•]\s+/.test(l)) { h += '<ul>'; while (i < L.length && /^\s*[-*•]\s+/.test(L[i])) h += '<li>' + inline(L[i++].replace(/^\s*[-*•]\s+/, '')) + '</li>'; h += '</ul>'; continue; }
      if (/^\s*\d+[.)]\s+/.test(l)) { h += '<ol>'; while (i < L.length && /^\s*\d+[.)]\s+/.test(L[i])) h += '<li>' + inline(L[i++].replace(/^\s*\d+[.)]\s+/, '')) + '</li>'; h += '</ol>'; continue; }
      if (/^#{1,4}\s/.test(l)) { h += '<h4>' + inline(l.replace(/^#+\s/, '')) + '</h4>'; i++; continue; }
      if (/^\s*(---|___)\s*$/.test(l)) { i++; continue; }
      if (!l.trim()) { i++; continue; }
      let p = l; i++;
      while (i < L.length && L[i].trim() && !/^\s*([-*•]\s|\d+[.)]\s|\||#)/.test(L[i])) p += '\n' + L[i++];
      h += '<p>' + inline(p).replace(/\n/g, '<br>') + '</p>';
    }
    return h;
  }

  const I = {
    myday: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    semana: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    flor: '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M18 15l.8 2.2L21 18l-2.2.8L18 21l-.8-2.2L15 18l2.2-.8z"/>',
    feedback: '<path d="M4 4h16v12H8l-4 4z"/><path d="M9 10l2 2 4-4"/>',
    weekly: '<rect x="4" y="4" width="16" height="17" rx="2"/><path d="M8 2v4M16 2v4M8 11h8M8 15h5"/>',
    camino: '<circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="6" r="2.5"/><path d="M8.5 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.5"/>',
    micamino: '<circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="6" r="2.5"/><path d="M8.5 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.5"/>',
    coaches: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
    progreso: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    wins: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3a3 3 0 0 1-3 4M7 5H4a3 3 0 0 0 3 4"/>',
    empieza: '<path d="M5 21V4h11l-2 4 2 4H5"/>',
    proceso: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h4"/>',
    clases: '<rect x="3" y="5" width="13" height="14" rx="2"/><path d="M16 10l5-3v10l-5-3"/>',
    inicio: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/>',
    atwork: '<rect x="3" y="5" width="13" height="14" rx="2"/><path d="M16 10l5-3v10l-5-3"/><circle cx="9.5" cy="12" r="2"/>',
    contenido: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1"/>',
    labs: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3"/><path d="M7.2 14h9.6"/>',
    lab: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3"/><path d="M7.2 14h9.6"/>',
    bandeja: '<path d="M3 13l3-8h12l3 8v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/><path d="M3 13h5l1 3h6l1-3h5"/>',
    alumnas: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><circle cx="17.5" cy="9" r="2.5"/><path d="M16 14.2a5 5 0 0 1 5.5 5.8"/>',
    ajustes: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-2.7 1.1V21a2 2 0 0 1-4 0v-.1a1.6 1.6 0 0 0-2.7-1.1l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.6 1.6 0 0 0 3.6 15H3a2 2 0 0 1 0-4h.1a1.6 1.6 0 0 0 1.1-2.7l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.6 1.6 0 0 0 9.7 4.4V3a2 2 0 0 1 4 0v.1a1.6 1.6 0 0 0 2.7 1.1l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0 1.1 2.7H21a2 2 0 0 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1.3z"/>'
  };
  I.mas = '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>';
  I.pronuncia = '<path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>';
  I.entrena = '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>';
  I.ventas = '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>';
  const svg = (k) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + I[k] + '</svg>';
  // Menú simple (14/12): arriba solo lo de todas las semanas; lo demás queda guardado en «Más». No se borra nada.
  const GRUPOS = [
    ['', [['semana', 'Mi semana'], ['lab', 'Mi lab'], ['camino', 'Mi camino'], ['coaches', 'Mis coaches']]],
    ['Con Flor', [['weekly', 'Weekly report'], ['feedback', 'Pedir feedback'], ['flor', 'Flor AI']]],
    ['Más', [['pronuncia', 'Pronunciación'], ['entrena', 'Entrena y descubre'], ['myday', 'My Day'], ['wins', 'Wins de todas'], ['progreso', 'Mi progreso'], ['clases', 'Tus clases anteriores'], ['empieza', 'Empieza acá']]]
  ];
  const MAS = GRUPOS[2][1];
  const VISTAS = GRUPOS.flatMap((g) => g[1]).concat([['mas', 'Más']]);
  const TITULOS = Object.fromEntries(VISTAS.concat([['bandeja', 'Bandeja'], ['alumnas', 'Alumnas'], ['ajustes', 'Programa'], ['inicio', 'Inicio'], ['labs', 'Labs'], ['atwork', 'AT WORK'], ['contenido', 'Contenido'], ['ventas', 'Ventas']]));
  const ADMIN = [['bandeja', 'Bandeja'], ['alumnas', 'Alumnas'], ['ajustes', 'Programa']];
  // Menú propio de Flor (administradora): nada de "tu programa" de alumna. Para ver lo de ellas: "Ver la app como alumna".
  const MENU_FLOR = [['inicio', 'Inicio'], ['bandeja', 'Bandeja'], ['ventas', 'Ventas'], ['alumnas', 'Alumnas'], ['atwork', 'AT WORK'], ['micamino', 'Mi camino'], ['contenido', 'Contenido'], ['labs', 'Labs'], ['progreso', 'Mis números'], ['wins', 'Wins de alumnas'], ['entrena', 'Entrena y descubre'], ['pronuncia', 'Pronunciación'], ['ajustes', 'Programa']];
  const esFlor = () => st.admin && !DB.demo;
  // "Mi lab" solo aparece en el menú de las alumnas del formato LAB (Flor, 14/11). Las 1:1 van al lab como invitadas.
  const conLab = () => !st.perfil || st.perfil.formato !== '1:1';
  // Pronunciación publicada para todas las alumnas (Flor, 12/12).
  const vistaOk = ([id]) => id !== 'lab' || conLab();

  // ---------- arranque y sesión ----------
  const hashInicial = location.hash;
  let necesitaClave = /type=(invite|recovery)/.test(hashInicial);

  async function boot() {
    DB.onAuth((ev) => {
      if (ev === 'PASSWORD_RECOVERY') { necesitaClave = true; pantallaClave(); }
      if (ev === 'SIGNED_OUT') pantallaLogin();
    });
    let s = null;
    try { s = await DB.sesion(); } catch (e) { console.error(e); }
    if (!s) return pantallaLogin();
    if (necesitaClave) return pantallaClave();
    entrar();
  }

  function marcoAuth(inner) {
    root.innerHTML = '<div class="auth"><form class="card" novalidate><div class="logo">AT WORK<small>Breaking Barriers</small></div>' + inner + '</form></div>';
    return $('.auth form');
  }

  function pantallaLogin(modo) {
    if (modo === 'olvide') {
      const f = marcoAuth('<h2>Recuperar contraseña</h2><p class="muted small">Te mandamos un mail con un link para crear una nueva.</p>' +
        '<div class="field"><label for="em">Tu mail</label><input id="em" type="email" autocomplete="email" required></div>' +
        '<button class="btn" type="submit">Mandarme el link</button><p id="msg" class="small"></p><button type="button" class="linkbtn small" id="volver">Volver a entrar</button>');
      $('#volver').onclick = () => pantallaLogin();
      f.onsubmit = async (e) => {
        e.preventDefault();
        const m = $('#em').value.trim(), b = $('button[type=submit]', f);
        if (!m) { $('#msg').innerHTML = '<span class="err-text">Escribe tu mail para mandarte el link.</span>'; $('#em').focus(); return; }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m)) { $('#msg').innerHTML = '<span class="err-text">Revisa el mail: parece que le falta algo.</span>'; $('#em').focus(); return; }
        b.disabled = true; $('#msg').textContent = 'Enviando…';
        try { await DB.recuperar(m); $('#msg').textContent = 'Listo. Revisa tu mail (y la carpeta de spam).'; }
        catch (er) { $('#msg').innerHTML = '<span class="err-text">' + esc(er.message) + '</span>'; }
        b.disabled = false;
      };
      return;
    }
    const f = marcoAuth('<h2>Hola, Fluent Queen.</h2><p class="muted small">Entra con el mail con el que te inscribiste en AT WORK.</p>' +
      (DB.demo ? '<p class="note">Versión demo: toca <b>Entrar</b> sin completar nada.</p>' : '') +
      '<div class="field"><label for="em">Mail</label><input id="em" type="email" autocomplete="email"></div>' +
      '<div class="field"><label for="pw">Contraseña</label><input id="pw" type="password" autocomplete="current-password"></div>' +
      '<button class="btn" type="submit">Entrar</button><p id="msg" class="small"></p>' +
      '<button type="button" class="linkbtn small" id="olv">Olvidé mi contraseña</button>' +
      '<p class="muted small">¿Todavía no tienes acceso? Escríbele a Flor por WhatsApp.</p>');
    $('#olv').onclick = () => pantallaLogin('olvide');
    f.onsubmit = async (e) => {
      e.preventDefault(); const b = $('button[type=submit]', f); b.disabled = true;
      try { await DB.login($('#em').value.trim(), $('#pw').value); await DB.sesion(); entrar(); }
      catch (er) { $('#msg').innerHTML = '<span class="err-text">' + (/banned/i.test(er.message) ? 'Tu acceso a AT WORK terminó. Si crees que es un error, escríbele a Flor.' : /invalid/i.test(er.message) ? 'Mail o contraseña incorrectos.' : esc(er.message)) + '</span>'; b.disabled = false; }
    };
  }

  function pantallaClave() {
    const f = marcoAuth('<h2>Crea tu contraseña</h2><p class="muted small">La vas a usar para entrar a tu espacio de AT WORK. Mínimo 8 caracteres.</p>' +
      '<div class="field"><label for="pw">Contraseña nueva</label><input id="pw" type="password" autocomplete="new-password" minlength="8"></div>' +
      '<div class="field"><label for="pw2">Repítela</label><input id="pw2" type="password" autocomplete="new-password"></div>' +
      '<button class="btn" type="submit">Guardar y entrar</button><p id="msg" class="small"></p>' + (st.perfil ? '<button type="button" class="linkbtn small" id="volver">Volver</button>' : ''));
    if ($('#volver')) $('#volver').onclick = () => entrar();
    f.onsubmit = async (e) => {
      e.preventDefault(); const a = $('#pw').value, b = $('#pw2').value;
      if (a.length < 8) return ($('#msg').innerHTML = '<span class="err-text">Tiene que tener al menos 8 caracteres.</span>');
      if (a !== b) return ($('#msg').innerHTML = '<span class="err-text">Las dos contraseñas no coinciden.</span>');
      try { await DB.cambiarClave(a); necesitaClave = false; history.replaceState(null, '', location.pathname + location.search + '#empieza'); entrar(); }
      catch (er) { $('#msg').innerHTML = '<span class="err-text">' + esc(er.message) + '</span>'; }
    };
  }

  async function entrar() {
    try {
      [st.perfil, st.programa] = await Promise.all([DB.miPerfil(), DB.programa().catch(() => ({}))]);
      setTimeout(() => DB.backupDiario && DB.backupDiario(), 8000);
    } catch (e) {
      root.innerHTML = '<div class="auth"><div class="card"><h2>No pudimos cargar tu espacio</h2><p class="muted">' + esc(e.message) + '</p><button class="btn" id="re">Reintentar</button><button class="linkbtn small" id="out">Salir</button></div></div>';
      $('#re').onclick = entrar; $('#out').onclick = () => DB.logout();
      return;
    }
    st.programa = st.programa || {};
    st.admin = st.perfil.rol === 'admin';
    // Para la práctica a medida (practica-alumnas.js): Entrena y descubre y Pronunciación saben quién entró.
    window.ATW_YO = DB.demo ? null : { id: st.perfil.id };
    // Dada de baja (Flor, 09/12): aunque tenga la sesión abierta, ya no entra.
    if (!st.admin && !DB.demo && st.perfil.activa === false) {
      root.innerHTML = '<div class="auth"><div class="card"><h2>Tu acceso a AT WORK terminó</h2><p class="muted">Gracias por todo el camino que hiciste. Si crees que es un error, escríbele a Flor.</p><button class="btn" id="out">Salir</button></div></div>';
      $('#out').onclick = () => DB.logout();
      return;
    }
    shell();
    // Alumna que todavía no terminó el onboarding: entra a Empieza aquí. Cuando lo termina (y le avisa a Flor), entra a Mi semana (Flor, 09/12).
    if (!location.hash || /access_token|type=/.test(location.hash)) location.replace('#' + (esFlor() ? 'inicio' : (st.admin && !DB.demo) || onbHecho() ? 'semana' : 'empieza'));
    ruta();
    if (!st.admin) avisosNuevos();
  }

  // Aviso en la app cuando Flor le respondió algo que todavía no vio (además del mail).
  const VISTO = (k) => 'atw-visto-' + k + '-' + (st.perfil && st.perfil.id);
  async function avisosNuevos() {
    try {
      const [ps, ws] = await Promise.all([DB.pedidos(), DB.weeklies()]);
      const ult = (arr, campo) => arr.map((x) => x[campo] || '').filter(Boolean).sort().pop() || '';
      const marcas = { feedback: ult(ps.filter((x) => x.estado === 'respondido'), 'respondido_en'), weekly: ult(ws.filter((x) => x.respuesta_flor), 'respondido_en') };
      let hay = false;
      Object.entries(marcas).forEach(([k, t]) => {
        let visto = ''; try { visto = localStorage.getItem(VISTO(k)) || ''; } catch (e) { /* sin almacenamiento */ }
        if (!visto) { try { localStorage.setItem(VISTO(k), t || new Date().toISOString()); } catch (e) { /* */ } return; }
        if (t && t > visto) { $$('.nuevo-' + k).forEach((b) => (b.hidden = false)); hay = true; }
      });
      if (hay) toast('Flor te respondió. Míralo en ' + ($('.nuevo-feedback:not([hidden])') ? 'Pedir feedback' : 'Weekly report') + '.');
    } catch (e) { /* no es crítico */ }
  }
  function marcarVisto(v) {
    if (st.admin || (v !== 'feedback' && v !== 'weekly')) return;
    try { localStorage.setItem(VISTO(v), new Date().toISOString()); } catch (e) { /* */ }
    $$('.nuevo-' + v).forEach((b) => (b.hidden = true));
  }

  function navHTML(tab) {
    const it = ([id, l]) => (l = id === 'empieza' && (DB.demo || !st.admin) && onbHecho() ? 'Cómo funciona' : l, '<a href="#' + id + '" data-v="' + id + '">' + svg(id) + '<span>' + l + '</span>' + (id === 'bandeja' ? '<span class="badge"' + (tab ? '' : ' id="bdg"') + ' hidden></span>' : '') + (id === 'feedback' || id === 'weekly' ? '<span class="badge nuevo-' + id + '" hidden>Nuevo</span>' : '') + '</a>');
    // En el celular, lo primero es Mi semana (Flor, 20/11). Flor AI sigue entre las primeras para que se vea.
    // Mientras no terminó el onboarding, Empieza aquí va primero (Flor, 09/12).
    // Celular: entran 5 a la vista; «Más» queda entre las primeras para que se encuentre.
    const ORDEN = ['empieza', 'bandeja', 'semana', 'camino', 'weekly', 'flor', 'mas', 'feedback', 'coaches', 'lab'];
    const rank = (id) => { const i = ORDEN.indexOf(id); return i < 0 ? 99 : i; };
    // En el celular, Contenido va tercero y se ven todas las secciones deslizando el menú (Flor, 25/11: «desde el celular no veo Contenido»).
    if (esFlor()) return (tab ? [...MENU_FLOR.filter(([id]) => ['inicio', 'bandeja', 'contenido'].includes(id)).sort((a, b) => ['inicio', 'bandeja', 'contenido'].indexOf(a[0]) - ['inicio', 'bandeja', 'contenido'].indexOf(b[0])), ...MENU_FLOR.filter(([id]) => !['inicio', 'bandeja', 'contenido'].includes(id))] : MENU_FLOR).map(it).join('') + (tab ? '' : '<div class="sep">Tus alumnas</div><a href="?demo" target="_blank" rel="noopener">' + svg('alumnas') + '<span>Ver la app como alumna</span></a>');
    const onbPrimero = (DB.demo || !st.admin) && st.perfil && !onbHecho();
    // Celular: las de todas las semanas y «Más» al final. Mientras no terminó el onboarding, Empieza acá va primero.
    if (tab) {
      const principales = GRUPOS[0][1].concat(GRUPOS[1][1]).filter(vistaOk);
      const lista = (onbPrimero ? [['empieza', 'Empieza acá']] : []).concat(principales, [['mas', 'Más']]).sort((a, b) => rank(a[0]) - rank(b[0]));
      return (st.admin && !DB.demo ? ADMIN : []).concat(lista).map(it).join('');
    }
    const grupo = ([g, vs], i) => {
      let items = vs.filter(vistaOk);
      if (i === 0 && onbPrimero) items = [['empieza', 'Empieza acá']].concat(items);
      if (i === 2) {
        if (onbPrimero) items = items.filter(([id]) => id !== 'empieza');
        return '<details class="masnav"><summary>' + svg('mas') + '<span>Más</span></summary>' + items.map(it).join('') + '</details>';
      }
      return (g ? '<div class="sep">' + g + '</div>' : '') + items.map(it).join('');
    };
    return GRUPOS.map(grupo).join('') + (st.admin ? '<div class="sep">Panel de Flor</div>' + ADMIN.map(it).join('') : '');
  }
  // ¿Ya hizo el onboarding? (checklist completo o la primera tarea del camino tildada)
  function onbHecho(p) { p = p || st.perfil || {}; return (p.onboarding || []).length >= onbDe(p).checklist.length || (p.camino_hecho || []).includes('1.1'); }
  function txtT(t) { return t.privada && fmt(st.perfil) === '1:1' ? t.privada : t.texto; }
  function saludo() { const h = new Date().getHours(); return h < 12 ? 'Buen día' : h < 20 ? 'Buenas tardes' : 'Buenas noches'; }
  function iniciales(n) { return String(n || '?').split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((x) => x[0].toUpperCase()).join(''); }

  function shell() {
    const nom = st.perfil.nombre || st.perfil.email || '';
    root.innerHTML = '<div class="shell"><aside class="side"><div class="logo"><span class="tilde">~</span>AT WORK<small>Breaking Barriers</small></div><nav class="main">' + navHTML() + '</nav>' +
      '<div class="foot">' + (DB.demo ? '<span class="demo">Versión demo</span><button class="linkbtn" id="reset">Reiniciar datos de ejemplo</button>' : '') +
      '<button class="linkbtn" id="clave">Cambiar contraseña</button><button class="linkbtn" id="salir">Cerrar sesión</button></div></aside>' +
      '<div class="mainwrap">' + (DB.demo && /[?&]demo\b/.test(location.search) ? '<div class="demobar"><span>Estás viendo la app como alumna, con datos de ejemplo.</span><a class="btn sm" href="' + location.pathname + '#inicio">← Volver a mi panel</a></div>' : '') + '<header class="topbar"><span class="tb-title" id="tbt"></span><span class="tb-sp"></span>' +
      (st.admin ? '' : '<span class="fmt">' + (fmt(st.perfil) === '1:1' ? 'Private' : 'Lab') + '</span>') + '<button type="button" class="who" id="whob" aria-haspopup="true"><span class="av">' + esc(iniciales(nom)) + '</span><span class="nm">' + esc(nom.split(' ')[0]) + '</span></button>' +
      '<div class="whomenu" id="whom" hidden><span class="muted small">' + esc(st.perfil.email || '') + '</span><button type="button" class="linkbtn" id="mclave">Cambiar contraseña</button><button type="button" class="linkbtn" id="msalir">Cerrar sesión</button></div></header>' +
      '<main id="app"></main></div></div><nav class="tabbar">' + navHTML(true) + '</nav>';
    $('#salir').onclick = $('#msalir').onclick = () => DB.logout();
    $('#clave').onclick = $('#mclave').onclick = () => { $('#whom').hidden = true; pantallaClave(); };
    $('#whob').onclick = (e) => { e.stopPropagation(); $('#whom').hidden = !$('#whom').hidden; };
    document.addEventListener('click', (e) => { const m = $('#whom'); if (m && !m.hidden && !m.contains(e.target)) m.hidden = true; });
    if ($('#reset')) $('#reset').onclick = () => { DB.reiniciar(); location.reload(); };
    if (st.admin) contarBandeja();
  }

  // Un weekly está hecho cuando la alumna lo envió (o Flor ya lo respondió). Un borrador a medio escribir en la app
  // no cuenta (Flor, 30/11). Los importados de su Google Doc no traen fecha de envío: cuentan si tienen algo escrito.
  const wHecho = (w) => !!(w.enviado_en || w.respuesta_flor || (w.src === 'imp' && Object.values(w.respuestas || {}).some((v) => String(v || '').trim())));

  // Todo lo de la bandeja junto: alumnas con cuenta + las que siguen en importación (sin repetir).
  async function cargarBandeja() {
    const [ped, ws, al, imp, res] = await Promise.all([DB.todosPedidosAdmin(), DB.todosWeekliesAdmin(), DB.alumnas(), DB.importacionTodas().catch(() => []), DB.todosResumenes ? DB.todosResumenes().catch(() => []) : []]);
    const porId = {}, mails = new Set();
    al.forEach((x) => { porId[x.id] = x; if (x.email) mails.add(x.email.toLowerCase()); });
    const vacio = (r) => !r || !Object.values(r).some((v) => String(v || '').trim());
    const W = [], T = [];
    ws.forEach((x) => { const a = porId[x.alumna_id] || {}; if (a.rol === 'admin' && !DB.demo) return; W.push({ src: 'app', id: x.id, aid: x.alumna_id, email: a.email, nombre: a.nombre || a.email || 'Alumna', perfil: a, semana: x.semana, respuestas: x.respuestas || {}, enviado_en: x.enviado_en, respuesta_flor: x.respuesta_flor, respondido_en: x.respondido_en, mail_borrador: x.mail_borrador }); });
    ped.forEach((x) => { const a = porId[x.alumna_id] || {}; T.push({ ...x, src: 'app', nombre: a.nombre || a.email || 'Alumna', perfil: a }); });
    imp.forEach((i) => {
      if (mails.has(String(i.email).toLowerCase())) return;
      const perfil = { formato: (i.datos || {}).formato || 'LAB' };
      (i.weeklies || []).forEach((x) => W.push({ src: 'imp', email: i.email, nombre: i.nombre, perfil, semana: x.semana, respuestas: x.respuestas || {}, enviado_en: x.enviado_en, respuesta_flor: x.respuesta_flor || null, respondido_en: x.respondido_en }));
      ((i.datos || {}).pedidos || []).forEach((x) => T.push({ ...x, src: 'imp', email: i.email, nombre: i.nombre, perfil, estado: x.respuesta ? 'respondido' : 'pendiente' }));
    });
    // Ventana de la bandeja (Flor, 14/11): solo lo de esta semana; a lo sumo lo de la semana pasada, con aviso.
    // Lo más viejo no se responde: queda aparte, para borrarlo sin mandar nada.
    const lunHoy = DB.lunes(), desde = DB.lunes(new Date(new Date(lunHoy + 'T12:00:00').getTime() - 7 * 864e5));
    const mailDe = (x) => String((x.perfil || {}).email || x.email || '').toLowerCase();
    // Clases con resumen ya mandado: si después de que lo subió tuvo clase y le mandaste el resumen, ya lo vieron en clase.
    const clasesDe = (x) => { const aid = x.alumna_id || x.aid || (x.perfil || {}).id; return aid ? res.filter((r) => r.alumna_id === aid) : []; };
    const claseDespues = (x, cuando) => clasesDe(x).filter((r) => String(r.creado || r.fecha) > String(cuando || '')).sort((a, b) => (a.fecha < b.fecha ? -1 : 1))[0] || null;
    const respDespues = (x, cuando) => W.some((y) => y.respuesta_flor && String(y.email || '').toLowerCase() === mailDe(x) && String(y.respondido_en || y.semana) > String(cuando || ''))
      || T.some((y) => y.estado === 'respondido' && mailDe(y) === mailDe(x) && String(y.respondido_en || '') > String(cuando || ''));
    // Los de la app cuentan recién cuando la alumna toca Enviar: mientras escribe, la app guarda borradores a medio
    // escribir (Flor, 30/11: el de Laura aparecía «cortado»). Los importados de su Google Doc no tienen fecha de envío.
    const wsPend = W.filter((w) => !w.respuesta_flor && (w.enviado_en || (w.src === 'imp' && !vacio(w.respuestas))));
    // Un weekly se responde solo si es de esta semana o de la pasada, y si no hay uno más nuevo de ella (respondido o no).
    const hayMasNuevo = (w) => W.some((y) => String(y.email || '').toLowerCase() === String(w.email || '').toLowerCase() && String(y.semana) > String(w.semana) && (y.enviado_en || y.respuesta_flor));
    const sinResp = wsPend.filter((w) => String(w.semana || '') >= desde && !hayMasNuevo(w)).map((w) => {
      if (w.semana >= lunHoy) return w;
      const cl = claseDespues(w, w.enviado_en || w.semana + 'T23:59');
      return { ...w, pasada: { clase: cl ? cl.fecha : null, resp: respDespues(w, w.enviado_en || w.semana) } };
    })
      // Si lo completó tarde y después ya tuvo clase con ella, no hace falta responderlo (Flor, 23/11: el de Luz).
      .filter((w) => !(w.pasada && w.pasada.clase));
    const wViejos = wsPend.filter((w) => !sinResp.includes(w) && !sinResp.some((y) => y.id && y.id === w.id));
    const resp = W.filter((w) => w.respuesta_flor);
    const orden = (a, b) => (a.semana < b.semana ? 1 : a.semana > b.semana ? -1 : String(a.nombre).localeCompare(String(b.nombre)));
    sinResp.sort(orden); resp.sort(orden); wViejos.sort(orden);
    // Tareas: lo mismo. Y si después de subirla ya tuvo clase y le mandaste el resumen, ya la vieron en clase:
    // no se manda otro feedback (Flor, 14/11). Va a «Ya lo vieron en clase», para borrarla.
    const pendT = T.filter((x) => x.estado === 'pendiente').sort((a, b) => (a.creado < b.creado ? 1 : -1));
    const enClase = [], viejos = [], pend = [], paraClase = [];
    pendT.forEach((x) => {
      const cl = claseDespues(x, x.creado);
      if (cl) enClase.push({ ...x, clase: cl.fecha });
      else if (x.en_clase) paraClase.push(x);
      else if (lunesDe(x.creado) < desde) viejos.push(x);
      else pend.push(x);
    });
    // Filtrados (Flor, 23/11): repetidos, grabaciones viejas o material que ya tenía. No son entregas nuevas; quedan a la vista por si acaso.
    const filtrados = T.filter((x) => x.estado === 'filtrado' && Date.now() - new Date(x.creado) < 7 * 864e5).sort((a, b) => (a.creado < b.creado ? 1 : -1));
    const tResp = T.filter((x) => x.estado === 'respondido').sort((a, b) => ((a.respondido_en || a.creado) < (b.respondido_en || b.creado) ? 1 : -1));
    const activas = al.filter((x) => x.rol !== 'admin' && x.activa !== false).map((x) => ({ nombre: x.nombre || x.email, email: (x.email || '').toLowerCase(), perfil: x }))
      .concat(imp.filter((i) => !mails.has(String(i.email).toLowerCase())).map((i) => ({ nombre: i.nombre, email: String(i.email).toLowerCase(), perfil: { ...(i.datos || {}), nombre: i.nombre } })));
    return { sinResp, resp, pend, viejos, enClase, paraClase, filtrados, wViejos, tResp, W, T, activas, imp, al, res };
  }
  // "Esta semana", "Semana pasada", "Semana del 26 de octubre"
  function nombreSemana(lun) {
    const hoy = DB.lunes(), d = (new Date(hoy + 'T12:00:00') - new Date(lun + 'T12:00:00')) / (7 * 864e5);
    const f = fecha(lun, { day: 'numeric', month: 'long' });
    return Math.round(d) === 0 ? 'Esta semana · del ' + f : Math.round(d) === 1 ? 'Semana pasada · del ' + f : 'Semana del ' + f;
  }
  const lunesDe = (iso) => DB.lunes(new Date(String(iso).length === 10 ? iso + 'T12:00:00' : iso));
  function porSemana(items, sem) {
    const g = []; items.forEach((x) => { const s = sem(x); let b = g.find((y) => y.s === s); if (!b) g.push((b = { s, items: [] })); b.items.push(x); });
    return g.sort((a, b) => (a.s < b.s ? 1 : -1));
  }

  // Cuántos feedbacks hay que dar: lo que una alumna mandó en los mismos días (±3 días) cuenta como uno solo (Flor, 21/11).
  function feedbacksPend(pend) {
    const g = [];
    [...(pend || [])].sort((p1, p2) => String(p1.creado).localeCompare(String(p2.creado))).forEach((x) => {
      const y = x.src === 'app' && g.find((z) => z.src === 'app' && z.alumna_id === x.alumna_id && Math.abs(new Date(x.creado) - new Date(z.ult)) <= 3 * 864e5);
      if (y) y.ult = x.creado; else g.push({ src: x.src, alumna_id: x.alumna_id, ult: x.creado });
    });
    return g.length;
  }
  async function contarBandeja() {
    try {
      const b = await cargarBandeja();
      const n = feedbacksPend(b.pend) + b.sinResp.length;
      $$('#bdg, .tabbar .badge').forEach((x) => { x.textContent = n; x.hidden = !n; });
    } catch (e) { /* no es crítico */ }
  }

  window.addEventListener('hashchange', () => { if (st.perfil) ruta(); });

  // Clases publicadas desde el panel (Flor, 20/11): cuando Flor marca «Ya la grabé» y pega el link de la academia,
  // la clase deja de estar «en grabación» para todas (Mi camino, Mi semana, Flor AI) sin tocar el código.
  // Mi camino editable desde el panel (Flor, 21/11): en programa.flor.camino se guarda
  //   ocultas: { id: 'por qué' }  → la tarea no la ve ninguna alumna (ni Flor AI la recomienda)
  //   cambios: { id: { texto, link, ws, nota, pronto } } → gana sobre camino.js
  // P._caminoBase es el camino completo (con lo oculto); P.camino es lo que ven las alumnas.
  const CAMPOS = ['texto', 'link', 'ws', 'nota', 'pronto'];
  function aplicarPublicadas() {
    const F = (st.programa || {}).flor || {}, pub = F.publicadas || {}, C = F.camino || {};
    const ocultas = C.ocultas || {}, cambios = C.cambios || {};
    if (!P._caminoBase) P._caminoBase = P.camino;
    for (const m of P._caminoBase) for (const s of m.semanas) for (const t of s.tareas) {
      if (!t._o) { t._o = {}; CAMPOS.forEach((k) => { t._o[k] = t[k]; }); t._o.pronto = !!t.pronto; t._o.anticipo0 = !!t.anticipo; }
      CAMPOS.forEach((k) => { t[k] = t._o[k]; });
      const l = pub[t.id] && (pub[t.id].link || pub[t.id]);
      if (t._o.pronto && typeof l === 'string' && url(l)) { t.pronto = false; t.link = l; }
      const c = cambios[t.id];
      if (c) {
        if (c.texto) t.texto = c.texto;
        if ('link' in c) { t.link = url(c.link) || undefined; if (url(c.link)) t.pronto = false; }
        if ('ws' in c) t.ws = url(c.ws) || undefined;
        if ('nota' in c) t.nota = c.nota || undefined;
        if ('pronto' in c) t.pronto = !!c.pronto;
      }
      t.sube = c && c.sube ? c.sube : undefined;
      t.oculta = t.id in ocultas;
      // Antes de grabarla, la alumna la ve solo si Flor lo eligió (tiene worksheet o teoría para hacer mientras tanto).
      t.antes = c && 'anticipo' in c ? !!c.anticipo : !!t._o.anticipo0;
    }
    // Las alumnas ven SOLO lo publicado (Flor, 21/11): lo que falta grabar lo ve únicamente Flor.
    // Cuando Flor publica una clase (pega el link), les aparece sola.
    const armar = (ok) => P._caminoBase.map((m) => ({ ...m, _base: m, semanas: m.semanas.map((s) => ({ ...s, tareas: s.tareas.filter(ok) })) }));
    P.caminoFlor = armar((t) => !t.oculta);
    P.caminoAlumnas = armar((t) => !t.oculta && (!t.pronto || t.antes));
    P.camino = esFlor() ? P.caminoFlor : P.caminoAlumnas;
  }
  async function ruta() {
    aplicarPublicadas();
    const [v, ...args] = location.hash.replace(/^#/, '').split('/');
    let vista = V[v] && (!ADMIN.some(([id]) => id === v) || st.admin) ? v : 'semana';
    if (vista === 'inicio' && !esFlor()) vista = 'semana';
    if ((vista === 'lab' && !conLab()) || (['labs', 'atwork', 'contenido', 'micamino'].includes(vista) && !st.admin)) vista = 'semana';
    if (esFlor() && !MENU_FLOR.some(([id]) => id === vista)) vista = 'inicio';
    $$('nav a').forEach((a) => (a.dataset.v === vista ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
    $$('details.masnav').forEach((d) => { if (MAS.some(([id]) => id === vista)) d.open = true; });
    if ($('#tbt')) $('#tbt').textContent = esFlor() && (MENU_FLOR.find(([id]) => id === vista) || [])[1] ? MENU_FLOR.find(([id]) => id === vista)[1] : vista === 'empieza' && (DB.demo || !st.admin) && onbHecho() ? 'Cómo funciona' : (TITULOS[vista] || '');
    marcarVisto(vista);
    const app = $('#app');
    app.innerHTML = '<div class="view"><p class="muted">Cargando…</p></div>';
    try {
      if ((vista === 'camino' || vista === 'semana') && (!st.admin || DB.demo)) await cargarEntregas();
      const html = await V[vista].html(...args);
      app.innerHTML = '<div class="view">' + html + '</div>';
      if (V[vista].mount) await V[vista].mount(...args);
      await montarEjercicios(app).catch((e) => console.error(e));
    } catch (e) {
      console.error(e);
      app.innerHTML = '<div class="view"><section class="card"><h3>No pudimos cargar esta sección</h3><p class="muted">' + esc(e.message) + '</p><div class="row"><button class="btn" onclick="location.reload()">Reintentar</button></div></section></div>';
    }
    window.scrollTo(0, 0);
  }

  // Botones "preguntale a Flor AI" en cualquier vista
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ask]'); if (!b) return;
    st.pendiente = { texto: b.dataset.ask, coach: b.dataset.coach || 'flor', enviar: b.dataset.send !== 'no' };
    if (location.hash === '#flor') ruta(); else location.hash = 'flor';
  });

  // ---------- camino de 5 meses ----------
  const COACHES_URL = '../coaches/';
  const fmt = (perfil) => ((perfil && perfil.formato) === '1:1' ? '1:1' : 'LAB');
  const wq = (perfil) => P.weeklyPorFormato[fmt(perfil)];
  const onbDe = (perfil) => P.onboardingPorFormato[fmt(perfil)];
  function semanaDe(perfil) {
    if (!perfil || !perfil.fecha_inicio) return null;
    const d = Math.floor((Date.now() - new Date(perfil.fecha_inicio + 'T00:00:00')) / (7 * 864e5)) + 1;
    return Math.max(1, Math.min(20, d));
  }
  function semanaCamino(n) {
    for (const m of P.camino) for (const s of m.semanas) if (s.s.includes(n)) return { mes: m, sem: s };
    return null;
  }
  const todasTareas = () => P.camino.flatMap((m) => m.semanas.flatMap((s) => s.tareas));
  const TAG = { orientacion: 'Orientación', evidencia: 'Evidencia', habito: 'Hábito', comunidad: 'Comunidad', clase: 'Clase', practica: 'Práctica', coach: 'Coach', material: 'Material', envivo: 'En vivo', playbook: 'Playbook', worksheet: 'Worksheet', cierre: 'Cierre de módulo' };
  function accionTarea(t) {
    if (t.onb) { const l = (P.onbLinks[fmt(st.perfil)] || {})[t.onb]; return l ? `<a class="linkbtn small" href="${esc(l)}" target="_blank" rel="noopener">Ver clase</a>` : ''; }
    if (t.ir) return `<a class="linkbtn small" href="${t.ir}">Ir</a>`;
    if (t.coaches && !(/clase/.test(t.tipo) && t.link)) return `<a class="linkbtn small" href="#coaches">Mis coaches</a>`;
    if (t.reservar && fmt(st.perfil) === '1:1') return `<a class="linkbtn small" href="${esc((links().whatsapp_flor || 'https://wa.me/5491144101209'))}" target="_blank" rel="noopener">Avisar por WhatsApp</a>`;
    if (t.reservar && url(links().reservar)) return `<a class="linkbtn small" href="${esc(links().reservar)}" target="_blank" rel="noopener">Reservar</a>`;
    if (t.comunidad && url(links().comunidad)) return `<a class="linkbtn small" href="${esc(links().comunidad)}" target="_blank" rel="noopener">Comunidad</a>`;
    if (/clase/.test(t.tipo) && !t.pronto) { const l = url(t.link) || url(links().plataforma); return l ? `<a class="linkbtn small" href="${esc(l)}" target="_blank" rel="noopener">Ver clase</a>` : ''; }
    return '';
  }
  // Entregas desde Mi camino (Flor, 13/11): al lado de cada clase la alumna sube su playbook o su tarea;
  // le llega a Flor como pedido de feedback (origen 'camino:<id>') y la tarea queda hecha.
  function entregaDe(t) {
    if (t.ir === '#weekly' || t.onb) return null;
    if (t.id === '1.2') return { label: 'Subir mi acuerdo firmado', tipo: 'tarea', doc: 'acuerdo' };
    if (t.id === '1.3' || t.id === '19.1') return { label: 'Subir mi Starting Point', tipo: 'audio', doc: 'starting' };
    // Lo que eligió Flor desde su panel gana (21/11): 'no' | 'playbook' | 'worksheet' | 'tarea'.
    if (t.sube === 'no') return null;
    if (t.sube === 'playbook') return { label: 'Subir mi playbook', tipo: 'playbook' };
    if (t.sube === 'worksheet') return { label: 'Subir mi worksheet', tipo: 'playbook' };
    if (t.sube === 'tarea') return { label: 'Subir mi tarea', tipo: 'tarea' };
    if (t.entrega) return { label: t.entrega, tipo: 'playbook' };
    // Solo si la clase TIENE playbook o worksheet (Flor, 21/11: antes salía «Subir mi playbook» en todas).
    if ((t.ws && !t.wsExtra) || /worksheet/.test(t.tipo)) return { label: 'Subir mi worksheet', tipo: 'playbook' };
    if (/playbook/.test(t.tipo)) return { label: 'Subir mi playbook', tipo: 'playbook' };
    if (/evidencia|practica|material/.test(t.tipo)) return { label: 'Subir mi tarea', tipo: 'tarea' };
    return null;
  }
  function filaTarea(t, hechas) {
    const tags = t.tipo.split(' ').map((x) => TAG[x] || x).join(' + ');
    const ent = entregaDe(t), hecha = hechas.includes(t.id);
    const x = (st._entregas || {})[t.id];
    const estado = x ? (x.respuesta ? `<span class="pill ok">Entregado ✓</span> <a class="linkbtn small" href="#feedback">Ver el feedback de Flor</a>` : '<span class="pill ok">Entregado ✓</span> <span class="muted small">Esperando a Flor</span>') : '';
    const subir = !ent || x || (st.admin && !DB.demo) ? '' : `<button type="button" class="btn ghost sm" data-subir="${t.id}">${ent.label}</button>
      <form class="entrega" data-ent="${t.id}" hidden><input type="file" class="e-file" accept="audio/*,video/*,.pdf,image/*,.doc,.docx,.ppt,.pptx">
        <small class="muted">¿Es largo (una reunión grabada, un MP4 o MP3 de más de 50 MB)? Súbelo a tu carpeta de Drive y pega aquí el link.</small>
        <input type="url" class="e-link" placeholder="…o pega un link (Drive, Google Docs)"><textarea class="e-txt" rows="2" placeholder="¿Algo que quieras contarle a Flor? (opcional)"></textarea>
        <div class="row"><button class="btn sm" type="submit">Entregar</button><button type="button" class="linkbtn small e-x">Cancelar</button></div></form>`;
    const sinEnt = !ent && !hecha && !t.ir && !t.reservar && !t.comunidad ? (/clase/.test(t.tipo) ? '<span class="muted small">Esta clase no tiene playbook: márcala cuando la termines.</span>' : '<span class="muted small">Márcala cuando la termines.</span>') : '';
    return `<li><label><input type="checkbox" data-cam="${t.id}" ${hecha ? 'checked' : ''}><div><div class="t">${esc(txtT(t))}</div>${t.nota ? `<div class="muted small" style="margin:2px 0 4px">${esc(t.nota)}</div>` : ''}
      <div class="where">${tags} · ${esc(t.donde)} ${t.pronto ? (t.ws || (t.cb || []).length ? '<span class="pill warn">Video en grabación · ya puedes trabajarla con el worksheet y la teoría</span>' : '<span class="pill warn">En grabación · se publica pronto</span>') : ''} ${accionTarea(t)} ${t.ws ? `<a class="linkbtn small" href="${esc(t.ws)}" target="_blank" rel="noopener" title="Se guarda una copia en tu Drive para que la completes">⬇️ ${t.wsExtra ? 'Descargar worksheet para profundizar' : 'Descargar ' + (t.wsNombre || 'tu ' + (t.sube === 'playbook' ? 'playbook' : 'worksheet'))}</a>` : ''} ${sinEnt}</div></div></label>
      ${(t.cb || []).length ? `<details class="cb-extra"><summary class="small">📚 Para profundizar · ${esc(t.cbNombre || 'Clarity Bank')} (${t.cb.length + (t.cbMas || []).length})</summary>
        <p class="muted small" style="margin:4px 0">${esc(t.cbIntro || 'Material de consulta: si quieres repasar la regla con más detalle, aquí está cada tema explicado paso a paso.')}</p>
        <ul class="small" style="margin:0;padding-left:18px">${t.cb.map((c) => `<li><a href="${esc(c.u)}" target="_blank" rel="noopener">${esc(c.t)}</a>${c.d ? ': ' + esc(c.d) : ''}</li>`).join('')}</ul>
        ${(t.cbMas || []).length ? `<p class="muted small" style="margin:8px 0 4px">Y si quieres ir un paso más:</p><ul class="small" style="margin:0;padding-left:18px">${t.cbMas.map((c) => `<li><a href="${esc(c.u)}" target="_blank" rel="noopener">${esc(c.t)}</a>${c.d ? ': ' + esc(c.d) : ''}</li>`).join('')}</ul>` : ''}</details>` : ''}
      ${estado || subir ? `<div class="ent-row">${estado}${subir}</div>` : ''}</li>`;
  }
  async function cargarEntregas() {
    try { const ped = await DB.pedidos(); const m = {}; ped.forEach((x) => { const k = /^camino:(.+)$/.exec(x.origen || ''); if (k && !m[k[1]]) m[k[1]] = x; }); st._entregas = m; } catch (e) { st._entregas = {}; }
  }
  function montarCamino(root) {
    if (root._camino) return; root._camino = true; // #app no cambia entre vistas: los listeners se agregan una sola vez
    root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-subir]');
      if (b) { e.preventDefault(); const f = $(`form[data-ent="${b.dataset.subir}"]`, root); b.hidden = true; f.hidden = false; return; }
      const x = e.target.closest('.e-x');
      if (x) { e.preventDefault(); const f = x.closest('form'); f.hidden = true; const bb = $(`[data-subir="${f.dataset.ent}"]`, root); if (bb) bb.hidden = false; }
    });
    root.addEventListener('submit', async (e) => {
      const f = e.target.closest('form.entrega'); if (!f) return;
      e.preventDefault();
      const id = f.dataset.ent, t = todasTareas().find((y) => y.id === id); if (!t) return;
      const ent = entregaDe(t) || { tipo: 'tarea' };
      const file = $('.e-file', f).files[0], link = $('.e-link', f).value.trim(), texto = $('.e-txt', f).value.trim();
      if (!file && !link) return toast('Sube tu archivo o pega el link.', true);
      if (link && !url(link)) return toast('El link tiene que empezar con https://', true);
      if (file && file.size > 50 * 1024 * 1024) { $('.e-file', f).value = ''; $('.e-link', f).focus(); if (url(st.perfil && st.perfil.drive_url)) window.open(st.perfil.drive_url, '_blank', 'noopener'); return toast('Tu archivo es largo (más de 50 MB): súbelo a tu carpeta de Drive y pega aquí el link.', true); }
      const b = $('button[type=submit]', f); b.disabled = true; b.textContent = file ? 'Subiendo…' : 'Enviando…';
      try {
        const archivo = file ? await intentar(() => DB.subirArchivo(file, 'pedidos')) : '';
        await intentar(() => DB.crearPedido({ tipo: ent.tipo, titulo: (ent.tipo === 'playbook' ? 'Playbook · ' : '') + txtT(t), texto, link, archivo, archivo_nombre: file ? file.name : '', origen: 'camino:' + id }));
        if (ent.doc) await DB.agregarDocumento(ent.doc, ent.doc === 'acuerdo' ? 'Acuerdo de Trabajo firmado' : 'Mi Starting Point', archivo || link).catch(() => {});
        const set = new Set(st.perfil.camino_hecho || []); set.add(id); st.perfil.camino_hecho = [...set];
        await DB.guardarMiPerfil({ camino_hecho: st.perfil.camino_hecho }).catch(() => {});
        toast('Listo: le llegó a Flor y la tarea quedó hecha ✓');
        ruta();
      } catch (er) { b.disabled = false; b.textContent = 'Entregar'; }
    });
    root.addEventListener('change', (e) => {
      const i = e.target; if (!i.dataset || !i.dataset.cam) return;
      const set = new Set(st.perfil.camino_hecho || []);
      i.checked ? set.add(i.dataset.cam) : set.delete(i.dataset.cam);
      st.perfil.camino_hecho = [...set];
      $$('[data-cam="' + i.dataset.cam + '"]').forEach((x) => { x.checked = i.checked; });
      $$('[data-camcount]').forEach((x) => { x.textContent = contarCamino(); });
      intentar(() => DB.guardarMiPerfil({ camino_hecho: st.perfil.camino_hecho })).catch(() => {});
    });
  }
  const contarCamino = () => { const ids = new Set(todasTareas().map((t) => t.id)); return (st.perfil.camino_hecho || []).filter((x) => ids.has(x)).length + ' de ' + ids.size + ' tareas'; };
  async function abrirArchivo(path) {
    try { const u = await DB.urlArchivo(path); if (u && u !== '#') window.open(u, '_blank', 'noopener'); else toast('En la demo los archivos no se abren.'); }
    catch (e) { toast(e.message, true); }
  }
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-archivo]'); if (b) { e.preventDefault(); abrirArchivo(b.dataset.archivo); } });
  const adjunto = (x) => (x.archivo ? `<button type="button" class="linkbtn small" data-archivo="${esc(x.archivo)}">📎 ${esc(x.archivo_nombre || 'Archivo adjunto')}</button>` : '');

  // ---------- cálculos ----------
  function racha(weeklies) {
    const env = new Set(weeklies.filter((w) => w.enviado_en).map((w) => w.semana));
    const sem = (n) => { const d = new Date(DB.lunes() + 'T12:00:00'); d.setDate(d.getDate() - 7 * n); return DB.lunes(d); };
    let n = env.has(sem(0)) ? 0 : 1, actual = 0;
    while (env.has(sem(n))) { actual++; n++; }
    const orden = [...env].sort(); let rec = 0, run = 0, prev = null;
    for (const s of orden) { const d = new Date(s + 'T12:00:00'); if (prev && (d - prev) / 864e5 <= 8) run++; else run = 1; rec = Math.max(rec, run); prev = d; }
    const celdas = []; for (let k = 6; k >= 0; k--) celdas.push({ s: sem(k), on: env.has(sem(k)), hoy: k === 0 });
    return { actual, rec, celdas, hoyHecho: env.has(sem(0)) };
  }
  const lab = () => st.programa.proximo_lab || {};
  // Próximo lab: el sábado que viene (o hoy, si es sábado y todavía no terminó), 15:30 Argentina, siempre en Meet.
  const MEET_LAB = 'https://meet.google.com/gow-vnpg-xhx';
  const HORARIO_LAB = '15:30 a 16:30 Argentina · 12:30 México y Costa Rica · 13:30 Colombia';
  function proximoSabado() {
    const d = new Date(), h = d.getHours() * 60 + d.getMinutes();
    let add = (6 - d.getDay() + 7) % 7; if (add === 0 && h >= 16 * 60 + 30) add = 7;
    d.setDate(d.getDate() + add);
    const iso = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    const t = d.toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' });
    return { iso, fecha: t.charAt(0).toUpperCase() + t.slice(1) };
  }
  // Si el lab guardado ya pasó (o nunca tuvo fecha), lo pasa al próximo sábado: fecha, horario y Meet. Tema y material quedan para cargar.
  function labAlDia() {
    const l = lab(), s = proximoSabado();
    if (l.iso === s.iso) return null;
    return { iso: s.iso, fecha: s.fecha, horario: HORARIO_LAB, link: /meet\.google/.test(l.link || '') ? l.link : MEET_LAB, tema: '', material: '' };
  }
  const links = () => st.programa.links || {};
  const fixes = (c) => (c || []).map((x) => '<div class="fix"><s>' + esc(x.mal) + '</s><span class="arr muted">→</span><b>' + esc(x.bien) + '</b>' + (x.por_que ? '<span class="muted small"> · ' + esc(x.por_que) + '</span>' : '') + '</div>').join('');

  // ---------- Método de corrección de Flor ----------
  // 1) la respuesta de Flor · 2) sus frases para que ELLA encuentre el error y diga por qué · 3) la tabla con las respuestas.
  const ES = /^(como|con|si|la|el|los|las|es|va|para|porque|cuando|en|se|y|acá|aca|así|fijate|fíjate|ojo|una|un|lo|al|del|de|que|ya|solo|sólo|también|pero)\b/i;
  function partirBien(resto) {
    const re = /[.!?…:]\s+/g; let m;
    while ((m = re.exec(resto))) {
      const sig = resto.slice(m.index + m[0].length);
      if (/^[¿¡]/.test(sig) || ES.test(sig) || /^\S+\s+(es|son|va|van|significa|se|quiere|suena|lleva)\b/i.test(sig)) return [resto.slice(0, m.index + (m[0].trim() === ':' ? 0 : 1)).trim(), sig.trim()];
    }
    return [resto.trim(), ''];
  }
  // Saca del texto de Flor las líneas "frase de ella → frase corregida. Explicación" (como en sus mails).
  function separar(texto) {
    const L = String(texto || '').replace(/\r/g, '').split('\n'), quedan = [], corr = [];
    const esCorr = (l) => /\S\s*(→|->)\s*\S/.test(l) && (l.match(/→|->/g) || []).length === 1 && /[A-Za-zÁÉÍÓÚáéíóúñ]{3,}/.test(l.split(/→|->/)[0]) && l.length < 600;
    const esTit = (l) => l.trim().length > 2 && l.trim().length < 60 && /[A-ZÁÉÍÓÚÑ]{3}/.test(l) && l.trim() === l.trim().toUpperCase() && !/^ACORDATE/i.test(l.trim());
    for (let i = 0; i < L.length; i++) {
      const l = L[i];
      if (esTit(l) && i + 1 < L.length && esCorr(L[i + 1])) continue;
      if (esCorr(l)) {
        const [mal, ...r] = l.split(/\s*(?:→|->)\s*/);
        const [bien, por_que] = partirBien(r.join(' → '));
        const tit = i > 0 && esTit(L[i - 1]) ? L[i - 1].trim() : '';
        corr.push({ mal: mal.replace(/^[-•\d.)\s]+/, '').trim(), bien, por_que: por_que || (tit ? tit.charAt(0) + tit.slice(1).toLowerCase() : '') });
        continue;
      }
      quedan.push(l);
    }
    return { texto: quedan.join('\n').replace(/\n{3,}/g, '\n\n').trim(), correcciones: corr };
  }
  const parrafos = (t) => String(t || '').split(/\n{2,}/).map((p) => '<p>' + p.split('\n').map(inline).join('<br>') + '</p>').join('');
  // La devolución completa, con el ejercicio. clave = 'pedidos:12' o 'weekly:2026-11-09'.
  // fuente = el texto de la alumna donde están esas frases (su tarea o su weekly), para mandárselo a Narrative Flow.
  function devolucion(texto, corrs, clave, fuente) {
    let t = texto || '', c = (corrs || []).filter(corrValida);
    if (!c.length) { const s = separar(t); if (s.correcciones.length) { t = s.texto; c = s.correcciones; } }
    return parrafos(t) + (c.length ? ejercicioHTML(c, clave, fuente) : '');
  }
  // Weekly: Flor alienta y dice cómo seguir; no se corrigen errores del weekly (las correcciones son solo de las tareas).
  const respuestaWeekly = (texto) => parrafos(separar(texto).texto);
  // El weekly como texto, con el nombre de cada parte (para Narrative Flow).
  function weeklyTexto(perfil, w) {
    if (!w || !w.respuestas) return '';
    return wq(perfil).map(([id, l]) => (w.respuestas[id] ? `${l}: ${w.respuestas[id]}` : '')).filter(Boolean).join('\n\n');
  }
  // Una corrección sirve si la frase de ella tiene palabras (no "%", ",200,000" ni el mapa "Overall → Revenue → …").
  const corrValida = (x) => x && x.mal && /[A-Za-zÁÉÍÓÚáéíóúñ]{3,}/.test(x.mal) && x.bien;
  // La oración completa de ella donde está el error, con el error en negrita (Flor, 12/11: "tiene que estar la frase completa").
  function fraseCompleta(fuente, mal, html) {
    const m = String(mal || '').replace(/^["“«]|["”»]$/g, '').trim();
    const norm = (t) => t.toLowerCase().replace(/[“”«»"]/g, '').replace(/\s+/g, ' ');
    const ors = String(fuente || '').replace(/\r/g, '').split(/(?<=[.!?])\s+|\n+/).map((o) => o.trim()).filter(Boolean);
    const o = m.length > 2 && ors.find((x) => norm(x).includes(norm(m)));
    if (!o) return html ? '<b>' + esc(m) + '</b>' : '**' + m + '**';
    const i = norm(o).indexOf(norm(m)), raw = o.replace(/\s+/g, ' ');
    const antes = raw.slice(0, i), err = raw.slice(i, i + m.length), despues = raw.slice(i + m.length);
    return html ? esc(antes) + '<b>' + esc(err) + '</b>' + esc(despues) : antes + '**' + err + '**' + despues;
  }
  // El ejercicio se hace con el coach Narrative Flow (no en la app): acá ve sus frases completas con el error en negrita,
  // copia todo para Narrative Flow y, cuando terminó, puede mirar las correcciones de Flor.
  function ejercicioHTML(c, clave, fuente) {
    c = (c || []).filter(corrValida);
    if (!c.length) return '';
    return `<div class="ejer" data-clave="${esc(clave)}" data-c="${esc(JSON.stringify(c))}" data-f="${esc(fuente || '')}">
  <span class="eyebrow">Tu turno · ${c.length === 1 ? 'encuentra el error' : 'encuentra los errores'}</span>
  <p class="small muted">${c.length === 1 ? 'Esta frase es tuya' : 'Estas frases son tuyas'}: lo que está en negrita tiene un error. Corrígelo con tu coach Narrative Flow: copia todo, ábrelo en Claude y pégalo. Te guía uno por uno, sin darte la respuesta.</p>
  <ol class="ej-frases">${c.map((x) => `<li>${fraseCompleta(fuente, x.mal, true)}</li>`).join('')}</ol>
  <div class="row"><button type="button" class="btn sm ej-ai">Practicar con Narrative Flow</button><span class="muted small ej-ok"></span></div>
  <details class="ej-resp"><summary class="small">Ver las correcciones de Flor (después de practicar)</summary>
  <div class="tbl"><table><thead><tr><th>#</th><th>Tu frase</th><th>Corrección</th><th>Por qué</th></tr></thead><tbody>
  ${c.map((x, i) => `<tr><td>${i + 1}</td><td><s>${esc(x.mal)}</s></td><td><b>${esc(x.bien)}</b></td><td>${esc(x.por_que || '')}</td></tr>`).join('')}
  </tbody></table></div><p class="small muted">Ahora vuelve a decirlo (o a grabarlo) con la corrección: el segundo intento es el que fija.</p></details>
</div>`;
  }
  async function montarEjercicios(root) {
    for (const el of $$('.ejer', root)) {
      const c = JSON.parse(el.dataset.c || '[]');
      $('.ej-ai', el).onclick = () => {
        const celda = (t) => String(t || '').replace(/\|/g, '/').replace(/\s+/g, ' ').trim();
        const limpio = (t) => String(t || '').replace(/[*_"“”«»]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
        const fuente = el.dataset.f || '';
        const parrs = fuente.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
        const usados = parrs.filter((p) => c.some((x) => { const m = limpio(x.mal); return m.length > 3 && limpio(p).includes(m.slice(0, 40)); }));
        const texto = (usados.length ? usados : parrs).join('\n\n').slice(0, 6000);
        const tabla = '| # | Mi frase (el error está en negrita) | ¿Cómo la corrijo? | ¿Por qué? |\n|---|---|---|---|\n' + c.map((x, i) => `| ${i + 1} | ${celda(fraseCompleta(fuente, x.mal, false))} |  |  |`).join('\n');
        const txt = 'Narrative Flow: Flor me marcó estos errores en un texto mío para que los encuentre y los corrija yo. ' +
          'Abajo tienes mi texto completo y una tabla con mis frases completas: lo que está en negrita es el error que eligió Flor. ' +
          'Hagamos el ejercicio con tu método: de a una frase, yo escribo cómo la corrijo y por qué, y tú me dices si está bien, sin darme la respuesta antes de que lo intente. ' +
          'Si en mi texto ves uno o dos errores más que valga la pena trabajar, súmalos al final de la tabla.\n\n' +
          (texto ? 'MI TEXTO:\n' + texto + '\n\n' : '') + 'MIS FRASES CON LOS ERRORES QUE ELIGIÓ FLOR:\n' + tabla;
        (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => toast('Copiado. Abre Claude, elige tu coach Narrative Flow y pégalo.'), () => { prompt('Copia este texto y pégalo en tu coach Narrative Flow:', txt); });
      };
    }
  }

  // ======================= Vistas =======================
  const V = {};

  // ---------- Mi semana ----------
  function ring(pct, label) {
    const r = 26, c = 2 * Math.PI * r, v = Math.max(0, Math.min(100, pct));
    return `<svg class="ring" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="${r}" class="rb"/><circle cx="32" cy="32" r="${r}" class="rf" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - v / 100)}"/><text x="32" y="36" text-anchor="middle">${label ?? Math.round(v) + '%'}</text></svg>`;
  }
  function avanceCamino(p) {
    const ids = todasTareas().map((t) => t.id), h = new Set(p.camino_hecho || []);
    const hechas = ids.filter((x) => h.has(x)).length;
    return { hechas, total: ids.length, pct: ids.length ? (100 * hechas) / ids.length : 0 };
  }
  // Dónde está (Flor, 21/11: módulos, no meses): el módulo que eligió ella en «Dónde estás»;
  // si no eligió, el que le toca por su fecha de inicio; si no hay fecha, el Módulo 1.
  function moduloDe(p) {
    p = p || {};
    if (p.modulo_actual != null && p.modulo_actual !== '') return Math.max(1, Math.min(5, +p.modulo_actual || 1));
    const n = semanaDe(p), c = n ? semanaCamino(n) : null; return c ? c.mes.n : 1;
  }
  // Lo que sigue: el primer bloque de su módulo (o de los siguientes) con algo sin hacer.
  function bloqueActual(p) {
    const h = new Set((p && p.camino_hecho) || []), m0 = moduloDe(p);
    for (const m of P.camino) { if (m.n < m0) continue; for (const s of m.semanas) if (s.tareas.some((t) => !h.has(t.id))) return { mes: m, sem: s }; }
    const m = P.camino.find((x) => x.n === m0), ss = m ? m.semanas.filter((s) => s.tareas.length) : [];
    return ss.length ? { mes: m, sem: ss[ss.length - 1] } : null;
  }
  // Regla de Flor (09/12): por defecto se avanza en orden; si Flor le asignó una clase (algo puntual), esa va primero.
  function loQueSigue(p) {
    const h = new Set(p.camino_hecho || []), m0 = moduloDe(p);
    const norm = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
    for (const a of (p.clases_asignadas || []).slice().reverse()) {
      const na = norm(a); if (!na) continue;
      for (const m of P.camino) for (const s of m.semanas) for (const t of s.tareas) { const nt = norm(t.texto + ' ' + (t.privada || '')); if (!h.has(t.id) && !t.pronto && nt.includes(na)) return { t, s, m, asignada: true }; }
    }
    for (const m of P.camino) { if (m.n < m0) continue; for (const s of m.semanas) for (const t of s.tareas) if (!h.has(t.id) && !t.pronto) return { t, s, m }; }
    return null;
  }
  function etapasHTML(n, p) {
    const e = p && (p.modulo_actual === 0 || p.modulo_actual === '0') ? 0 : p ? moduloDe(p) : n ? etapaDe(n) : -1, h = new Set((p && p.camino_hecho) || []);
    const completa = (i) => { let hay = false; for (const m of P.camino) for (const s of m.semanas) if (etapaDe(Math.min(...s.s)) === i) for (const t of s.tareas) { if (t.pronto) continue; hay = true; if (!h.has(t.id)) return false; } return hay; };
    return `<div class="stepper">${P.recorrido.map((r, i) => `<div class="${completa(i) ? 'done' : i === e ? 'on' : ''}"><i>${completa(i) ? '✓' : i}</i><b>${esc(r.etapa)}</b><span>${esc(r.cuando)}</span></div>`).join('')}</div>`;
  }

  // «Más» (14/12): lo que no es de todas las semanas, en un solo lugar.
  V.mas = {
    html() {
      const desc = { pronuncia: 'Escucha, repite y grábate con frases del trabajo.', entrena: 'Preguntas cortas para descubrir qué reforzar.', myday: 'Organiza tu día en inglés.', wins: 'Los logros de todas las alumnas.', progreso: 'Todo lo que ya avanzaste.', clases: 'El resumen y el material de cada clase.', empieza: 'Cómo funciona el programa y la app.' };
      const items = MAS.filter(vistaOk).map(([id, l]) => [id, id === 'empieza' && onbHecho() ? 'Cómo funciona' : l]);
      return `<div class="head"><div><span class="eyebrow">Todo lo demás</span><h1>Más</h1></div></div>
<div class="acciones">${items.map(([id, l]) => `<a class="accion" href="#${id}"><b>${esc(l)}</b><span>${desc[id] || ''}</span></a>`).join('')}</div>`;
    }
  };
  V.semana = {
    async html() {
      const [tareas, weeklies] = await Promise.all([DB.tareas(), DB.weeklies()]);
      st._tareas = tareas;
      const p = st.perfil, r = racha(weeklies), l = labAlDia() || lab(), n = semanaDe(p), av = avanceCamino(p), sig = loQueSigue(p);
      const acordado = tareas.find((t) => !t.hecha);
      const nombre = apodoDe(p);
      const aviso = st.programa.aviso ? '<p class="note">' + esc(st.programa.aviso) + '</p>' : '';
      // Recordatorio del weekly: si todavía no mandó el de esta semana (y ya terminó el onboarding o empezó el camino)
      const wHoy = weeklies.find((w) => w.semana === DB.lunes());
      const faltaW = !(wHoy && wHoy.enviado_en) && (onbHecho(p) || weeklies.length > 0) && !st.admin;
      const recW = faltaW ? `<section class="card feature recw"><span class="eyebrow">Recordatorio · weekly report</span><h2>${wHoy && Object.keys(wHoy.respuestas || {}).length ? 'Tu Weekly Report está a medias' : new Date().getDay() === 1 ? 'Hoy es el día de tu Weekly Report' : 'Todavía no completaste tu Weekly Report de esta semana'}</h2><p class="muted">Son 5 minutos y es clave para ir acompañándote en tu proceso.</p><div class="row"><a class="btn" href="#weekly">${wHoy && Object.keys(wHoy.respuestas || {}).length ? 'Terminarlo ahora' : 'Completarlo ahora'}</a></div></section>` : '';
      const sinOnb = (p.onboarding || []).length < onbDe(p).checklist.length;
      const cs = bloqueActual(p);
      const hechasSem = cs ? cs.sem.tareas.filter((t) => (p.camino_hecho || []).includes(t.id)).length : 0;
      const enVivo = fmt(p) === '1:1'
        ? { t: 'Tu clase 1:1', d: p.horario_clase ? esc(p.horario_clase) : 'En tu horario fijo con Flor.', link: url(p.link_clase) || '' }
        : { t: l.fecha ? esc(l.fecha) : 'Lab de los sábados', d: l.fecha ? esc(l.horario || '') + (l.tema ? ' · ' + esc(l.tema) : '') : '15:30 a 16:30 de Argentina (12:30 MX y CR, 13:30 CO)', link: url(l.link) || 'https://meet.google.com/gow-vnpg-xhx' };
      // Mi semana (Flor, 13/11): arriba solo lo que sigue, sus tareas y su foco. Lo demás, abajo y plegado.
      // Los dos formatos avanzan en orden; si Flor le asignó una clase, esa aparece primero (Flor, 09/12).
      const sinTareas = sig
          ? `${sig.asignada ? '<span class="pill ok">Te la asignó Flor</span>' : ''}<h2>${esc(txtT(sig.t))}</h2><p class="muted small">Módulo ${sig.m.n} · ${esc(sig.s.titulo)} · ${esc(sig.t.donde)}</p><div class="row">${accionTarea(sig.t).replace('linkbtn small', 'btn')}<a class="btn ghost" href="#camino">Ver mi camino</a></div>`
          : '<h2>Estás al día</h2><p class="muted small">Usa esta semana para practicar con tu material real y mandárselo a Flor.</p><div class="row"><a class="btn" href="#feedback">Mandar material real</a></div>';
      // Alumna nueva (Flor, 09/12): mientras no termina el onboarding, Mi semana no muestra clases ni tareas sueltas: solo la manda a Empieza aquí.
      if (sinOnb && !weeklies.length && (DB.demo || !st.admin)) return `
<div class="hero"><div><h1>${saludo()}${nombre ? ', ' + esc(nombre) : ''}<span class="punto">.</span></h1>
  <p class="muted">Bienvenida a AT WORK.</p></div></div>
${aviso}
<section class="card feature"><span class="eyebrow">Tu primera semana · vista previa</span><h2>Así se va a ver tu semana</h2><p class="muted">Esta es tu página de todas las semanas. Mientras haces tu onboarding, aquí te mostramos qué va a aparecer en cada lugar y para qué sirve. Se completa cuando termines tu checklist y le avises a Flor.</p><div class="row"><a class="btn" href="#empieza">Seguir con mi onboarding</a></div></section>
<div class="grid g-2">
  <section class="card preview"><span class="eyebrow">1 · Lo que sigue</span><h3>${fmt(p) === '1:1' ? 'Las tareas de tu última clase' : 'Tu próxima clase y tus tareas'}</h3><p class="muted small">${fmt(p) === '1:1' ? 'Después de cada clase, Flor te deja aquí tus tareas. Las vas marcando a medida que las haces.' : 'Aquí aparece la clase que te toca ver de tu camino y lo que tienes que hacer con ella. La marcas cuando la terminas.'}</p></section>
  <section class="card preview"><span class="eyebrow">2 · Tu foco de esta semana</span><h3>Lo que vas a entrenar</h3><p class="muted small">Flor lo elige leyendo tu material real y tu weekly report. Te dice qué practicar y con qué coach.</p></section>
</div>
<section class="card preview"><span class="eyebrow">3 · Tus botones de todas las semanas</span>
  <ul class="dates"><li><b><a href="#weekly/cargar">Weekly report ›</a></b><span>Todos los lunes, 5 a 10 minutos: le cuentas a Flor cómo te fue y ella te responde.</span></li><li><b><a href="#feedback">Pedir feedback ›</a></b><span>Le mandas a Flor tu práctica o tu material real (un mail, un audio, una reunión) y te devuelve tus correcciones.</span></li><li><b><a href="#weekly/anteriores">Mis weeklies ›</a></b><span>Todos tus reports y las respuestas de Flor, para ver cómo vas avanzando.</span></li></ul></section>
<div class="grid g-2">
  <section class="card preview"><span class="eyebrow">4 · ${fmt(p) === '1:1' ? 'En vivo con Flor' : 'Tu próximo lab'}</span><h3>${enVivo.t}</h3><p class="muted small">${enVivo.d} · Aquí tienes siempre el link para entrar${fmt(p) === '1:1' ? '' : ' y tus labs anteriores'}.</p></section>
  <section class="card preview"><span class="eyebrow">5 · Dónde estás</span><h3>Tu módulo y tu constancia</h3><p class="muted small">En qué módulo del programa estás y cuántos lunes seguidos mandaste tu weekly.</p></section>
</div>
<section class="card preview"><span class="eyebrow">6 · A mano</span><p class="muted small">Tus accesos rápidos: tu carpeta de Drive, la comunidad de WhatsApp${fmt(p) === '1:1' ? ' y el WhatsApp de Flor' : ', el link del lab y la reserva de tu 1:1 mensual'}.</p></section>`;
      return `
<div class="hero"><div><h1>${saludo()}${nombre ? ', ' + esc(nombre) : ''}<span class="punto">.</span></h1>
  <p class="muted">${cs ? `Módulo ${cs.mes.n} · ${esc(cs.mes.titulo)}` : 'Tu espacio de AT WORK: todo lo de tu programa, en un solo lugar.'}</p></div></div>
${aviso}
${recW}
${sinOnb && !weeklies.length ? `<section class="card feature"><span class="eyebrow">Tu primera semana</span><h2>Empieza por tu onboarding</h2><p class="muted">Dónde está cada cosa, tu punto de partida y tu primera práctica. Con calma: entender todo lleva unas dos semanas.</p><div class="row"><a class="btn" href="#empieza">Ir a Empieza acá</a></div></section>` : ''}
<div class="grid g-2">
  <section class="card next">
    <div class="row between"><span class="eyebrow">${tareas.length ? 'Lo que sigue · tus tareas de la última clase' : 'Lo que sigue'}</span>${tareas.length ? '<span class="pill" id="taskCount"></span>' : ''}</div>
    ${tareas.length ? '<ul class="tasks" id="tasks">' + tareas.map((t) => `<li${t === acordado ? ' class="sigue"' : ''}><label><input type="checkbox" data-id="${t.id}" ${t.hecha ? 'checked' : ''}><div>${(() => { const r = tareaHTML(t.texto); return `<div class="t">${r.txt}</div>${r.links}`; })()}${t.donde ? '<div class="where">' + linkear(t.donde) + '</div>' : ''}</div></label></li>`).join('') + '</ul><p class="muted small">Te las deja Flor y se actualizan después de cada clase.</p>' + (sig ? `<p class="small" style="margin-top:10px"><b>${sig.asignada ? 'La clase que te asignó Flor' : 'Tu próxima clase del programa'}:</b> ${esc(txtT(sig.t))} ${accionTarea(sig.t)}</p>` : '')
      : sinTareas}
  </section>
  ${p.foco_titulo ? `<section class="card feature"><span class="eyebrow">Tu foco de esta semana · lo eligió Flor</span><h2>${esc(p.foco_titulo)}</h2>${p.foco_texto ? '<p class="muted">' + esc(p.foco_texto) + '</p>' : ''}
    <div class="row"><button class="btn" type="button" data-ask="¿Dónde y cómo practico mi foco de esta semana (${esc(p.foco_titulo)})?">¿Dónde lo practico?</button><a class="btn ghost" href="#coaches">Mis coaches</a></div></section>`
    : `<section class="card empty-state"><span class="eyebrow">Tu foco de esta semana</span><h3>Flor lo elige con tu material</h3><p class="muted small">Cuando le mandes una reunión real o una práctica desde “Pedir feedback”, Flor te dice qué entrenar.</p><a class="btn ghost" href="#feedback">Pedir feedback</a></section>`}
</div>
<div class="acciones">
  <a class="accion principal" href="#weekly/cargar"><b>${wHoy && wHoy.enviado_en ? 'Actualizar mi weekly report' : 'Subir mi weekly report'}</b><span>${wHoy && wHoy.enviado_en ? 'Ya lo mandaste esta semana ✓' : 'Todos los lunes · 5 a 10 minutos'}</span></a>
  <a class="accion" href="#weekly/anteriores"><b>Ver mis weeklies</b><span>Tus reports y las respuestas de Flor</span></a>
  <a class="accion" href="#feedback"><b>Pedir feedback</b><span>Mándale a Flor una tarea o material real</span></a>
  <a class="accion" href="#pronuncia"><b>Practicar pronunciación</b><span>Escucha, repite y grábate</span></a>
</div>
<div class="kpis">
  <section class="card kpi"><span class="eyebrow">Weekly · constancia</span><div class="kv"><span class="big">${r.actual}</span><span class="muted small">${r.actual === 1 ? 'lunes seguido' : 'lunes seguidos'}<br>Récord: ${r.rec}</span></div>
    <div class="streak">${r.celdas.map((c) => `<div class="${c.on ? 'on' : ''} ${c.hoy ? 'now' : ''}" title="${fecha(c.s)}">${c.on ? '✓' : c.hoy ? 'Hoy' : ''}</div>`).join('')}</div></section>
  <section class="card kpi"><span class="eyebrow">${fmt(p) === '1:1' ? 'En vivo con Flor' : 'Tu próximo lab'}</span><b class="kt">${enVivo.t}</b><span class="muted small">${enVivo.d}</span>${enVivo.link ? `<a class="small" href="${esc(enVivo.link)}" target="_blank" rel="noopener">${fmt(p) === '1:1' ? 'Entrar a tu clase ›' : 'Entrar al lab ›'}</a>` : ''}<a class="small" href="#clases">${fmt(p) === '1:1' ? 'Tus clases anteriores ›' : 'Tus labs anteriores ›'}</a></section>
  <section class="card kpi"><span class="eyebrow">Dónde estás</span><b class="kt" id="mod-t">${esc('M' + (P.modulos[p.modulo_actual || 0] || P.modulos[0]).n + ' · ' + (P.modulos[p.modulo_actual || 0] || P.modulos[0]).nombre)}</b><span class="muted small">${(p.clases_asignadas || []).length ? 'Te toca: ' + esc(p.clases_asignadas[p.clases_asignadas.length - 1]) : 'Elige tú en qué módulo estás; Flor también lo puede cambiar.'}</span>
    <label class="small muted" for="mod-yo">¿En qué módulo estás?</label><select id="mod-yo" class="sm">${P.modulos.map((m) => `<option value="${m.n}"${+(p.modulo_actual || 0) === m.n ? ' selected' : ''}>M${m.n} · ${esc(m.nombre)}</option>`).join('')}</select>
    <a class="small" href="#camino">Ver mi camino ›</a></section>
</div>
${fmt(p) === '1:1' ? '' : caminoSemanaHTML(p)}
<details class="card mas"><summary><b>Flor AI, tu recorrido y tus accesos</b><span class="muted small">Abrir</span></summary>
<div class="grid g-2" style="margin-top:12px">
  <section class="card ask"><span class="eyebrow">Flor AI</span><h3>¿Por dónde seguimos?</h3><p class="muted small">Conoce tu semana, tu foco, tu feedback y tu progreso. Te guía con el criterio de Flor.</p>
    <div class="asklist">
      <button type="button" data-ask="¿Qué me toca esta semana?"><b>¿Qué me toca esta semana?</b><span>Tu próximo paso según tu camino y tu foco.</span></button>
      <button type="button" data-ask="Tengo una reunión pronto y me quiero preparar"><b>Tengo una reunión pronto</b><span>Encontramos dónde te trabas y qué practicar.</span></button>
      <button type="button" data-ask="Ayúdame con mi weekly report"><b>Ayúdame con mi weekly</b><span>Lo ordenamos juntas antes del lunes.</span></button>
    </div></section>
<section class="card"><div class="row between"><h3>Tu recorrido</h3><a class="small" href="#camino">Ver detalle</a></div>${etapasHTML(n, p)}</section>
</div>
<section class="grid">
  <span class="eyebrow">A mano</span>
  <div class="quick">
    ${fmt(p) === '1:1' ? qa((links().whatsapp_flor || 'https://wa.me/5491144101209'), 'Avisarle a Flor', 'WhatsApp') : qa(enVivo.link, 'Link del lab', 'Sábados') + qa('https://calendar.app.google/kxnVBHB5XJam7JG69', 'Reservar mi 1:1', '45 min, 1 por mes')}
    ${qa(st.perfil.drive_url, 'Mi carpeta de Drive', 'Prácticas y material')}${qa(links().comunidad || 'https://chat.whatsapp.com/EKffC7cix6oDfeCCvfKGYv', 'Comunidad', 'Grupo de WhatsApp')}${qa((P.onbLinks[fmt(p)] || {}).curso ? 'https://academy.breakingbarriers.site/courses/products/6863ca67-9163-40bd-98de-f0c450d87919' : '', 'Curso AT WORK', 'Ver las clases')}
  </div>
</section>
</details>`;
    },
    mount() {
      montarCamino($('#app'));
      // La alumna elige ella misma su módulo (migración 21); Flor lo puede seguir cambiando desde su panel.
      if ($('#mod-yo')) $('#mod-yo').onchange = async (e) => {
        const n = +e.target.value, m = P.modulos.find((x) => x.n === n) || P.modulos[0], antes = st.perfil.modulo_actual;
        st.perfil.modulo_actual = n; $('#mod-t').textContent = 'M' + m.n + ' · ' + m.nombre;
        try { await intentar(() => DB.guardarMiPerfil({ modulo_actual: n }), 'Listo, quedó guardado'); }
        catch (er) { st.perfil.modulo_actual = antes; e.target.value = String(antes || 0); }
      };
      const el = $('#tasks'); if (!el) return ($('#taskCount') ? ($('#taskCount').textContent = '0') : null);
      const count = () => { $('#taskCount').textContent = el.querySelectorAll('input:checked').length + ' de ' + el.querySelectorAll('input').length; };
      el.addEventListener('change', (e) => { const i = e.target; intentar(() => DB.marcarTarea(+i.dataset.id || i.dataset.id, i.checked)).catch(() => { i.checked = !i.checked; count(); }); count(); });
      count();
    }
  };
  function caminoSemanaHTML(p) {
    const c = bloqueActual(p);
    if (!c) return '';
    return `<section class="card"><div class="row between"><div><span class="eyebrow">Tu camino · Módulo ${c.mes.n} · lo que sigue</span><h3>${esc(c.sem.titulo)}</h3></div><a class="small" href="#camino">Ver todo mi camino</a></div>
      ${c.sem.tareas.length ? `<ul class="tasks">${c.sem.tareas.map((t) => filaTarea(t, p.camino_hecho || [])).join('')}</ul>` : '<p class="muted small">Ahora es momento de aplicar en tu trabajo lo que ya viste: practícalo con tus coaches y cuéntaselo a Flor en tu Weekly Report.</p>'}
      ${onbHecho(p) ? `<details><summary class="small muted">Tus hábitos de todas las semanas</summary><ul class="tasks" style="margin-top:8px">${P.habitos.tareas.map((t) => `<li><div class="fbitem"><b>${esc(t.texto)}</b><span class="where muted small">${esc(t.donde)} ${accionTarea(t)}</span></div></li>`).join('')}</ul></details>` : ''}
    </section>`;
  }
  function qa(link, t, s) {
    return url(link) ? `<a href="${esc(link)}" target="_blank" rel="noopener"><b>${t}</b><span>${s}</span></a>` : `<a href="#empieza"><b>${t}</b><span>${s}</span></a>`;
  }

  // ---------- Flor AI y coaches (chat) ----------
  const coachDe = (id) => P.coaches.find((c) => c.id === id) || P.coaches[0];
  function enClaudeHTML() {
    return `<div class="head"><div><span class="eyebrow">Tu consultoría</span><h1>Flor AI</h1></div></div>
<section class="card feature"><span class="eyebrow">Muy pronto acá</span><h2>Flor AI te va a guiar desde esta app</h2>
  <p class="muted">Te va a decir qué te toca, dónde estás en tu camino y cómo prepararte para tu próxima situación real, y va a hacer tu onboarding contigo.</p>
  <div class="row"><a class="btn" href="#camino">Mientras tanto, mira tu camino</a></div></section>
<section class="card"><h3>Para practicar, usa tus coaches</h3><p class="muted small">Role Play, Narrative Flow, Color Method y Career Coach se instalan una sola vez en Claude.</p><div class="row"><a class="btn ghost" href="#coaches">Ver mis coaches</a></div></section>`;
  }

  V.flor = {
    async html() {
      if (!IA) return enClaudeHTML();
      return `<div class="head"><div><span class="eyebrow">Tu consultoría y tus coaches</span><h1>Flor AI</h1></div></div>
<div class="chat">
  <div class="chat-side">
    <label class="eyebrow" for="coachSel">Hablar con</label>
    <select id="coachSel">${P.coaches.filter((c) => c.id === 'flor').map((c) => `<option value="${c.id}">${c.nombre}</option>`).join('')}</select>
    <button class="new" id="nuevo" type="button">+ Nueva conversación</button>
    <span class="eyebrow" style="margin-top:6px">Tus conversaciones</span>
    <div class="chat-list" id="lista"></div>
  </div>
  <div class="chat-main">
    <div class="chat-top"><span class="dotc" id="dotc"></span><b id="ctitulo">Flor AI</b><span class="muted small" id="csub"></span><span style="margin-left:auto"></span><button class="linkbtn small" id="borrar" hidden>Borrar</button></div>
    <div class="msgs" id="msgs" aria-live="polite"></div>
    <form class="composer" id="comp"><textarea id="txt" rows="2" placeholder="Escribe aquí… (puedes dictar con el micrófono del teclado)"></textarea><button class="btn" type="submit" id="send">Enviar</button></form>
    <p class="disclaimer">Flor AI es una IA entrenada con el método de Flor: puede equivocarse. Lo importante, mándaselo a Flor desde “Pedir feedback”.</p>
  </div>
</div>`;
    },
    async mount(arg) {
      if (!IA) { st.pendiente = null; return; }
      let chats = await DB.chats();
      const sel = $('#coachSel');
      const pintarLista = () => {
        $('#lista').innerHTML = chats.length ? chats.map((c) => `<button type="button" data-c="${c.id}" ${st.chat && st.chat.id === c.id ? 'aria-current="true"' : ''}>${esc(c.titulo)}<small>${coachDe(c.coach).nombre} · ${fecha(c.creado)}</small></button>`).join('') : '<p class="muted small">Todavía no hay conversaciones.</p>';
      };
      const cabecera = (coach) => {
        const c = coachDe(coach);
        $('#ctitulo').textContent = c.nombre; $('#dotc').style.setProperty('--c', c.color); sel.value = c.id;
        $('#borrar').hidden = !st.chat;
      };
      const vacio = (coach) => {
        const c = coachDe(coach);
        const sug = c.id === 'flor' ? P.sugerencias : [[c.frase, c.desc]];
        $('#msgs').innerHTML = `<div class="empty"><h2>${c.id === 'flor' ? 'Hola' + (st.perfil.nombre ? ', ' + esc(st.perfil.nombre.split(' ')[0]) : '') + '. ¿Cómo te puedo ayudar hoy?' : esc(c.nombre)}</h2><p class="muted">${c.id === 'flor' ? 'Soy tu guía con el criterio de Flor. Te digo dónde estás en tu proceso, qué te toca ahora y qué clase ver, te ayudo con tu weekly report y te paso los links que necesites. Para practicar o revisar una tarea, te mando al coach justo en tu Claude.' : esc(c.desc)}</p>
          <div class="suggest">${sug.map(([t, d]) => `<button type="button" data-sug="${esc(t)}"><b>${esc(t.trim())}</b><span>${esc(d)}</span></button>`).join('')}</div></div>`;
      };
      const pintarMsgs = (ms) => {
        $('#msgs').innerHTML = ms.map((m) => m.rol === 'user' ? `<div class="msg user">${esc(m.contenido)}</div>` : `<div class="msg ai">${md(m.contenido)}</div>`).join('');
        $('#msgs').scrollTop = 1e9;
      };
      const abrir = async (c) => {
        st.chat = c; cabecera(c.coach); pintarLista();
        const ms = await DB.mensajes(c.id); ms.length ? pintarMsgs(ms) : vacio(c.coach);
      };
      const nuevo = (coach) => { st.chat = null; st.coachNuevo = coach; cabecera(coach); pintarLista(); vacio(coach); $('#txt').focus(); };

      const enviar = async (texto) => {
        texto = texto.trim(); if (!texto || st.enviando) return;
        st.enviando = true; $('#send').disabled = true;
        try {
          if (!st.chat) { st.chat = await DB.crearChat(st.coachNuevo || sel.value); chats.unshift(st.chat); cabecera(st.chat.coach); }
          const box = $('#msgs'); if ($('.empty', box)) box.innerHTML = '';
          box.insertAdjacentHTML('beforeend', `<div class="msg user">${esc(texto)}</div><div class="msg ai" id="out"><p class="thinking">${coachDe(st.chat.coach).nombre} está pensando…</p></div>`);
          box.scrollTop = 1e9; $('#txt').value = '';
          const out = $('#out');
          await DB.enviar(st.chat.id, texto, (t) => { out.innerHTML = md(t); box.scrollTop = 1e9; });
          out.removeAttribute('id');
          if (st.chat.titulo === 'Nueva conversación') { st.chat.titulo = texto.slice(0, 60); }
          pintarLista();
        } catch (e) {
          const out = $('#out'); if (out) { out.innerHTML = '<p class="err-text">' + esc(e.message) + '</p>'; out.removeAttribute('id'); }
          $('#txt').value = texto;
        } finally { st.enviando = false; $('#send').disabled = false; }
      };

      $('#lista').onclick = (e) => { const b = e.target.closest('[data-c]'); if (b) abrir(chats.find((c) => String(c.id) === b.dataset.c)); };
      $('#nuevo').onclick = () => nuevo(sel.value);
      sel.onchange = () => nuevo(sel.value);
      $('#borrar').onclick = async () => {
        if (!st.chat || !confirm('¿Borrar esta conversación?')) return;
        await intentar(() => DB.borrarChat(st.chat.id), 'Conversación borrada');
        chats = chats.filter((c) => c.id !== st.chat.id); nuevo(st.chat.coach);
      };
      $('#msgs').onclick = (e) => {
        const b = e.target.closest('[data-sug]'); if (!b) return;
        const t = b.dataset.sug;
        if (/[:\s]$/.test(t)) { $('#txt').value = t; $('#txt').focus(); } else enviar(t);
      };
      $('#comp').onsubmit = (e) => { e.preventDefault(); enviar($('#txt').value); };
      $('#txt').onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey && !/Mobi/.test(navigator.userAgent)) { e.preventDefault(); enviar($('#txt').value); } };

      const pend = st.pendiente; st.pendiente = null;
      if (pend) {
        nuevo(pend.coach);
        if (pend.enviar && !/[:\s]$/.test(pend.texto)) enviar(pend.texto); else { $('#txt').value = pend.texto; $('#txt').focus(); }
      } else if (arg && coachDe(arg).id === arg) nuevo(arg);
      else if (st.chat && chats.some((c) => c.id === st.chat.id)) abrir(st.chat);
      else nuevo('flor');
    }
  };

  // ---------- Pedir feedback ----------
  const TIPOS = [['audio', 'Audio o video'], ['reunion', 'Reunión real (grabación o transcript)'], ['mail', 'Mail o mensaje'], ['tarea', 'Tarea de una clase'], ['playbook', 'Playbook de una clase grabada'], ['otro', 'Otra cosa']];
  const tipoNombre = (t) => (TIPOS.find((x) => x[0] === t) || [, t])[1];
  V.feedback = {
    async html() {
      const ped = await DB.pedidos();
      return `<div class="head"><div><span class="eyebrow">Directo a Flor</span><h1>Pedir feedback</h1></div></div>
<p class="muted intro">Mándale a Flor tu práctica o tu material real: un audio, una reunión, un mail. Ella lo lee, te responde acá con tus correcciones y te dice qué clase ver.</p>
<div class="grid g-2">
  <form class="card" id="pform" novalidate>
    <div class="field"><label for="ptipo">¿Qué le mandas?</label><select id="ptipo">${TIPOS.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></div>
    <div class="field"><label for="ptit">Título corto</label><input id="ptit" type="text" placeholder="Ej.: Update de capex con mi jefe"></div>
    <div class="field"><label for="ptxt">Tu texto o transcript</label><small>Pega el texto. Si es confidencial, cambia nombres y datos. Si es un audio, cuéntale el contexto.</small><textarea id="ptxt" rows="7"></textarea></div>
    <div class="field"><label for="pfile">Sube tu audio, video o documento</label><small>Hasta 50 MB. Desde el celular puedes elegir una nota de voz o una grabación.</small><input id="pfile" type="file" accept="audio/*,video/*,.pdf,.doc,.docx,.txt,image/*"></div>
    <p class="note small" id="plargo"><b>¿Tu material es largo?</b> Si es una reunión grabada o un MP4 o MP3 largo y no te deja subirlo aquí, súbelo a tu carpeta de Drive, copia el link del archivo y pégalo abajo. Flor ya tiene acceso a tu carpeta.${url(st.perfil && st.perfil.drive_url) ? ` <a href="${esc(st.perfil.drive_url)}" target="_blank" rel="noopener">Abrir mi carpeta de Drive</a>` : ''}</p>
    <div class="field"><label for="plink">Link de tu archivo en Drive</label><small>Para material largo, o cualquier archivo que ya tengas en tu Drive.</small><input id="plink" type="url" placeholder="https://drive.google.com/…"></div>
    <div class="row"><button class="btn" type="submit">Enviar a Flor</button></div>
  </form>
  <section class="card">
    <h3>Cómo pedir un buen feedback</h3>
    <ul class="dates">
      <li><b>Real</b><span>Lo que pasó en tu trabajo, no un ejercicio inventado.</span></li>
      <li><b>Contexto</b><span>Con quién era, qué querías lograr y dónde sentiste que te trabaste.</span></li>
      <li><b>Uno a la vez</b><span>Mejor un audio de 3 minutos que cinco largos.</span></li>
      <li><b>Después</b><span>Practica la corrección con tus coaches y tráela al lab.</span></li>
    </ul>
  </section>
</div>
<section class="card">
  <h3>Tus pedidos</h3>
  ${ped.length ? ped.map((x) => `<div class="fbitem">
    <div class="row between"><b>${esc(x.titulo || tipoNombre(x.tipo))}</b><span class="pill ${x.estado === 'respondido' ? 'ok' : 'warn'}">${x.estado === 'respondido' ? 'Respondido' : 'Esperando a Flor'}</span></div>
    <span class="muted small">${tipoNombre(x.tipo)} · ${fecha(x.creado)}</span>
    <details><summary class="small">Lo que mandaste</summary>${x.texto ? `<pre>${esc(x.texto)}</pre>` : ''}${adjunto(x)}${url(x.link) ? ` <a class="small" href="${esc(x.link)}" target="_blank" rel="noopener">Abrir link</a>` : ''}</details>
    ${x.estado !== 'respondido' ? `<div class="row"><button type="button" class="linkbtn small" data-ped-edit="${x.id}">Editar</button><button type="button" class="linkbtn small" data-ped-del="${x.id}">Borrar</button></div>
    <form class="ped-ed grid" data-ped-form="${x.id}" hidden><div class="field"><label for="pe-tit-${x.id}">Título</label><input type="text" id="pe-tit-${x.id}" class="pe-tit" value="${esc(x.titulo || '')}"></div><div class="field"><label for="pe-txt-${x.id}">Tu texto</label><textarea id="pe-txt-${x.id}" class="pe-txt" rows="5">${esc(x.texto || '')}</textarea></div><div class="row"><button class="btn sm" type="submit" disabled>Guardar cambios</button><button class="linkbtn small pe-cancel" type="button">Cancelar</button></div></form>` : ''}
    ${x.respuesta ? `<div class="reply" data-tit="${esc(x.titulo || '')}"><span class="eyebrow">Flor · ${fecha(x.respondido_en)}</span>${devolucion(x.respuesta, x.correcciones, 'pedidos:' + x.id, x.texto)}</div>` : ''}
  </div>`).join('') : '<p class="muted small">Todavía no mandaste nada. Empieza por tu audio de punto de partida.</p>'}
</section>`;
    },
    mount() {
      $$('[data-ped-edit]').forEach((bt) => (bt.onclick = () => { const fm = $(`[data-ped-form="${bt.dataset.pedEdit}"]`); fm.hidden = !fm.hidden; }));
      $$('[data-ped-form]').forEach((fm) => {
        // «Guardar cambios» se prende solo cuando algo cambió de verdad.
        const t0 = $('.pe-tit', fm).value, x0 = $('.pe-txt', fm).value, bG = $('button[type="submit"]', fm);
        const cambio = () => $('.pe-tit', fm).value !== t0 || $('.pe-txt', fm).value !== x0;
        fm.addEventListener('input', () => { bG.disabled = !cambio(); });
        $('.pe-cancel', fm).onclick = () => { $('.pe-tit', fm).value = t0; $('.pe-txt', fm).value = x0; bG.disabled = true; fm.hidden = true; };
        fm.onsubmit = async (e) => { e.preventDefault(); if (!cambio()) return; await intentar(() => DB.editarPedido(+fm.dataset.pedForm || fm.dataset.pedForm, { titulo: $('.pe-tit', fm).value.trim(), texto: $('.pe-txt', fm).value.trim() }), 'Cambios guardados'); ruta(); };
      });
      $$('[data-ped-del]').forEach((bt) => (bt.onclick = async () => { if (!confirm('¿Borrar este pedido? Flor ya no lo va a ver.')) return; await intentar(() => DB.borrarPedido(+bt.dataset.pedDel || bt.dataset.pedDel), 'Pedido borrado'); ruta(); }));
      const f = $('#pform');
      f.onsubmit = async (e) => {
        e.preventDefault();
        const texto = $('#ptxt').value.trim(), link = $('#plink').value.trim(), file = $('#pfile').files[0];
        if (!texto && !link && !file) return toast('Pega tu texto, sube un archivo o pega un link para que Flor lo vea.', true);
        if (link && !url(link)) return toast('El link tiene que empezar con https://', true);
        if (file && file.size > 50 * 1024 * 1024) { $('#pfile').value = ''; $('#plargo').classList.add('warn'); $('#plargo').scrollIntoView({ block: 'center' }); $('#plink').focus(); return toast('Tu archivo es largo (más de 50 MB): súbelo a tu carpeta de Drive y pega el link abajo.', true); }
        const b = $('button[type=submit]', f); b.disabled = true; b.textContent = file ? 'Subiendo…' : 'Enviando…';
        try {
          const archivo = file ? await intentar(() => DB.subirArchivo(file, 'pedidos')) : '';
          await intentar(() => DB.crearPedido({ tipo: $('#ptipo').value, titulo: $('#ptit').value.trim(), texto, link, archivo, archivo_nombre: file ? file.name : '' }), 'Listo, le llegó a Flor.'); ruta();
        }
        catch (er) { b.disabled = false; b.textContent = 'Enviar a Flor'; }
      };
      if ($('#pai')) $('#pai').onclick = async () => {
        const t = $('#ptxt').value.trim(), file = $('#pfile').files[0];
        const esAudio = file && (/^(audio|video)\//.test(file.type) || /\.(mp3|m4a|wav|ogg|oga|opus|webm|aac|flac|mp4|mov|m4v|3gp|amr)$/i.test(file.name));
        if (!t && !esAudio) return toast('Primero pega tu texto o sube tu audio.', true);
        const enc = 'Revisa mi tarea y dame un primer feedback (' + tipoNombre($('#ptipo').value) + (($('#ptit').value.trim()) ? ': ' + $('#ptit').value.trim() : '') + ')';
        let trans = '';
        if (esAudio) {
          if (file.size > 50 * 1024 * 1024) return toast('El audio pesa más de 50 MB. Prueba con uno más corto.', true);
          const b = $('#pai'); b.disabled = true; b.textContent = 'Flor AI está escuchando tu audio…';
          try { const path = await DB.subirArchivo(file, 'practicas'); trans = await DB.escuchar(path); }
          catch (er) { toast(er.message, true); b.disabled = false; b.textContent = 'Primero, feedback de Flor AI'; return; }
        }
        st.pendiente = { texto: enc + (esAudio ? '. Te mando mi audio «' + file.name + '»: dame feedback de lo que dije y de mi pronunciación.' : ':') + (t ? '\n\n' + t : '') + (trans ? '\n\n' + trans : ''), coach: 'flor', enviar: true };
        location.hash = 'flor';
      };
    }
  };

  // ---------- Weekly report ----------
  // ---------- Tus clases (Flor, 13/11): el registro de cada clase o lab, con su resumen, su material y sus tareas ----------
  function verResumen(r) {
    const t = String(r.texto || '');
    const links = [...t.matchAll(/https:\/\/[^\s)>\]]+/g)].map((m) => m[0].split(/&(?:amp;)?(?:sa|source|ust|usg)=/)[0].replace(/[.,;]+$/, ''));
    const rotulo = (u) => /meet\.google|\.mp4|grabaci|recording|loom|youtu|vimeo/i.test(u) ? 'Ver la grabación' : /academy\./.test(u) ? 'Ver la clase del programa' : /docs\.google\.com\/(document|presentation)|drive\.google/.test(u) ? 'Abrir el material' : 'Abrir link';
    // Las grabaciones de las clases no se muestran a las alumnas (Flor, 09/12): solo el material y el resumen.
    const sin = t.replace(/^.*(Material|Worksheet|Playbook|Documento|Grabaci[oó]n|Recording)[^:\n]*:\s*https:\/\/\S+\s*$/gim, '').replace(/^.*(grabaci[oó]n|recording).*https:\/\/\S+.*$/gim, '').trim();
    return { cuerpo: md(sin), links: [...new Set(links)].map((u) => ({ u, t: rotulo(u) })).filter((x) => x.t !== 'Ver la grabación') };
  }
  V.clases = {
    async html() {
      const p = st.perfil, esLab = fmt(p) !== '1:1';
      const [res0, tareas] = await Promise.all([DB.resumenes ? DB.resumenes().catch(() => []) : [], DB.tareas().catch(() => [])]);
      // Uno por clase: si el mismo día hay el resumen automático (Wispr) y el mail de Flor, queda el de Flor.
      const porDia = {}; res0.forEach((r) => { const k = r.fecha + (/lab/i.test(r.asunto || '') ? ':lab' : ''); const y = porDia[k]; if (!y || (/^wispr:/.test(y.origen || '') && !/^wispr:/.test(r.origen || ''))) porDia[k] = r; });
      const res = Object.values(porDia).sort((a, b) => (a.fecha < b.fecha ? 1 : -1));
      const l = labAlDia() || lab();
      const prox = esLab
        ? { t: l.fecha ? esc(l.fecha) : 'Lab de los sábados', d: l.fecha ? esc(l.horario || '') + (l.tema ? ' · ' + esc(l.tema) : '') : '15:30 a 16:30 de Argentina', link: url(l.link) || 'https://meet.google.com/gow-vnpg-xhx' }
        : { t: 'Tu clase 1:1 con Flor', d: p.horario_clase ? esc(p.horario_clase) : 'En tu horario fijo con Flor.', link: url(p.link_clase) || '' };
      const pend = tareas.filter((t) => !t.hecha);
      const btns = (ls) => ls.length ? `<div class="row" style="gap:8px;flex-wrap:wrap">${ls.map((x, i) => `<a class="btn ${i ? 'ghost ' : ''}sm" href="${esc(x.u)}" target="_blank" rel="noopener">${esc(x.t)}</a>`).join('')}</div>` : '';
      const tit = (r) => esc(r.asunto && !/^resumen de tu clase$/i.test(r.asunto.trim()) ? r.asunto.replace(/^(Re:\s*)?Resumen de tu (clase|lab)\s*[·:\-–]?\s*/i, '') : (esLab ? 'Lab' : 'Clase'));
      return `<div class="head"><div><span class="eyebrow">${esLab ? 'Tus labs' : 'Tus clases en vivo'}</span><h1>Tus clases</h1></div></div>
<p class="muted intro">Cada ${esLab ? 'lab' : 'clase'} queda guardad${esLab ? 'o' : 'a'} acá: lo que trabajamos, el material y lo que te quedó para hacer.</p>
<section class="card feature"><span class="eyebrow">${esLab ? 'Tu próximo lab' : 'Tu próxima clase'}</span><h2>${prox.t}</h2><p class="muted">${prox.d}</p>${prox.link ? `<div class="row"><a class="btn" href="${esc(prox.link)}" target="_blank" rel="noopener">${esLab ? 'Entrar al lab' : 'Entrar a tu clase'}</a></div>` : ''}</section>
${res.length ? res.map((r, i) => { const x = verResumen(r); return `<section class="card ${i ? '' : 'ultima'}">
  <details ${i ? '' : 'open'}><summary><div class="row between" style="width:100%"><div><span class="eyebrow">${i ? '' : (esLab ? 'Último lab · ' : 'Última clase · ')}${esc(fecha(r.fecha, { weekday: 'long', day: 'numeric', month: 'long' }))}</span><h3>${tit(r)}</h3></div></div></summary>
  ${btns(x.links)}
  <div class="feedback">${x.cuerpo}</div>
  ${!i && pend.length ? `<div class="reply"><span class="eyebrow">Lo que te quedó para hacer</span><ul>${pend.map((t) => `<li>${tareaLinea(t.texto)}${t.donde ? ' <span class="muted small">· ' + linkear(t.donde) + '</span>' : ''}</li>`).join('')}</ul><a class="small" href="#semana">Tildarlas en Mi semana ›</a></div>` : ''}
  </details></section>`; }).join('')
  : `<section class="card empty-state"><h3>Todavía no hay ${esLab ? 'labs' : 'clases'} guardad${esLab ? 'os' : 'as'}</h3><p class="muted small">Después de cada ${esLab ? 'lab' : 'clase'} con Flor, acá aparece el resumen con el material y tus tareas.</p></section>`}`;
    }
  };

  // ---------- Mi lab (alumnas del formato LAB, Flor 14/11): el próximo lab listo, su material, lo que les queda y el registro de cada lab ----------
  const btnsLinks = (ls) => ls.length ? `<div class="row" style="gap:8px;flex-wrap:wrap">${ls.map((x, i) => `<a class="btn ${i ? 'ghost ' : ''}sm" href="${esc(x.u)}" target="_blank" rel="noopener">${esc(x.t)}</a>`).join('')}</div>` : '';
  V.lab = {
    async html() {
      const l = labAlDia() || lab();
      const [res0, tareas] = await Promise.all([DB.resumenes().catch(() => []), DB.tareas().catch(() => [])]);
      const labs = res0.filter((r) => /lab/i.test(r.asunto || '') || /lab/i.test(r.origen || ''));
      const pend = tareas.filter((t) => !t.hecha && /lab/i.test(t.donde || ''));
      const mat = [url(l.lab_sheet) && { t: 'Tu Lab Sheet (haz tu copia)', u: l.lab_sheet }].concat((l.para_alumnas || []).map((x) => url(x.u) && x)).filter(Boolean);
      return `<div class="head"><div><span class="eyebrow">Working Lab · los sábados</span><h1>Mi lab</h1></div></div>
<p class="muted intro">Todo lo de tus labs en un lugar: el próximo, qué traer, el material y lo que trabajamos en cada uno.</p>
<section class="card feature"><span class="eyebrow">Tu próximo lab${l.fecha ? ' · ' + esc(l.fecha) : ''}</span><h2>${esc(l.tema || 'Working Lab')}</h2>
  <p class="muted">${esc(l.horario || HORARIO_LAB)}</p>
  ${l.objetivo ? `<p><b>Al terminar vas a poder:</b> ${linkear(l.objetivo)}</p>` : ''}
  <div class="row"><a class="btn" href="${esc(url(l.link) || MEET_LAB)}" target="_blank" rel="noopener">Entrar al lab</a></div>
  ${l.preparar ? `<div class="reply"><span class="eyebrow">Para traer al lab</span>${md(l.preparar)}</div>` : ''}
  ${btnsLinks(mat)}
</section>
${pend.length ? `<section class="card"><h3>Lo que te quedó de tus labs</h3><ul>${pend.map((t) => `<li>${tareaLinea(t.texto)}${t.donde ? ' <span class="muted small">· ' + linkear(t.donde) + '</span>' : ''}</li>`).join('')}</ul><a class="small" href="#semana">Tildarlas en Mi semana ›</a></section>` : ''}
<h3 style="margin:22px 0 8px">Tus labs</h3>
${labs.length ? labs.map((r, i) => { const x = verResumen(r); return `<section class="card ${i ? '' : 'ultima'}"><details class="lb" ${i ? '' : 'open'}><summary><div><span class="eyebrow">${i ? '' : 'Último lab · '}${esc(fecha(r.fecha, { weekday: 'long', day: 'numeric', month: 'long' }))}</span><h3>${esc(String(r.asunto || 'Lab').replace(/^(Re:\s*)?Resumen del? (tu )?lab\s*[·:\-–]?\s*/i, '') || 'Lab')}</h3></div></summary>${btnsLinks(x.links)}<div class="feedback">${x.cuerpo}</div></details></section>`; }).join('')
  : `<section class="card empty-state"><h3>Todavía no hay labs guardados</h3><p class="muted small">Después de cada lab, acá aparece lo que trabajamos, el material y lo que te queda para hacer.</p></section>`}`;
    }
  };

  // ---------- Labs (panel de Flor, 14/11): el lab de la semana listo para dar, tu feedback para el próximo y el registro de cada lab ----------
  // Se guarda en hoy_flor (solo la ve Flor, tipo 'otro'): clave 'lab:guion' (texto = guion, texto2 = feedback de Flor, link = guion en Docs, link2 = deck)
  // y 'lab:registro' (texto = qué se hizo, invitadas = las que vinieron). Lo llenan las tareas "🧪 Lab del sábado" y "🧪 Registro del lab".
  V.labs = {
    async html() {
      const l = labAlDia() || lab(), rows = await DB.labsFlor().catch(() => []);
      const G = {}; rows.forEach((r) => { (G[r.fecha] = G[r.fecha] || {})[r.clave === 'lab:registro' ? 'reg' : 'g'] = r; });
      const iso = l.iso || proximoSabado().iso, cur = G[iso] || {}, g = cur.g || {}, reg = cur.reg || {};
      st._labIso = iso;
      const links = [url(l.link) && { t: 'Entrar al Meet', u: l.link }, url(g.link) && { t: 'Guion en Google Docs', u: g.link }, url(g.link2 || l.deck) && { t: 'Presentación (Canva)', u: g.link2 || l.deck }, url(l.lab_sheet) && { t: 'Lab Sheet de las alumnas', u: l.lab_sheet }, url(l.material) && { t: 'Carpeta del lab', u: l.material }].filter(Boolean);
      const pasados = Object.keys(G).filter((f) => f < iso).sort().reverse();
      return `<div class="head"><div><span class="eyebrow">Working Labs · sábados 15:30</span><h1>Labs</h1></div></div>
<section class="card feature"><span class="eyebrow">${l.iso === diaISO(new Date()) ? 'Hoy · ' : 'Próximo lab · '}${esc(l.fecha || iso)}</span><h2>${esc(l.tema || 'Todavía sin tema')}</h2>
  <p class="muted">${esc(l.horario || HORARIO_LAB)}</p>
  ${l.objetivo ? `<p><b>Objetivo:</b> ${linkear(l.objetivo)}</p>` : ''}${l.porque ? `<p class="muted small"><b>Por qué este tema:</b> ${linkear(l.porque)}</p>` : ''}
  ${btnsLinks(links)}
</section>
${url(l.lab_sheet) ? `<section class="card"><p class="note enclase" style="margin:0">En el lab, pegá en el chat este link (a cada una le pide hacer su copia):<br><b style="word-break:break-all" id="labsheetlink">${esc(l.lab_sheet)}</b><br><button type="button" class="btn sm" id="labsheetcopy" style="margin-top:8px">Copiar link</button></p><p class="muted small" style="margin:8px 0 0">¡Que te vaya genial! 💙</p></section>` : ''}
<section class="card"><details class="lb" open><summary><h3>Guion para dar el lab</h3></summary>
  ${g.texto ? `<div class="feedback">${md(g.texto)}</div>` : `<p class="muted">Todavía no está el guion. La tarea "🧪 Lab del sábado" lo arma los jueves y lo deja acá.</p>`}
</details></section>
<section class="card"><h3>Tu feedback para el próximo lab</h3><p class="muted small">Lo que querés que cambie. La tarea del jueves lo lee antes de armar el próximo lab, así cada lab sale mejor.</p>
  <div class="field"><textarea id="labfb" rows="4" placeholder="Ej.: más práctica entre ellas, menos teoría; todo lo que digo, en inglés…">${esc(g.texto2 || '')}</textarea></div>
  <div class="row"><button class="btn sm" id="labfbok" type="button">Guardar feedback</button></div></section>
<section class="card"><h3>Registro de este lab</h3><p class="muted small">Qué se hizo y quiénes vinieron. Se completa solo después del lab (con la grabación); lo podés corregir acá.</p>
  <div class="field"><textarea id="labreg" rows="5" placeholder="Qué trabajamos, qué salió bien, qué ajustar.">${esc(reg.texto || '')}</textarea></div>
  ${(reg.invitadas || []).length ? `<p class="muted small"><b>Vinieron:</b> ${esc((reg.invitadas || []).join(', '))}</p>` : ''}
  <div class="row"><button class="btn sm" id="labregok" type="button">Guardar registro</button></div></section>
<h3 style="margin:22px 0 8px">Labs anteriores</h3>
${pasados.length ? pasados.map((f) => { const x = G[f], gg = x.g || {}, rr = x.reg || {}; return `<section class="card"><details class="lb"><summary><div><span class="eyebrow">${esc(fecha(f, { weekday: 'long', day: 'numeric', month: 'long' }))}</span><h3>${esc(gg.titulo || rr.titulo || 'Lab')}</h3></div></summary>
  ${btnsLinks([url(gg.link) && { t: 'Guion', u: gg.link }, url(gg.link2) && { t: 'Presentación', u: gg.link2 }].filter(Boolean))}
  ${rr.texto ? `<span class="eyebrow">Qué se hizo</span><div class="feedback">${md(rr.texto)}</div>` : '<p class="muted small">Sin registro.</p>'}
  ${(rr.invitadas || []).length ? `<p class="muted small"><b>Vinieron:</b> ${esc(rr.invitadas.join(', '))}</p>` : ''}
  ${gg.texto2 ? `<span class="eyebrow">Tu feedback</span><p>${linkear(gg.texto2)}</p>` : ''}
  ${gg.texto ? `<details><summary class="small">Ver el guion</summary><div class="feedback">${md(gg.texto)}</div></details>` : ''}
</details></section>`; }).join('') : '<p class="muted small">Todavía no hay labs anteriores registrados.</p>'}`;
    },
    mount() {
      const iso = st._labIso, l = labAlDia() || lab();
      if ($('#labsheetcopy')) $('#labsheetcopy').onclick = async () => { try { await navigator.clipboard.writeText($('#labsheetlink').textContent); toast('Link copiado. Pegalo en el chat del Meet.'); } catch (e) { toast('No se pudo copiar: seleccioná el link y copialo.', true); } };
      $('#labfbok').onclick = () => intentar(() => DB.guardarLabFlor(iso, 'lab:guion', { texto2: $('#labfb').value.trim(), titulo: l.tema || 'Lab' }), 'Guardado. El próximo lab lo va a tener en cuenta.');
      $('#labregok').onclick = () => intentar(() => DB.guardarLabFlor(iso, 'lab:registro', { texto: $('#labreg').value.trim(), titulo: l.tema || 'Lab' }), 'Registro guardado.');
    }
  };

  // ---------- My Day (alumnas · pedido de Gisela 17/11, Flor 19/11: «fundamental») ----------
  // Planner diario TODO en inglés: ritual corto de la mañana, el momento en inglés del día, 3 prioridades
  // (Work · English · Me), lo de AT WORK de hoy y el cierre del día. Se baja en PDF o se manda por mail.
  // Se guarda en mi_dia (migración 20), una fila por día, privada de cada alumna.
  const MD_DIAS = ['dom', 'lun', 'mar', 'mi[eé]', 'jue', 'vie', 's[aá]b'];
  const mdVacio = () => ({ energia: 0, quien: '', gracias: ['', '', ''], momento: '', frase: '', prioridades: [{ t: '', h: false }, { t: '', h: false }, { t: '', h: false }], identidad: '', dicha: false, hecho: false, minima: false, win: '', ingles: '', manana: '', compromisos: '', journal: '', jReal: '', jNuevo: '' });
  const mdNorm = (d) => { const x = Object.assign(mdVacio(), d || {}); x.gracias = [0, 1, 2].map((i) => (x.gracias || [])[i] || ''); x.prioridades = [0, 1, 2].map((i) => Object.assign({ t: '', h: false }, (x.prioridades || [])[i])); return x; };
  const MD_ID = "I'm a professional who speaks up in English, even when it isn't perfect.";
  const MD_EJES = [['Priority 1', 'For your work: the one thing that matters most today'], ['Priority 2', 'For your energy: sleep, movement, a real lunch…'], ['Priority 3', 'For you: something personal that makes you feel good']];
  // Primer de la mañana (Flor, 09/12): el priming de Tony Robbins, guiado.
  const MD_PRIMER = 'https://www.youtube.com/watch?v=faTGTgid8Uc';
  // Journaling (Flor, 09/12): el método de «Catch it, check it, change it» de la terapia cognitiva (el registro de pensamientos),
  // con las preguntas de The Work de Byron Katie y la autocompasión de Kristin Neff. Cada día, además, una pregunta para inspirarse
  // (Five Minute Journal, mentalidad de crecimiento de Carol Dweck, The Artist's Way…), pensada para mujeres profesionales.
  const MD_JOURNAL = [
    'What is the story I keep telling myself about my English at work?',
    'What would I do today if I trusted myself a little more?',
    'Which situation this week am I dreading? What exactly am I afraid people will think?',
    'Where am I holding back my ideas, and what is it costing me?',
    'What would I tell a friend who felt exactly like I feel today?',
    'What am I proud of that nobody noticed this week?',
    'Which "I can\'t" can I change into "I can\'t yet"?',
    'Who do I compare myself to at work? What do I bring that she doesn\'t?',
    'What would "good enough" look like today, instead of perfect?',
    'What did I learn from the last time something went wrong in English?',
    'How do I want to feel when I close my laptop today? What will help me get there?',
    'What belief about myself would I like to leave behind this year?',
    'When did I last feel confident speaking up? What was different that day?',
    'What is one boundary I need to set at work, and how would I say it?'];
  const mdJournalHoy = (iso) => MD_JOURNAL[Math.floor(new Date(iso + 'T12:00:00').getTime() / 864e5) % MD_JOURNAL.length];
  const mdPaso = (d, k) => ({
    checkin: !!d.energia && !!d.quien.trim(),
    gracias: d.gracias.some((g) => g.trim()),
    prioridades: d.prioridades.every((p) => p.t.trim()),
    compromisos: !!d.compromisos.trim(),
    journal: !!(d.journal.trim() || d.jNuevo.trim()),
  })[k];
  const MD_PASOS = ['checkin', 'gracias', 'prioridades', 'compromisos'];
  const mdCompleto = (d) => MD_PASOS.every((k) => mdPaso(d, k));
  const mdMinimo = (d) => !!d.energia && !!d.prioridades[0].t.trim();
  // ¿Tiene clase hoy? Lee su horario («mar 19:00», «jue 18:30 o sáb», «Lab B sáb 15:30»).
  function mdClaseHoy(p) {
    const h = String((p && p.horario_clase) || '').toLowerCase(); if (!h) return null;
    const re = new RegExp('(^|[^a-zé])' + MD_DIAS[new Date().getDay()] + '[a-zé]*\\.?\\s*(\\d{1,2}[:.]\\d{2})?', 'i');
    const m = h.match(re); if (!m) return null;
    return { hora: m[2] ? m[2].replace('.', ':') : '', link: url(p.link_clase) };
  }
  const mdFecha = (iso, o = { weekday: 'long', day: 'numeric', month: 'long' }) => new Date(iso + 'T12:00:00').toLocaleDateString('en-US', o);
  // Texto plano del día, para mandárselo por mail a ella misma.
  function mdTexto(f, d, nom) {
    const L = [`MY DAY · ${mdFecha(f)}${nom ? ' · ' + nom : ''}`, ''];
    if (d.energia || d.quien) L.push(`Energy: ${d.energia || '-'}/10${d.quien ? ' · Today I want to be: ' + d.quien : ''}`);
    const g = d.gracias.filter((x) => x.trim()); if (g.length) L.push('', "I'm grateful for:", ...g.map((x) => '- ' + x));
    if (d.momento) L.push('', 'My English moment today: ' + d.momento);
    if (d.frase) L.push('The phrase I\'ll use: "' + d.frase + '"');
    const pr = d.prioridades.map((p, i) => [p, MD_EJES[i][0]]).filter(([p]) => p.t.trim());
    if (pr.length) L.push('', 'My 3 priorities:', ...pr.map(([p, e]) => `[${p.h ? 'x' : ' '}] ${e}: ${p.t}`));
    if (d.compromisos) L.push('', 'My English commitments this week: ' + d.compromisos);
    if (d.journal) L.push('', 'The thought I caught: ' + d.journal);
    if (d.jReal) L.push('Checking it: ' + d.jReal);
    if (d.jNuevo) L.push('My new thought: ' + d.jNuevo);
    if (d.dicha) L.push('', d.identidad || MD_ID);
    if (d.win || d.ingles || d.manana) L.push('', 'END OF DAY');
    if (d.win) L.push("Today's win: " + d.win);
    if (d.ingles) L.push('English that worked: ' + d.ingles);
    if (d.manana) L.push('Tomorrow I will: ' + d.manana);
    L.push('', '— AT WORK · My Day · https://app.breakingbarriers.site/#myday');
    return L.join('\n');
  }
  function mdRacha(dias, hoyI) {
    const h = new Set(dias.filter((x) => x.d.hecho).map((x) => x.fecha));
    const t = new Date(hoyI + 'T12:00:00'); if (!h.has(hoyI)) t.setDate(t.getDate() - 1);
    let n = 0; while (h.has(diaISO(t))) { n++; t.setDate(t.getDate() - 1); }
    return n;
  }
  // My log: los días anteriores y, por semana, lo que logró (para usar en su Weekly report).
  function mdLogHTML(dias, hoyI) {
    const T = dias.filter((x) => x.d.hecho || x.d.energia || x.d.win.trim() || x.d.journal.trim() || x.d.gracias.some((g) => g.trim()) || x.d.prioridades.some((p) => p.t.trim())).slice().sort((a, b) => (a.fecha < b.fecha ? 1 : -1));
    // Daily tracker (Flor, 09/12): las últimas 5 semanas de un vistazo, y los totales de todo lo que viene haciendo.
    const porF = {}; T.forEach((x) => (porF[x.fecha] = x.d));
    const ini = new Date(DB.lunes(new Date(hoyI + 'T12:00:00')) + 'T12:00:00'); ini.setDate(ini.getDate() - 28);
    const celdas = []; for (let i = 0; i < 35; i++) { const f = new Date(ini); f.setDate(ini.getDate() + i); const fi = diaISO(f), d = porF[fi]; celdas.push(`<div class="${fi > hoyI ? 'fut' : d && d.hecho ? (d.minima ? 'med' : 'on') : d ? 'algo' : ''}${fi === hoyI ? ' now' : ''}" title="${esc(mdFecha(fi, { weekday: 'short', day: 'numeric', month: 'short' }))}${d && d.energia ? ' · energy ' + d.energia + '/10' : ''}">${f.getDate()}</div>`); }
    const todasP = T.flatMap((x) => x.d.prioridades.filter((p) => p.t.trim())), enes = T.filter((x) => x.d.energia).map((x) => x.d.energia);
    const tot = [[T.filter((x) => x.d.hecho).length, 'days done'], [mdRacha(dias, hoyI), 'in a row'], [todasP.filter((p) => p.h).length + ' / ' + todasP.length, 'priorities done'], [T.filter((x) => x.d.win.trim()).length, 'days with a win'], [enes.length ? (enes.reduce((a, b) => a + b, 0) / enes.length).toFixed(1) : '–', 'average energy']];
    const tracker = `<div class="md-tot">${tot.map(([n, l]) => `<div><b>${n}</b><span>${l}</span></div>`).join('')}</div>
  <div class="md-cal">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((x) => `<span>${x}</span>`).join('')}${celdas.join('')}</div>
  <p class="muted small md-leg"><i class="on"></i> routine done <i class="med"></i> quick version <i class="algo"></i> started</p>`;
    if (!T.length) return `<section class="card registro md-noprint" id="mdlog"><h2>📖 My progress</h2>${tracker}<p class="muted small">Every day you fill in My Day is saved here, with its date, so you can see your progress over time.</p></section>`;
    const lunDe = (f) => DB.lunes(new Date(f + 'T12:00:00'));
    const S = {}; T.forEach((x) => { (S[lunDe(x.fecha)] = S[lunDe(x.fecha)] || []).push(x); });
    const sems = Object.keys(S).sort().reverse().slice(0, 52);
    const dia = (x) => { const d = x.d, pr = d.prioridades.map((p, i) => [p, MD_EJES[i][0]]).filter(([p]) => p.t.trim());
      return `<details class="reg-dia"><summary><b>${esc(mdFecha(x.fecha, { weekday: 'long', day: 'numeric', month: 'short' }))}</b> ${d.hecho ? (d.minima ? '· ½ quick version' : '· ✓') : '· not finished'}${d.energia ? ' · ⚡' + d.energia : ''}${d.win.trim() ? ' · 🏆 ' + esc(d.win.trim().slice(0, 60)) + (d.win.trim().length > 60 ? '…' : '') : ''}</summary>
  ${d.energia || d.quien ? `<p class="small"><b>Energy:</b> ${d.energia || '–'}/10${d.quien ? ' · <b>Who I wanted to be:</b> ' + esc(d.quien) : ''}</p>` : ''}
  ${d.gracias.some((g) => g.trim()) ? `<p class="small"><b>Grateful for:</b> ${d.gracias.filter((g) => g.trim()).map(esc).join(' · ')}</p>` : ''}
  ${d.momento ? `<p class="small"><b>English moment:</b> ${esc(d.momento)}${d.frase ? ` · <i>"${esc(d.frase)}"</i>` : ''}</p>` : ''}
  ${pr.length ? `<ul class="small reg-acc">${pr.map(([p, e]) => `<li>${p.h ? '✅' : '⬜'} <b>${e}:</b> ${esc(p.t)}</li>`).join('')}</ul>` : ''}
  ${d.journal ? `<p class="small"><b>The thought I caught:</b> ${esc(d.journal)}</p>` : ''}
  ${d.jReal ? `<p class="small"><b>Checking it:</b> ${esc(d.jReal)}</p>` : ''}
  ${d.jNuevo ? `<p class="small"><b>✨ My new thought:</b> ${esc(d.jNuevo)}</p>` : ''}
  ${d.compromisos.trim() ? `<p class="small"><b>English commitments:</b> ${esc(d.compromisos)}</p>` : ''}
  ${d.win.trim() ? `<p class="small"><b>🏆 Win:</b> ${esc(d.win)}</p>` : ''}
  ${d.ingles.trim() ? `<p class="small"><b>English that worked:</b> ${esc(d.ingles)}</p>` : ''}
  ${d.manana.trim() ? `<p class="small"><b>Tomorrow I will:</b> ${esc(d.manana)}</p>` : ''}
</details>`; };
    const sem = (l, i) => { const L = S[l], hechos = L.filter((x) => x.d.hecho).length;
      const pr = L.flatMap((x) => x.d.prioridades.filter((p) => p.t.trim())), ok = pr.filter((p) => p.h);
      const wins = L.filter((x) => x.d.win.trim()), eng = L.filter((x) => x.d.ingles.trim());
      const txtW = wins.map((x) => '- ' + x.d.win.trim()).concat(eng.map((x) => '- English that worked: ' + x.d.ingles.trim())).join('\n');
      return `<details class="reg-sem"${i === 0 ? ' open' : ''}><summary><b>${l === lunDe(hoyI) ? 'This week' : 'Week of ' + esc(mdFecha(l, { month: 'short', day: 'numeric' }))}</b> <span class="muted small">· ${hechos} ${hechos === 1 ? 'day' : 'days'} · ${ok.length} of ${pr.length} priorities done</span></summary>
  ${wins.length || eng.length ? `<p class="hab-sec">🏆 Wins of the week</p><ul class="small reg-acc">${wins.map((x) => `<li>🏆 <b>${esc(mdFecha(x.fecha, { weekday: 'short' }))}:</b> ${esc(x.d.win)}</li>`).join('')}${eng.map((x) => `<li>🗣️ <b>${esc(mdFecha(x.fecha, { weekday: 'short' }))}:</b> ${esc(x.d.ingles)}</li>`).join('')}</ul>
  <div class="row" style="gap:8px;flex-wrap:wrap"><button type="button" class="btn ghost sm" data-mdcopy="${esc(txtW)}">Copy my wins</button><a class="btn ghost sm" href="#weekly">Open my Weekly report</a></div>` : '<p class="muted small">No wins written yet this week.</p>'}
  <p class="hab-sec">Day by day</p>${L.map(dia).join('')}
</details>`; };
    return `<section class="card registro md-noprint" id="mdlog"><div class="row between"><h2>📖 My progress</h2><span class="muted small">${((n) => n + (n === 1 ? ' day' : ' days'))(T.filter((x) => x.d.hecho).length)}</span></div>
  ${tracker}
  <p class="muted small">Every day you filled in, with its date. Open a week or a day to see everything you wrote. Use it for your Weekly report.</p>
  ${sems.map(sem).join('')}
</section>`;
  }

  V.myday = {
    async html() {
      const p = st.perfil || {}, hoy = new Date(), hoyI = diaISO(hoy);
      const desde = new Date(hoy); desde.setDate(desde.getDate() - 366);
      const [rows, tareas] = await Promise.all([DB.miDia ? DB.miDia(diaISO(desde)).catch((e) => { console.error(e); return null; }) : null, DB.tareas().catch(() => [])]);
      if (rows === null) throw new Error('My Day is not ready yet. Try again in a few minutes.');
      const dias = rows.map((r) => ({ fecha: r.fecha, d: mdNorm(r.datos) }));
      let hoyD = dias.find((x) => x.fecha === hoyI);
      if (!hoyD) { hoyD = { fecha: hoyI, d: mdVacio() }; dias.push(hoyD); }
      const d = hoyD.d; st._md = { f: hoyI, d };
      if (!d.compromisos.trim()) { const lun = DB.lunes(new Date(hoyI + 'T12:00:00')); const ant = dias.filter((x) => x.fecha < hoyI && x.fecha >= lun && x.d.compromisos.trim()).sort((a, b) => (a.fecha < b.fecha ? 1 : -1))[0]; if (ant) d.compromisos = ant.d.compromisos; }
      const racha = mdRacha(dias, hoyI), nDias = dias.filter((x) => x.d.hecho).length;
      const nom = apodoDe(p), h = hoy.getHours(), hola = h < 12 ? 'Good morning' : h < 19 ? 'Good afternoon' : 'Good evening';
      const clase = mdClaseHoy(p), pend = (tareas || []).filter((t) => !t.hecha);
      const on = (k) => (mdPaso(d, k) ? ' on' : '');
      const ta = (id, v, ph, rows = 1, lab = '') => `<textarea class="rit-auto" ${id} rows="${rows}" placeholder="${esc(ph)}" aria-label="${esc(lab || ph)}">${esc(v)}</textarea>`;
      const cuenta = nDias ? `${nDias} ${nDias === 1 ? 'day' : 'days'}${racha > 1 ? ` · 🔥 ${racha} in a row` : ''}` : '';
      const energia = `<div class="md-en" role="group" aria-label="Energy from 1 to 10">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => `<button type="button" data-en="${n}" aria-pressed="${d.energia === n}" class="${d.energia === n ? 'on' : ''}">${n}</button>`).join('')}</div>`;
      const prio = d.prioridades.map((x, i) => `<div class="rit-acc${x.h ? ' on' : ''}"><label class="rit-eje"><input type="checkbox" data-mdph="${i}"${x.h ? ' checked' : ''}> ${MD_EJES[i][0]}</label>${ta(`data-mdp="${i}"`, x.t, MD_EJES[i][1], 1, 'Priority: ' + MD_EJES[i][0])}</div>`).join('');
      const ritual = d.hecho
        ? `<section class="card ritual hecho" id="mdrit"><div class="row between"><h2>☀️ Morning done${d.minima ? ' · quick version' : ''}</h2><span class="muted small">${cuenta}</span></div>
  ${d.quien ? `<p class="rit-yo">Today I want to be: ${esc(d.quien)}</p>` : ''}
  ${d.compromisos ? `<p class="small"><b>My English commitments this week:</b> ${esc(d.compromisos)}</p>` : ''}
  <p class="hab-sec">My 3 priorities</p><div class="rit-accs">${d.prioridades.map((x, i) => (x.t.trim() ? `<button type="button" class="hab${x.h ? ' on' : ''}" data-mdp2="${i}" aria-pressed="${!!x.h}"><span class="hab-box" aria-hidden="true">✓</span><span class="hab-t"><b>${MD_EJES[i][0]}:</b> ${esc(x.t)}</span></button>` : '')).join('')}</div>
  <button type="button" class="linkbtn small md-noprint" id="md-edit">Edit this morning</button>
</section>`
        : `<section class="card ritual" id="mdrit"><div class="row between"><h2>☀️ Your daily routine</h2><span class="muted small">${cuenta || '10 minutes'}</span></div>
  <p class="note small">A good routine builds good habits, and good habits bring good results. Your mindset is what helps you take action, so start your day with it.</p>
  <div class="rit-p${on('checkin')}" data-paso="checkin"><h3>1 · Check in</h3><p class="muted small">How is your energy today, from 1 to 10? And who do you want to be today?</p>${energia}${ta('id="md-quien"', d.quien, 'Today I want to be calm and clear…', 1, 'Who do you want to be today?')}
    <p class="small md-noprint" style="margin-top:8px">⚡ <b>Start with energy:</b> try Tony Robbins' priming, 10 minutes of breathing, gratitude and visualization. <a href="${MD_PRIMER}" target="_blank" rel="noopener">Do the priming</a></p></div>
  <div class="rit-p${on('gracias')}" data-paso="gracias"><h3>2 · Gratitude</h3><p class="muted small">Up to three things you're grateful for today. Small is fine.</p>${d.gracias.map((g, i) => ta(`data-mdg="${i}"`, g, "I'm grateful for…", 1, 'Gratitude ' + (i + 1))).join('')}</div>
  <div class="rit-p${on('prioridades')}" data-paso="prioridades"><h3>3 · My 3 priorities</h3><p class="muted small">One for your work, one for your energy and one for you. Tick them during the day.</p>${prio}</div>
  <div class="rit-p${on('compromisos')}" data-paso="compromisos"><h3>4 · My English commitments this week</h3><p class="muted small">What will you do to train your English this week? Write it on Monday and come back to it every day.</p>${ta('id="md-comp"', d.compromisos, 'Two Role Plays before my Thursday meeting, my Weekly report on Monday…', 2, 'My English commitments this week')}</div>
  <div class="rit-p${on('journal')}" data-paso="journal"><h3>5 · Your mindset journal <span class="muted small">(optional · 3 minutes)</span></h3>
    <p class="muted small">Catch the thought that holds you back, check it, and change it. Write in English or Spanish.</p>
    <p class="small"><b>1 · Catch it.</b> What are you thinking about yourself and your work today?</p>
    <p class="small muted" style="margin-top:-4px">💭 Not sure? Today's question: <i>${esc(mdJournalHoy(hoyI))}</i></p>
    ${ta('id="md-jou"', d.journal, 'Today I feel that my English is not good enough to…', 2, 'What are you thinking about yourself today?')}
    <p class="small"><b>2 · Check it.</b> Is it 100% true? What evidence do you have against it? What would you tell a friend who thought this?</p>
    ${ta('id="md-jre"', d.jReal, 'Not really. Last week I explained the delay and my manager understood me…', 2, 'Is it 100% true?')}
    <p class="small"><b>3 · Change it.</b> Rewrite it as a thought that is true and helps you act today.</p>
    ${ta('id="md-jnu"', d.jNuevo, 'My English is good enough to share my ideas, and every meeting makes it better.', 2, 'Your new thought')}</div>
  <div class="row between rit-pie"><span class="muted small" id="md-est"></span><button type="button" class="btn" id="md-ok"${mdCompleto(d) ? '' : ' disabled'}>Ready for my day ✓</button></div>
  <p class="small rit-min">Busy morning? With your energy and your first priority, <button type="button" class="linkbtn small" id="md-min"${mdMinimo(d) ? '' : ' disabled'}>do the 1-minute version (it counts)</button></p>
</section>`;
      const atw = `<section class="card"><h2>📌 Today in AT WORK</h2>
  ${clase ? `<div class="td-i"><b>🎥 Class with Flor today${clase.hora ? ' · ' + esc(clase.hora) + ' (Argentina time)' : ''}</b>${clase.link ? `<div class="row md-noprint"><a class="btn sm" href="${esc(clase.link)}" target="_blank" rel="noopener">Join the class</a></div>` : ''}</div>` : ''}
  ${p.foco_titulo ? `<p class="small"><b>Focus of the week:</b> ${esc(p.foco_titulo)}</p>` : ''}
  ${pend.length ? `<p class="hab-sec">Your tasks from Flor</p><ul class="small reg-acc">${pend.slice(0, 4).map((t) => `<li>⬜ ${tareaLinea(t.texto)}</li>`).join('')}</ul>${pend.length > 4 ? `<p class="muted small">+${pend.length - 4} more in Mi semana.</p>` : ''}<div class="row md-noprint"><a class="btn ghost sm" href="#semana">Open Mi semana</a></div>` : '<p class="muted small">No pending tasks from your last class. 🎉</p>'}
</section>`;
      const cierre = `<section class="card ritual" id="mdfin"><h2>🌙 End of day</h2><p class="muted small">Two minutes before you close the laptop. It goes to your log and helps you write your Weekly report.</p>
  <div class="rit-p${d.win.trim() ? ' on' : ''}" data-paso2="win"><h3>Today's wins</h3><p class="muted small">Take two minutes: what went well today, even something small?</p>${ta('id="md-win"', d.win, 'Today I… (even a small one)', 1, "Today's win")}</div>
  <div class="rit-p${d.ingles.trim() ? ' on' : ''}" data-paso2="ingles"><h3>English that worked</h3><p class="muted small">A phrase you used, or one you want to use next time.</p>${ta('id="md-ing"', d.ingles, '"Let me check and get back to you by Friday."', 1, 'English that worked')}</div>
  <div class="rit-p${d.manana.trim() ? ' on' : ''}" data-paso2="manana"><h3>Tomorrow I will…</h3>${ta('id="md-man"', d.manana, 'Send the summary email before 11.', 1, 'Tomorrow I will')}</div>
  <span class="muted small" id="md-est2"></span>
</section>`;
      return `<div class="head"><div><span class="eyebrow">${esc(mdFecha(hoyI))}</span><h1>${hola}${nom ? ', ' + esc(nom) : ''}</h1></div>
  <div class="row md-noprint" style="gap:8px;flex-wrap:wrap"><button type="button" class="btn ghost sm" id="md-pdf">Download PDF</button><button type="button" class="btn ghost sm" id="md-mail">Email it</button></div></div>
<p class="muted intro md-noprint">Your daily planner, in English. Start here in the morning, tick your priorities during the day, and close the day with your win.</p>
<div class="md-print-head"><b>AT WORK · My Day</b><span>${esc(nom)} · ${esc(mdFecha(hoyI))}</span></div>
${ritual}${atw}${cierre}${mdLogHTML(dias, hoyI)}`;
    },
    mount() {
      const M = st._md; if (!M) return;
      const d = M.d; let t;
      const est = (x) => $$('#md-est, #md-est2').forEach((e) => (e.textContent = x));
      const guardar = (ya) => {
        clearTimeout(t);
        const go = async () => { try { await DB.guardarMiDia(M.f, d); est('Saved'); } catch (e) { console.error(e); toast("My Day didn't save. Try again.", true); } };
        if (ya) return go(); est('Saving…'); t = setTimeout(go, 700);
      };
      const repintar = () => {
        $$('#mdrit .rit-p').forEach((x) => x.classList.toggle('on', !!mdPaso(d, x.dataset.paso)));
        $$('#mdfin .rit-p').forEach((x) => x.classList.toggle('on', !!String(d[x.dataset.paso2] || '').trim()));
        if ($('#md-ok')) $('#md-ok').disabled = !mdCompleto(d);
        if ($('#md-min')) $('#md-min').disabled = !mdMinimo(d);
      };
      const cambio = (fn) => { fn(d); repintar(); guardar(); };
      const on = (sel, ev, fn) => $$(sel).forEach((el) => el.addEventListener(ev, () => fn(el)));
      const alto = (el) => { el.style.height = 'auto'; el.style.height = el.scrollHeight + 2 + 'px'; };
      $$('.view .rit-auto').forEach((el) => { alto(el); el.addEventListener('input', () => alto(el)); });
      requestAnimationFrame(() => $$('.view .rit-auto').forEach(alto));
      on('[data-en]', 'click', (el) => cambio((x) => { x.energia = +el.dataset.en; $$('[data-en]').forEach((b) => { const s = +b.dataset.en === x.energia; b.classList.toggle('on', s); b.setAttribute('aria-pressed', s); }); }));
      on('#md-quien', 'input', (el) => cambio((x) => { x.quien = el.value; }));
      on('[data-mdg]', 'input', (el) => cambio((x) => { x.gracias[+el.dataset.mdg] = el.value; }));
      on('#md-mom', 'input', (el) => cambio((x) => { x.momento = el.value; }));
      on('#md-frase', 'input', (el) => cambio((x) => { x.frase = el.value; }));
      on('[data-mdp]', 'input', (el) => cambio((x) => { x.prioridades[+el.dataset.mdp].t = el.value; }));
      on('[data-mdph]', 'change', (el) => cambio((x) => { x.prioridades[+el.dataset.mdph].h = el.checked; el.closest('.rit-acc').classList.toggle('on', el.checked); }));
      on('#md-comp', 'input', (el) => cambio((x) => { x.compromisos = el.value; }));
      on('#md-jou', 'input', (el) => cambio((x) => { x.journal = el.value; }));
      on('#md-jre', 'input', (el) => cambio((x) => { x.jReal = el.value; }));
      on('#md-jnu', 'input', (el) => cambio((x) => { x.jNuevo = el.value; }));
      on('#md-id', 'input', (el) => cambio((x) => { x.identidad = el.value; }));
      on('#md-dicha', 'change', (el) => cambio((x) => { x.dicha = el.checked; if (!x.identidad.trim()) x.identidad = ($('#md-id') || {}).value || MD_ID; }));
      on('#md-win', 'input', (el) => cambio((x) => { x.win = el.value; }));
      on('#md-ing', 'input', (el) => cambio((x) => { x.ingles = el.value; }));
      on('#md-man', 'input', (el) => cambio((x) => { x.manana = el.value; }));
      on('[data-mdp2]', 'click', (el) => cambio((x) => { const p = x.prioridades[+el.dataset.mdp2]; p.h = !p.h; el.classList.toggle('on', p.h); el.setAttribute('aria-pressed', p.h); }));
      const terminar = async (min) => { if (min ? !mdMinimo(d) : !mdCompleto(d)) return; if (!d.identidad.trim()) d.identidad = MD_ID; d.hecho = true; d.minima = !!min; d.hecho_en = new Date().toISOString(); await guardar(true); toast(min ? 'Quick version ✓ It counts.' : 'Ready for your day ✓'); ruta(); };
      if ($('#md-ok')) $('#md-ok').onclick = () => terminar(false);
      if ($('#md-min')) $('#md-min').onclick = () => terminar(true);
      if ($('#md-edit')) $('#md-edit').onclick = async () => { d.hecho = false; d.minima = false; await guardar(true); ruta(); };
      $('#md-pdf').onclick = () => { document.body.classList.add('md-imprimir'); window.addEventListener('afterprint', () => document.body.classList.remove('md-imprimir'), { once: true }); setTimeout(() => window.print(), 50); };
      // Abre su propio programa de mail con el día ya escrito; ella elige a quién mandarlo (la app no envía nada).
      $('#md-mail').onclick = () => {
        location.href = 'mailto:?subject=' + encodeURIComponent('My Day · ' + mdFecha(M.f, { weekday: 'long', day: 'numeric', month: 'short' })) + '&body=' + encodeURIComponent(mdTexto(M.f, d, apodoDe(st.perfil)));
      };
      $$('[data-mdcopy]').forEach((b) => (b.onclick = async () => { try { await navigator.clipboard.writeText(b.dataset.mdcopy); toast('Copied. Paste it in your Weekly report (01 · My wins).'); } catch (e) { toast("Couldn't copy. Select the text and copy it.", true); } }));
    }
  };

  V.weekly = {
    async html() {
      const [ws, peds] = await Promise.all([DB.weeklies(), DB.pedidos().catch(() => [])]); const lun = DB.lunes();
      const fb = peds.find((x) => x.estado === 'respondido');
      const actual = ws.find((x) => x.semana === lun);
      // El weekly es SIEMPRE el de la semana en curso (30/11). Antes, si Flor ya había respondido el de esta semana, el formulario
      // saltaba a la semana siguiente y lo que la alumna cargaba quedaba fechado una semana adelante: el lunes siguiente le aparecía
      // «ya hecho». Ahora, si ya está respondido, se muestra cerrado y el próximo se carga el lunes que viene.
      const prox = (() => { const d = new Date(lun + 'T12:00:00'); d.setDate(d.getDate() + 7); return diaISO(d); })();
      const sem = lun; void actual;
      const w = ws.find((x) => x.semana === sem) || { respuestas: {} };
      st._weekly = w; st._wsem = sem;
      const bloqueado = !!w.respuesta_flor;
      const hist = ws.filter((x) => x.semana !== sem && x.enviado_en);
      return `<div class="head"><div><span class="eyebrow">Todos los lunes · semana del ${fecha(sem, { day: 'numeric', month: 'long' })}</span><h1>Weekly report</h1></div>${w.enviado_en ? '<span class="pill ok">Enviado</span>' : bloqueado ? '' : '<a class="btn" href="#wform" onclick="event.preventDefault();document.getElementById(\'wform\').scrollIntoView({behavior:\'smooth\'});setTimeout(()=>{const t=document.querySelector(\'#wform textarea\');t&&t.focus()},400)">+ Cargar mi weekly report</a>'}</div>
<p class="muted intro">Es tu canal con Flor. Planificas tu semana, cuentas qué hiciste y qué quieres entrenar. Flor lo lee siempre y te responde con tu próximo paso.</p>
${w.respuesta_flor ? `<section class="card"><div class="reply"><span class="eyebrow">Respuesta de Flor</span>${respuestaWeekly(w.respuesta_flor)}</div></section>` : ''}
${bloqueado ? `<p class="note small">Flor ya respondió tu weekly de esta semana. El próximo lo cargas el lunes ${fecha(prox, { day: 'numeric', month: 'long' })}.</p>` : ''}
<form class="card" id="wform" novalidate>
  <p class="eyebrow">Weekly report ${st.perfil.formato === '1:1' ? '1:1' : 'LAB'} · Complete every Monday · 5–10 minutes</p>
  <p class="muted small">${esc(P.weeklyIntro)}</p>
  ${wq(st.perfil).map(([id, l, h]) => `<div class="field"><label for="w-${id}">${l}</label><small>${h}</small><textarea id="w-${id}" data-k="${id}" rows="${/training/.test(id) ? 2 : 3}" ${bloqueado ? 'readonly' : ''}>${esc(w.respuestas[id] || '')}</textarea></div>`).join('')}
  <label class="row small"><input type="checkbox" id="w-compartir" ${w.respuestas.compartir_wins === 'no' ? '' : 'checked'} ${bloqueado ? 'disabled' : ''}> Compartir mi win en «Wins de todas» (solo tu nombre y tu win)</label>
  <p class="eyebrow">${P.weeklyLema}</p>
  ${bloqueado ? '' : `<div class="row"><button class="btn" type="submit">${w.enviado_en ? 'Actualizar mi weekly' : 'Enviar a Flor'}</button><button class="btn ghost" type="button" data-ask="Ayúdame con mi weekly report">Ordenarlo con Flor AI</button><span class="muted small" id="wsave">Tu borrador se guarda solo.</span></div>`}
</form>
${fb ? `<section class="card" id="ultimofb">
  <div class="row between"><div><span class="eyebrow">Último feedback de Flor${fb.respondido_en ? ' · ' + fecha(String(fb.respondido_en).slice(0, 10), { day: 'numeric', month: 'long' }) : ''}</span><h3>${esc(fb.titulo || fb.tipo || 'Tu tarea')}</h3></div><a href="#feedback" class="small">Ver todos tus feedbacks ›</a></div>
  <div class="feedback">${devolucion(fb.respuesta, fb.correcciones, 'pedidos:' + fb.id, fb.texto)}</div>
</section>` : ''}
${hist.length ? `<section class="card" id="whist"><h3>Tus weeklies anteriores</h3>${hist.map((x) => `<details class="fbitem"><summary><b>Semana del ${fecha(x.semana, { day: 'numeric', month: 'long' })}</b> ${x.respuesta_flor ? '<span class="pill ok">Flor respondió</span>' : ''}</summary>
  ${wq(st.perfil).map(([id, l]) => (x.respuestas[id] ? `<p class="small"><b>${l}</b><br>${esc(x.respuestas[id])}</p>` : '')).join('')}
  ${x.respuesta_flor ? `<div class="reply"><span class="eyebrow">Flor</span>${respuestaWeekly(x.respuesta_flor)}</div>` : ''}</details>`).join('')}</section>` : ''}`;
    },
    mount(ir) {
      if (ir) setTimeout(() => { const el = ir === 'anteriores' ? ($('#whist') || $('#ultimofb')) : $('#wform'); if (el) el.scrollIntoView({ behavior: 'smooth' }); if (ir === 'cargar') { const t = $('#wform textarea:not([readonly])'); if (t) t.focus({ preventScroll: true }); } }, 120);
      const f = $('#wform'); if (!f || $('textarea[readonly]', f)) return;
      const datos = () => { const r = {}; $$('textarea', f).forEach((t) => { if (t.value.trim()) r[t.dataset.k] = t.value; }); if ($('#w-compartir') && !$('#w-compartir').checked) r.compartir_wins = 'no'; return r; };
      let tm;
      f.addEventListener('change', () => f.dispatchEvent(new Event('input')));
      f.addEventListener('input', () => {
        clearTimeout(tm);
        tm = setTimeout(async () => { try { await DB.guardarWeekly(DB.lunes(), datos(), false); $('#wsave').textContent = 'Borrador guardado.'; } catch (e) { $('#wsave').textContent = 'No se pudo guardar el borrador.'; } }, 900);
      });
      f.onsubmit = async (e) => {
        e.preventDefault(); clearTimeout(tm);
        const d = datos();
        if (!d.wins && !d.foco) return toast('Completa al menos tus wins y tu foco de esta semana.', true);
        await intentar(() => DB.guardarWeekly(DB.lunes(), d, true), 'Listo, tu weekly está enviado. Avisa en la comunidad que ya lo completaste.');
        ruta();
      };
    }
  };

  // ---------- Wins de todas ----------
  V.wins = {
    async html() {
      let ws = [];
      try { ws = await DB.winsComunidad(); } catch (e) { console.error(e); }
      const grupos = porSemana(ws.filter((w) => w.semana), (w) => w.semana);
      const iniciales2 = (n) => esc(String(n || '?').slice(0, 1).toUpperCase());
      return `<div class="head"><div><span class="eyebrow">Celebramos juntas</span><h1>Wins de todas</h1></div>${ws.length ? `<span class="pill ok">${ws.length} wins</span>` : ''}</div>
<p class="muted intro">Cada lunes, cuando una de ustedes manda su weekly, su win aparece acá. Leer lo que lograron las demás también es parte del entrenamiento: a todas nos cuesta lo mismo y todas avanzamos.</p>
${grupos.length ? grupos.map((g) => `<section class="card sem-grupo"><div class="row between"><h3>${esc(nombreSemana(g.s))}</h3><span class="pill">${g.items.length}</span></div>
  <div class="winsgrid">${g.items.map((w) => `<article class="win"><span class="av">${iniciales2(w.nombre)}</span><div><b>${esc(w.nombre || 'Una alumna')}</b><p>${esc(w.wins).replace(/\n/g, '<br>')}</p></div></article>`).join('')}</div></section>`).join('')
  : '<section class="card empty-state"><h3>Todavía no hay wins</h3><p class="muted small">Cuando manden su weekly, acá aparecen los wins de todas.</p><a class="btn" href="#weekly">Completar mi weekly</a></section>'}`;
    }
  };

  // ---------- Mi camino ----------
  // «Cómo usar tu camino» (Flor, 21/11): el video lo pega Flor desde su panel (Mi camino › Editar).
  // Mientras no esté, se ven los pasos escritos.
  function embedVideo(u) {
    u = url(u); if (!u) return '';
    let src = '';
    const d = /drive\.google\.com\/file\/d\/([\w-]+)/.exec(u); if (d) src = 'https://drive.google.com/file/d/' + d[1] + '/preview';
    const y = /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{6,})/.exec(u); if (y) src = 'https://www.youtube-nocookie.com/embed/' + y[1];
    const v = /vimeo\.com\/(\d+)/.exec(u); if (v) src = 'https://player.vimeo.com/video/' + v[1];
    if (!src) return `<div class="row"><a class="btn" href="${esc(u)}" target="_blank" rel="noopener">▶ Ver el video</a></div>`;
    return `<div style="position:relative;padding-top:56.25%;border-radius:12px;overflow:hidden;background:var(--surface-2)"><iframe src="${esc(src)}" allow="autoplay; fullscreen" allowfullscreen loading="lazy" style="position:absolute;inset:0;width:100%;height:100%;border:0" title="Video: cómo usar tu camino"></iframe></div>`;
  }
  function guiaCaminoHTML() {
    const vid = (((st.programa || {}).flor || {}).camino || {}).video;
    const pasos = `<ol class="pasos small" style="margin:8px 0 0">
      <li><b>Lo que sigue</b> está marcado: es tu próximo paso. Lo demás espera.</li>
      <li><b>Ver clase</b> te lleva a la clase en la academia.</li>
      <li><b>⬇️ Descargar</b> guarda una copia de tu worksheet o tu playbook en tu Drive. Lo completas ahí.</li>
      <li><b>Subir mi worksheet</b>: me llega a mí, te devuelvo feedback y la tarea queda hecha. Si la clase no tiene playbook, la tildas cuando la terminas.</li>
      <li><b>📚 Para profundizar · Clarity Bank</b>: material extra, opcional, por si quieres repasar la regla con más detalle.</li>
      <li>Al final de cada módulo, tu <b>cierre</b>: tus wins, qué aprendiste y qué necesita más práctica.</li>
    </ol>`;
    return `<details class="card" ${vid ? 'open' : ''}><summary><b>▶ Cómo usar tu camino</b> <span class="muted small">${vid ? '· 2 minutos' : '· en 6 pasos'}</span></summary>
      ${vid ? embedVideo(vid) + `<details style="margin-top:8px"><summary class="small muted">Los pasos, por escrito</summary>${pasos}</details>` : pasos}</details>`;
  }
  V.camino = {
    html() {
      // Sin la tarjeta de «X de 60 tareas / Lo que sigue» (Flor, 20/11: no tenía sentido).
      // Proceso por módulos, no por meses ni semanas (Flor, 21/11): cada una avanza a su ritmo y muchas renuevan.
      const p = st.perfil, hechas = p.camino_hecho || [];
      const modActual = moduloDe(p), ba = bloqueActual(p);
      const pctMes = (m) => { const ts = m.semanas.flatMap((x) => x.tareas); return { h: ts.filter((t) => hechas.includes(t.id)).length, t: ts.length }; };
      return `<div class="head"><div><span class="eyebrow">Tu proceso, módulo a módulo</span><h1>Mi camino</h1></div></div>
<p class="muted intro">El programa paso a paso. Enfócate en el módulo en el que estás: lo demás espera. Si tu diagnóstico pide otro foco, Flor te lo indica en la respuesta a tu Weekly Report.</p>
${(() => { const sig = loQueSigue(p); return sig ? `<section class="card feature"><span class="eyebrow">${sig.asignada ? 'La clase que Flor te sugirió ver' : 'La clase que te toca ver ahora'}</span><h2>${esc(txtT(sig.t))}</h2><p class="muted small">Módulo ${sig.m.n} · ${esc(sig.s.titulo)}${sig.asignada ? ' · Empieza por esta; después sigues con tu camino en orden.' : ''}</p><div class="row">${accionTarea(sig.t).replace('linkbtn small', 'btn')}</div></section>` : ''; })()}
${guiaCaminoHTML()}
<section class="card"><h3>Tu recorrido</h3>${etapasHTML(null, p)}<p class="muted small">${esc(P.recorridoNota)}</p>${fmt(p) === '1:1' ? '<p class="note small">Este es el camino sugerido. Como tienes sesiones 1:1 con Flor, siempre vamos a priorizar las clases que ella te sugiera ver: esas aparecen primero, arriba de todo. Después sigues con tu camino en orden.</p>' : ''}</section>
${P.camino.map((m) => { const pm = pctMes(m); if (!pm.t) return ''; return `<details class="card mes" ${m.n === modActual ? 'open' : ''}><summary><span class="mesnum"><small>MÓDULO</small>${m.n}</span><span class="mestit"><h2>${esc(m.titulo)}</h2><span class="muted small">${pm.h} de ${pm.t} tareas · Al terminar el módulo: ${esc(m.logro)}</span></span>${ring(pm.t ? (100 * pm.h) / pm.t : 0)}</summary>
  ${m.semanas.filter((s) => s.tareas.length).map((s) => { const aq = ba && ba.sem === s; return `<div class="semana ${aq ? 'actual' : ''}"><div class="row between"><b class="semtit">${esc(s.titulo)}</b>${aq ? '<span class="pill warn">Lo que sigue</span>' : ''}</div>
    <ul class="tasks">${s.tareas.map((t) => filaTarea(t, hechas)).join('')}</ul></div>`; }).join('')}
</details>`; }).join('')}
<section class="card"><span class="eyebrow">${esc(P.habitos.titulo)}</span><h3>${esc(P.habitos.ciclo)}</h3>
  <ul class="dates">${P.habitos.tareas.map((t) => `<li><b>${esc(t.donde)}</b><span>${esc(t.texto)} ${accionTarea(t)}</span></li>`).join('')}</ul>
</section>`;
    },
    mount() { montarCamino($('#app')); }
  };
  function etapaDe(n) { return n <= 2 ? 0 : n <= 4 ? 1 : n <= 8 ? 2 : n <= 12 ? 3 : n <= 16 ? 4 : 5; }

  // ---------- Mis coaches (skills para instalar en Claude) ----------
  const SKILLS = [
    ['Flor English Coach', 'Para practicar inglés en general, no solo del trabajo: una lección del día hecha a tu medida, gramática que todavía te falta pulir, vocabulario y frases del Clarity Bank, shadowing y pronunciación, role plays de cualquier tema y un coaching para tus bloqueos con el idioma.', 'flor-english-coach.zip', 'Your Daily Barrier Lesson 🚀 (o «quiero repasar el present perfect»).', 'Inglés general', 'Practica inglés en general, cada día.'],
    ['Role Play', 'Ensaya tu reunión, presentación o entrevista antes de que pase. Hace de la otra persona y no te corrige durante la escena.', 'at-work-role-play.zip', 'Quiero practicar mi update del lunes con mi jefa.', 'Coach', 'Ensaya tus reuniones y presentaciones.'],
    ['Narrative Flow', 'Corrige la gramática de tu mail, mensaje o transcript. Tú encuentras tus errores, uno por uno.', 'at-work-narrative-flow.zip', 'Pega tu mail o tu reporte.', 'Coach', 'Revisa la gramática de lo que escribes.'],
    ['Color Method', 'Haz que lo que dices y escribes suene más profesional, con las expresiones de tu trabajo.', 'at-work-color-method.zip', 'Pega tu texto o el transcript de tu reunión.', 'Coach', 'Que lo que dices suene más profesional.'],
    ['Interview Me · Career Coach', 'Si estás preparando entrevistas: analiza el aviso, arma tus respuestas STAR, revisa tu CV y tu LinkedIn.', 'career-coach-pro.zip', 'Pega el aviso del puesto y tu CV.', 'Opcional', 'Solo si preparas entrevistas.']
  ];
  // Versión ChatGPT (plugins) de los 3 coaches, para quien prefiere ChatGPT en vez de Claude (Flor, 17/11).
  const SKILLS_GPT = [
    ['Role Play', 'role-play-chatgpt.zip', 'I have a meeting this week I want to practice.'],
    ['Narrative Flow', 'narrative-flow-chatgpt.zip', 'I have a text from work I want to review.'],
    ['Color Method', 'color-method-chatgpt.zip', 'Tengo un texto de mi trabajo para analizar.']
  ];
  // ---------- Entrena y descubre qué reforzar: vive en diagnostico.js ----------
  // «Practicar como…» (Flor, 15/12): desde su panel, Flor ve la práctica a medida de una alumna sin entrar a su cuenta.
  const COMO = 'atw-practicar-como';
  const comoId = () => { try { return localStorage.getItem(COMO) || ''; } catch (e) { return ''; } };
  function aplicarComo() { if (esFlor()) window.ATW_YO = comoId() ? { id: comoId() } : null; }
  async function comoBar() {
    if (!esFlor()) return '';
    const ids = Object.keys(window.ATW_ALUMNAS || {});
    if (!ids.length) return '';
    let al = []; try { al = await DB.alumnas(); } catch (e) { /* sin lista: solo la general */ }
    const op = ids.map((id) => [id, (al.find((x) => x.id === id) || {}).nombre || 'Alumna']);
    return `<section class="card como-bar"><label class="small"><b>Practicar como</b> <select id="como-sel"><option value="">Práctica general (todas)</option>${op.map(([id, n]) => `<option value="${esc(id)}"${id === comoId() ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label><span class="small muted">Ves su práctica a medida, desde tu usuario. Su progreso queda en este navegador.</span></section>`;
  }
  function montarComo() {
    const s = $('#como-sel'); if (!s) return;
    s.onchange = () => { try { s.value ? localStorage.setItem(COMO, s.value) : localStorage.removeItem(COMO); } catch (e) { /* */ } aplicarComo(); ruta(); };
  }
  V.entrena = {
    html: async (...a) => { aplicarComo(); return (await comoBar()) + (window.ATW_ENTRENA ? window.ATW_ENTRENA.html(...a) : '<p class="muted">Cargando…</p>'); },
    mount: (...a) => { montarComo(); return window.ATW_ENTRENA && window.ATW_ENTRENA.mount(...a); }
  };

  // ---------- Practica tu pronunciación (M4): vive en pronunciacion.js ----------
  V.pronuncia = {
    html: async (id) => { aplicarComo(); return (await comoBar()) + (window.ATW_PRON ? window.ATW_PRON.html(id) : '<p class="muted">Cargando…</p>'); },
    mount: (id) => { montarComo(); return window.ATW_PRON && window.ATW_PRON.mount(id); }
  };

  V.coaches = {
    html() {
      return `<div class="head"><div><span class="eyebrow">Tu práctica entre clases</span><h1>Mis coaches</h1></div></div>
<p class="muted intro">Tus coaches viven en tu Claude: los instalas una sola vez y practicas con ellos tus situaciones reales del trabajo, entre clase y clase. Son 3 pasos.</p>
<section class="card feature"><span class="eyebrow">1 · Te guío paso a paso, con imágenes</span><h2>Te guío para instalar y usar tus coaches</h2><p class="muted">Cada pantalla y dónde tocar, en español o en inglés según tengas Claude. Al final pruebas que funcionan y ves para qué sirve cada uno. Unos 10 minutos, desde la computadora.</p><div class="row"><a class="btn" href="coaches-instructivo.html" target="_blank" rel="noopener">Abrir la guía paso a paso</a></div></section>
<section class="card"><span class="eyebrow">2 · Descárgalos aquí</span><h3>Tus coaches</h3><p class="muted small">Toca «Descargar» en cada uno. <b>No los abras ni los descomprimas</b>: se guardan como .zip en tu carpeta de Descargas y así se suben a Claude.</p>
  <div class="skills">${SKILLS.map(([n, , zip, , tag, corta]) => `<div class="skill"><span class="tag">${esc(tag)}</span><b>${esc(n)}</b><span class="small muted">${esc(corta)}</span><a class="btn ghost sm" href="${COACHES_URL}${zip}" download>↓ Descargar</a></div>`).join('')}</div>
</section>
<section class="card" id="coaches-ok"><span class="eyebrow">3 · Avísale a Flor AI</span>
  ${st.perfil.coaches_instalados
    ? `<h3>Ya instalaste tus coaches ✓</h3><p class="muted small">Flor AI ya lo sabe: cuando te mande a practicar, te dice qué coach abrir y qué pegarle.</p><div class="row"><button type="button" class="linkbtn small" id="coaches-no">Todavía no los tengo</button></div>`
    : `<h3>¿Ya los instalaste?</h3><p class="small">Cuando hayas instalado tus coaches y los veas al escribir <b>/</b> en Claude, toca este botón. Así Flor AI sabe que los tienes y te guía para practicar con ellos.</p><div class="row"><button type="button" class="btn" id="coaches-si">Ya instalé mis coaches</button></div>`}
</section>
<section class="card"><h3>¿Cuál uso hoy?</h3><ul class="dates">${[
    ['Role Play', 'Tengo una reunión, una presentación o una llamada pronto y quiero ensayarla.'],
    ['Narrative Flow', 'Escribí algo (un mail, un mensaje, un reporte) y no sé si está bien.'],
    ['Color Method', 'Está correcto, pero suena básico: quiero que suene más profesional.'],
    ['Interview Me', 'Tengo una entrevista de trabajo o quiero preparar mi CV y mi LinkedIn.'],
    ['Flor English Coach', 'Quiero practicar inglés en general, no solo del trabajo: gramática, vocabulario, pronunciación o una lección del día.'],
    ['<a href="#flor">Flor AI</a>', 'Quiero saber dónde estoy en mi proceso, qué me toca ahora, o me siento trabada y no sé cómo avanzar.']
  ].map(([c, s]) => `<li><b>${c}</b><span>${esc(s)}</span></li>`).join('')}</ul>
  <p class="muted small">Los coaches se abren en tu Claude escribiendo <b>/</b>. Flor AI vive en esta app. Lo importante, mándaselo a Flor desde <a href="#feedback">Pedir feedback</a>.</p></section>`;
    },
    mount() {
      const marcar = async (si) => {
        try { await intentar(() => DB.marcarCoaches(si), si ? 'Listo: Flor AI ya sabe que tienes tus coaches' : 'Listo'); st.perfil.coaches_instalados = si ? new Date().toISOString() : null; ruta(); } catch (e) {}
      };
      const s = $('#coaches-si'), n = $('#coaches-no');
      if (s) s.onclick = () => marcar(true);
      if (n) n.onclick = () => marcar(false);
    }
  };

  // ---------- Mi proceso: plan de acción, documentos y compromisos ----------
  // "Mi proceso" se juntó con "Mi progreso" (Flor, 13/11): los documentos ahora están ahí.
  V.proceso = { html: (...x) => V.progreso.html(...x), mount: (...x) => V.progreso.mount(...x) };
  function montarCompromisos() {
    const el = $('#comp'); if (!el) return;
    el.addEventListener('change', () => {
      const v = $$('input:checked', el).map((x) => +x.dataset.i); st.perfil.compromisos = v;
      intentar(() => DB.guardarMiPerfil({ compromisos: v })).catch(() => {});
    });
  }

  // ---------- Mi progreso de Flor (cuando entra Flor) ----------
  const diaISO = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  // Clases en grabación que ya les tocan (o les tocan la semana que viene) a tus alumnas, la más urgente primero
  const linkGrabar = (F, id) => (F.grabar || {})[id] || (P.grabar || {})[id] || '';
  function clasesPorGrabar(b, F) {
    const out = [];
    if (!b) return out;
    // Flor (21/11): el camino va por módulos, no por semanas. Siempre se listan TODAS las clases que faltan grabar
    // (sin las ocultas); la urgencia sale del módulo en el que está cada alumna (perfiles.modulo_actual).
    for (const m of P.camino) for (const s of m.semanas) for (const t of s.tareas) {
      if (!t.pronto || !/clase/.test(t.tipo) || t.onb || t.oculta || t.grabarDespues || (F.grabadas || []).includes(t.id) || (F.salteadas || []).includes(t.id)) continue;
      const desde = Math.min(...s.s);
      const quienes = b.activas.map((a) => ({ a, n: Number(a.perfil.modulo_actual) || 0 }))
        .filter((x) => x.n && x.n >= m.n - 1 && !((x.a.perfil.camino_hecho || []).includes(t.id)));
      out.push({ t, desde, mod: m.n, quienes, ya: quienes.some((x) => x.n >= m.n), listo: !!linkGrabar(F, t.id) });
    }
    // Primero las que ya les tocan; después las del módulo que sigue; entre esas, las que tienen el material listo; después, el orden del programa.
    // grabarDespues (plan final de Flor, 22/11): las 2 de vocabulario del M3 van después del M4 y el M5.
    return out.sort((x, y) => ((!!x.t.grabarDespues) - (!!y.t.grabarDespues)) || (y.ya - x.ya) || ((y.quienes.length > 0) - (x.quienes.length > 0)) || (y.listo - x.listo) || (x.desde - y.desde));
  }
  async function pegarLinkGrabar(id) {
    const u = prompt('Pega el link de la carpeta (Drive o Notion) donde tienes el prompter, la presentación y todo para grabar esta clase:', linkGrabar(st._flor, id));
    if (u == null) return false;
    if (u.trim() && !url(u.trim())) { toast('El link tiene que empezar con https://', true); return false; }
    await guardarF({ grabar: { ...(st._flor.grabar || {}), [id]: u.trim() } }, 'Link guardado'); return true;
  }
  const textoClase = (id) => ((P.camino.flatMap((m) => m.semanas.flatMap((x) => x.tareas)).find((t) => t.id === id) || {}).texto || '');
  const ACADEMIA = 'https://academy.breakingbarriers.site/';
  // «Ya la grabé»: si ya la subiste, pegás el link de la academia y queda publicada para todas tus alumnas.
  async function marcarGrabada(id) {
    const u = prompt('¿Ya la subiste a la academia? Pega el link de la clase y se publica sola para todas tus alumnas (Mi camino, su roadmap y Flor AI).\n\nSi todavía no la subiste, déjalo vacío: queda como «Grabada · falta subirla» y pegas el link después.', '');
    if (u == null) return;
    const l = u.trim();
    if (l && !l.startsWith(ACADEMIA)) { toast('Tiene que ser el link de la clase en la academia (' + ACADEMIA + '…)', true); return; }
    const grabadas = (st._flor.grabadas || []).includes(id) ? st._flor.grabadas : [...(st._flor.grabadas || []), id];
    const cambios = { grabadas };
    if (l) cambios.publicadas = { ...(st._flor.publicadas || {}), [id]: { link: l, texto: textoClase(id) } };
    await guardarF(cambios, l ? '✓ Publicada: ' + textoClase(id) + '. Ya la ven tus alumnas.' : '✓ Grabada: ' + textoClase(id) + '. Cuando la subas, pega el link.');
    ruta();
  }
  async function publicarClase(id) {
    const ya = ((st._flor || {}).publicadas || {})[id];
    const u = prompt('Pega el link de la clase en la academia. Se publica sola para todas tus alumnas:', (ya && (ya.link || ya)) || '');
    if (u == null) return;
    const l = u.trim();
    const pub = { ...((st._flor || {}).publicadas || {}) };
    if (!l) delete pub[id];
    else if (!l.startsWith(ACADEMIA)) { toast('Tiene que ser el link de la clase en la academia (' + ACADEMIA + '…)', true); return; }
    else pub[id] = { link: l, texto: textoClase(id) };
    await guardarF({ publicadas: pub }, l ? '✓ Publicada: ' + textoClase(id) : 'Vuelve a «Grabada · falta subirla»');
    ruta();
  }
  async function desmarcarGrabada(id) {
    const pub = { ...((st._flor || {}).publicadas || {}) }; delete pub[id];
    await guardarF({ grabadas: (st._flor.grabadas || []).filter((x) => x !== id), publicadas: pub }, 'Vuelve a la lista para grabar');
    ruta();
  }
  // «Primero · actualizar»: videos sueltos (no son clases del camino) que Flor eligió grabar antes que todo.
  // Viven en programa.flor.primero = [{ id, texto, nota, link, hecho }]. Solo los ve Flor, de a uno.
  // Bancos de consulta (Clarity Bank y Phonetastic, plan final de Flor 22/11): no son tareas del camino.
  // Solo los ve Flor, en bloques aparte, con «Ya la grabé» (sin pedir link: el video se edita aparte) y «No la grabo».
  function bancosHTML(F) {
    const B = P.bancos || [];
    if (!B.length) return '';
    const gr = F.grabadas || [], sa = F.salteadas || [];
    const ahora = (P.grabarAhora || []);
    // Auditoría de Flor (22/11): arriba solo lo que cierra el programa. Lo demás va plegado en «Después».
    const despues = [];
    P.camino.forEach((m) => m.semanas.forEach((s) => s.tareas.forEach((t) => { if (t.grabarDespues && t.pronto && !gr.includes(t.id) && !sa.includes(t.id)) despues.push(['AT WORK', t.id, t.texto]); })));
    B.forEach((bk) => bk.clases.forEach(([id, n, tx]) => { if (!ahora.includes(id) && !gr.includes(id) && !sa.includes(id)) despues.push([bk.titulo.split(' · ')[0], id, n + ' · ' + tx]); }));
    const lkD = (id) => linkGrabar(F, id) || P.paraGrabar || '';
    const bloqueDespues = despues.length ? `<details class="mas-grabar" style="margin-top:18px"><summary><b>Después</b> · cuando el programa esté terminado y vendiendo (${despues.length})</summary>
  <p class="muted small">No suman a terminar AT WORK ni a vender el Lab. Quedan guardadas acá para cuando las necesites.</p>
  <ul class="tasks">${despues.map(([b, id, tx]) => `<li><div class="fbitem" style="flex-direction:row;align-items:flex-start;justify-content:space-between;gap:12px"><span><span class="muted small">${esc(b)}</span><br><b>${esc(tx)}</b></span>
    <span class="row" style="gap:6px;flex-wrap:wrap;justify-content:flex-end">${lkD(id) ? `<a class="btn ghost sm" href="${esc(lkD(id))}" target="_blank" rel="noopener">Abrir</a>` : ''}<button type="button" class="btn ghost sm" data-bgrab="${esc(id)}">Ya la grabé</button><button type="button" class="linkbtn small" data-saltar="${esc(id)}">No la grabo</button></span></div></li>`).join('')}</ul></details>` : '';
    return B.slice().sort((a, b) => a.orden - b.orden).map((bk) => {
      const pend = bk.clases.filter(([id]) => ahora.includes(id) && !gr.includes(id) && !sa.includes(id));
      if (!pend.length && !bk.clases.some(([id]) => gr.includes(id))) return '';
      const hechas = bk.clases.filter(([id]) => gr.includes(id));
      const salt = bk.clases.filter(([id]) => sa.includes(id));
      const lk = (id) => linkGrabar(F, id) || P.paraGrabar || '';
      return `<h4 style="margin:22px 0 4px">${bk.orden}º · ${esc(bk.titulo)} · solo la que suma ahora (${pend.length})</h4>
  ${pend.length ? `<ul class="tasks">${pend.map(([id, n, tx, que]) => `<li><div class="fbitem" style="flex-direction:row;align-items:flex-start;justify-content:space-between;gap:12px"><span><b>${esc(n)} · ${esc(tx)}</b>${que ? `<br><span class="muted small">${esc(que)}</span>` : ''}</span>
    <span class="row" style="gap:6px;flex-wrap:wrap;justify-content:flex-end">${lk(id) ? `<a class="btn sm" href="${esc(lk(id))}" target="_blank" rel="noopener">🎬 Abrir todo para grabar</a>` : ''}<button type="button" class="linkbtn small" data-glink="${esc(id)}">Cambiar link</button>
    <button type="button" class="btn ghost sm" data-bgrab="${esc(id)}">Ya la grabé</button><button type="button" class="linkbtn small" data-saltar="${esc(id)}">No la grabo</button></span></div></li>`).join('')}</ul>` : '<p class="muted small">Todo grabado. 🎉</p>'}
  ${hechas.length ? `<details class="mas-grabar"><summary class="small">✓ Ya grabadas (${hechas.length})</summary><ul class="neg">${hechas.map(([id, n, tx]) => `<li class="row between"><span>${esc(n)} · ${esc(tx)}</span><button type="button" class="linkbtn small" data-desgrab="${esc(id)}">Deshacer</button></li>`).join('')}</ul></details>` : ''}
  ${salt.length ? `<details class="mas-grabar"><summary class="small">No las grabo (${salt.length})</summary><ul class="neg">${salt.map(([id, n, tx]) => `<li class="row between"><span>${esc(n)} · ${esc(tx)}</span><button type="button" class="linkbtn small" data-dessaltar="${esc(id)}">Volver a la lista</button></li>`).join('')}</ul></details>` : ''}`;
    }).join('') + bloqueDespues;
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-bgrab]'); if (!b || !st._flor) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const id = b.dataset.bgrab, gr = st._flor.grabadas || [];
    const it = (P.bancos || []).flatMap((x) => x.clases).find((c) => c[0] === id) || [];
    guardarF({ grabadas: gr.includes(id) ? gr : [...gr, id] }, '✓ Grabada: ' + (it[2] || id) + '. Pasale el video para editarlo.').then(() => ruta());
  }, true);
  function primeroHTML(F) {
    const L = ((F || {}).primero || []).filter((x) => !x.hecho);
    if (!L.length) return '';
    const x = L[0];
    return `<section class="card feature primero"><span class="eyebrow">Lo primero que grabás · actualizar${L.length > 1 ? ` (1 de ${L.length})` : ''}</span>
  <h2>${esc(x.texto)}</h2>${x.nota ? `<p class="small">${esc(x.nota)}</p>` : ''}
  <div class="row" style="gap:8px;flex-wrap:wrap">${x.link ? `<a class="btn" href="${esc(x.link)}" target="_blank" rel="noopener">🎬 Abrir todo para grabar</a>` : ''}<button type="button" class="btn ghost sm" data-primok="${esc(x.id)}">Ya lo grabé</button></div>
  ${L.length > 1 ? `<p class="muted small" style="margin-top:10px">Después: ${L.slice(1).map((y) => esc(y.texto)).join(' · ')}</p>` : ''}
</section>`;
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-grab],[data-desgrab],[data-publicar],[data-primok]'); if (!b || !st._flor) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (b.dataset.primok) {
      const id = b.dataset.primok, it = (st._flor.primero || []).find((x) => x.id === id) || {};
      guardarF({ primero: (st._flor.primero || []).map((x) => (x.id === id ? { ...x, hecho: new Date().toISOString() } : x)) }, '✓ Listo: ' + (it.texto || '')).then(() => ruta());
    } else if (b.dataset.grab) marcarGrabada(b.dataset.grab);
    else if (b.dataset.desgrab) desmarcarGrabada(b.dataset.desgrab);
    else publicarClase(b.dataset.publicar);
  }, true);
  async function progresoFlor() {
    const b = await cargarBandeja();
    const F = Object.assign({ objetivo: 'Terminar de grabar el programa y crear contenido todos los días', grabadas: [], contenido: {}, recordatorios: {}, links: {} }, st.programa.flor || {});
    st._flor = F;
    const lun = DB.lunes();
    const delaSemana = (iso) => iso && lunesDe(iso) === lun;
    const wEsta = b.W.filter((w) => w.semana === lun && wHecho(w));
    const wRespEsta = wEsta.filter((w) => w.respuesta_flor);
    const conW = new Set(wEsta.map((w) => String(w.email || '').toLowerCase()));
    const faltan = b.activas.filter((a) => !conW.has(a.email));
    const fbEsta = b.tResp.filter((x) => delaSemana(x.respondido_en));
    const porGrabar = clasesPorGrabar(b, F);
    const primeroPend = (F.primero || []).filter((x) => !x.hecho);
    const todasT = P.camino.flatMap((m) => m.semanas.flatMap((x) => x.tareas));
    const hechasG = (F.grabadas || []).map((id) => todasT.find((t) => t.id === id)).filter(Boolean);
    const salteadasG = (F.salteadas || []).map((id) => todasT.find((t) => t.id === id)).filter(Boolean);
    const dias = [...Array(7)].map((_, i) => { const d = new Date(lun + 'T12:00:00'); d.setDate(d.getDate() + i); return d; });
    const hechosDias = dias.filter((d) => F.contenido[diaISO(d)]).length;
    const chk = (ok, txt, sub, link) => `<li class="chk"><span class="${ok ? 'ok-i' : 'no-i'}">${ok ? '✓' : '○'}</span><span><b>${txt}</b>${sub ? '<br><span class="muted small">' + sub + '</span>' : ''}${link ? ' ' + link : ''}</span></li>`;
    const lk = F.links || {};
    const enlace = (u, t) => (url(u) ? `<a class="btn ghost sm" href="${esc(u)}" target="_blank" rel="noopener">${t}</a>` : '');
    const nom1 = (n) => esc(String(n || '').split(' ')[0]);
    const lkG = (id) => linkGrabar(F, id);
    return `<div class="head"><div><span class="eyebrow">Tu semana como directora de AT WORK · semana del ${fecha(lun, { day: 'numeric', month: 'long' })}</span><h1>Mis números</h1></div></div>
<section class="card feature"><span class="eyebrow">Tu objetivo</span><h2 id="fobj">${esc(F.objetivo)}</h2>
  <div class="row"><button class="btn ghost sm" id="fobj-ed">Editar mi objetivo</button></div>
  <form id="fobj-f" style="display:none" class="grid"><textarea id="fobj-t" rows="3">${esc(F.objetivo)}</textarea><div class="row"><button class="btn sm" type="submit">Guardar</button><button class="linkbtn small" type="button" id="fobj-x">Cancelar</button></div></form></section>
<div class="grid g-2">
  <section class="card"><div class="row between"><h3>Esta semana con tus alumnas</h3><a class="small" href="#bandeja">Ir a la bandeja</a></div>
    <ul style="list-style:none;padding:0;margin:0;display:flex;flex-direction:column;gap:10px">
      ${chk(!!F.recordatorios[lun], 'Recordatorio del weekly enviado', F.recordatorios[lun] ? 'Listo' : 'El lunes, a todas', `<button class="linkbtn small" id="frec">${F.recordatorios[lun] ? 'Desmarcar' : 'Marcar como enviado'}</button>`)}
      ${chk(wEsta.length > 0 && wRespEsta.length === wEsta.length, `Weeklies respondidos: ${wRespEsta.length} de ${wEsta.length}`, wEsta.length > wRespEsta.length ? 'Te faltan: ' + wEsta.filter((w) => !w.respuesta_flor).map((w) => nom1(w.nombre)).join(', ') : wEsta.length ? 'Respondiste todos los que llegaron' : 'Todavía no llegó ninguno', wEsta.length > wRespEsta.length ? '<a class="small" href="#bandeja/weeklies">Responder</a>' : '')}
      ${chk(!faltan.length, faltan.length ? (faltan.length === 1 ? '1 alumna todavía no mandó su weekly' : `${faltan.length} alumnas todavía no mandaron su weekly`) : 'Todas mandaron su weekly', faltan.map((a) => nom1(a.nombre)).join(', '))}
      ${chk(!b.pend.length, b.pend.length ? (b.pend.length === 1 ? '1 tarea espera tu feedback' : `${b.pend.length} tareas esperan tu feedback`) : 'No hay tareas esperando feedback', b.pend.slice(0, 6).map((x) => nom1(x.nombre) + ' · ' + esc(x.titulo || tipoNombre(x.tipo))).join('<br>'), b.pend.length ? '<a class="small" href="#bandeja/pedidos">Responder</a>' : '')}
      ${chk(fbEsta.length > 0, `Feedback de tareas devuelto esta semana: ${fbEsta.length}`, '')}
    </ul></section>
  <section class="card"><span class="eyebrow">Contenido · todos los días</span>
    <div class="row" style="gap:10px"><span class="big">${hechosDias}</span><span class="muted">de 7 días con contenido publicado<br>esta semana</span></div>
    <div class="dias" id="fdias">${dias.map((d) => `<button type="button" data-dia="${diaISO(d)}" aria-pressed="${!!F.contenido[diaISO(d)]}" title="${fecha(diaISO(d), { weekday: 'long', day: 'numeric' })}">${d.toLocaleDateString('es', { weekday: 'short' }).slice(0, 2)}<br>${d.getDate()}</button>`).join('')}</div>
    <p class="muted small">Toca el día cuando publicas.</p>
    <div class="row">${enlace(lk.instagram, 'Instagram')}${enlace(lk.contenido, 'Mi plan de contenido')}</div>
  </section>
</div>
<section class="card"><div class="row between"><h3>Clases que tienes que grabar</h3>${enlace(lk.notion, 'Notion de grabación')}</div>
  <p class="muted small">Te ${porGrabar.length + primeroPend.length === 1 ? 'falta' : 'faltan'} <b>${porGrabar.length + primeroPend.length}</b> ${porGrabar.length + primeroPend.length === 1 ? 'video' : 'videos'} para terminar el programa${primeroPend.length ? ` (${primeroPend.length} del onboarding y ${porGrabar.length} ${porGrabar.length === 1 ? 'clase' : 'clases'})` : ''}. Primero los del onboarding; después, las clases del módulo en el que ya están tus alumnas. Grabá de a uno, empezando por el de arriba.</p>
  ${primeroPend.length ? `<ul class="tasks">${primeroPend.map((x) => `<li><div class="fbitem" style="flex-direction:row;align-items:flex-start;justify-content:space-between;gap:12px"><span><b>${esc(x.texto)}</b> <span class="pill warn">Onboarding · primero</span>${x.nota ? `<br><span class="muted small">${esc(x.nota)}</span>` : ''}</span>
    <span class="row" style="gap:6px;flex-wrap:wrap;justify-content:flex-end">${x.link ? `<a class="btn sm" href="${esc(x.link)}" target="_blank" rel="noopener">🎬 Abrir todo para grabar</a>` : ''}<button type="button" class="btn ghost sm" data-primok="${esc(x.id)}">Ya lo grabé</button></span></div></li>`).join('')}</ul>` : ''}
  ${porGrabar.length ? `<h4 style="margin:16px 0 4px">1º · AT WORK · cierra el programa (${porGrabar.length})</h4><ul class="tasks">${porGrabar.map((g, i) => `${i === 10 ? `</ul><details class="mas-grabar"><summary class="small">Ver las otras ${porGrabar.length - 10}</summary><ul class="tasks">` : ''}<li><div class="fbitem" style="flex-direction:row;align-items:flex-start;justify-content:space-between;gap:12px"><span><b>${esc(g.t.texto)}</b> ${g.ya ? '<span class="pill warn">Grábala sí o sí</span>' : g.quienes.length ? '<span class="pill">La que sigue</span>' : '<span class="pill">Por grabar</span>'}<br>
    <span class="muted small">Módulo ${g.mod}.${g.quienes.length ? ' ' + g.quienes.map((x) => nom1(x.a.nombre) + ' (M' + x.n + ')').join(', ') + (g.ya ? (g.quienes.length === 1 ? ' ya está en este módulo.' : ' ya están en este módulo.') : (g.quienes.length === 1 ? ' está en el módulo anterior.' : ' están en el módulo anterior.')) : ' Ninguna alumna llegó todavía.'}</span></span>
    <span class="row" style="gap:6px;flex-wrap:wrap;justify-content:flex-end">${lkG(g.t.id) ? `<a class="btn sm" href="${esc(lkG(g.t.id))}" target="_blank" rel="noopener">🎬 Abrir todo para grabar</a><button type="button" class="linkbtn small" data-glink="${esc(g.t.id)}">Cambiar link</button>` : `<button type="button" class="btn ghost sm" data-glink="${esc(g.t.id)}">+ Pegar link del material</button>`}
    <button type="button" class="btn ghost sm" data-grab="${esc(g.t.id)}">Ya la grabé</button><button type="button" class="linkbtn small" data-saltar="${esc(g.t.id)}">No la grabo</button></span></div></li>`).join('')}</ul>${porGrabar.length > 10 ? '</details>' : ''}` : primeroPend.length ? '' : '<p class="muted small">No te queda nada por grabar: el programa está completo. 🎉</p>'}
  ${hechasG.length ? `<details class="mas-grabar"><summary class="small">✓ Ya grabadas (${hechasG.length})</summary><ul class="neg">${hechasG.map((t) => `<li class="row between"><span>${esc(t.texto)}</span><span class="row" style="gap:6px">${t.pronto ? `<button type="button" class="btn ghost sm" data-publicar="${esc(t.id)}">Ya la subí: pegar el link</button>` : '<span class="pill ok">Publicada</span>'}<button type="button" class="linkbtn small" data-desgrab="${esc(t.id)}">Deshacer</button></span></li>`).join('')}</ul></details>` : ''}
  ${salteadasG.length ? `<details class="mas-grabar"><summary class="small">No las grabo (${salteadasG.length})</summary><ul class="neg">${salteadasG.map((t) => `<li class="row between"><span>${esc(t.texto)}</span><button type="button" class="linkbtn small" data-dessaltar="${esc(t.id)}">Volver a la lista</button></li>`).join('')}</ul></details>` : ''}
  ${bancosHTML(F)}
</section>
<details class="card"><summary><b>Tus links de trabajo</b></summary>
  <form class="grid" id="flinks" novalidate>
    <div class="field"><label for="fl-instagram">Tu Instagram</label><input id="fl-instagram" type="url" value="${esc(lk.instagram || '')}" placeholder="https://instagram.com/…"></div>
    <div class="field"><label for="fl-contenido">Tu plan de contenido (Notion, Drive, lo que uses)</label><input id="fl-contenido" type="url" value="${esc(lk.contenido || '')}"></div>
    <div class="field"><label for="fl-notion">Notion de grabación de clases</label><input id="fl-notion" type="url" value="${esc(lk.notion || '')}"></div>
    <div class="row"><button class="btn sm" type="submit">Guardar links</button></div>
  </form></details>`;
  }
  async function guardarF(cambios, msg) {
    const F = Object.assign({}, st._flor, cambios);
    await intentar(() => DB.guardarFlor(F), msg);
    st._flor = F; st.programa.flor = F;
  }
  function montarProgresoFlor() {
    const F = st._flor, lun = DB.lunes();
    const abrirObj = (si) => { $('#fobj-f').style.display = si ? '' : 'none'; $('#fobj-ed').style.display = si ? 'none' : ''; if (si) $('#fobj-t').focus(); };
    $('#fobj-ed').onclick = () => abrirObj(true);
    $('#fobj-x').onclick = () => abrirObj(false);
    $('#fobj-f').onsubmit = async (e) => { e.preventDefault(); const t = $('#fobj-t').value.trim(); if (!t) return; await guardarF({ objetivo: t }, 'Guardado'); $('#fobj').textContent = t; abrirObj(false); };
    $('#frec').onclick = async () => { await guardarF({ recordatorios: { ...st._flor.recordatorios, [lun]: !st._flor.recordatorios[lun] } }); ruta(); };
    $('#fdias').onclick = async (e) => {
      const b = e.target.closest('[data-dia]'); if (!b) return;
      const c = { ...st._flor.contenido }; if (c[b.dataset.dia]) delete c[b.dataset.dia]; else c[b.dataset.dia] = true;
      await guardarF({ contenido: c }); ruta();
    };
    $$('[data-glink]').forEach((b) => (b.onclick = async () => { if (await pegarLinkGrabar(b.dataset.glink)) ruta(); }));
    $$('[data-grab]').forEach((b) => (b.onclick = async () => { await guardarF({ grabadas: [...(st._flor.grabadas || []), b.dataset.grab] }, '✓ Grabada: ' + ((P.camino.flatMap((m) => m.semanas.flatMap((x) => x.tareas)).find((t) => t.id === b.dataset.grab) || {}).texto || '') + '. Si fue sin querer, abajo está «Ya grabadas».'); ruta(); }));
    const sacar = (k, id) => (st._flor[k] || []).filter((x) => x !== id);
    $$('[data-desgrab]').forEach((b) => (b.onclick = async () => { await guardarF({ grabadas: sacar('grabadas', b.dataset.desgrab) }, 'Vuelve a la lista para grabar'); ruta(); }));
    $$('[data-saltar]').forEach((b) => (b.onclick = async () => { await guardarF({ salteadas: [...(st._flor.salteadas || []), b.dataset.saltar] }, 'Sale de tu lista para grabar'); ruta(); }));
    $$('[data-dessaltar]').forEach((b) => (b.onclick = async () => { await guardarF({ salteadas: sacar('salteadas', b.dataset.dessaltar) }, 'Vuelve a la lista para grabar'); ruta(); }));
    $('#flinks').onsubmit = async (e) => { e.preventDefault(); const g = (k) => $('#fl-' + k).value.trim(); await guardarF({ links: { instagram: g('instagram'), contenido: g('contenido'), notion: g('notion') } }, 'Guardado'); ruta(); };
  }


  // ---------- AT WORK desde el lado de Flor (pedido de Flor, 14/11) ----------
  // Todo el programa en una sola lista: qué está publicado, qué grabar primero y dónde está cada cosa.
  const CB_WS = 'https://drive.google.com/drive/folders/1MAmSBiOUgRV_Z-pKl1YEX9SzA_uBEeDY';
  const CB = {
    '12.3': { ws: 'Worksheet 1 · Reported Speech', vid: 'Clarity Bank 1.0, 1.A, 1.B y 1.C' },
    '12.2': { ws: 'Worksheet 2 · Conditionals', vid: 'Clarity Bank 2.0 a 2.5' },
    '11.3': { ws: 'Worksheet 3 · Modals', vid: 'Clarity Bank 3.0 a 3.5 (falta reeditar el 3.2)' },
    '12.5': { ws: 'Worksheet 4 · Passive Voice', vid: 'Sin video todavía (grabar el 4.1)' },
    '7.1': { ws: 'Worksheet 5 · Comparatives (para profundizar)', vid: 'Clarity Bank 5.1 (cortar el final)' }
  };
  function estadoClase(t, F, G) {
    const g = G.find((x) => x.t.id === t.id);
    if (!t.pronto) return { k: 'pub', pill: '<span class="pill ok">Publicada</span>', orden: 9 };
    if ((F.grabadas || []).includes(t.id)) return { k: 'grab', pill: '<span class="pill">Grabada · falta subirla</span>', orden: 5 };
    if ((F.salteadas || []).includes(t.id)) return { k: 'salt', pill: '<span class="pill">No la grabo</span>', orden: 8 };
    if (g && g.ya) return { k: 'urg', pill: '<span class="pill warn">Urgente</span>', orden: 0, g };
    if (g && g.quienes.length) return { k: 'prox', pill: '<span class="pill warn">La que sigue</span>', orden: 1, g };
    return { k: 'falta', pill: '<span class="pill">Por grabar</span>', orden: 3 };
  }
  V.atwork = {
    async html() {
      const b = await cargarBandeja();
      const F = Object.assign({ grabadas: [], salteadas: [] }, st.programa.flor || {});
      st._flor = F;
      const G = clasesPorGrabar(b, F);
      const nom1 = (n) => esc(String(n || '').split(' ')[0]);
      const clases = [];
      P.camino.forEach((m) => m.semanas.forEach((s) => s.tareas.forEach((t) => { if (/clase/.test(t.tipo) && !t.onb) clases.push({ t, m, s, e: estadoClase(t, F, G) }); })));
      const n = (k) => clases.filter((c) => c.e.k === k).length;
      const porGrabar = clases.filter((c) => ['urg', 'prox', 'falta'].includes(c.e.k));
      const g0 = G[0];
      // Dónde están tus alumnas: cuántas en cada etapa del recorrido
      const etapas = P.recorrido.map((r) => ({ r, quienes: [] }));
      b.activas.forEach((a) => { const w = semanaDe(a.perfil); if (!w) return; const i = w <= 2 ? 0 : w <= 4 ? 1 : w <= 8 ? 2 : w <= 12 ? 3 : w <= 16 ? 4 : 5; etapas[i].quienes.push({ a, w }); });
      const fila = (c) => {
        const { t, e } = c, lk = linkGrabar(F, t.id), cb = CB[t.id];
        const quien = e.g && e.g.quienes.length ? `<br><span class="muted small">${e.g.quienes.map((x) => nom1(x.a.nombre) + ' (M' + x.n + ')').join(', ')}</span>` : '';
        const botones = e.k === 'pub' ? (t.link ? `<a class="btn ghost sm" href="${esc(t.link)}" target="_blank" rel="noopener">Ver la clase</a>` : '') + ((F.publicadas || {})[t.id] ? `<button type="button" class="linkbtn small" data-publicar="${esc(t.id)}">Cambiar link</button>` : '')
          : e.k === 'grab' ? `<button type="button" class="btn sm" data-publicar="${esc(t.id)}">Ya la subí: pegar el link</button><button type="button" class="linkbtn small" data-desgrab="${esc(t.id)}">Deshacer</button>`
          : e.k === 'salt' ? `<button type="button" class="linkbtn small" data-dessaltar="${esc(t.id)}">Volver a la lista</button>`
          : `${lk ? `<a class="btn sm" href="${esc(lk)}" target="_blank" rel="noopener">🎬 Abrir todo para grabar</a><button type="button" class="linkbtn small" data-glink="${esc(t.id)}">Cambiar link</button>` : `<button type="button" class="btn ghost sm" data-glink="${esc(t.id)}">+ Link del material</button>`}<button type="button" class="btn ghost sm" data-grab="${esc(t.id)}">Ya la grabé</button><button type="button" class="linkbtn small" data-saltar="${esc(t.id)}">No la grabo</button>`;
        return `<li><div class="fbitem" style="flex-direction:row;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap"><span><b>${esc(t.texto)}</b> ${e.pill}${quien}
          ${cb ? `<br><span class="muted small">📄 ${esc(cb.ws)} · 🎥 ${esc(cb.vid)} · <a href="${CB_WS}" target="_blank" rel="noopener">Worksheets</a></span>` : ''}</span>
          <span class="row" style="gap:6px;flex-wrap:wrap;justify-content:flex-end">${botones}</span></div></li>`;
      };
      return `<div class="head"><div><span class="eyebrow">El programa desde tu lado</span><h1>AT WORK</h1></div></div>
<div class="grid g-3">
  <section class="card"><span class="eyebrow">Publicadas</span><span class="big">${n('pub')}</span><span class="muted small">de ${clases.length} clases del programa</span></section>
  <section class="card"><span class="eyebrow">Por grabar</span><span class="big">${porGrabar.length + (F.primero || []).filter((x) => !x.hecho).length}</span><span class="muted small">${(F.primero || []).filter((x) => !x.hecho).length ? (F.primero || []).filter((x) => !x.hecho).length + ' del onboarding · ' : ''}${n('urg')} urgentes · ${n('prox')} las que siguen</span></section>
  <section class="card"><span class="eyebrow">Grabadas, falta subir</span><span class="big">${n('grab')}</span><span class="muted small">${n('salt') ? n('salt') + ' que decidiste no grabar' : 'Subilas a la academia'}</span></section>
</div>
${primeroHTML(F)}
<section class="card feature"><span class="eyebrow">Lo próximo que grabás</span>
  ${g0 ? `<h2>${esc(g0.t.texto)}</h2><p class="small">${g0.ya ? 'Ya la necesitan: ' : 'La necesitan la semana que viene: '}${g0.quienes.map((x) => nom1(x.a.nombre)).join(', ')}.</p>
  <div class="row" style="gap:8px;flex-wrap:wrap">${linkGrabar(F, g0.t.id) ? `<a class="btn" href="${esc(linkGrabar(F, g0.t.id))}" target="_blank" rel="noopener">🎬 Abrir todo para grabar</a>` : `<button type="button" class="btn" data-glink="${esc(g0.t.id)}">+ Pegar el link del material</button>`}<button type="button" class="btn ghost" data-grab="${esc(g0.t.id)}">Ya la grabé</button></div>
  <p class="muted small">De a una. Cuando la grabes, la siguiente sube sola a este lugar.</p>`
  : '<h2>Ninguna alumna está esperando una clase sin grabar 🎉</h2><p class="muted small">Si querés adelantar, abajo están las que faltan, en orden del programa.</p>'}
</section>
<section class="card"><h3>Dónde están tus alumnas</h3>
  <ul class="dates">${etapas.map((x) => `<li><b>${esc(x.r.cuando)} · ${esc(x.r.etapa)}</b><span>${x.quienes.length ? x.quienes.map((q) => nom1(q.a.nombre)).join(', ') : '<span class="muted small">nadie</span>'}</span></li>`).join('')}</ul>
  <p class="muted small">Sale de la fecha de inicio de cada una. Por eso sabés qué clase necesitan primero.</p>
</section>
${P.camino.map((m) => { const cs = clases.filter((c) => c.m === m).sort((x, y) => x.e.orden - y.e.orden); if (!cs.length) return ''; const pend = cs.filter((c) => ['urg', 'prox', 'falta'].includes(c.e.k)).length;
  return `<details class="card"${pend ? ' open' : ''}><summary><b>${esc(m.titulo || m.nombre || m.mes || '')}</b> <span class="muted small">· ${cs.length - pend} de ${cs.length} listas${pend ? ' · ' + pend + ' por grabar' : ''}</span></summary><ul class="tasks">${cs.map(fila).join('')}</ul></details>`; }).join('')}
<section class="card"><h3>Material de apoyo</h3>
  <ul class="neg">
    <li><a href="${CB_WS}" target="_blank" rel="noopener">Worksheets para la app · AT WORK × Clarity Bank</a> <span class="muted small">(Drive)</span></li>
    <li><a href="#labs">Labs: el próximo lab y el registro de los anteriores</a></li>
    <li><span class="muted small">Pendientes del Clarity Bank: reeditar el 3.2, grabar Passive 4.1, cortar el final del 5.1.</span></li>
  </ul>
</section>`;
    },
    mount() { montarGrabar(); }
  };
  function montarGrabar() {
    const tx = (id) => ((P.camino.flatMap((m) => m.semanas.flatMap((x) => x.tareas)).find((t) => t.id === id) || {}).texto || '');
    const sacar = (k, id) => (st._flor[k] || []).filter((x) => x !== id);
    $$('[data-glink]').forEach((b) => (b.onclick = async () => { if (await pegarLinkGrabar(b.dataset.glink)) ruta(); }));
    $$('[data-grab]').forEach((b) => (b.onclick = async () => { await guardarF({ grabadas: [...(st._flor.grabadas || []), b.dataset.grab] }, '✓ Grabada: ' + tx(b.dataset.grab)); ruta(); }));
    $$('[data-desgrab]').forEach((b) => (b.onclick = async () => { await guardarF({ grabadas: sacar('grabadas', b.dataset.desgrab) }, 'Vuelve a la lista para grabar'); ruta(); }));
    $$('[data-saltar]').forEach((b) => (b.onclick = async () => { await guardarF({ salteadas: [...(st._flor.salteadas || []), b.dataset.saltar] }, 'Sale de tu lista para grabar'); ruta(); }));
    $$('[data-dessaltar]').forEach((b) => (b.onclick = async () => { await guardarF({ salteadas: sacar('salteadas', b.dataset.dessaltar) }, 'Vuelve a la lista para grabar'); ruta(); }));
  }

  // ---------- Mi camino desde tu lado (Flor, 21/11) ----------
  // 1) Ver Mi camino EXACTO como lo ve una alumna (Lab o Private, en la semana que elijas).
  // 2) Editarlo: ocultar o mostrar tareas, cambiar el texto, el link de la clase, la worksheet o la nota, y dejar el porqué.
  //    Se guarda en programa.flor.camino y lo ven todas al momento (Mi camino, Mi semana y Flor AI).
  // 3) «Qué grabar»: un asesor con tu criterio, sin gastar créditos: urgencia por alumnas, sus patrones de error,
  //    si ya tienen worksheet o Clarity Bank para arrancar y si el material para grabar está listo.
  const TEMAS = {
    '6.3': /opini|i think|point of view|punto de vista/i,
    '6.4': /explic|explain|clarif|aclarar/i,
    '8.4': /desacuerdo|disagree|push ?back|decir que no/i,
    '8.5': /inesperad|unexpected|congel|freez|en blanco|preguntas?\b/i,
    '12.3': /reported|reportad|\bsaid\b|\btold\b|dijo|lo que dijo/i,
    '12.4': /error radar|accuracy|precisi/i,
    '12.5': /passive|pasiva/i,
    '12.6': /word famil|nominal|word form|sustantivo|adjetivo/i,
    '13.1': /listening|no entiend|comprensi|nativ/i,
    '13.2': /listening|no entiend|reuni.*entend|nativ/i,
    '14.1': /pronunci|sonido|stress|intelig|me piden que repita/i,
    '15.1': /miedo|no me animo|confian|bloque|insegur/i,
    '15.2': /en blanco|me callo|congel|freez/i,
    '16.1': /perfec|miedo a equivoc/i
  };
  const VEREDICTO = [[4, 'Grábala ya', 'warn'], [2, 'Esta semana o la próxima', 'warn'], [0.5, 'Pronto', ''], [-99, 'Puede esperar', 'ok']];
  function asesorGrabar(b, F, pats) {
    const out = [];
    for (const m of P._caminoBase) for (const s of m.semanas) for (const t of s.tareas) {
      if (!/clase/.test(t.tipo) || t.onb || !t.pronto || t.oculta || (F.grabadas || []).includes(t.id) || (F.salteadas || []).includes(t.id)) continue;
      const desde = Math.min(...s.s), motivos = [];
      const est = b.activas.map((a) => ({ a, n: semanaDe(a.perfil) })).filter((x) => x.n && !((x.a.perfil.camino_hecho || []).includes(t.id)));
      const ya = est.filter((x) => x.n >= desde), prox = est.filter((x) => x.n === desde - 1), cerca = est.filter((x) => x.n >= desde - 4 && x.n < desde - 1);
      const nom = (xs) => xs.map((x) => String(x.a.nombre || '').split(' ')[0]).join(', ');
      let pts = 3 * ya.length + 2 * prox.length + 0.5 * cerca.length;
      if (ya.length) motivos.push(`${nom(ya)} ${ya.length === 1 ? 'ya llegó' : 'ya llegaron'} a esta clase (semana ${desde})`);
      if (prox.length) motivos.push(`${nom(prox)} ${prox.length === 1 ? 'llega' : 'llegan'} la semana que viene`);
      if (cerca.length) motivos.push(`${nom(cerca)} ${cerca.length === 1 ? 'llega' : 'llegan'} en menos de un mes`);
      const re = TEMAS[t.id];
      const conPatron = re ? [...new Set(pats.filter((p) => re.test(p.patron || '') && !/super|resuel/i.test(p.estado || '')).map((p) => p.alumna_id))] : [];
      if (conPatron.length) {
        pts += Math.min(3, conPatron.length);
        const nn = conPatron.map((id) => (b.al.find((x) => x.id === id) || {}).nombre).filter(Boolean).map((n) => n.split(' ')[0]);
        motivos.push(`Es un patrón de error de ${nn.join(', ') || conPatron.length + ' alumnas'}: la necesitan aunque no estén en esa semana`);
      }
      if (linkGrabar(F, t.id)) { pts += 1; motivos.push('El material para grabar ya está listo'); } else motivos.push('Falta el material para grabar (prompter, presentación)');
      const cubierta = t.ws || (t.cb || []).length;
      if (cubierta) { pts -= 1.5; motivos.push('Mientras tanto ya tienen ' + (t.ws ? 'worksheet' : '') + (t.ws && (t.cb || []).length ? ' y ' : '') + ((t.cb || []).length ? 'teoría del Clarity Bank' : '') + ': puede esperar un poco más'); }
      if (!est.length && !conPatron.length) motivos.push('Ninguna alumna activa la necesita todavía');
      const v = VEREDICTO.find(([min]) => pts >= min);
      out.push({ t, m, desde, pts, v, motivos });
    }
    return out.sort((x, y) => y.pts - x.pts || x.desde - y.desde);
  }
  function vistaComoAlumna(formato, semana) {
    const p0 = st.perfil, a0 = st.admin, e0 = st._entregas;
    const d = new Date(); d.setDate(d.getDate() - 7 * ((semana || 1) - 1));
    st.perfil = { ...p0, rol: 'alumna', formato, camino_hecho: [], onboarding: [], fecha_inicio: semana ? diaISO(d) : null };
    const c0 = P.camino; P.camino = P.caminoAlumnas;
    st.admin = false; st._entregas = {};
    try { return V.camino.html(); } finally { st.perfil = p0; st.admin = a0; st._entregas = e0; P.camino = c0; }
  }
  V.micamino = {
    async html() {
      const F = Object.assign({ grabadas: [], salteadas: [] }, st.programa.flor || {});
      st._flor = F;
      const mc = st._mc = Object.assign({ modo: 'editar', fmt: 'LAB', sem: 0, filtro: 'todo' }, st._mc || {});
      const C = F.camino || {}, ocultas = C.ocultas || {}, cambios = C.cambios || {}, notas = C.notas || {};
      const tareas = P._caminoBase.flatMap((m) => m.semanas.flatMap((s) => s.tareas));
      const nOc = tareas.filter((t) => t.oculta).length, nCa = Object.keys(cambios).filter((id) => tareas.some((t) => t.id === id)).length;
      const nPr = tareas.filter((t) => /clase/.test(t.tipo) && t.pronto && !t.oculta).length;
      let b = null, pats = [];
      try { b = await cargarBandeja(); pats = (await Promise.all(b.al.filter((a) => a.rol !== 'admin' && a.activa !== false).map((a) => DB.patrones(a.id).catch(() => [])))).flat(); } catch (e) { console.error(e); }
      const sug = b ? asesorGrabar(b, F, pats) : [];
      st._mcSug = sug;
      const tabs = `<div class="row" style="gap:6px;flex-wrap:wrap">${[['editar', '✏️ Editar mi camino'], ['alumna', '👀 Verlo como alumna'], ['grabar', '🎬 Qué grabar']].map(([k, l]) => `<button type="button" class="btn ${mc.modo === k ? '' : 'ghost'} sm" data-mcmodo="${k}">${l}</button>`).join('')}</div>`;
      const head = `<div class="head"><div><span class="eyebrow">El recorrido de tus alumnas, desde tu lado</span><h1>Mi camino</h1></div></div>
<p class="muted intro">Lo que cambias acá lo ven todas tus alumnas al momento: en Mi camino, en Mi semana y en Flor AI. Nada toca el código.</p>
<div class="grid g-3">
  <section class="card"><span class="eyebrow">Tareas en el camino</span><span class="big">${tareas.length - nOc}</span><span class="muted small">${nOc ? nOc + ' ocultas por ti' : 'ninguna oculta'}</span></section>
  <section class="card"><span class="eyebrow">Clases en grabación</span><span class="big">${nPr}</span><span class="muted small">las alumnas ven «se publica pronto»</span></section>
  <section class="card"><span class="eyebrow">Cambios tuyos</span><span class="big">${nCa}</span><span class="muted small">sobre el camino original</span></section>
</div>
<section class="card">${tabs}</section>`;

      if (mc.modo === 'alumna') {
        return head + `<section class="card"><div class="row" style="gap:10px;flex-wrap:wrap;align-items:flex-end">
  <div class="field" style="margin:0"><label for="mc-fmt">Formato</label><select id="mc-fmt"><option value="LAB" ${mc.fmt === 'LAB' ? 'selected' : ''}>Lab</option><option value="1:1" ${mc.fmt === '1:1' ? 'selected' : ''}>Private</option></select></div>
  <div class="field" style="margin:0"><label for="mc-sem">Está en la semana</label><select id="mc-sem"><option value="0">Sin fecha de inicio</option>${[...Array(20)].map((_, i) => `<option value="${i + 1}" ${mc.sem === i + 1 ? 'selected' : ''}>Semana ${i + 1}</option>`).join('')}</select></div>
</div><p class="muted small" style="margin-top:8px">Es exactamente su pantalla, con tus cambios. Los links funcionan; los botones de subir y las tildes están apagados para que no se te cargue nada a ti.</p></section>
<div class="mc-prev">${vistaComoAlumna(mc.fmt, mc.sem)}</div>`;
      }

      if (mc.modo === 'grabar') {
        const fila = (x, i) => `<li><div class="fbitem" style="gap:6px"><div class="row between" style="gap:8px;flex-wrap:wrap"><span><b>${i + 1}. ${esc(x.t.texto)}</b> <span class="pill ${x.v[2]}">${x.v[1]}</span></span>
          <span class="row" style="gap:6px;flex-wrap:wrap">${linkGrabar(F, x.t.id) ? `<a class="btn sm" href="${esc(linkGrabar(F, x.t.id))}" target="_blank" rel="noopener">🎬 Abrir todo para grabar</a>` : `<button type="button" class="btn ghost sm" data-glink="${esc(x.t.id)}">+ Link del material</button>`}<button type="button" class="btn ghost sm" data-grab="${esc(x.t.id)}">Ya la grabé</button><button type="button" class="linkbtn small" data-saltar="${esc(x.t.id)}">No la grabo</button></span></div>
          <ul class="small" style="margin:0;padding-left:18px">${x.motivos.map((r) => `<li>${esc(r)}</li>`).join('')}</ul></div></li>`;
        return head + `<section class="card feature"><span class="eyebrow">Flor AI para ti · qué grabar</span>
  ${sug.length ? `<h2>Grabá primero: ${esc(sug[0].t.texto)}</h2><p class="small">${esc(sug[0].motivos[0] || '')}.</p>` : '<h2>No hay clases pendientes de grabar 🎉</h2>'}
  <p class="muted small">Ordena con tu criterio: primero las que tus alumnas ya necesitan, después las que son un patrón de error de alguna, y baja las que ya tienen worksheet o Clarity Bank para arrancar. No gasta créditos. Si quieres pensarlo con más contexto, cópialo y pégalo en Claude.</p>
  <div class="row"><button type="button" class="btn ghost sm" id="mc-claude">Copiar para Claude</button></div></section>
${sug.length ? `<section class="card"><ul class="tasks">${sug.map(fila).join('')}</ul></section>` : ''}
${nOc ? `<p class="muted small">Las clases que ocultaste no entran en esta lista.</p>` : ''}`;
      }

      // Modo edición
      const filtro = (t) => mc.filtro === 'todo' || (mc.filtro === 'grab' && /clase/.test(t.tipo) && t.pronto) || (mc.filtro === 'oc' && t.oculta) || (mc.filtro === 'ed' && cambios[t.id]) || (mc.filtro === 'sinpb' && /clase/.test(t.tipo) && !t.onb && !entregaDe(t));
      const filaEd = (t) => {
        const c = cambios[t.id] || {}, o = t._o || {};
        const pills = (t.oculta ? '<span class="pill bad">Oculta</span> ' : '') + (/clase/.test(t.tipo) && !t.onb ? (t.pronto ? (t.antes ? '<span class="pill warn">Por grabar · ya la ven (con su worksheet)</span>' : '<span class="pill warn">Por grabar · solo la ves tú</span>') : '<span class="pill ok">Publicada · la ven</span>') : '') + (cambios[t.id] ? ' <span class="pill">Editada</span>' : '');
        const lkClase = t.onb ? (P.onbLinks.LAB || {})[t.onb] : t.link;
        const links = [url(lkClase) ? `<a class="linkbtn small" href="${esc(lkClase)}" target="_blank" rel="noopener">Ver clase ↗</a>` : '', url(t.ws) ? `<a class="linkbtn small" href="${esc(t.ws)}" target="_blank" rel="noopener">📄 Worksheet ↗</a>` : '', (t.cb || []).length ? `<span class="muted small">📚 ${esc(t.cbNombre || 'Clarity Bank')} (${t.cb.length})</span>` : '', linkGrabar(F, t.id) && t.pronto ? `<a class="linkbtn small" href="${esc(linkGrabar(F, t.id))}" target="_blank" rel="noopener">🎬 Material para grabar ↗</a>` : ''].filter(Boolean).join(' ');
        return `<li class="mc-t${t.oculta ? ' mc-oc' : ''}" data-mct="${esc(t.id)}"><div class="fbitem" style="gap:4px">
  <div class="row between" style="gap:8px;flex-wrap:wrap;align-items:flex-start"><span><span class="muted small">${esc(t.id)}</span> <b>${esc(t.texto)}</b> ${pills}</span>
    <span class="row" style="gap:8px;flex-wrap:wrap"><label class="small"><input type="checkbox" data-mcver="${esc(t.id)}" ${t.oculta ? '' : 'checked'}> Se muestra</label><button type="button" class="btn ghost sm" data-mced="${esc(t.id)}">Editar</button>${cambios[t.id] ? `<button type="button" class="linkbtn small" data-mcorig="${esc(t.id)}">Volver al original</button>` : ''}</span></div>
  <span class="where muted small">${esc(t.donde)} ${links}</span>
  ${/clase|evidencia|practica|material/.test(t.tipo) && !t.onb ? (() => { const en = entregaDe(t); return en ? `<span class="small">📤 La alumna ve: «${esc(en.label)}»</span>` : `<span class="small">⚠️ Sin nada para subir${/clase/.test(t.tipo) ? ': esta clase no tiene playbook ni worksheet' : ''}</span>`; })() : ''}
  ${t.nota ? `<span class="muted small">Nota para la alumna: ${esc(t.nota)}</span>` : ''}
  ${notas[t.id] ? `<span class="small">🔒 Por qué (solo tú): ${esc(notas[t.id])}</span>` : ''}
  <form class="mc-form grid" data-mcf="${esc(t.id)}" hidden novalidate>
    <div class="field"><label>Texto que ve la alumna</label><input class="f-texto" type="text" value="${esc(t.texto)}"><small class="muted">Original: ${esc(o.texto || '')}</small></div>
    ${/clase/.test(t.tipo) && !t.onb ? `<div class="field"><label>Link de la clase (academia)</label><input class="f-link" type="url" value="${esc(url(t.link) || '')}" placeholder="https://academy.breakingbarriers.site/…"><small class="muted">Si pegas el link, la clase queda publicada. Vacío: sin link.</small></div>
    <label class="small"><input type="checkbox" class="f-pronto" ${t.pronto ? 'checked' : ''}> Todavía no está grabada</label>
    <label class="small"><input type="checkbox" class="f-antes" ${t.antes ? 'checked' : ''}> Mostrársela a las alumnas antes de grabarla (solo si ya tiene worksheet o teoría para hacer)</label>` : ''}
    <div class="field"><label>Worksheet (link /copy)</label><input class="f-ws" type="url" value="${esc(url(t.ws) || '')}" placeholder="https://docs.google.com/document/d/…/copy"></div>
    <div class="field"><label>Qué sube la alumna</label><select class="f-sube">${[['', 'Automático (según tenga playbook o worksheet)'], ['playbook', 'Su playbook'], ['worksheet', 'Su worksheet'], ['tarea', 'Su tarea'], ['no', 'Nada: esta clase no tiene playbook']].map(([k, l]) => `<option value="${k}" ${(t.sube || '') === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    <div class="field"><label>Nota para la alumna (opcional)</label><textarea class="f-nota" rows="2">${esc(t.nota || '')}</textarea></div>
    <div class="field"><label>Por qué lo cambias (solo lo ves tú)</label><input class="f-por" type="text" value="${esc(notas[t.id] || '')}"></div>
    <div class="row"><button class="btn sm" type="submit">Guardar</button><button type="button" class="linkbtn small f-x">Cancelar</button></div>
  </form></div></li>`;
      };
      const cuerpo = P._caminoBase.map((m) => {
        const sems = m.semanas.map((s) => { const ts = s.tareas.filter(filtro); return ts.length ? `<div class="semana"><b class="semtit"><span>SEMANA${s.s.length > 1 ? 'S' : ''} ${s.s.join(' Y ')}</span> ${esc(s.titulo)}</b><ul class="tasks">${ts.map(filaEd).join('')}</ul></div>` : ''; }).join('');
        return sems ? `<details class="card mes" open><summary><span class="mesnum"><small>MÓDULO</small>${m.n}</span><span class="mestit"><h2>${esc(m.titulo)}</h2></span></summary>${sems}</details>` : '';
      }).join('');
      return head + `<section class="card"><span class="eyebrow">Arriba de su camino</span><h3>Video «Cómo usar tu camino»</h3>
  <form id="mc-video-f" class="row" style="gap:8px;flex-wrap:wrap;align-items:flex-end" novalidate><div class="field" style="margin:0;flex:1;min-width:240px"><label for="mc-video">Link del video (Drive, YouTube o Vimeo)</label><input id="mc-video" type="url" value="${esc(C.video || '')}" placeholder="https://drive.google.com/file/d/…"></div><button class="btn sm" type="submit">Guardar</button></form>
  <p class="muted small" style="margin-top:6px">${C.video ? 'Ya lo ven arriba de Mi camino.' : 'Mientras no lo pegues, ven los pasos por escrito.'} Si es de Drive, compártelo «cualquier persona con el link · lector».</p></section>
<section class="card"><div class="row" style="gap:10px;flex-wrap:wrap;align-items:flex-end"><div class="field" style="margin:0"><label for="mc-filtro">Mostrar</label><select id="mc-filtro">${[['todo', 'Todo el camino'], ['grab', 'Clases en grabación'], ['oc', 'Lo que ocultaste'], ['ed', 'Lo que editaste'], ['sinpb', 'Clases sin playbook ni worksheet']].map(([k, l]) => `<option value="${k}" ${mc.filtro === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div></div>
  <p class="muted small" style="margin-top:8px">Destilda «Se muestra» para sacar una tarea del camino de todas (Flor AI tampoco la recomienda). Con «Editar» cambias lo que ven y dejas el porqué.</p></section>
${cuerpo || '<section class="card"><p class="muted">Nada para mostrar con este filtro.</p></section>'}`;
    },
    mount() {
      const view = $('#app .view'); if (!view) return;
      montarGrabar();
      const prev = $('.mc-prev', view);
      if (prev) { $$('input, [data-subir]', prev).forEach((x) => { x.disabled = true; }); $$('.entrega', prev).forEach((x) => x.remove()); }
      const C = () => Object.assign({ ocultas: {}, cambios: {}, notas: {} }, JSON.parse(JSON.stringify((st._flor || {}).camino || {})));
      const guardarC = async (c, msg) => { await guardarF({ camino: c }, msg); st.programa.flor = st._flor; ruta(); };
      const sel = (id, k) => { const s = $('#' + id); if (s) s.onchange = () => { st._mc[k] = k === 'sem' ? +s.value : s.value; ruta(); }; };
      sel('mc-fmt', 'fmt'); sel('mc-sem', 'sem'); sel('mc-filtro', 'filtro');
      const fv = $('#mc-video-f');
      if (fv) fv.onsubmit = (e) => { e.preventDefault(); const u = $('#mc-video').value.trim(); if (u && !url(u)) return toast('El link tiene que empezar con https://', true); const c = C(); if (u) c.video = u; else delete c.video; guardarC(c, u ? '✓ Video guardado: ya lo ven arriba de Mi camino' : 'Video quitado'); };
      view.addEventListener('click', async (e) => {
        const m = e.target.closest('[data-mcmodo]'); if (m) { st._mc.modo = m.dataset.mcmodo; return ruta(); }
        const ed = e.target.closest('[data-mced]');
        if (ed) { const f = $(`form[data-mcf="${ed.dataset.mced}"]`, view); f.hidden = !f.hidden; if (!f.hidden) $('.f-texto', f).focus(); return; }
        if (e.target.closest('.f-x')) { e.target.closest('form').hidden = true; return; }
        const og = e.target.closest('[data-mcorig]');
        if (og) { if (!confirm('¿Volver esta tarea a como estaba en el programa original?')) return; const c = C(); delete c.cambios[og.dataset.mcorig]; delete c.notas[og.dataset.mcorig]; return guardarC(c, 'Volvió al original'); }
        if (e.target.id === 'mc-claude') {
          const txt = 'Soy Flor, directora de AT WORK. Ayúdame a decidir qué clase grabar primero esta semana (de a una, sin llenarme la agenda). Esto es lo que dice mi app, ordenado con mi criterio:\n\n' +
            (st._mcSug || []).map((x, i) => `${i + 1}. ${x.t.texto} (semana ${x.desde}) · ${x.v[1]}\n   - ${x.motivos.join('\n   - ')}`).join('\n') +
            '\n\nDecime cuál grabo primero y por qué, y cuáles mando a «después».';
          (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => toast('Copiado. Pégalo en Claude.'), () => prompt('Copia este texto:', txt));
        }
      });
      view.addEventListener('change', async (e) => {
        const v = e.target.closest('[data-mcver]'); if (!v) return;
        const id = v.dataset.mcver, c = C();
        if (v.checked) { delete c.ocultas[id]; return guardarC(c, 'Se muestra otra vez: ' + textoBase(id)); }
        const por = prompt('¿Por qué la ocultas? (solo lo ves tú, opcional)', c.notas[id] || '');
        if (por == null) { v.checked = true; return; }
        c.ocultas[id] = textoBase(id); if (por.trim()) c.notas[id] = por.trim();
        guardarC(c, 'Oculta para todas: ' + textoBase(id));
      });
      view.addEventListener('submit', async (e) => {
        const f = e.target.closest('form.mc-form'); if (!f) return;
        e.preventDefault();
        const id = f.dataset.mcf, t = P._caminoBase.flatMap((m) => m.semanas.flatMap((s) => s.tareas)).find((x) => x.id === id); if (!t) return;
        const o = t._o, c = C(), n = {};
        const val = (k) => { const el = $('.f-' + k, f); return el ? (el.type === 'checkbox' ? el.checked : el.value.trim()) : undefined; };
        const texto = val('texto'), link = val('link'), ws = val('ws'), nota = val('nota'), pronto = val('pronto'), por = val('por');
        if ([link, ws].some((u) => u && !url(u))) return toast('Los links tienen que empezar con https://', true);
        if (link && !link.startsWith(ACADEMIA)) return toast('El link de la clase tiene que ser de la academia (' + ACADEMIA + '…)', true);
        if (!texto) return toast('El texto no puede quedar vacío.', true);
        if (texto !== o.texto) n.texto = texto;
        if (link !== undefined && link !== (url(t.link) || '')) n.link = link;
        if (ws !== (url(t.ws) || '')) n.ws = ws;
        if (nota !== (t.nota || '')) n.nota = nota;
        if (pronto !== undefined && pronto !== !!t.pronto) n.pronto = pronto;
        const sube = val('sube');
        if (sube !== (t.sube || '')) n.sube = sube;
        const antes = val('antes');
        if (antes !== undefined && antes !== !!t.antes) n.anticipo = antes;
        const prev = c.cambios[id] || {}, junto = { ...prev, ...n };
        // Lo que quedó igual al original no se guarda como cambio.
        ['texto', 'ws', 'nota'].forEach((k) => { if ((junto[k] || '') === (o[k] || '')) delete junto[k]; });
        if ('link' in junto && (junto.link || '') === (o.link || '')) delete junto.link;
        if ('pronto' in junto && !!junto.pronto === !!o.pronto && !('link' in junto)) delete junto.pronto;
        if ('anticipo' in junto && !!junto.anticipo === !!o.anticipo0) delete junto.anticipo;
        if ('sube' in junto && !junto.sube) delete junto.sube;
        delete junto.de;
        if (Object.keys(junto).length) c.cambios[id] = { ...junto, de: o.texto }; else delete c.cambios[id];
        if (por) c.notas[id] = por; else delete c.notas[id];
        guardarC(c, '✓ Guardado. Ya lo ven tus alumnas.');
      });
    }
  };
  const textoBase = (id) => ((P._caminoBase || P.camino).flatMap((m) => m.semanas.flatMap((x) => x.tareas)).find((t) => t.id === id) || {}).texto || id;

  // ---------- Contenido (pedido de Flor, 14/11) ----------
  // Lo de hoy, tu semana circular (YouTube → email → reels y carruseles que llevan al video),
  // ideas que salen de tus clases y a quién pedirle testimonio. Las piezas se arman con Claude (tu plan), no gastan créditos de la app.
  const LOOP = [['yt', '🎬 Grabar el video de YouTube de la semana'], ['r1', 'Reel hablado 1'], ['r2', 'Reel hablado 2'], ['c1', 'Carrusel 1'], ['c2', 'Carrusel 2'], ['st', 'Stories o research (un día)']];
  const pedidoContenido = (r, nombreTrabajo) => `Proyecto Contenido y marca. Con lo que pasó en esta clase, armame UNA pieza de Instagram con mis reglas:
- Elegí UN momento real de la clase y decime qué TIPO de pieza da mejor: EDUCA/VALOR (algo concreto que usa mañana en su reunión), DEMANDA (cambia una creencia: cómo lo hace hoy, cómo podría ser y qué cambió en la alumna), CRECIMIENTO (un formato viral de una referente puesto en su realidad) o INSPIRA (mi historia, mi forma de trabajar). Y si va como carrusel o reel hablado. Si no da para una pieza fuerte, decímelo y no la armes.
- Le habla a mi clienta ideal: mujer profesional B1-B2 que YA trabaja en inglés en relación de dependencia (no dueña de empresa ni emprendedora). Todo en femenino y con TÚ.
- Hook: la ESTRUCTURA de un hook validado de una referente, no su texto; la escena es mía.
- CTA según el tipo: valor → «guárdalo» o «sígueme»; crecimiento → «sígueme» o mi video de YouTube; demanda → ninguno o una pregunta; inspira → una pregunta. READY solo si estoy en mi semana de puertas abiertas (te aviso).
- La alumna es anónima (${nombreTrabajo}): sin su nombre, sin empresas, sin detalles que la identifiquen ni que solo le sirvan a ella. Nada de citas textuales suyas salvo que yo tenga su ok por escrito.
- Carrusel: placas una por línea y el caption. Reel: prompter corto y caption. Las historias del día, aparte.
- Auditala según su tipo hasta 9/10 o más.

Resumen de la clase (${r.fecha}), solo para que entiendas qué pasó:
${String(r.texto || '').replace(/^\s*[¡!]?\s*hola[^\n]*\n/i, '')}`;
  const pedidoTestimonio = (ap) => `Hola ${ap}! Estoy juntando historias reales de alumnas de AT WORK y me encantaría que la tuya esté. ¿Me contarías en 3 o 4 líneas (o en un audio de un minuto) cómo te sentías al hablar en inglés en el trabajo cuando empezaste, qué cambió y una situación concreta en la que lo notaste? Si te animas a grabarlo en video, mejor, pero escrito está perfecto. ¡Gracias! 💙`;
  V.contenido = {
    async html() {
      const F = Object.assign({ contenido: {}, loop: {}, testimonios: {} }, st.programa.flor || {});
      st._flor = F;
      const hoy = new Date(), hoyI = diaISO(hoy), lun = DB.lunes();
      const hace7 = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10);
      const finSig = (() => { const d = new Date(lun + 'T12:00:00'); d.setDate(d.getDate() + 13); return diaISO(d); })();
      const [hd, b, res, wins, semC] = await Promise.all([DB.hoyFlor ? DB.hoyFlor(hoyI).catch(() => []) : [], cargarBandeja().catch(() => null), DB.todosResumenes ? DB.todosResumenes().catch(() => []) : [], DB.winsComunidad().catch(() => []), DB.contenidoRango ? DB.contenidoRango(lun, finSig).catch(() => []) : []]);
      st._semC = semC || [];
      st._pub = DB.publicados ? await DB.publicados().catch(() => []) : [];
      st._hooks = DB.hooksValidados ? await DB.hooksValidados().catch(() => []) : [];
      // Archivo: el mes que se está mirando (0 = este mes).
      st._cMes = st._cMes || 0;
      const mB = new Date(); mB.setDate(1); mB.setMonth(mB.getMonth() + st._cMes);
      st._mesIni = diaISO(mB);
      st._mesC = DB.contenidoRango ? await DB.contenidoRango(st._mesIni, diaISO(new Date(mB.getFullYear(), mB.getMonth() + 1, 0))).catch(() => []) : [];
      st._hoyD = hd || [];
      const porId = {}; ((b && b.activas) || []).forEach((a) => { if (a.perfil && a.perfil.id) porId[a.perfil.id] = a; });
      const nom1 = (n) => String(n || '').split(' ')[0];
      const apodo = (a) => (a.perfil && a.perfil.apodo) || nom1(a.nombre);
      // Ideas de clases (Flor, 18/11): solo alumnas que encajan con la clienta ideal, una por clase (los labs y las clases grupales no se repiten), sin saludos.
      const FUERA = /rossi|maribel|luz ca[ñn]as|roberto/i;
      const vistos = new Set();
      const recientes = (res || []).filter((r) => r.fecha >= hace7 && porId[r.alumna_id] && !FUERA.test(porId[r.alumna_id].nombre || '') && !/decorad|dise[ñn]o de interiores/i.test((porId[r.alumna_id].perfil || {}).trabajo || ''))
        .sort((x, y) => (x.fecha < y.fecha ? 1 : -1))
        .filter((r) => { const k1 = r.alumna_id + '|' + r.fecha, k2 = r.fecha + '|' + String(r.texto || '').replace(/^[^\n]*\n/, '').slice(0, 160); if (vistos.has(k1) || vistos.has(k2)) return false; vistos.add(k1); vistos.add(k2); return true; });
      const ideaDe = (r) => { const ls = String(r.texto || '').split('\n').map((x) => x.trim()).filter((x) => x && !/^[¡!]?\s*hola\b/i.test(x) && !/^[#*\-–]*\s*[A-ZÁÉÍÓÚÑ ·]{6,}:?$/.test(x)); const t = (ls[0] || r.asunto || '').replace(/^(hoy|en la clase del \w+)\s*/i, ''); if (t.length <= 170) return t; const c = t.slice(0, 170); return c.slice(0, c.lastIndexOf(' ')) + '…'; };
      const corto = (t, n) => { t = String(t || '').split(/[.;\n]/)[0]; if (t.length <= n) return t; const c = t.slice(0, n); return c.slice(0, c.lastIndexOf(' ')) + '…'; };
      st._resC = recientes; st._porIdC = porId;
      const L = F.loop[lun] || {};
      const hechosLoop = LOOP.filter(([k]) => L[k]).length;
      const dias = [...Array(7)].map((_, i) => { const d = new Date(lun + 'T12:00:00'); d.setDate(d.getDate() + i); return d; });
      const hechosDias = dias.filter((d) => F.contenido[diaISO(d)]).length;
      // Testimonios: alumnas con 4 semanas o más, sin pedido en los últimos 60 días. Primero las que tienen un win.
      const T = F.testimonios || {};
      const winDe = (a) => (wins || []).filter((w) => w.nombre === a.nombre && w.wins).sort((x, y) => (x.semana < y.semana ? 1 : -1))[0];
      const cand = ((b && b.activas) || []).filter((a) => !/rossi|maribel|roberto/i.test(a.nombre || '')).map((a) => ({ a, w: semanaDe(a.perfil), t: T[a.email] || {}, win: winDe(a) }))
        .filter((x) => x.w && x.w >= 4 && !x.t.recibido && !(x.t.pedido && Date.now() - new Date(x.t.pedido) < 60 * 864e5))
        .sort((x, y) => (!!y.win - !!x.win) || (y.w - x.w));
      const pedidas = ((b && b.activas) || []).filter((a) => (T[a.email] || {}).pedido && !(T[a.email] || {}).recibido);
      const recibidas = ((b && b.activas) || []).filter((a) => (T[a.email] || {}).recibido);
      st._cand = cand;
      return `<div class="head"><div><span class="eyebrow">Tu semana de Instagram, ya pensada por el método de Ann</span><h1>Contenido</h1></div></div>
${contenidoApp(hoyI, lun)}
<details class="card c-mas"><summary><h3 style="display:inline">Tu semana circular, ideas de tus clases y testimonios</h3></summary>
<section class="card"><div class="row between"><h3>Tu semana circular</h3><span class="muted small">${hechosLoop} de ${LOOP.length}</span></div>
  <p class="muted small">Un video largo por semana y todo lo demás lleva a esa misma idea: dos reels, dos carruseles y un día de stories. De martes a sábado. (El email queda para cuando arranque el email marketing.)</p>
  <div class="hab-list">${LOOP.map(([k, l]) => `<button type="button" class="hab${L[k] ? ' on' : ''}" data-loop="${k}" aria-pressed="${!!L[k]}"><span class="hab-box" aria-hidden="true">✓</span><span class="hab-t">${esc(l)}</span></button>`).join('')}</div>
  <div class="row" style="gap:10px;margin-top:10px"><span class="big">${hechosDias}</span><span class="muted small">días con algo publicado esta semana</span></div>
  <div class="dias" id="cdias">${dias.map((d) => `<button type="button" data-dia="${diaISO(d)}" aria-pressed="${!!F.contenido[diaISO(d)]}" title="${fecha(diaISO(d), { weekday: 'long', day: 'numeric' })}">${d.toLocaleDateString('es', { weekday: 'short' }).slice(0, 2)}<br>${d.getDate()}</button>`).join('')}</div>
  <p class="muted small">Tocá el día cuando publicás. <a href="https://app.notion.com/p/4155708d644881f5bd88c7664cf930a6" target="_blank" rel="noopener">Mi plan de YouTube</a> · <a href="https://app.notion.com/p/fc35708d644883bf9a3e07edd62e7e62" target="_blank" rel="noopener">Calendario en Notion</a></p>
</section>
<section class="card"><h3>Ideas que salen de tus clases de esta semana</h3>
  <p class="muted small">Una por clase, solo de alumnas que son tu clienta ideal. Tocá «Copiar pedido» y pegalo en Claude (proyecto Contenido y marca): te dice si da para una pieza fuerte y, si da, te la arma anónima, conectada con la idea de la semana y auditada.</p>
  ${recientes.length ? `<ul class="tasks">${recientes.map((r, i) => { const a = porId[r.alumna_id]; const pr = corto(a.perfil.trabajo, 70); return `<li><div class="fbitem" style="flex-direction:row;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:flex-start"><span style="flex:1;min-width:220px"><b>${esc(apodo(a))} · ${fecha(r.fecha, { weekday: 'short', day: 'numeric' })}</b>${pr ? ` <span class="muted small">· ${esc(pr)}</span>` : ''}<br><span class="small">${esc(ideaDe(r))}</span></span><button type="button" class="btn ghost sm" data-cpedido="${i}">Copiar pedido</button></div></li>`; }).join('')}</ul>`
  : '<p class="muted small">Todavía no hay resúmenes de clase de esta semana.</p>'}
</section>
<section class="card"><div class="row between"><h3>Testimonios</h3><span class="muted small">${recibidas.length} recibidos · ${pedidas.length} pedidos</span></div>
  <p class="muted small">A partir de la semana 4, una por vez. Primero las que acaban de contar un win: es el mejor momento para pedírselo.</p>
  ${cand.length ? `<ul class="tasks">${cand.slice(0, 4).map((x, i) => `<li><div class="fbitem" style="flex-direction:row;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:flex-start"><span><b>${esc(apodo(x.a))}</b> <span class="muted small">${(() => { const n = String(x.a.nombre || '').split(' ').slice(0, 2).join(' '); return n && n !== apodo(x.a) ? '· ' + esc(n) + ' ' : ''; })()}· semana ${x.w}</span>${x.win ? `<br><span class="small">Su win: «${esc(String(x.win.wins).slice(0, 140))}»</span>` : ''}</span>
    <span class="row" style="gap:6px;flex-wrap:wrap;justify-content:flex-end"><button type="button" class="btn ghost sm" data-ctest="${i}">Copiar mensaje</button><button type="button" class="linkbtn small" data-tpedido="${esc(x.a.email)}">Ya se lo pedí</button></span></div></li>`).join('')}</ul>${cand.length > 4 ? `<p class="muted small">Y ${cand.length - 4} más. De a una.</p>` : ''}`
  : '<p class="muted small">Nadie para pedirle ahora.</p>'}
  ${pedidas.length ? `<p class="hab-sec">Esperando su testimonio</p><ul class="neg">${pedidas.map((a) => `<li class="row between"><span>${esc(nom1(a.nombre))} <span class="muted small">· se lo pediste el ${fecha(T[a.email].pedido)}</span></span><button type="button" class="linkbtn small" data-trecibido="${esc(a.email)}">Ya me lo mandó</button></li>`).join('')}</ul>` : ''}
</section>
</details>`;
    },
    mount() {
      const lun = DB.lunes();
      // Carruseles diseñados dentro de la app (Flor, 25/11): las 4 recetas del estudio, sus fotos y su marca.
      if (window.Carruseles && DB.guardarCarrusel) DB.fotosCarrusel().catch(() => []).then((fotos) => window.Carruseles.pintar(document, [...(st._hoyD || []), ...(st._semC || []), ...(st._mesC || [])], { guardar: DB.guardarCarrusel, subir: DB.subirFotoCarrusel, fotos }));
      // Auditor con el criterio de Ann: diagnóstico, hooks del banco validado y láminas reescritas, con un toque para aplicar.
      $$('[data-audir]').forEach((b) => (b.onclick = async () => {
        const sec = b.closest('[data-aud]'), res = $('.aud-res', sec), clave = sec.dataset.aud, fecha = sec.dataset.audf, key = clave + '|' + fecha;
        b.disabled = true; b.textContent = 'Auditando con el criterio de Ann… (puede tardar un minuto)'; res.innerHTML = '';
        try {
          const r = await DB.auditar({ clave, fecha, pedido: $('.aud-pedido', sec).value.trim() });
          const a = (r && r.auditoria) || {};
          const li = (xs) => (xs || []).map((t) => `<li>${esc(t)}</li>`).join('');
          res.innerHTML = `<div class="aud-diag"><p><b>${esc(a.clasificacion || '')}</b> · <b>${esc(a.puntaje || '')}/10</b></p>
            ${a.funciona && a.funciona.length ? `<p class="small"><b>Lo que ya funciona</b></p><ul class="small">${li(a.funciona)}</ul>` : ''}
            <p class="small"><b>El verdadero problema:</b> ${esc(a.problema || '')}</p><p class="small"><b>Dónde:</b> ${esc(a.donde || '')}</p>
            ${a.por_que && a.por_que.length ? `<ul class="small">${li(a.por_que)}</ul>` : ''}
            <p class="small"><b>El cambio:</b> ${esc(a.cambio || '')}</p></div>
          <p class="hab-sec">Hooks del banco validado</p>
          ${(a.hooks || []).map((h, i) => `<div class="aud-hook"><p class="aud-ht">${h.palabra && (h.pre || h.pill) ? `${esc(h.pre || '')} <b style="font-size:1.35em;letter-spacing:.02em">${esc(String(h.palabra).toUpperCase())}</b> ${esc(h.pill || '')}` : `<b>${esc(h.titulo || '')}</b> <i>${esc(h.titulo_i || '')}</i>`}${h.opciones ? `<br><span class="small">${String(h.opciones).split('\n').map((o) => `▢ ${esc(o)}`).join('<br>')}</span>` : ''}</p><p class="small muted">${esc(h.por_que || '')}${h.palabra ? ` · Palabra gigante: <b>${esc(String(h.palabra).toUpperCase())}</b>` : ''}${h.modelado_de ? `<br>Modelado de @${esc(String(h.modelado_de.cuenta || '').replace(/^@+/, ''))}: «${esc(h.modelado_de.hook || '')}»${h.modelado_de.link ? ` · <a href="${esc(h.modelado_de.link)}" target="_blank" rel="noopener">ver</a>` : ''}` : ''}</p><button type="button" class="btn ghost sm" data-audhook="${i}">Usar este hook en la portada</button></div>`).join('')}
          ${(a.laminas || []).length ? `<p class="hab-sec">Láminas que más frenan, reescritas</p>${a.laminas.map((l, i) => `<div class="aud-hook"><p class="small"><b>Lámina ${esc(l.n)}</b> · ${esc(l.por_que || '')}</p><p class="aud-ht"><b>${esc(l.titulo || '')}</b> <i>${esc(l.titulo_i || '')}</i>${l.cuerpo ? `<br><span class="small">${esc(l.cuerpo)}</span>` : ''}</p><button type="button" class="btn ghost sm" data-audlam="${i}">Aplicar en la lámina ${esc(l.n)}</button></div>`).join('')}` : ''}
          ${a.prompter ? `<p class="hab-sec">Prompter nuevo para grabar</p><div class="aud-hook">${a.pantalla ? `<p class="small"><b>Texto en pantalla:</b> ${esc(a.pantalla)}</p>` : ''}<pre class="aud-prom">${esc(a.prompter)}</pre><button type="button" class="btn sm" data-audprom>Usar este prompter</button></div>` : ''}
          ${a.cta ? `<p class="small"><b>CTA propuesto:</b> ${esc(a.cta)}</p>` : ''}
          ${a.proximo_paso ? `<p class="small"><b>Tu próximo paso:</b> ${esc(a.proximo_paso)}</p>` : ''}
          <p class="small muted aud-est"></p>`;
          const est = (t) => { const e = $('.aud-est', res); if (e) e.textContent = t; };
          $$('[data-audhook]', res).forEach((x) => (x.onclick = async () => { const h = a.hooks[+x.dataset.audhook]; const okA = window.Carruseles && (await window.Carruseles.aplicarAud(key, 0, h)); if (okA) {
            // El hook va a TODO el posteo (Flor, 25/11: «no lo aplica al posteo»): título del día, lámina 1 o texto en pantalla, y de qué hook validado sale.
            const pz = sec.closest('.pz'), hk = h.palabra && (h.pre || h.pill) ? [h.pre, String(h.palabra).toLowerCase(), h.pill].filter(Boolean).join(' ') : [h.pre, h.titulo, h.titulo_i].filter(Boolean).join(' ');
            const fila = [...(st._hoyD || []), ...(st._semC || []), ...(st._mesC || [])].filter((z) => z.clave === clave && z.fecha === fecha);
            const f0 = fila[0] || {}, pref = (String(f0.titulo || '').match(/^(Reel a cámara|Reel|Carrusel) · /) || [''])[0];
            let t2 = String(f0.texto2 || '');
            if (/^TEXTO EN PANTALLA:/m.test(t2)) t2 = t2.replace(/^TEXTO EN PANTALLA:.*$/m, 'TEXTO EN PANTALLA: ' + hk);
            else if (/^1 · .*$/m.test(t2)) t2 = t2.replace(/^1 · .*$/m, '1 · ' + [h.titulo, h.titulo_i].filter(Boolean).join(' / '));
            const m = h.modelado_de || {}, cuenta = String(m.cuenta || '').replace(/^@+/, '');
            const orig = cuenta && m.hook ? `HOOK MODELADO de @${cuenta} (banco de hooks validados): «${m.hook}»` : '';
            let det = String(f0.detalle || '');
            if (orig) det = /HOOK MODELADO de @[^«]*«[^»]*»/.test(det) ? det.replace(/HOOK MODELADO de @[^«]*«[^»]*»/, orig) : (det ? det.replace(/\s*$/, ' ') : '') + orig + '.';
            const cambios = { titulo: pref + hk, texto2: t2, detalle: det }; if (m.link) cambios.link = m.link;
            try { await DB.editarPieza(fecha, clave, cambios); fila.forEach((z) => Object.assign(z, cambios)); } catch (er2) { est('El diseño cambió, pero no pude guardar el título: ' + er2.message); return; }
            if (pz) {
              const h3 = pz.querySelector('.pz-cab h3'); if (h3) h3.textContent = hk;
              const pant = pz.querySelector('.pz-pantalla'); if (pant) pant.value = hk;
              const plc = pz.querySelector('[data-ced="placas"]'); if (plc) plc.value = plc.value.replace(/^1 · .*$/m, '1 · ' + [h.titulo, h.titulo_i].filter(Boolean).join(' / '));
              const pr = pz.querySelector('.crs'); if (pr) pr.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
            $$(`[data-cdia="${fecha}"] .cal-hook`).forEach((x) => { x.textContent = hk.length > 70 ? hk.slice(0, 69) + '…' : hk; });
          } est(okA ? 'Listo: el hook quedó en el posteo (título, portada y guion) y se guardó.' : 'Esta pieza todavía no tiene diseño: armalo primero.'); }));
          // Reel: el prompter nuevo reemplaza al de la pieza (Flor, 26/11).
          $$('[data-audprom]', res).forEach((x) => (x.onclick = async () => {
            const fila = [...(st._hoyD || []), ...(st._semC || []), ...(st._mesC || [])].filter((z) => z.clave === clave && z.fecha === fecha); if (!fila.length) return;
            const [arriba, hist] = cPartes(fila[0]), pant = a.pantalla || ((arriba.match(/^TEXTO EN PANTALLA:\s*(.+)$/m) || [])[1] || '');
            const t2 = ((pant ? 'TEXTO EN PANTALLA: ' + pant + '\n' : '') + String(a.prompter).trim() + (hist ? '\n\n📱 HISTORIAS DEL DÍA\n' + hist : '')).trim();
            x.disabled = true;
            try { await DB.editarPieza(fecha, clave, { texto2: t2 }); fila.forEach((z) => (z.texto2 = t2)); const pz = sec.closest('.pz'); if (pz) { const tp = pz.querySelector('.pz-prompter'); if (tp) tp.value = String(a.prompter).trim(); const ip = pz.querySelector('.pz-pantalla'); if (ip && pant) ip.value = pant; } est('Listo: el prompter nuevo quedó en el reel.'); }
            catch (er2) { est('No se guardó: ' + er2.message); x.disabled = false; }
          }));
          $$('[data-audlam]', res).forEach((x) => (x.onclick = async () => { const l = a.laminas[+x.dataset.audlam]; const okA = window.Carruseles && (await window.Carruseles.aplicarAud(key, Math.max(0, (+l.n || 1) - 1), l)); est(okA ? `Listo: la lámina ${l.n} quedó reescrita y se guardó.` : 'No encontré esa lámina en el diseño.'); }));
        } catch (er) { res.innerHTML = `<p class="small" style="color:#a3402a">${esc(er.message)}</p>`; }
        b.disabled = false; b.textContent = 'Auditar de nuevo';
      }));
      // Banco de hooks (Flor, 26/11): crear un posteo desde un hook (tal cual o adaptado) o descartarlo.
      $$('[data-hkusar]').forEach((b) => (b.onclick = async () => {
        const box = b.closest('[data-hk]'), id = Number(box.dataset.hk), est = $('.hk-est', box), tal = b.dataset.hkusar === 'tal';
        $$('button', box).forEach((x) => (x.disabled = true)); est.textContent = 'Armando el posteo con tu método y revisando que no repita nada de lo publicado… (puede tardar un minuto)';
        try {
          const r = await DB.auditar({ modo: 'desde_hook', hook_id: id, tal_cual: tal });
          if (!r || !r.pieza) throw new Error('No llegó el posteo. Probá de nuevo.');
          const x = Object.assign({}, r.pieza); const car = cAutoDiseno(x);
          try { await DB.guardarCarrusel(r.fecha, r.clave, car); } catch (e2) { /* queda sin diseño: se arma desde su día */ }
          const h = (st._hooks || []).find((y) => y.id === id); if (h) h.usado_fecha = r.fecha;
          est.innerHTML = `Listo: quedó como carrusel el <b>${esc(fecha(r.fecha, { weekday: 'long', day: 'numeric', month: 'long' }))}</b>, con caption e historias. Lo encontrás en ese día del calendario para editarlo.`;
          toast('Posteo creado');
        } catch (er) { est.textContent = er.message; $$('button', box).forEach((x) => (x.disabled = false)); }
      }));
      $$('[data-hkdesc]').forEach((b) => (b.onclick = async () => {
        const box = b.closest('[data-hk]'), id = Number(box.dataset.hk);
        b.disabled = true;
        try { await DB.auditar({ modo: 'descartar_hook', hook_id: id }); const h = (st._hooks || []).find((y) => y.id === id); if (h) h.descartado = true; box.remove(); toast('Hook descartado'); }
        catch (er) { b.disabled = false; toast(er.message, true); }
      }));
      // Pasar un reel a carrusel para los días sin tiempo de grabar (Flor, 26/11). El reel original queda guardado en «De dónde sale».
      $$('[data-audcarr]').forEach((b) => (b.onclick = async () => {
        const sec = b.closest('[data-aud]'), res = $('.aud-res', sec), clave = sec.dataset.aud, fecha = sec.dataset.audf;
        const fila = [...(st._hoyD || []), ...(st._semC || []), ...(st._mesC || [])].filter((z) => z.clave === clave && z.fecha === fecha); if (!fila.length) return;
        b.disabled = true; b.textContent = 'Armando el carrusel… (puede tardar un minuto)'; res.innerHTML = '';
        try {
          const r = await DB.auditar({ clave, fecha, modo: 'carrusel', pedido: $('.aud-pedido', sec).value.trim() });
          const c = (r && r.carrusel) || {}; if (!c.placas) throw new Error('No llegó el carrusel. Probá de nuevo.');
          const x0 = fila[0], m = c.modelado_de || {}, cuenta = String(m.cuenta || '').replace(/^@+/, '');
          const det = `${c.tipo || cTipo(x0) || 'Valor'} · PASADO DE REEL A CARRUSEL el ${diaISO(new Date())}${c.por_que ? ': ' + c.por_que : ''}.${cuenta && m.hook ? ` HOOK MODELADO de @${cuenta} (banco de hooks validados): «${m.hook}».` : ''} REEL ORIGINAL: ${cHook(x0)} · ${String(x0.texto2 || '').replace(/\s+/g, ' ').slice(0, 1500)}`;
          const nuevo = { titulo: 'Carrusel · ' + (c.hook || cHook(x0)), tipo: 'subir', texto: c.caption || x0.texto || '', texto2: (String(c.placas).trim() + (c.historias ? '\n\n📱 HISTORIAS DEL DÍA\n' + String(c.historias).trim() : '')).trim(), detalle: det, carrusel: null };
          if (cuenta && m.link) nuevo.link = m.link;
          nuevo.carrusel = cAutoDiseno(Object.assign({}, x0, nuevo));
          await DB.editarPieza(fecha, clave, nuevo); fila.forEach((z) => Object.assign(z, nuevo));
          toast('Listo: ahora es un carrusel. Lo podés editar como los demás.'); ruta();
        } catch (er) { res.innerHTML = `<p class="small" style="color:#a3402a">${esc(er.message)}</p>`; b.disabled = false; b.textContent = '▦ Pasarlo a carrusel'; }
      }));
      // Calendario: pestañas, día elegido y meses del archivo (sin recargar todo).
      $$('[data-ctab]').forEach((b) => (b.onclick = () => {
        st._cTab = b.dataset.ctab;
        $$('[data-ctab]').forEach((x) => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-selected', on); });
        $$('[data-ctabp]').forEach((p) => (p.hidden = p.dataset.ctabp !== st._cTab)); if (st._cTab === 'feed' && window.Carruseles && window.Carruseles.minis) window.Carruseles.minis();
      }));
      $$('[data-cdia]').forEach((b) => (b.onclick = () => {
        const k = b.dataset.csem; st._cDia = Object.assign({}, st._cDia, { [k]: b.dataset.cdia });
        $$(`[data-cdia][data-csem="${k}"]`).forEach((x) => { const on = x === b; x.classList.toggle('sel', on); x.setAttribute('aria-pressed', on); });
        $$(`[data-cpanel][data-csem="${k}"]`).forEach((p) => (p.hidden = p.dataset.cpanel !== b.dataset.cdia));
        const pn = $(`[data-cpanel="${b.dataset.cdia}"][data-csem="${k}"]`);
        if (pn && window.innerWidth < 900) pn.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }));
      // Editar textos de la pieza (caption, prompter, texto en pantalla, placas, historias) y guardar.
      const filaDe = (c, f) => [...(st._semC || []), ...(st._hoyD || []), ...(st._mesC || [])].filter((y) => y.clave === c && y.fecha === f);
      const componer = (x, cambios) => {
        const [arriba, hist] = cPartes(x);
        const pant = 'pantalla' in cambios ? cambios.pantalla : ((arriba.match(/^TEXTO EN PANTALLA:\s*(.+)$/m) || [])[1] || '');
        const prom = 'prompter' in cambios ? cambios.prompter : arriba.replace(/^TEXTO EN PANTALLA:.*$/m, '').trim();
        const plac = 'placas' in cambios ? cambios.placas : arriba;
        const his = 'historias' in cambios ? cambios.historias : hist;
        const sup = cFormato(x) === 'Reel' ? (pant ? 'TEXTO EN PANTALLA: ' + pant + '\n' : '') + prom : cFormato(x) === 'Historias' ? '' : plac;
        return (sup.trim() + (his.trim() ? (sup.trim() ? '\n\n' : '') + '📱 HISTORIAS DEL DÍA\n' + his.trim() : '')).trim();
      };
      $$('[data-cguardar]').forEach((b) => (b.onclick = async () => {
        const caja = b.closest('.pz-ed, .pz-grabar'), campos = $$('[data-ced]', caja), est = caja.querySelector('[data-cest]');
        const c0 = campos[0]; if (!c0) return;
        const L = filaDe(c0.dataset.cclave, c0.dataset.cfecha); if (!L.length) return;
        const cambios = {}; campos.forEach((t) => (cambios[t.dataset.ced] = t.value));
        const upd = {};
        if ('caption' in cambios) upd.texto = cambios.caption;
        if (['pantalla', 'prompter', 'placas', 'historias'].some((k) => k in cambios)) upd.texto2 = componer(L[0], cambios);
        b.disabled = true; est.textContent = 'Guardando…';
        try { await DB.editarPieza(c0.dataset.cfecha, c0.dataset.cclave, upd); L.forEach((y) => Object.assign(y, upd)); est.textContent = 'Guardado ✓'; setTimeout(() => (est.textContent = ''), 2000); }
        catch (er) { est.textContent = 'No se guardó: ' + er.message; }
        b.disabled = false;
      }));
      $$('[data-ccopiar]').forEach((b) => (b.onclick = () => { const t = (b.closest('.pz-ed, .pz-grabar') || b.parentElement).querySelector('textarea'); if (t) copiar(t.value, 'Copiado'); }));
      $$('[data-cauto]').forEach((b) => (b.onclick = async () => {
        const L = filaDe(b.dataset.cauto, b.dataset.cautof); if (!L.length) return;
        const car = cAutoDiseno(L[0]);
        b.disabled = true; b.textContent = 'Armando…';
        try { await DB.guardarCarrusel(L[0].fecha, L[0].clave, car); L.forEach((y) => (y.carrusel = JSON.parse(JSON.stringify(car)))); st._cTab = st._cTab || '0'; ruta(); toast('Listo: ya lo podés editar'); }
        catch (er) { b.disabled = false; b.textContent = 'Probar de nuevo'; toast(er.message, true); }
      }));
      $$('[data-cmes]').forEach((b) => (b.onclick = () => { st._cMes = (st._cMes || 0) + Number(b.dataset.cmes); st._cTab = 'arch'; ruta(); }));
      const copiar = async (t, msg) => { try { await navigator.clipboard.writeText(t); toast(msg); } catch (e) { toast('No se pudo copiar', true); } };
      const linkIG = (v) => { v = String(v || '').trim(); if (!v) return ''; if (!/^https?:\/\//.test(v)) v = 'https://' + v; return /instagram\.com|instagr\.am|youtu/.test(v) ? v : null; };
      $$('[data-ig]').forEach((fm) => (fm.onsubmit = async (e) => {
        e.preventDefault(); const v = linkIG(fm.querySelector('input').value);
        if (v === null) return toast('Ese link no parece de Instagram', true);
        try { await DB.guardarIgLink(fm.dataset.igf, fm.dataset.ig, v); toast(v ? 'Guardado en «Lo que ya publicaste»' : 'Link quitado'); ruta(); } catch (er) { toast(er.message, true); }
      }));
      const pf = $('#pubForm');
      if (pf) pf.onsubmit = async (e) => {
        e.preventDefault(); const v = linkIG($('#pubL').value);
        if (!v) return toast('Pegá el link del posteo de Instagram', true);
        const tit = $('#pubT').value + ' · ' + ($('#pubTit').value.trim() || 'Sin título');
        try { await DB.agregarPublicado($('#pubF').value || diaISO(new Date()), tit, v); toast('Sumado'); ruta(); } catch (er) { toast(er.message, true); }
      };
      $$('[data-pubq]').forEach((bt) => (bt.onclick = async () => { if (!confirm('¿Quitar este posteo de la lista?')) return; try { await DB.quitarPublicado(bt.dataset.pubf, bt.dataset.pubq); ruta(); } catch (er) { toast(er.message, true); } }));
      $$('[data-copiar]').forEach((bt) => (bt.onclick = () => { const pre = bt.parentElement.querySelector('pre') || (bt.closest('.pz-grabar') || bt.parentElement.parentElement).querySelector('pre'); if (pre) copiar(pre.textContent, 'Copiado'); }));
      $$('[data-tdok]').forEach((bt) => (bt.onclick = async () => {
        const fe = bt.dataset.tdf;
        const x = (fe ? (st._semC || []).find((y) => y.clave === bt.dataset.tdok && y.fecha === fe) : null) || (st._hoyD || []).find((y) => y.clave === bt.dataset.tdok); if (!x) return;
        x.hecho = !x.hecho;
        $$(`[data-tdok="${bt.dataset.tdok}"]`).forEach((b2) => { b2.classList.toggle('on', x.hecho); b2.setAttribute('aria-pressed', x.hecho); b2.textContent = x.hecho ? '✓ Hecho' : 'Marcar hecho'; const li = b2.closest('.td-i'); if (li) li.classList.toggle('hecho', x.hecho); });
        try { await DB.hoyHecho(x.fecha || diaISO(new Date()), x.clave, x.hecho); } catch (e) { toast('No se guardó. Probá de nuevo.', true); }
      }));
      $$('[data-loop]').forEach((bt) => (bt.onclick = async () => {
        const L = { ...((st._flor.loop || {})[lun] || {}) }; L[bt.dataset.loop] = !L[bt.dataset.loop];
        await guardarF({ loop: { ...(st._flor.loop || {}), [lun]: L } }); ruta();
      }));
      const cd = $('#cdias'); if (cd) cd.onclick = async (e) => {
        const b = e.target.closest('[data-dia]'); if (!b) return;
        const c = { ...(st._flor.contenido || {}) }; if (c[b.dataset.dia]) delete c[b.dataset.dia]; else c[b.dataset.dia] = true;
        await guardarF({ contenido: c }); ruta();
      };
      const porIdC = st._porIdC || {};
      $$('[data-cpedido]').forEach((bt) => (bt.onclick = () => { const r = st._resC[+bt.dataset.cpedido]; if (!r) return; copiar(pedidoContenido(r, 'una alumna que trabaja como ' + (String(((porIdC[r.alumna_id] || {}).perfil || {}).trabajo || 'profesional').split(/[.;:\n(]/)[0].replace(/\s+en\s+[A-Z][\w&.]*.*$/, '').trim() || 'profesional')), 'Pedido copiado: pegalo en Claude'); }));
      $$('[data-ctest]').forEach((bt) => (bt.onclick = () => { const x = st._cand[+bt.dataset.ctest]; if (!x) return; copiar(pedidoTestimonio((x.a.perfil && x.a.perfil.apodo) || String(x.a.nombre).split(' ')[0]), 'Mensaje copiado'); }));
      const marcarT = async (mail, cambio, msg) => { const T = { ...(st._flor.testimonios || {}) }; T[mail] = { ...(T[mail] || {}), ...cambio }; await guardarF({ testimonios: T }, msg); ruta(); };
      $$('[data-tpedido]').forEach((bt) => (bt.onclick = () => marcarT(bt.dataset.tpedido, { pedido: diaISO(new Date()) }, 'Anotado: se lo pediste hoy')));
      $$('[data-trecibido]').forEach((bt) => (bt.onclick = () => marcarT(bt.dataset.trecibido, { recibido: diaISO(new Date()) }, '¡Testimonio recibido! 💙')));
    }
  };


  // ---------- Semáforo (Flor, 16/11): ¿corrió todo lo automático? ----------
  // Sale de dos lados: lo que se ve en los datos (clases sin resumen, Tu día sin cargar) y el "latido" que deja cada tarea al terminar.
  const LATIDOS = [['prep', '🌙 Preparación de clases (3 am)'], ['tudia', '📌 Tu día (7:41)'], ['clases', '🎓 Clases del día (9:17, 13:17, 17:17 y 21:17)'], ['sync', '📲 Feedbacks y weeklies (21:13)'], ['control', '🛟 Control de clases (22:43)'], ['mantenimiento', '🛠️ Mantenimiento (6:23)']];
  async function semaforoHTML(hoyD) {
    const hoy = new Date(), hoyI = diaISO(hoy), ayer = new Date(hoy); ayer.setDate(ayer.getDate() - 1);
    if (ayer.getDay() === 0) ayer.setDate(ayer.getDate() - 1);
    const ayI = diaISO(ayer);
    const [lat, cAyer] = await Promise.all([DB.latidos ? DB.latidos() : null, DB.clasesDe ? DB.clasesDe(ayI) : []]);
    const hh = (iso) => new Date(iso).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false });
    const nom = (t) => esc(String(t || '').split(' ')[0]);
    // Sin resumen a propósito (18/12): vacaciones, «No vino», llamadas con quien no es alumna, o clases que se sacaron del Calendar.
    const exento = (x) => /vacaciones|no vino|no mandar|no es alumna|no lleva resumen|ya no figura en tu calendar/i.test(x.estado || '');
    const rojos = [], amarillos = [], paraVos = [];
    // Los resúmenes quedan como borrador y los manda Flor (24/11): si ya está el borrador, no es una falla, le toca a ella.
    // Desde el 25/11 se revisan en la app: «Resumen listo para revisar… (Bandeja › Resúmenes)» también es «le toca a ella» (18/12).
    const borrador = (x) => /BORRADOR|listo para revisar/i.test(x.estado || '');
    const nota = (x) => { const m = String(x.estado || '').match(/Ojo:.*$/s); return m ? ' · ' + esc(m[0]) : ''; };
    const det = (x) => (x.estado ? ' ' + esc(x.estado) : '');
    // Clases de hoy que ya terminaron hace más de 90 minutos y no tienen el resumen enviado
    (hoyD || []).filter((x) => x.tipo === 'clase' && x.inicio && !x.enviado_en && !exento(x) && Date.now() - new Date(x.inicio) > 150 * 60e3)
      .forEach((x) => (borrador(x) ? paraVos.push(`Clase de ${nom(x.titulo)} (${hh(x.inicio)})${nota(x)}`) : rojos.push(`Clase de ${nom(x.titulo)} (${hh(x.inicio)}): todavía sin resumen.${det(x)}`)));
    (cAyer || []).filter((x) => !x.enviado_en && !exento(x))
      .forEach((x) => (borrador(x) ? paraVos.push(`Clase de ayer de ${nom(x.titulo)}${nota(x)}`) : rojos.push(`Clase de ayer de ${nom(x.titulo)}: todavía sin resumen.${det(x)}`)));
    if (hoy.getDay() !== 0 && hoy.getHours() >= 9 && !(hoyD || []).some((x) => x.tipo !== 'clase' || x.clave.startsWith('clase:'))) rojos.push('Tu día de hoy no se cargó (clases y contenido).');
    if (lat) {
      const porK = {}; lat.forEach((l) => (porK[l.clave] = l));
      LATIDOS.forEach(([k, n]) => {
        const l = porK[k];
        if (!l) return; // todavía no dejó su primera marca
        if (!l.ok) {
          // 18/12: lo de «sin resumen» ya sale arriba, clase por clase y al día; acá no se repite (quedaba en rojo aunque ya estuviera resuelto).
          let m = String(l.mensaje || 'falló');
          if (k === 'control' || k === 'mantenimiento') m = m.split(/(?<=[.)])\s+/).filter((f) => !/sin resumen|lista para revisar/i.test(f)).join(' ').trim();
          if (!m) return;
          const cuando = ` (${fecha(l.cuando, { weekday: 'short' })} ${hh(l.cuando)})`;
          // Si la tarea igual hizo su trabajo por otro camino, o lo único que falló fueron los conectores, es amarillo, no rojo.
          if (/camino propio|no cargaron|no cargó|sin herramientas/i.test(m)) return amarillos.push(`${n}: ${esc(m)}${cuando}`);
          return rojos.push(`${n}: ${esc(m)}${cuando}`);
        }
        const horas = (Date.now() - new Date(l.cuando)) / 36e5;
        if (horas > (hoy.getDay() === 1 ? 54 : 30)) amarillos.push(`${n}: no corre desde el ${fecha(l.cuando, { weekday: 'long', day: 'numeric' })}.`);
      });
    }
    const fallas = rojos.length + amarillos.length, verde = !fallas && !paraVos.length;
    const titulo = verde ? '🟢 Todo lo automático está al día' : rojos.length ? '🔴 Algo no corrió' : amarillos.length ? '🟡 Revisar' : '✉️ Te toca a vos';
    return `<section class="card semaforo ${verde ? 'ok' : rojos.length ? 'mal' : 'medio'}">
  <div class="row between"><h3>${titulo}</h3><span class="muted small">${hh(new Date())}</span></div>
  ${verde ? '<p class="muted small">Clases con su resumen, Tu día cargado y todas las tareas corrieron.</p>' : ''}
  ${fallas ? `<ul class="neg small">${rojos.map((t) => `<li>🔴 ${t}</li>`).join('')}${amarillos.map((t) => `<li>🟡 ${t}</li>`).join('')}</ul>
  <p class="small">No tenés que hacer nada: «🔁 Reintentos» lo vuelve a correr solo a las 13:13 y a las 19:13 (también las clases de hoy y de ayer que siguen sin resumen), y a las 22:43 el control de clases da una última vuelta. Si a la noche sigue en rojo, te llega un aviso.${lat == null ? '<br><span class="muted">(Falta activar la tabla del semáforo.)</span>' : ''}</p>` : ''}
  ${paraVos.length ? `<p class="small" style="margin:${fallas ? '12px' : '6px'} 0 2px"><b>✉️ Resúmenes listos: leelos y, si están ok, mandalos</b></p>
  <ul class="neg small">${paraVos.map((t) => `<li>${t}</li>`).join('')}</ul>
  <p class="small muted">Están en Bandeja › Resúmenes. Cuando mandás uno, sale solo de esta lista.</p>` : ''}
</section>`;
  }

  // El semáforo se refresca solo cuando volvés a la app (Flor, 17/11: veía el rojo viejo con la pestaña abierta).
  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState !== 'visible' || !st.perfil) return;
    const el = document.querySelector('section.semaforo'); if (!el) return;
    try {
      const hd = DB.hoyFlor ? await DB.hoyFlor(diaISO(new Date())) : st._hoyD;
      st._hoyD = hd || st._hoyD;
      const t = document.createElement('div'); t.innerHTML = await semaforoHTML(st._hoyD);
      if (t.firstElementChild) el.replaceWith(t.firstElementChild);
    } catch (e) { /* si falla, queda lo que había */ }
  });

  // La app queda abierta en el celular (Flor, 20/11): cuando vuelve a la pantalla después de 3 minutos o más,
  // trae de nuevo el perfil y lo del programa y vuelve a dibujar la pantalla. Solo en pantallas de lectura:
  // donde se escribe (weekly, feedback, My Day, Flor AI, fichas) no se toca nada, para no perder lo escrito.
  const SE_REFRESCAN = ['semana', 'clases', 'camino', 'inicio', 'progreso', 'empieza', 'coaches'];
  let ocultaDesde = 0;
  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState === 'hidden') { ocultaDesde = Date.now(); return; }
    const pasaron = ocultaDesde ? Date.now() - ocultaDesde : 0; ocultaDesde = 0;
    if (!st.perfil || pasaron < 3 * 6e4) return;
    try {
      const [p, pr] = await Promise.all([DB.miPerfil(), DB.programa().catch(() => null)]);
      if (p) st.perfil = p; if (pr) st.programa = pr;
      st._clasesHoy = null; // «Hoy tienen clase» de Flor: se vuelve a leer el Calendar
      const v = location.hash.replace(/^#/, '').split('/')[0] || 'semana';
      const enfocado = document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
      const sinGuardar = [...document.querySelectorAll('#app textarea, #app input[type="text"]')].some((x) => x.value !== x.defaultValue);
      if (SE_REFRESCAN.includes(v) && !enfocado && !sinGuardar) await ruta();
    } catch (e) { /* sin conexión: queda lo que había */ }
  });

  // ---------- Semana de prueba de Flor (16 al 21/11) ----------
  const PRUEBA_HASTA = '2026-11-22';
  const PRUEBA = [['inicio', 'Arrancar el día desde Inicio (Mi día y la una sola cosa)'], ['ok', 'Después de cada clase: OK y fijarme que diga «Resumen enviado»'], ['bandeja', 'Responder weeklies y tareas desde la Bandeja'], ['ficha', 'Abrir la ficha de una alumna antes de su clase'], ['alumna', 'Ver la app como alumna y anotar lo que confunde']];
  function pruebaHTML() {
    const hoyI = diaISO(new Date()); if (hoyI >= PRUEBA_HASTA) return '';
    const F = st._flor || {}, P2 = F.prueba || {}, H2 = P2.hechos || {}, notas = P2.notas || [];
    return `<section class="card"><div class="row between"><h3>Tu semana de prueba</h3><span class="muted small">hasta el sábado 21/11</span></div>
  <p class="muted small">Hacé todo desde la app. Lo que falle o moleste, anotalo acá: el mantenimiento de cada mañana lo lee y lo arregla.</p>
  <div class="hab-list">${PRUEBA.map(([k, l]) => `<button type="button" class="hab${H2[k] ? ' on' : ''}" data-prueba="${k}" aria-pressed="${!!H2[k]}"><span class="hab-box" aria-hidden="true">✓</span><span class="hab-t">${esc(l)}</span></button>`).join('')}</div>
  <form id="prueba-f" class="grid" style="margin-top:8px"><textarea id="prueba-t" rows="2" placeholder="Algo que falló, que no encontré o que me molestó…"></textarea><div class="row"><button class="btn sm" type="submit">Anotar</button></div></form>
  ${notas.length ? `<ul class="neg small">${notas.slice(-5).reverse().map((x) => `<li>${esc(fecha(x.fecha))} · ${esc(x.texto)}${x.resuelto ? ' <span class="pill ok">Arreglado</span>' : ''}</li>`).join('')}</ul>` : ''}
</section>`;
  }
  function montarPrueba() {
    if (!$('#prueba-f')) return;
    $$('[data-prueba]').forEach((bt) => (bt.onclick = async () => { const P2 = { hechos: {}, notas: [], ...(st._flor.prueba || {}) }; P2.hechos = { ...P2.hechos, [bt.dataset.prueba]: !P2.hechos[bt.dataset.prueba] }; await guardarF({ prueba: P2 }); bt.classList.toggle('on'); bt.setAttribute('aria-pressed', !!P2.hechos[bt.dataset.prueba]); }));
    $('#prueba-f').onsubmit = async (e) => { e.preventDefault(); const t = $('#prueba-t').value.trim(); if (!t) return; const P2 = { hechos: {}, notas: [], ...(st._flor.prueba || {}) }; P2.notas = [...(P2.notas || []), { fecha: diaISO(new Date()), texto: t }]; await guardarF({ prueba: P2 }, 'Anotado. Mañana a primera hora se revisa.'); ruta(); };
  }

  // ---------- Mi progreso ----------
  V.progreso = {
    mount() {
      if (st._progFlor) return montarProgresoFlor();
      if ($('#sentir-f')) $('#sentir-f').onsubmit = async (e) => {
        e.preventDefault(); const t = $('#sentir-t').value.trim(); if (!t) return toast('Escribe cómo te sentías al empezar.', true);
        try { await intentar(() => DB.guardarMiPerfil({ sentir_inicio: t }), 'Guardado'); st.perfil.sentir_inicio = t; } catch (er) {}
      };
      const f = $('#dform'); if (!f) return;
      f.onsubmit = async (e) => {
        e.preventDefault(); const file = $('#d-file').files[0]; if (!file) return toast('Elige un archivo.', true);
        const b = $('button', f); b.disabled = true; b.textContent = 'Subiendo…';
        try { await intentar(() => DB.subirDocumento(st.perfil.id, file, $('#d-tipo').value, file.name), 'Documento subido'); ruta(); }
        catch (er) { b.disabled = false; b.textContent = 'Subir'; }
      };
    },
    async html() {
      if (st.admin && !DB.demo) { st._progFlor = true; return progresoFlor(); }
      st._progFlor = false;
      // Mi progreso (Flor, 09/12): se arma solo con lo que ella ya hace. Antes y ahora, evidencia, correcciones y sus wins.
      const desdeMD = new Date(Date.now() - 366 * 864e5).toISOString().slice(0, 10);
      let [pat, ped, ws, docs, md] = await Promise.all([DB.patrones().catch(() => []), DB.pedidos(), DB.weeklies(), DB.documentos().catch(() => []), DB.miDia ? DB.miDia(desdeMD).catch(() => []) : []]);
      const esGrab = (d) => /recording|grabaci[oó]n de (tu|la|su) (primera )?clase|class .*recording/i.test(String(d.nombre || '') + ' ' + String(d.path || ''));
      docs = docs.filter((d) => !esGrab(d));
      const p = st.perfil, audio = docs.find((d) => d.tipo === 'starting');
      const reales = ped.filter((x) => ['reunion', 'mail'].includes(x.tipo)).length;
      const env = ws.filter((w) => w.enviado_en).length, diasMD = (md || []).filter((r) => (r.datos || {}).hecho).length;
      const audios = ped.filter((x) => x.archivo && (x.tipo === 'audio' || /\.(mp3|m4a|wav|ogg|opus|webm|aac|mp4|mov)$/i.test(x.archivo_nombre || x.archivo))).sort((a, b) => (a.creado < b.creado ? 1 : -1));
      const ultimo = audios[0];
      const arr = (v) => { if (Array.isArray(v)) return v; try { const j = JSON.parse(v || '[]'); return Array.isArray(j) ? j : []; } catch (e) { return []; } };
      const conCorr = ped.filter((x) => x.estado === 'respondido' && arr(x.correcciones).length).sort((a, b) => (a.creado < b.creado ? -1 : 1)).slice(-8);
      const maxC = Math.max(1, ...conCorr.map((x) => arr(x.correcciones).length));
      // Sus wins: los que escribió en cada weekly (01 · My wins) y en My Day.
      const wins = ws.filter((w) => w.enviado_en && String((w.respuestas || {}).wins || '').trim()).map((w) => ({ f: w.semana, t: String(w.respuestas.wins).trim(), de: 'Weekly' }))
        .concat((md || []).filter((r) => String((r.datos || {}).win || '').trim()).map((r) => ({ f: r.fecha, t: String(r.datos.win).trim(), de: 'My Day' })))
        .sort((a, b) => (a.f < b.f ? 1 : -1));
      const stat = (n, l) => `<div><b>${n}</b><span>${l}</span></div>`;
      return `<div class="head"><div><span class="eyebrow">Todo lo que ya avanzaste</span><h1>Mi progreso</h1></div></div>
<section class="card feature"><span class="eyebrow">Tu objetivo en AT WORK</span>
  ${p.objetivo ? `<h2>${esc(p.objetivo)}</h2>` : '<h2>Todavía no lo definiste</h2><p class="muted">Lo defines con Flor en tu primera clase o en tu Acuerdo de Trabajo.</p>'}
</section>
<div class="grid g-2">
  <section class="card"><span class="eyebrow">Antes y ahora · cómo suenas</span>
    ${audio || p.audio_inicio ? `<p class="small"><b>Tu punto de partida</b>${p.audio_inicio ? ' · ' + fecha(p.audio_inicio, { day: 'numeric', month: 'long' }) : ''}</p>${audio ? `<button type="button" class="btn ghost sm" style="align-self:flex-start" data-archivo="${esc(audio.path)}">▶ Escuchar cómo empecé</button>` : ''}` : '<p class="muted small">Tu audio de Starting Point aparece aquí cuando lo subas en tu onboarding.</p>'}
    ${ultimo ? `<p class="small" style="margin-top:10px"><b>Tu último audio</b> · ${fecha(ultimo.creado, { day: 'numeric', month: 'long' })}</p><button type="button" class="btn ghost sm" style="align-self:flex-start" data-archivo="${esc(ultimo.archivo)}">▶ Escuchar cómo sueno ahora</button>` : ''}
    <p class="muted small">Escúchalos uno después del otro: ahí se nota todo lo que cambió.</p></section>
  <section class="card"><span class="eyebrow">Antes y ahora · tu confianza</span>
    ${p.confianza_hoy || p.confianza_inicio ? `<div class="row" style="gap:18px"><div><span class="muted small">Al empezar</span><br><span class="big">${p.confianza_inicio || '–'}</span><span class="muted">/10</span></div><div style="font-size:22px">→</div><div><span class="muted small">Hoy</span><br><span class="big">${p.confianza_hoy || '–'}</span><span class="muted">/10</span></div></div>
    <div class="meter"><i style="width:${(p.confianza_hoy || p.confianza_inicio) * 10}%"></i></div>` : '<p class="muted small">Del 1 al 10, qué tan segura te sientes hablando en tus reuniones. Lo registras con Flor al empezar y lo van actualizando juntas.</p>'}</section>
</div>
<section class="card"><span class="eyebrow">Tu evidencia</span><h3>Lo que ya hiciste</h3>
  <div class="md-tot">${stat(reales, 'reuniones y mails reales trabajados')}${stat(ped.length, 'entregas a Flor')}${stat(env, 'weeklies enviados')}${stat(diasMD, 'días de My Day')}${stat(conCorr.length ? conCorr.reduce((a, x) => a + arr(x.correcciones).length, 0) : 0, 'correcciones trabajadas')}</div></section>
<section class="card"><h3>Tus correcciones, feedback a feedback</h3>
  ${conCorr.length >= 2 ? `<p class="muted small">Cuántas correcciones te marcó Flor en cada feedback. Cuando las barras bajan, es que ya no repites esos errores.</p>
  <div class="barras">${conCorr.map((x) => { const n = arr(x.correcciones).length; return `<div title="${esc(x.titulo || '')}"><i style="height:${Math.round((100 * n) / maxC)}%"></i><b>${n}</b><span>${fecha(x.creado, { day: 'numeric', month: 'short' })}</span></div>`; }).join('')}</div>` : '<p class="muted small">Cuando tengas dos o más feedbacks de Flor, aquí ves cómo bajan tus correcciones de una entrega a otra.</p>'}
  ${pat.length ? `<p class="hab-sec">Tus patrones de error, según Flor</p><div class="tbl"><table><thead><tr><th>Patrón</th><th>Tipo</th><th>Estado</th></tr></thead><tbody>${pat.map((x) => `<tr><td>${esc(x.patron)}</td><td>${esc(x.tipo)}</td><td><span class="pill ${/resuel/i.test(x.estado) ? 'ok' : 'warn'}">${esc(x.estado)}</span></td></tr>`).join('')}</tbody></table></div>` : ''}
</section>
<section class="card"><span class="eyebrow">🏆 Tus wins</span><h3>Todo lo que tú misma reconociste</h3>
  ${wins.length ? `<p class="muted small">Los wins que escribiste en tus weeklies y en My Day. Vuelve aquí cuando sientas que no avanzas.</p><ul class="wins-l">${wins.slice(0, 60).map((w) => `<li><span class="muted small">${fecha(w.f, { day: 'numeric', month: 'short' })} · ${w.de}</span>${esc(w.t)}</li>`).join('')}</ul>` : '<p class="muted small">Cada win que escribas en tu Weekly report (01 · My wins) o en My Day queda guardado aquí, con su fecha.</p><div class="row"><a class="btn ghost sm" href="#myday">Escribir mi win de hoy</a></div>'}
</section>`;
    }
  };

  // ---------- Empieza acá (onboarding LAB o Private) ----------
  const VIDEO_EMPIEZA = 'https://www.youtube-nocookie.com/embed/XEjWve9IzLM';
  const vidEmpieza = () => `<div style="position:relative;padding-top:56.25%;border-radius:12px;overflow:hidden;background:var(--surface-2);margin-top:12px"><iframe src="${VIDEO_EMPIEZA}" allow="autoplay; fullscreen" allowfullscreen loading="lazy" style="position:absolute;inset:0;width:100%;height:100%;border:0" title="Video: cómo usar tu plataforma de AT WORK"></iframe></div>`;
  V.empieza = {
    html() {
      const o = onbDe(st.perfil), f = fmt(st.perfil), hechos = st.perfil.onboarding || [];
      const lk = (v) => (v === 'curso' ? (P.onbLinks[f] || {}).curso : v);
      const listo = (DB.demo || !st.admin) && onbHecho();
      const arriba = listo ? `<div class="head"><div><span class="eyebrow">${esc(o.nombre)}</span><h1>Cómo funciona</h1></div><span class="pill">Onboarding hecho ✓</span></div>
<section class="card feature"><span class="eyebrow">Ya terminaste tu onboarding</span><h2>Esto ya lo hiciste</h2>
  <p class="muted">Esta página queda como guía para consultar cuando quieras: tus links, cómo es tu semana, dónde está cada cosa y las preguntas frecuentes. Lo que te toca ahora está en Mi semana.</p>
  <div class="row"><a class="btn" href="#semana">Ir a Mi semana</a><button class="btn ghost" type="button" data-ask="¿Qué me toca hacer esta semana?">Preguntarle a Flor AI qué me toca</button></div></section>
<section class="card"><span class="eyebrow">Para volver a ver</span><h3>Cómo usar tu plataforma (video, 10 min)</h3>${vidEmpieza()}</section>
<p class="note small">¿Entraste con una contraseña provisoria que te mandó Flor? <button type="button" class="linkbtn" id="clave2">Crea tu propia contraseña acá</button>.</p>` : `<div class="head"><div><span class="eyebrow">Tu primera semana · ${esc(o.nombre)}</span><h1>Empieza acá</h1></div><span class="pill" id="onbCount"></span></div>
<p class="note small">¿Entraste con una contraseña provisoria que te mandó Flor? <button type="button" class="linkbtn" id="clave2">Crea tu propia contraseña acá</button>.</p>
<p class="note small"><b>Instálala en tu celular:</b> en iPhone, abre esta página en Safari, toca compartir y elige «Agregar a inicio». En Android, en Chrome, toca los tres puntitos y «Instalar app». En la compu, guárdala en favoritos. <a href="instalar.html" target="_blank" rel="noopener">Ver el instructivo paso a paso, con imágenes</a></p>
<section class="card feature"><span class="eyebrow">Bienvenida a AT WORK</span>
  <h2>Todo lo que necesitas para empezar está en esta página</h2>
  <p class="muted">Tómate el onboarding con calma: entender cómo funciona todo lleva una o dos semanas, y es normal.</p>
  <p class="muted"><b>Antes de empezar, mira este video (10 minutos):</b> te muestro cómo usar la plataforma y dónde encuentras cada cosa.</p>
  ${vidEmpieza()}
</section>
${o.nota ? `<p class="note">${esc(o.nota)}</p>` : ''}
<section class="card"><span class="eyebrow">Tu onboarding paso a paso</span><h2>Empecemos tu onboarding</h2>
  <ol class="pasos">${(o.clases || []).map(([t, u, entrega]) => { const ls = [url(u) ? `<a href="${esc(u)}" target="_blank" rel="noopener">Ver la clase</a>` : '', entrega ? '<a href="#feedback">Entregar tu material</a>' : ''].filter(Boolean); return `<li><div class="t">${esc(t)}</div>${ls.length ? `<div class="where">${ls.join(' · ')}</div>` : ''}</li>`; }).join('')}</ol>
</section>`;
      return `${arriba}
<div class="grid g-2">
  ${listo ? '' : `<section class="card"><h3>Checklist de onboarding</h3><p class="muted small">Márcalo completo antes de empezar el Módulo 1. Al lado de cada paso tienes el link para hacerlo.</p>
    <div class="meter"><i id="onbBar" style="width:0"></i></div>
    <ul class="tasks" id="onb">${o.checklist.map((t, i) => {
      const [tx, ls] = Array.isArray(t) ? t : [t, []];
      const dest = (v) => (v === 'carpeta' ? st.perfil.drive_url : lk(v));
      const as = (ls || []).map(([l, v, estilo]) => { const u = dest(v); if (/^#/.test(u || '')) return `<a href="${esc(u)}">${esc(l)}</a>`; if (!url(u)) return ''; return `<a ${estilo === 'boton' ? `class="btn sm" data-avisar="${i}" ` : ''}href="${esc(u)}" target="_blank" rel="noopener">${esc(l)}</a>`; }).filter(Boolean);
      return `<li><label><input type="checkbox" data-i="${i}" ${hechos.includes(i) ? 'checked' : ''}><div><div class="t">${esc(tx)}</div>${as.length ? `<div class="where">${as.join(' · ')}</div>` : ''}</div></label></li>`;
    }).join('')}</ul></section>`}
  <div class="grid" style="align-content:start">
    <section class="card"><h3>Tus links</h3><ul class="dates">
      ${o.links.map(([t, d, v]) => `<li><b>${esc(t)}</b><span>${/^#/.test(v || '') ? `<a href="${esc(v)}">${esc(d)}</a>` : url(lk(v)) ? `<a href="${esc(lk(v))}" target="_blank" rel="noopener">${esc(d)}</a>` : esc(d)}</span></li>`).join('')}
      <li><b>Tu carpeta de Drive</b><span>${url(st.perfil.drive_url) ? `<a href="${esc(st.perfil.drive_url)}" target="_blank" rel="noopener">Abrir mi carpeta</a>` : 'Te llegó en el mail de bienvenida'}</span></li>
    </ul></section>
    <section class="card"><h3>Tu semana</h3><ul class="dates">${o.semana.map(([a, b]) => `<li><b>${esc(a)}</b><span>${esc(b)}</span></li>`).join('')}</ul></section>
  </div>
</div>
<section class="card"><h3>¿Tienes alguna pregunta?</h3><p class="small">Pregúntale a Flor en la sección <b>Q&amp;A</b> de la comunidad de WhatsApp. Si todavía no entraste, únete a la comunidad y asegúrate de entrar también a <b>todos los canales</b>.</p>
  ${url(P.comunidad) ? `<div class="row"><a class="btn ghost sm" href="${esc(P.comunidad)}" target="_blank" rel="noopener">Entrar a la comunidad</a></div>` : ''}</section>
<section class="card"><h3>Checklist antes de continuar</h3><p class="muted small">Antes de continuar, asegúrate de tener claro que…</p>
  <ul class="tasks" id="comp">${P.compromisos.map(([t, d], i) => `<li><label><input type="checkbox" data-i="${i}" ${(st.perfil.compromisos || []).includes(i) ? 'checked' : ''}><div><div class="t">${esc(t)}</div><div class="where">${esc(d)}</div></div></label></li>`).join('')}</ul>
</section>
${listo ? `<section class="card"><h3>Instálala en tu celular</h3>
  <p class="small"><b>iPhone:</b> abre esta página en Safari, toca compartir y elige “Agregar a inicio”. <b>Android:</b> en Chrome, toca los tres puntitos y “Instalar app”. <b>Compu:</b> guárdala en favoritos.</p>
  <a class="btn ghost sm" href="instalar.html" target="_blank" rel="noopener">Ver el instructivo paso a paso</a>
</section>` : ''}`;
    },
    mount() {
      $('#clave2').onclick = () => pantallaClave();
      if (!$('#onb')) return;
      montarCompromisos();
      const el = $('#onb'), total = onbDe(st.perfil).checklist.length;
      const c = () => { const n = $$('input:checked', el).length; $('#onbCount').textContent = n + ' de ' + total + ' listos'; $('#onbBar').style.width = (100 * n / total) + '%'; };
      el.addEventListener('change', () => {
        const hechos = $$('input:checked', el).map((x) => +x.dataset.i);
        st.perfil.onboarding = hechos; c();
        const p = intentar(() => DB.guardarMiPerfil({ onboarding: hechos }));
        // Terminó el onboarding: desde ahora entra a Mi semana (Flor, 09/12).
        if (hechos.length >= total) Promise.resolve(p).catch(() => {}).then(() => { toast('¡Terminaste tu onboarding! Desde ahora entras a Mi semana.'); setTimeout(() => { location.hash = 'semana'; location.reload(); }, 1200); });
        else Promise.resolve(p).catch(() => {});
      });
      // «Avisar a Flor» abre su WhatsApp con el mensaje escrito y tilda ese paso.
      $$('[data-avisar]', el).forEach((a) => a.addEventListener('click', () => { const x = $(`input[data-i="${a.dataset.avisar}"]`, el); if (x && !x.checked) { x.checked = true; el.dispatchEvent(new Event('change')); } }));
      c();
    }
  };

  // ======================= Panel de Flor =======================
  async function mapaAlumnas() { const a = await DB.alumnas(); const m = {}; a.forEach((x) => { m[x.id] = x; }); return m; }

  // ---------- Inicio de Flor (panel de administradora) ----------
  // Criterio: Ann (una sola cosa a la vez, con métrica de "resuelto") + Hábitos Atómicos (identidad, versión mínima,
  // nunca fallar dos veces, mínima fricción). Mi día se tilda en menos de 30 segundos.
  const HAB = {
    dia: [['escritorio', 'Ordenar escritorio', 'Mañana'], ['mover', 'Gym o pádel', 'Mañana'],
      ['casa', "Cocina + casa 15' + cena resuelta", 'Después de almorzar'], ['grabar', 'GRABAR (antes de cualquier otra cosa en la compu)', 'Después de almorzar']],
    // Suman si se dan, pero no cuentan para el día: a veces se puede y a veces no (Flor, 13/11).
    extra: [['meditar', 'Meditar'], ['leer', 'Leer y escribir']],
    // La versión mínima de cada hábito para un día difícil.
    minima: [['Ordenar escritorio', 'Despejar la mesa: 2 minutos.'], ['Gym o pádel', 'Caminar 10 minutos o estirar 5.'], ['Cocina + casa', 'Lavar lo del día y dejar la cena simple resuelta.'], ['GRABAR', 'Una sola toma de 1 minuto, aunque no la uses.']],
    semana: [['w:compras', 'Compras + comida + flores (domingo)'], ['w:amiga', 'Ver a una amiga'], ['w:plataforma', 'Plataforma solo martes y jueves']],
  };
  // ---------- OK de la clase (Flor, 13/11): al lado de "Entrar a la clase · Clase lista" ----------
  // Gris: todavía no se dio. Flor toca OK (o la tarea lo detecta sola con la grabación de Wispr) → verde.
  // La tarea "🎓 Clases del día" arma el resumen, se lo manda a la alumna por mail (Flor en CCO) y actualiza su app.
  function okClase(x) {
    if (!x || !x.clave) return '';
    const hm = (iso) => (iso ? new Date(iso).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false }) : '');
    const env = !!x.enviado_en, on = !!x.hecho || env;
    const est = env ? `✓ Resumen enviado ${hm(x.enviado_en)} · su app ya está al día`
      : x.estado ? esc(x.estado)
      : on ? 'Armando el resumen: le llega por mail y se actualiza su app en menos de una hora.'
      : '';
    return `<button type="button" class="btn sm okc${on ? ' on' : ''}" data-okc="${esc(x.clave)}" aria-pressed="${on}" ${env ? 'disabled' : ''} title="${on ? 'Clase dada' : 'Tocalo cuando ya diste la clase'}">${on ? '✓ OK' : 'OK'}</button>${est ? `<p class="small okc-e${env ? ' ok' : ''}">${est}</p>` : ''}`;
  }
  function montarOk(lista) {
    $$('[data-okc]').forEach((bt) => (bt.onclick = async () => {
      const x = (lista() || []).find((y) => y.clave === bt.dataset.okc); if (!x || x.enviado_en) return;
      x.hecho = !x.hecho;
      try { await DB.claseOk(x.fecha || diaISO(new Date()), x.clave, x.hecho); toast(x.hecho ? 'Clase dada ✓ El resumen sale solo en menos de una hora.' : 'Desmarcada'); }
      catch (e) { x.hecho = !x.hecho; toast('No se guardó. Probá de nuevo.', true); }
      $$(`[data-okc="${CSS.escape(x.clave)}"]`).forEach((b) => { const w = document.createElement('span'); w.innerHTML = okClase(x); const box = b.parentElement; box.querySelectorAll('.okc-e').forEach((e) => e.remove()); b.replaceWith(...w.childNodes); });
      montarOk(lista);
    }));
  }

  // Semana de contenido (Flor, 18/11): de martes a sábado, cada día con su pieza (Canva, caption, placas o prompter, historias) y el YouTube de la semana.
  // ---------- Contenido como calendario (Flor, 25/11: «entrar y ver toda la semana planificada como un calendario; aprieto un día y se despliega el posteo del día») ----------
  const CDIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  const cFormato = (x) => (/^youtube:/.test(x.clave || '') ? 'YouTube' : /^email:/.test(x.clave || '') ? 'Email' : /^semana:/.test(x.clave || '') ? 'Semana' : /^historias:/.test(x.clave || '') ? 'Historias' : x.tipo === 'publicado' ? 'Publicado' : x.tipo === 'grabar' ? 'Reel' : x.tipo === 'subir' ? 'Carrusel' : 'Otro');
  const CICONO = { YouTube: '▶', Email: '✉', Historias: '◎', Reel: '●', Carrusel: '▦', Publicado: '✓', Otro: '·' };
  const cTipo = (x) => { const m = String(x.detalle || '').match(/^(Valor \+ Crecimiento|Valor|Educa|Crecimiento|Demanda|Inspira|Conversión|Autoridad)/i); return m ? m[1] : ''; };
  const cHook = (x) => String(x.titulo || '').replace(/^(Reel a cámara|Reel|Carrusel|Historias|YouTube|Email|Otro) · /, '').replace(/\s*\((conversión READY|inspira|el QUIÉN|títulos que dicen tu mensaje)\)\s*$/i, '');
  const cAud = (x) => { const m = String(x.detalle || '').match(/Audit(?:oría|ado)[^0-9]{0,6}(\d+(?:[.,]\d)?)\s*\/\s*10/i); return m ? m[1].replace(',', '.') : ''; };
  const cOrigen = (x) => { const m = String(x.detalle || '').match(/HOOK (?:MODELADO|VALIDADO)(?: TEXTUAL)? de (@[\w.]+)\s*\(([^)]*)\)(?:[^«]{0,40}«([^»]*)»)?/i); return m ? { cuenta: m[1], metrica: m[2], original: m[3] || '' } : null; };
  const cPartes = (x) => { const t = String(x.texto2 || ''); const i = t.search(/📱\s*HISTORIAS DEL D[IÍ]A/i); return [(i >= 0 ? t.slice(0, i) : t).replace(/^PLACAS:\s*están en Canva[^\n]*\n?/i, '').trim(), i >= 0 ? t.slice(i).replace(/^📱\s*HISTORIAS DEL D[IÍ]A\s*/i, '').trim() : '']; };
  const cCorto = (t, n) => { t = String(t || ''); if (t.length <= n) return t; const c = t.slice(0, n); return c.slice(0, Math.max(c.lastIndexOf(' '), n - 12)) + '…'; };
  const cDiasDe = (lun) => CDIAS.map((n, i) => { const d = new Date(lun + 'T12:00:00'); d.setDate(d.getDate() + i); return [n, diaISO(d)]; });
  const cBloque = (titulo, texto, abierto, clase) => (texto ? `<details class="pz-bloque"${abierto ? ' open' : ''}><summary>${titulo}</summary><div><pre class="${clase || ''}">${esc(texto)}</pre><button type="button" class="linkbtn small" data-copiar>Copiar</button></div></details>` : '');
  // Bloque editable (Flor, 25/11: «que también se pueda editar»): se guarda en hoy_flor sin recargar.
  const cEdit = (titulo, campo, texto, x, abierto, filas) => `<details class="pz-bloque"${abierto ? ' open' : ''}><summary>${titulo}</summary><div class="pz-ed"><textarea rows="${filas || Math.min(14, Math.max(3, String(texto || '').split('\n').length + 1))}" data-ced="${campo}" data-cclave="${esc(x.clave || '')}" data-cfecha="${esc(x.fecha || '')}">${esc(texto || '')}</textarea><div class="row" style="gap:8px;align-items:center"><button type="button" class="btn ghost sm" data-cguardar>Guardar cambios</button><button type="button" class="linkbtn small" data-ccopiar>Copiar</button><span class="small muted" data-cest></span></div></div></details>`;
  // Arma el diseño de un carrusel (o la portada de un reel) a partir de su texto, para las piezas que no lo traen.
  const CRECETA = { Demanda: 'historia', Valor: 'editorial', 'Valor + Crecimiento': 'tarjetas', Crecimiento: 'tarjetas', Inspira: 'serif', 'Conversión': 'editorial', Educa: 'editorial', Autoridad: 'historia' };
  function cAutoDiseno(x) {
    const fm = cFormato(x), receta = CRECETA[cTipo(x)] || 'editorial';
    const limpiar = (t) => String(t || '').replace(/\([^)]{0,60}\)\s*/g, '').replace(/\*\*/g, '').trim();
    if (fm === 'Reel') {
      const [arriba] = cPartes(x); const h = ((arriba.match(/^TEXTO EN PANTALLA:\s*(.+)$/m) || [])[1] || cHook(x)).trim();
      const ps = h.split(/(?<=[.?!…])\s+/);
      return { receta, formato: 'reel', semilla: 0, placas: [{ forma: 'portada_foto', titulo: ps[0] || h, titulo_i: ps.slice(1).join(' '), bajada: '' }] };
    }
    const [arriba] = cPartes(x);
    const lineas = arriba.split('\n').map((l) => l.trim()).filter((l) => /^\d+\s*·/.test(l)).map((l) => limpiar(l.replace(/^\d+\s*·\s*/, '')));
    const fuente = lineas.length ? lineas : [cHook(x)];
    const placas = fuente.map((l, i) => {
      const partes = l.split(/\s*\/\s*/).map((t) => t.trim()).filter(Boolean), tach = l.match(/~~([^~]+)~~/);
      const sinT = partes.map((t) => t.replace(/~~/g, '').replace(/^\*|\*$/g, ''));
      if (i === 0) return { forma: 'portada_foto', titulo: sinT[0] || cHook(x), titulo_i: sinT.slice(1).join(' '), bajada: '' };
      if (i === fuente.length - 1 && fuente.length > 2) { const cta = (l.match(/(Comenta [A-ZÁÉÍÓÚÑ]+|Escríbeme READY[^./]*|Guárdalo|Sígueme)/i) || [])[1] || ''; return { forma: 'cierre', titulo: sinT[0] || '', titulo_i: sinT.slice(1).join(' ').replace(cta, '').trim(), cuerpo: '', cta }; }
      if (tach) { const resto = sinT.filter((t) => t !== tach[1].trim()); return { forma: 'tachado', pre: resto[0] && l.indexOf(resto[0]) < l.indexOf('~~') ? resto[0] : '', tachado: tach[1].trim(), verdad_i: resto.filter((t) => l.indexOf(t) > l.indexOf('~~')).join(' ') }; }
      return { forma: 'texto', titulo: sinT[0] || '', titulo_i: sinT[1] || '', cuerpo: sinT.slice(2).join(' ') };
    });
    return { receta, formato: 'carrusel', semilla: 0, placas };
  }
  function cPieza(x, hoyI) {
    const fm = cFormato(x), tp = cTipo(x), au = cAud(x), og = cOrigen(x), [arriba, hist] = cPartes(x);
    const clave = x.clave || '', f = x.fecha || hoyI;
    const lk = (u, t) => (u ? `<a class="btn ghost sm" href="${esc(u)}" target="_blank" rel="noopener">${t}</a>` : '');
    const hecho = `<button type="button" class="linkbtn small td-ok${x.hecho ? ' on' : ''}" data-tdok="${esc(clave)}" data-tdf="${esc(f)}" aria-pressed="${!!x.hecho}">${x.hecho ? '✓ Hecho' : 'Marcar hecho'}</button>`;
    const rep = /^⚠️ REPITE/.test(String(x.detalle || '')) ? String(x.detalle).split(' · ')[0] : '';
    const insignias = `${rep ? `<p class="small" style="background:#fbe3d6;color:#7a2e16;border-radius:10px;padding:8px 10px;margin:6px 0">${esc(rep)}</p>` : ''}<div class="pz-ins">${tp ?`<span class="pill">${esc(tp)}</span>` : ''}${au ? `<span class="pill ok">Auditoría ${esc(au)}/10</span>` : /chequeo OK/i.test(x.detalle || '') ? '<span class="pill ok">Chequeo OK</span>' : ''}${og ? `<a class="pill" href="${esc(x.link || '#')}" target="_blank" rel="noopener" title="Ver el posteo original">Hook de ${esc(og.cuenta)} · ${esc(og.metrica)}</a>` : ''}${x.ig_link ? `<a class="pill ok" href="${esc(x.ig_link)}" target="_blank" rel="noopener">✓ Publicado</a>` : ''}</div>`;
    const ig = /^pieza:/.test(clave) ? `<form class="ig-form" data-ig="${esc(clave)}" data-igf="${esc(f)}"><input type="text" inputmode="url" autocomplete="off" placeholder="¿Ya lo publicaste? Pegá el link de Instagram" value="${esc(x.ig_link || '')}" aria-label="Link del posteo en Instagram"><button class="btn ghost sm">${x.ig_link ? 'Actualizar' : 'Guardar link'}</button></form>` : '';
    let cuerpo = '';
    if (fm === 'Reel') {
      const enPantalla = (arriba.match(/^TEXTO EN PANTALLA:\s*(.+)$/m) || [])[1] || '';
      const prompter = arriba.replace(/^TEXTO EN PANTALLA:.*$/m, '').trim();
      cuerpo = `<div class="pz-grabar"><span class="eyebrow">Texto en pantalla</span><input type="text" class="pz-pantalla" data-ced="pantalla" data-cclave="${esc(clave)}" data-cfecha="${esc(f)}" value="${esc(enPantalla)}" aria-label="Texto en pantalla">
          <div class="row between" style="margin-top:10px"><span class="eyebrow">Para grabar · prompter</span><span class="row" style="gap:10px"><button type="button" class="linkbtn small" data-ccopiar>Copiar</button></span></div>
          <textarea class="pz-prompter" rows="${Math.min(16, Math.max(5, prompter.split('\n').length + 2))}" data-ced="prompter" data-cclave="${esc(clave)}" data-cfecha="${esc(f)}">${esc(prompter)}</textarea>
          <div class="row" style="gap:8px;align-items:center"><button type="button" class="btn ghost sm" data-cguardar>Guardar cambios</button><span class="small muted" data-cest></span></div></div>
        <p class="hab-sec">Portada del reel</p>${x.carrusel ? `<div class="crs" data-crs="${esc(clave + '|' + f)}"></div>` : `<button type="button" class="btn sm" data-cauto="${esc(clave)}" data-cautof="${esc(f)}">Armar la portada del reel</button>`}`;
    } else if (fm === 'Carrusel') {
      cuerpo = `${x.carrusel ? `<div class="crs" data-crs="${esc(clave + '|' + f)}"></div>` : `<div class="pz-sin"><p class="small">Este carrusel todavía no tiene diseño en la app${/canva/.test(x.link || '') ? ' (estaba en Canva)' : ''}. Lo armo con tu texto y tus recetas, y después lo editás como los demás.</p><div class="row" style="gap:8px;flex-wrap:wrap"><button type="button" class="btn sm" data-cauto="${esc(clave)}" data-cautof="${esc(f)}">Diseñar este carrusel</button>${lk(x.link, /canva/.test(x.link || '') ? 'Ver el de Canva' : 'Abrir')}</div></div>`}
        ${cEdit('Texto de las placas (guion)', 'placas', arriba, x, false)}`;
    } else if (fm === 'Historias') {
      cuerpo = cEdit('Historias del día', 'historias', arriba.replace(/^📱\s*HISTORIAS DEL D[IÍ]A\s*/i, '') || hist, x, true);
    } else {
      cuerpo = `${cEdit(fm === 'Email' ? 'El correo' : fm === 'YouTube' ? 'Guion del video' : 'Texto', 'caption', x.texto, x, true)}${lk(x.link, fm === 'YouTube' ? 'Abrir mi plan de YouTube' : 'Abrir')}`;
    }
    return `<article class="pz${x.hecho ? ' hecho' : ''}">
  <div class="pz-cab"><div><span class="eyebrow">${CICONO[fm] || ''} ${esc(fm)}</span><h3>${esc(cHook(x) || x.titulo || '')}</h3></div>${hecho}</div>
  ${insignias}
  ${og && og.original ? `<p class="small muted pz-orig">Hook original: «${esc(og.original)}»</p>` : ''}
  ${cuerpo}
  ${(fm === 'Reel' || fm === 'Carrusel') && /^pieza:/.test(clave) ? `<section class="aud" data-aud="${esc(clave)}" data-audf="${esc(f)}"><p class="hab-sec">🧭 Auditar con el criterio de Ann</p><p class="small muted" style="margin:0 0 6px">Lo revisa con tu skill de Auditoría de Contenido y te propone hooks modelados sobre tu banco de hooks validados. Vos elegís qué aplicar.</p><textarea class="aud-pedido" rows="2" placeholder="¿Querés que mire algo en especial? (opcional) Ej.: el hook está flojo, hacelo de demanda"></textarea><div class="row" style="gap:8px;margin-top:6px;flex-wrap:wrap"><button type="button" class="btn sm" data-audir>${fm === 'Reel' ? 'Auditar y darme el prompter nuevo' : 'Auditar y proponer hooks'}</button>${fm === 'Reel' ? '<button type="button" class="btn ghost sm" data-audcarr title="Para los días que no tenés tiempo de grabar">▦ Pasarlo a carrusel</button>' : ''}</div><div class="aud-res" aria-live="polite"></div></section>` : ''}
  ${fm === 'Reel' || fm === 'Carrusel' ? cEdit('Caption', 'caption', x.texto, x, false) : ''}
  ${fm === 'Reel' || fm === 'Carrusel' ? cEdit('Historias del día', 'historias', hist, x, false) : ''}
  ${x.detalle ? `<details class="pz-bloque"><summary>De dónde sale y qué confirmar</summary><p class="small">${esc(x.detalle)}</p></details>` : ''}
  ${ig}
</article>`;
  }
  function cSemana(R, lun, k, hoyI) {
    const dias = cDiasDe(lun), fin = dias[5][1];
    // El video y el correo van siempre en el lunes de su semana, aunque se hayan cargado con otra fecha.
    const esLunes = (x) => /^(youtube|email):/.test(x.clave || '') && x.clave.split(':')[1] === lun;
    const de = (f) => (R || []).filter((x) => !/^semana:/.test(x.clave || '') && (f === lun ? (x.fecha === f && !/^(youtube|email):/.test(x.clave || '')) || esLunes(x) : x.fecha === f && !esLunes(x))).sort((a, b) => (a.orden || 0) - (b.orden || 0));
    const sem = (R || []).find((x) => x.clave === 'semana:' + lun);
    const piezas = (R || []).filter((x) => x.fecha >= dias[1][1] && x.fecha <= fin && /^pieza:/.test(x.clave || ''));
    const yt = (R || []).find((x) => /^youtube:/.test(x.clave || '') && x.fecha >= lun && x.fecha <= fin);
    const em = (R || []).find((x) => /^email:/.test(x.clave || '') && x.fecha >= lun && x.fecha <= fin);
    const mezcla = {}; piezas.forEach((x) => { const t = cTipo(x) || 'Sin tipo'; mezcla[t] = (mezcla[t] || 0) + 1; });
    const publicadas = piezas.filter((x) => x.ig_link).length;
    const sel = (st._cDia || {})[k] || (dias.some(([, f]) => f === hoyI) && de(hoyI).length ? hoyI : (dias.find(([, f]) => de(f).length) || [])[1] || dias[1][1]);
    const celda = ([n, f]) => {
      const L = de(f);
      return `<button type="button" class="cal-dia${f === hoyI ? ' hoy' : ''}${f === sel ? ' sel' : ''}" data-cdia="${f}" data-csem="${k}" aria-pressed="${f === sel}">
  <span class="cal-fecha"><b>${n.slice(0, 3)}</b> ${Number(f.slice(8))}${f === hoyI ? ' <span class="pill warn small">Hoy</span>' : ''}</span>
  ${L.length ? L.map((x) => { const fm = cFormato(x), au = cAud(x); return `<span class="cal-it${x.ig_link || x.tipo === 'publicado' ? ' pub' : ''}">
    ${x.carrusel ? `<span class="cal-mini${x.carrusel.formato === 'reel' ? ' reel' : ''}" data-crs-mini="${esc((x.clave || '') + '|' + f)}"></span>` : ''}
    <span class="cal-tx"><span class="cal-fmt">${CICONO[fm] || ''} ${esc(fm)}${cTipo(x) ? ' · ' + esc(cTipo(x)) : ''}</span><span class="cal-hook">${esc(cCorto(cHook(x), 70))}</span>
    <span class="cal-est">${x.ig_link || x.tipo === 'publicado' ? '✓ Publicado' : x.hecho ? '✓ Hecho' : au ? `Auditoría ${esc(au)}/10` : ''}</span></span></span>`; }).join('') : `<span class="cal-vacio">${n === 'Lunes' ? 'Video y correo de la semana' : 'Todavía sin pieza'}</span>`}
</button>`;
    };
    const paneles = dias.map(([n, f]) => { const L = de(f); return `<div class="cal-panel" data-cpanel="${f}" data-csem="${k}"${f === sel ? '' : ' hidden'}>
  <div class="row between" style="gap:8px;flex-wrap:wrap"><h2>${esc(n)} ${fecha(f, { day: 'numeric', month: 'long' })}</h2>${f === hoyI ? '<span class="pill warn">Hoy</span>' : ''}</div>
  ${L.length ? L.map((x) => cPieza(x, hoyI)).join('') : `<p class="muted small">${n === 'Lunes' ? 'Los lunes no se publica: es el día del video largo y del correo. Se cargan solos con la semana.' : 'Todavía no hay pieza para este día. La tarea del domingo arma siempre dos semanas por adelantado.'}</p>`}
</div>`; }).join('');
    const hay = (R || []).some((x) => x.fecha >= lun && x.fecha <= fin);
    return `<section class="card cal-sem">
  <div class="row between" style="gap:8px;flex-wrap:wrap"><div><span class="eyebrow">${fecha(lun, { day: 'numeric', month: 'short' })} al ${fecha(fin, { day: 'numeric', month: 'short' })}</span><h2>${sem && sem.titulo ? esc(sem.titulo) : k === 0 ? 'Tu semana' : 'La semana que viene'}</h2></div>
    <span class="muted small">${piezas.length} piezas · ${publicadas} publicadas</span></div>
  ${sem && sem.texto ? `<p class="cal-idea">${esc(sem.texto)}</p>` : ''}
  <div class="cal-eco" aria-label="Ecosistema circular de la semana">
    <span class="eco${yt ? (yt.hecho ? ' ok' : '') : ' falta'}">▶ <b>Video largo</b><br><span class="small">${yt ? esc(cCorto(cHook(yt), 60)) : 'Sin cargar'}</span></span>
    <span class="eco-fl" aria-hidden="true">→</span>
    <span class="eco${piezas.length ? '' : ' falta'}">● ▦ <b>Reels y carruseles</b><br><span class="small">${Object.entries(mezcla).map(([t, n]) => `${n} ${esc(t.toLowerCase())}`).join(' · ') || 'Sin cargar'}</span></span>
    <span class="eco-fl" aria-hidden="true">→</span>
    <span class="eco${em ? (em.hecho ? ' ok' : '') : ' falta'}">✉ <b>Correo</b><br><span class="small">${em ? esc(cCorto(cHook(em), 60)) : 'Sin cargar'}</span></span>
  </div>
  ${hay ? `<div class="cal-grid">${dias.map(celda).join('')}</div>${paneles}` : '<p class="muted small" style="margin-top:12px">Todavía no está armada. Se arma sola el domingo a la tarde, siempre dos semanas por adelantado.</p>'}
</section>`;
  }
  function cArchivo(M, P, mesIni, hoyI) {
    const d0 = new Date(mesIni + 'T12:00:00'), y = d0.getFullYear(), m = d0.getMonth();
    const ult = new Date(y, m + 1, 0).getDate(), pad = (d0.getDay() + 6) % 7;
    const mesFin = mesIni.slice(0, 8) + String(ult).padStart(2, '0');
    const extra = (P || []).filter((x) => x.tipo === 'publicado' && x.fecha >= mesIni && x.fecha <= mesFin && !(M || []).some((z) => z.clave === x.clave));
    const todos = (M || []).filter((x) => !/^semana:/.test(x.clave || '')).concat(extra);
    const de = (f) => todos.filter((x) => x.fecha === f);
    const pub = todos.filter((x) => x.ig_link).sort((a, b) => (a.fecha < b.fecha ? -1 : 1));
    const celdas = [];
    for (let i = 0; i < pad; i++) celdas.push('<span class="mes-d vacio"></span>');
    for (let d = 1; d <= ult; d++) {
      const f = mesIni.slice(0, 8) + String(d).padStart(2, '0'), L = de(f);
      celdas.push(`<span class="mes-d${f === hoyI ? ' hoy' : ''}"><b>${d}</b>${L.map((x) => { const fm = cFormato(x); const t = `${CICONO[fm] || ''} ${cCorto(cHook(x), 34)}`; return x.ig_link ? `<a class="mes-it pub" href="${esc(x.ig_link)}" target="_blank" rel="noopener" title="${esc(cHook(x))}">${esc(t)}</a>` : `<span class="mes-it" title="${esc(cHook(x))}">${esc(t)}</span>`; }).join('')}</span>`);
    }
    const porTipo = {}; pub.forEach((x) => { const t = cTipo(x) || cFormato(x); porTipo[t] = (porTipo[t] || 0) + 1; });
    return `<section class="card">
  <div class="row between" style="gap:8px;flex-wrap:wrap"><button type="button" class="btn ghost sm" data-cmes="-1">← Mes anterior</button><h2>${(() => { const t = fecha(mesIni, { month: 'long', year: 'numeric' }); return t.charAt(0).toUpperCase() + t.slice(1); })()}</h2><button type="button" class="btn ghost sm" data-cmes="1"${mesIni.slice(0, 7) >= hoyI.slice(0, 7) ? ' disabled' : ''}>Mes siguiente →</button></div>
  <p class="muted small" style="margin:6px 0 10px">${pub.length} publicados${Object.keys(porTipo).length ? ' · ' + Object.entries(porTipo).map(([t, n]) => `${n} ${esc(t.toLowerCase())}`).join(' · ') : ''}. En verde, lo que tiene link de Instagram: tocalo para abrirlo.</p>
  <div class="mes-cab">${['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((n) => `<span>${n}</span>`).join('')}</div>
  <div class="mes-grid">${celdas.join('')}</div>
</section>
${publicadosHTML(pub.filter((x) => x.fecha >= mesIni && x.fecha <= mesFin).reverse(), hoyI)}`;
  }
  // Tu feed (Flor, 25/11: «que me muestre cómo queda el feed cuando los voy a subir»): grilla de 3 como Instagram,
  // lo más nuevo arriba a la izquierda; lo que viene, marcado «Por publicar».
  function cFeed(hoyI) {
    const vistos = new Set(), todos = [];
    [...(st._semC || []), ...(st._mesC || []), ...(st._pub || [])].forEach((x) => {
      if (!x || !/^(pieza|publicado):/.test(x.clave || '') || vistos.has(x.clave)) return;
      if (/^(YouTube|Email|Semana|Historias)$/.test(cFormato(x))) return;
      vistos.add(x.clave); todos.push(x);
    });
    todos.sort((a, b) => (a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : 0));
    const L = todos.slice(0, 30);
    const tile = (x) => {
      const pub = x.ig_link || x.tipo === 'publicado', dia = fecha(x.fecha, { weekday: 'short', day: 'numeric' });
      const cara = x.carrusel ? `<span class="feed-m" data-crs-mini="${esc((x.clave || '') + '|' + x.fecha)}"></span>` : `<span class="feed-t">${esc(cCorto(cHook(x), 80))}</span>`;
      const et = `<span class="feed-e${pub ? ' pub' : ''}">${pub ? '✓ ' : ''}${esc(dia)}${pub ? '' : ' · por publicar'}</span>`;
      return pub && x.ig_link ? `<a class="feed-c" href="${esc(x.ig_link)}" target="_blank" rel="noopener">${cara}${et}</a>` : `<span class="feed-c${x.fecha >= hoyI ? ' prox' : ''}">${cara}${et}</span>`;
    };
    return `<section class="card"><h2>Tu feed</h2><p class="muted small" style="margin:4px 0 12px">Así se ve tu perfil con lo que viene: lo más nuevo arriba a la izquierda, como en Instagram. Si dos portadas seguidas se parecen, cambiale el diseño a una desde su día.</p>
  ${L.length ? `<div class="feed-g">${L.map(tile).join('')}</div>` : '<p class="muted small">Todavía no hay piezas cargadas.</p>'}</section>`;
  }
  // Banco de hooks validados (Flor, 25/11: «tenemos que usar lo que ya sabemos que funciona»).
  function cHooks() {
    const H = st._hooks || [];
    return `<section class="card"><h2>Hooks validados</h2><p class="muted small" style="margin:4px 0 12px">Outliers de tus referentes y tuyos: posteos que hicieron 2 veces o más lo normal de su cuenta. De acá salen los hooks de tus posteos y los que te propone el auditor. Se actualiza cada domingo con tu hoja de Notion de Smart Scale.</p>
  ${H.filter((h) => !h.descartado).length ? `<div class="hk-lista">${H.filter((h) => !h.descartado).map((h) => `<div class="hk" data-hk="${h.id}"><p class="hk-t">«${esc(h.hook)}»</p><p class="small muted">@${esc(h.cuenta)} · ${esc(h.formato || '')} · ${esc(h.metrica || '')}${h.veces ? ` · ${h.veces}x su mediana` : ''}${h.link ? ` · <a href="${esc(h.link)}" target="_blank" rel="noopener">ver posteo</a>` : ''}</p>
    ${h.usado_fecha ? `<p class="small"><span class="pill ok">Ya lo usaste · ${esc(fecha(h.usado_fecha, { weekday: 'short', day: 'numeric', month: 'short' }))}</span></p>` : ''}
    <div class="row hk-acc" style="gap:8px;flex-wrap:wrap;margin-top:8px"><button type="button" class="btn sm" data-hkusar="adaptado">Crear posteo adaptado a mí</button><button type="button" class="btn ghost sm" data-hkusar="tal">Usar el hook tal cual</button><button type="button" class="linkbtn small" data-hkdesc>Descartar</button></div><p class="small muted hk-est" aria-live="polite"></p></div>`).join('')}</div>` : '<p class="muted small">Todavía no hay hooks cargados.</p>'}
  ${H.some((h) => h.descartado) ? `<p class="small muted" style="margin-top:10px">${H.filter((h) => h.descartado).length} hooks descartados (no aparecen ni te los propone el auditor).</p>` : ''}</section>`;
  }
  function contenidoApp(hoyI, lun) {
    const tab = st._cTab || '0';
    const lun2 = (() => { const d = new Date(lun + 'T12:00:00'); d.setDate(d.getDate() + 7); return diaISO(d); })();
    const tb = (k, t) => `<button type="button" role="tab" class="c-tab${tab === k ? ' on' : ''}" data-ctab="${k}" aria-selected="${tab === k}">${t}</button>`;
    return `<div class="c-tabs" role="tablist">${tb('0', 'Esta semana')}${tb('1', 'La que viene')}${tb('feed', 'Tu feed')}${tb('hooks', 'Hooks validados')}${tb('arch', 'Archivo')}</div>
<div data-ctabp="0"${tab === '0' ? '' : ' hidden'}>${cSemana(st._semC, lun, 0, hoyI)}</div>
<div data-ctabp="1"${tab === '1' ? '' : ' hidden'}>${cSemana(st._semC, lun2, 1, hoyI)}</div>
<div data-ctabp="feed"${tab === 'feed' ? '' : ' hidden'}>${cFeed(hoyI)}</div>
<div data-ctabp="hooks"${tab === 'hooks' ? '' : ' hidden'}>${cHooks()}</div>
<div data-ctabp="arch"${tab === 'arch' ? '' : ' hidden'}>${cArchivo(st._mesC, st._pub, st._mesIni, hoyI)}</div>`;
  }
  // Lo que ya publicaste (Flor, 25/11: «un lugar donde ir ordenando las publicaciones con el link directo a mi Instagram»).
  function publicadosHTML(P, hoyI) {
    const forma = (t) => { const m = String(t || '').match(/^(Reel a cámara|Reel|Carrusel|Historias|Historia|YouTube|Otro) · /); return m ? m[1].replace('Reel a cámara', 'Reel') : ''; };
    const meses = {};
    P.forEach((x) => { const k = String(x.fecha).slice(0, 7); (meses[k] = meses[k] || []).push(x); });
    const lista = Object.keys(meses).sort().reverse().map((k) => `<p class="hab-sec">${esc(fecha(k + '-15', { month: 'long', year: 'numeric' }))} · ${meses[k].length}</p><ul class="td-l">${meses[k].map((x) => `<li class="td-i"><div class="row between" style="gap:8px;flex-wrap:wrap"><span><b>${fecha(x.fecha, { weekday: 'short', day: 'numeric', month: 'numeric' })}</b>${forma(x.titulo) ? ` <span class="pill">${esc(forma(x.titulo))}</span>` : ''}<br><span class="small">${esc(String(x.titulo || '').replace(/^[^·]{1,20} · /, ''))}</span></span><span class="row" style="gap:6px"><a class="btn ghost sm" href="${esc(x.ig_link)}" target="_blank" rel="noopener">Ver en Instagram</a><button type="button" class="linkbtn small" data-pubq="${esc(x.clave)}" data-pubf="${esc(x.fecha)}">Quitar</button></span></div></li>`).join('')}</ul>`).join('');
    return `<section class="card" id="publicados"><div class="row between"><h3>Lo que ya publicaste</h3><span class="muted small">${P.length} ${P.length === 1 ? 'posteo' : 'posteos'}</span></div>
  <p class="muted small">Cuando publiques una pieza del plan, pegá el link en esa pieza y aparece acá. Si publicaste algo que no estaba en el plan, sumalo abajo.</p>
  <form id="pubForm" class="pub-form"><input type="date" id="pubF" value="${hoyI}" aria-label="Fecha"><select id="pubT" aria-label="Formato"><option>Reel</option><option>Carrusel</option><option>Historias</option><option>YouTube</option><option>Otro</option></select><input type="text" id="pubTit" placeholder="De qué era (ej.: el hook)" aria-label="De qué era"><input type="text" id="pubL" inputmode="url" autocomplete="off" placeholder="Link de Instagram" aria-label="Link de Instagram"><button class="btn sm">Sumar</button></form>
  ${lista || '<p class="muted small">Todavía no guardaste ningún link.</p>'}
</section>`;
  }
  function semanaContenido(R, lun, titulo, hoyI) {
    const DN = ['Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    const dias = DN.map((n, i) => { const d = new Date(lun + 'T12:00:00'); d.setDate(d.getDate() + i + 1); return [n, diaISO(d)]; });
    const fin = dias[4][1];
    const yt = (R || []).filter((x) => /^youtube:/.test(x.clave || '') && x.fecha >= lun && x.fecha <= fin);
    const hay = (R || []).some((x) => x.fecha >= lun && x.fecha <= fin && !/^youtube:/.test(x.clave || ''));
    const tipoDe = (x) => { const m = String(x.detalle || '').match(/^(Valor \+ Crecimiento|Valor|Educa|Crecimiento|Demanda|Inspira|Conversión)/i); return m ? m[1] : ''; };
    const dia = ([n, f]) => {
      const L = (R || []).filter((x) => x.fecha === f && !/^youtube:/.test(x.clave || ''));
      const res = L.map((x) => `${esc(x.titulo || '').replace(/^(Reel a cámara|Carrusel|Historias) · /, (m) => `<span class="muted">${m}</span>`)}${tipoDe(x) ? ` <span class="pill">${esc(tipoDe(x))}</span>` : ''}${x.hecho ? ' <span class="pill">✓</span>' : ''}`).join('<br>');
      return `<details class="sem-dia"${f === hoyI ? ' open' : ''}><summary><b>${n} ${fecha(f, { day: 'numeric', month: 'numeric' })}</b>${f === hoyI ? ' <span class="pill warn">Hoy</span>' : ''}<br><span class="small">${res || '<span class="muted">Todavía sin pieza</span>'}</span></summary>${L.length ? tuDia(L, f, 'dia') : ''}</details>`;
    };
    return `<section class="card"><div class="row between"><h3>${titulo}</h3><span class="muted small">${fecha(dias[0][1], { day: 'numeric', month: 'numeric' })} al ${fecha(fin, { day: 'numeric', month: 'numeric' })}</span></div>
  ${hay ? dias.map(dia).join('') : '<p class="muted small">Todavía no está armada. Se arma sola el domingo a la tarde.</p>'}
  ${yt.length ? `<details class="sem-dia"><summary><b>YouTube · el video de la semana</b><br><span class="small">${esc(yt[0].titulo || '')}</span></summary>${tuDia(yt, yt[0].fecha, 'dia')}</details>` : ''}
</section>`;
  }
  // "Tu día": lo que la madrugada dejó listo (clases preparadas, qué grabar, qué subir). Sale de la tabla hoy_flor.
  // modo 'clases': solo las clases de hoy (lista); modo 'contenido': qué grabar/subir de redes (lista). Sin modo: la tarjeta entera.
  function tuDia(L, hoyI, modo) {
    L = L || [];
    if (!L.length && modo !== 'contenido') return '';
    const hh = (iso) => (iso ? new Date(iso).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false }) : '');
    const lk = (u, t, cl = 'btn ghost sm') => (u ? `<a class="${cl}" href="${esc(u)}" target="_blank" rel="noopener">${t}</a>` : '');
    const copiar = (t, l) => (t ? `<details class="td-txt"><summary>${l}</summary><pre>${esc(t)}</pre><button type="button" class="linkbtn small" data-copiar>Copiar</button></details>` : '');
    // Flor, 18/11: el carrusel no tiene prompter. Placas (o prompter del reel) por un lado y las historias del día por otro.
    const partes = (x) => {
      const t = String(x.texto2 || ''); if (!t.trim()) return [];
      const i = t.search(/📱\s*HISTORIAS DEL D[IÍ]A/i);
      const a = (i >= 0 ? t.slice(0, i) : t).trim(), h = i >= 0 ? t.slice(i).trim() : '';
      const esHist = /^historias:/.test(x.clave || '');
      const la = esHist ? 'Historias del día' : x.tipo === 'subir' ? 'Placas del carrusel' : x.tipo === 'grabar' ? 'Prompter para grabar' : 'Detalle';
      return [[a.replace(/^PLACAS:\s*están en Canva[^\n]*\n?/i, '').trim(), la], [h, 'Historias del día']].filter(([z]) => z);
    };
    const hecho = (x) => `<button type="button" class="linkbtn small td-ok${x.hecho ? ' on' : ''}" data-tdok="${esc(x.clave)}"${modo === 'dia' ? ` data-tdf="${esc(x.fecha || '')}"` : ''} aria-pressed="${!!x.hecho}">${x.hecho ? '✓ Hecho' : 'Marcar hecho'}</button>`;
    const cl = L.filter((x) => x.tipo === 'clase').sort((a, b) => (a.inicio < b.inicio ? -1 : 1));
    const gr = L.filter((x) => x.tipo === 'grabar'), su = L.filter((x) => x.tipo === 'subir'), ot = L.filter((x) => x.tipo === 'otro');
    const item = (x) => `<li class="td-i${x.hecho ? ' hecho' : ''}"><div class="row between"><b>${esc(x.titulo || '')}</b>${hecho(x)}</div>
      ${x.detalle ? `<p class="small muted">${esc(x.detalle)}</p>` : ''}
      <div class="row" style="gap:8px;flex-wrap:wrap">${lk(x.link, /canva/.test(x.link || '') ? 'Abrir en Canva' : /notion/.test(x.link || '') ? 'Abrir en Notion' : 'Abrir')}${lk(x.link2, /notion/.test(x.link2 || '') ? 'Ver en Notion' : 'Abrir')}</div>
      ${x.carrusel && x.carrusel.placas ? `<div class="crs" data-crs="${esc(x.clave + '|' + x.fecha)}"></div>` : ''}
      ${/^pieza:/.test(x.clave || '') ? `<form class="ig-form" data-ig="${esc(x.clave)}" data-igf="${esc(x.fecha || hoyI)}"><input type="text" inputmode="url" autocomplete="off" placeholder="¿Ya lo publicaste? Pegá el link de Instagram" value="${esc(x.ig_link || '')}" aria-label="Link del posteo en Instagram"><button class="btn ghost sm">${x.ig_link ? 'Actualizar' : 'Guardar link'}</button>${x.ig_link ? lk(x.ig_link, 'Ver en Instagram') : ''}</form>` : ''}
      ${partes(x).map(([t, l]) => copiar(t, x.carrusel && l === 'Placas del carrusel' ? 'Texto de las placas' : l)).join('')}${copiar(x.texto, x.tipo === 'grabar' || x.tipo === 'subir' ? 'Caption para copiar' : 'Texto')}</li>`;
    const liClase = (x) => `<li class="td-i"><div class="row between"><b>${hh(x.inicio)} · ${esc(x.titulo || '')}</b></div>${x.detalle ? `<p class="small muted">${esc(x.detalle)}</p>` : ''}<div class="row okc-row" style="gap:8px;flex-wrap:wrap;align-items:center">${lk(x.meet, 'Entrar a la clase', 'btn sm')}${lk(x.link, 'Clase lista')}${okClase(x)}</div></li>`;
    if (modo === 'clases') return cl.length ? `<ul class="td-l">${cl.map(liClase).join('')}</ul>` : '';
    if (modo === 'dia') return `<ul class="td-l">${L.filter((x) => x.tipo !== 'clase').map(item).join('')}</ul>`;
    if (modo === 'contenido') {
      // Siempre a la vista (Flor, 14/11): Instagram de hoy y el YouTube de la semana. Si todavía no se cargó, lo dice.
      const esYT = (x) => /^youtube:/.test(x.clave || ''), esProg = (x) => /^programa:/.test(x.clave || '');
      const ig = gr.concat(su).filter((x) => !esYT(x) && !esProg(x)), yt = L.filter(esYT), prog = gr.filter(esProg);
      const falta = (t, u, l) => `<li class="td-i"><p class="small muted">${t}</p>${u ? `<div class="row">${lk(u, l)}</div>` : ''}</li>`;
      return `<p class="hab-sec">Instagram de hoy</p><ul class="td-l">${ig.length ? ig.map(item).join('') : falta('Todavía no está lista la pieza de hoy (se carga a las 7:41 con su caption y su Canva o su prompter).', 'https://app.notion.com/p/fc35708d644883bf9a3e07edd62e7e62', 'Ver el calendario en Notion')}</ul>
  <p class="hab-sec">YouTube · el video de la semana</p><ul class="td-l">${yt.length ? yt.map(item).join('') : falta('Todavía no está cargado el video de esta semana.', 'https://app.notion.com/p/4155708d644881f5bd88c7664cf930a6', 'Abrir mi plan de YouTube')}</ul>
  ${prog.length ? `<p class="hab-sec">Clases del programa</p><ul class="td-l">${prog.map(item).join('')}</ul>` : ''}${ot.length ? `<p class="hab-sec">Además</p><ul class="td-l">${ot.map(item).join('')}</ul>` : ''}`;
    }
    return `<section class="card tudia"><div class="row between"><h2>Tu día</h2><span class="muted small">Todo lo que quedó listo para hoy</span></div>
  ${cl.length ? `<p class="hab-sec">Clases</p><ul class="td-l">${cl.map((x) => `<li class="td-i"><div class="row between"><b>${hh(x.inicio)} · ${esc(x.titulo || '')}</b></div>${x.detalle ? `<p class="small muted">${esc(x.detalle)}</p>` : ''}<div class="row okc-row" style="gap:8px;flex-wrap:wrap;align-items:center">${lk(x.meet, 'Entrar a la clase', 'btn sm')}${lk(x.link, 'Clase lista')}${okClase(x)}</div></li>`).join('')}</ul>` : ''}
  ${gr.length ? `<p class="hab-sec">Para grabar</p><ul class="td-l">${gr.map(item).join('')}</ul>` : ''}
  ${su.length ? `<p class="hab-sec">Para subir</p><ul class="td-l">${su.map(item).join('')}</ul>` : ''}
  ${ot.length ? `<p class="hab-sec">Además</p><ul class="td-l">${ot.map(item).join('')}</ul>` : ''}
</section>`;
  }
  // Domingo: día de descanso de Flor (15/11). No hay clases, ni hábitos del día, ni nada para grabar.
  const esDomingo = (d) => (d || new Date()).getDay() === 0;
  const IDENTIDAD = 'Soy una mujer que cuida su energía y hace crecer un negocio sano y abundante.';
  // ---------- Ritual de la mañana (Flor, 17/11): 5 pilares, apenas se despierta. Sin fin (Flor, 18/11): cuenta días y racha ----------
  // Se completa en el Inicio antes que todo. Se guarda en habitos_flor.ritual (migración 19), una fila por día.
  const PILARES = [
    ['despierta', '1 · Despertar consciente', 'A tu hora, sin apuro. Antes del celular: ¿cómo está tu energía real y quién querés ser hoy?'],
    ['gracias', '2 · Programación de gratitud', 'Tres cosas concretas por las que agradecés hoy.'],
    ['vision', '3 · Visualización de resultados', 'Cinco minutos con los ojos cerrados: cómo va a ser HOY. Tus clases, tu bloque de grabar, con qué humor, y a qué hora cerrás la compu.'],
    ['acciones', '4 · Compromiso de acción', 'Tres acciones concretas, una por eje. Las clases ya están (Cumplir): acá va lo que depende de vos.'],
    ['identidad', '5 · Declaración de identidad', 'Hoy soy… Leela en voz alta. Si en el día te vas de foco, volvé acá.'],
  ];
  const ritVacio = () => ({ logro: '', despierta: false, quien: '', gracias: ['', '', ''], vision: '', acciones: [{ t: '', h: false }, { t: '', h: false }, { t: '', h: false }], identidad: '', dicha: false, hecho: false });
  const ritNorm = (r) => { const v = ritVacio(), x = Object.assign(v, r || {}); x.gracias = [0, 1, 2].map((i) => (x.gracias || [])[i] || ''); x.acciones = [0, 1, 2].map((i) => Object.assign({ t: '', h: false }, (x.acciones || [])[i])); return x; };
  const ritPilar = (r, k) => ({
    despierta: !!r.quien.trim(),
    gracias: r.gracias.every((g) => g.trim()),
    vision: !!r.vision.trim(),
    acciones: r.acciones.every((a) => a.t.trim()),
    identidad: !!r.identidad.trim() && !!r.dicha,
  })[k];
  const ritCompleto = (r) => PILARES.every(([k]) => ritPilar(r, k));
  // Día difícil (sus reglas: versión mínima y cuenta igual): una gratitud, la acción de Construir y la identidad dicha.
  const ritMinimo = (r) => !!r.gracias.some((g) => g.trim()) && !!r.acciones[0].t.trim() && !!r.dicha;
  // Todos los días del ritual, con el de hoy actualizado. Más reciente primero.
  function ritTodos(dias, hoyI, r) {
    const m = {}; (dias || []).forEach((d) => { if (d.ritual) m[d.fecha] = ritNorm(d.ritual); });
    m[hoyI] = r;
    return Object.keys(m).sort().reverse().map((f) => ({ fecha: f, r: m[f] }));
  }
  function ritDia(dias, hoyI, r) {
    const T = ritTodos(dias, hoyI, r), n = T.filter((x) => x.r.hecho).length;
    // Racha: días seguidos con ritual, contando desde hoy (o desde ayer si hoy todavía no está hecho).
    const hecho = new Set(T.filter((x) => x.r.hecho).map((x) => x.fecha));
    const d = new Date(hoyI + 'T12:00:00'); if (!hecho.has(hoyI)) d.setDate(d.getDate() - 1);
    let racha = 0; while (hecho.has(diaISO(d))) { racha++; d.setDate(d.getDate() - 1); }
    return { n, racha };
  }
  const ritCuenta = (c, hoy) => `día ${c.n + (hoy ? 1 : 0)}${c.racha > 1 ? ` · 🔥 ${c.racha} seguidos` : ''}`;
  // Mi registro (Flor, 18/11): ver los rituales anteriores y, por semana, las acciones hechas y los logros.
  function registroHTML(dias, hoyI, rHoy, H) {
    const T = ritTodos(dias, hoyI, rHoy).filter((x) => x.r.hecho || x.r.gracias.some((g) => g.trim()) || x.r.acciones.some((a) => a.t.trim()));
    const lunDe = (f) => { const d = new Date(f + 'T12:00:00'); const w = (d.getDay() + 6) % 7; d.setDate(d.getDate() - w); return diaISO(d); };
    // Los hábitos de Mi día también suman a los logros (Flor, 18/11: «no pusiste que vi a una amiga»).
    const HS = {}; Object.values(H || {}).forEach((x) => { if (x && x.hechos && Object.values(x.hechos).some(Boolean)) (HS[lunDe(x.fecha)] = HS[lunDe(x.fecha)] || []).push(x); });
    const S = {}; T.forEach((x) => { (S[lunDe(x.fecha)] = S[lunDe(x.fecha)] || []).push(x); });
    Object.keys(HS).forEach((l) => { S[l] = S[l] || []; });
    if (!Object.keys(S).length) return '';
    const habLogros = (l) => { const L = HS[l] || [], out = [];
      HAB.semana.forEach(([k, t]) => { if (L.some((x) => x.hechos[k])) out.push('✅ ' + t.replace(/ \(.*\)$/, '')); });
      HAB.dia.concat(HAB.extra).forEach(([k, t]) => { const n = L.filter((x) => x.hechos[k]).length; if (n) out.push(`💪 ${t.replace(/ \(.*\)$/, '')}: ${n} ${n === 1 ? 'día' : 'días'}`); });
      return out; };
    const semanas = Object.keys(S).sort().reverse();
    const dia = (x) => { const r = x.r, acc = r.acciones.filter((a) => a.t.trim());
      return `<details class="reg-dia"><summary><b>${esc(fecha(x.fecha, { weekday: 'long', day: 'numeric', month: 'short' }))}</b> ${r.hecho ? (r.minima ? '· ½ mínima' : '· ✓') : '· sin terminar'}${r.logro && r.logro.trim() ? ' · 🏆' : ''}</summary>
  ${r.quien ? `<p class="small"><b>Quién quise ser:</b> ${esc(r.quien)}</p>` : ''}
  ${r.gracias.some((g) => g.trim()) ? `<p class="small"><b>Agradecí:</b> ${r.gracias.filter((g) => g.trim()).map(esc).join(' · ')}</p>` : ''}
  ${r.vision ? `<p class="small"><b>Cómo iba a ser el día:</b> ${esc(r.vision)}</p>` : ''}
  ${acc.length ? `<ul class="small reg-acc">${acc.map((a) => `<li>${a.h ? '✅' : '⬜'} ${esc(a.t)}</li>`).join('')}</ul>` : ''}
  ${r.logro && r.logro.trim() ? `<p class="small"><b>🏆 Logro:</b> ${esc(r.logro)}</p>` : ''}
  ${r.identidad ? `<p class="small muted"><i>${esc(r.identidad)}</i></p>` : ''}
</details>`; };
    const sem = (l, i) => { const L = S[l], hechos = L.filter((x) => x.r.hecho).length;
      const acc = L.flatMap((x) => x.r.acciones.filter((a) => a.t.trim())), ok = acc.filter((a) => a.h);
      const logros = L.filter((x) => x.r.logro && x.r.logro.trim()), hl = habLogros(l);
      const fin = new Date(l + 'T12:00:00'); fin.setDate(fin.getDate() + 6);
      return `<details class="reg-sem"${i === 0 ? ' open' : ''}><summary><b>${i === 0 && l === lunDe(hoyI) ? 'Esta semana' : 'Semana del ' + esc(fecha(l))}</b> <span class="muted small">· ${hechos} ${hechos === 1 ? 'ritual' : 'rituales'} · ${ok.length} de ${acc.length} acciones</span></summary>
  ${logros.length || ok.length || hl.length ? `<p class="hab-sec">🏆 Logros de la semana</p><ul class="small reg-acc">${logros.map((x) => `<li>🏆 <b>${esc(fecha(x.fecha, { weekday: 'short' }))}:</b> ${esc(x.r.logro)}</li>`).join('')}${ok.map((a) => `<li>✅ ${esc(a.t)}</li>`).join('')}${hl.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : '<p class="muted small">Todavía no hay nada tildado esta semana.</p>'}
  ${L.length ? `<p class="hab-sec">Día por día</p>${L.map(dia).join('')}` : ''}
</details>`; };
    return `<section class="card registro" id="registro"><div class="row between"><h2>📖 Mi registro</h2><span class="muted small">${T.filter((x) => x.r.hecho).length} rituales</span></div>
  <p class="muted small">Tus rituales anteriores y, por semana, lo que hiciste y lo que lograste.</p>
  ${semanas.slice(0, 8).map(sem).join('')}
  ${semanas.length > 8 ? `<p class="muted small">Se muestran las últimas 8 semanas.</p>` : ''}
</section>`;
  }
  function ritualHTML(r, c, ident, foco) {
    const ok = (k) => (ritPilar(r, k) ? ' on' : '');
    const barra = '';
    const dom = esDomingo();
    const ejes = dom ? [['Disfrutar', 'Algo que disfruto hoy'], ['Ordenar', 'Compras, comida, flores: dejar lista la semana'], ['Cuidarme', 'Un descanso que protejo']]
      : [['Construir', foco ? 'Mi foco (' + foco + '): …' : 'GRABAR: …'], ['Ordenar', 'Lo único de admin que sí resuelvo hoy'], ['Cuidarme', 'Gym o pádel, comida, un descanso que protejo']];
    const acciones = r.acciones.map((a, i) => `<div class="rit-acc${a.h ? ' on' : ''}"><label class="rit-eje"><input type="checkbox" data-racc="${i}"${a.h ? ' checked' : ''}> ${ejes[i][0]}</label><textarea class="rit-auto" data-rat="${i}" rows="1" placeholder="${esc(ejes[i][1])}">${esc(a.t)}</textarea></div>`).join('');
    if (r.hecho) {
      return `<section class="card ritual hecho" id="ritual">
  <div class="row between"><h2>☀️ Ritual hecho${r.minima ? ' · versión mínima' : ''}</h2><span class="muted small">${ritCuenta(c, false)}</span></div>${barra}
  <p class="hab-sec">Tus 3 acciones de hoy</p><div class="rit-accs">${r.acciones.map((a, i) => `<button type="button" class="hab${a.h ? ' on' : ''}" data-racc2="${i}" aria-pressed="${!!a.h}"><span class="hab-box" aria-hidden="true">✓</span><span class="hab-t">${esc(a.t)}</span></button>`).filter((_, i) => r.acciones[i].t.trim()).join('')}</div>
  <div class="rit-p rit-logro"><h3>🏆 Logro de hoy</h3><p class="muted small">A la tarde o a la noche: algo que salió bien, aunque sea chico. Queda en tu registro.</p>
    <textarea class="rit-auto" id="rit-logro" rows="1" placeholder="Hoy logré…">${esc(r.logro || '')}</textarea><span class="muted small" id="rit-est"></span></div>
  <details class="rit-foco"><summary class="btn ghost sm">🧭 Me fui de foco: leer mi ritual</summary>
    <p class="rit-yo">${esc(r.identidad)}</p>
    ${r.quien ? `<p class="small"><b>Quién quiero ser hoy:</b> ${esc(r.quien)}</p>` : ''}
    ${r.vision ? `<p class="small"><b>Cómo va a ser hoy:</b> ${esc(r.vision)}</p>` : ''}
    <p class="small"><b>Agradezco:</b> ${r.gracias.map(esc).join(' · ')}</p>
    <p class="note small">¿Lo que estás haciendo está en tus 3 acciones? Si no, máximo 30 minutos y volvés.</p>
    <button type="button" class="linkbtn small" id="rit-abrir">Editar el ritual de hoy</button>
  </details>
</section>`;
    }
    return `<section class="card ritual" id="ritual">
  <div class="row between"><h2>☀️ Ritual de la mañana</h2><span class="muted small">${ritCuenta(c, true)}</span></div>${barra}
  <p class="muted small">Apenas te despertás, a tu hora, antes que nada. Es tu journaling y tus minutos de presencia: cinco pilares, menos de 30 minutos.</p>
  <div class="rit-p${ok('despierta')}" data-pil="despierta"><h3>${PILARES[0][1]}</h3><p class="muted small">${PILARES[0][2]}</p>
    <textarea class="rit-auto" id="rit-quien" rows="1" placeholder="Energía 7/10 · hoy quiero ser…">${esc(r.quien)}</textarea></div>
  <div class="rit-p${ok('gracias')}" data-pil="gracias"><h3>${PILARES[1][1]}</h3><p class="muted small">${PILARES[1][2]}</p>
    ${r.gracias.map((g, i) => `<textarea class="rit-auto" data-rg="${i}" rows="1" placeholder="Agradezco…">${esc(g)}</textarea>`).join('')}</div>
  <div class="rit-p${ok('vision')}" data-pil="vision"><h3>${PILARES[2][1]}</h3><p class="muted small">${PILARES[2][2]}</p>
    <textarea class="rit-auto" id="rit-vis" rows="3" placeholder="Hoy me siento a…, después…, y estoy de buen humor.">${esc(r.vision)}</textarea></div>
  <div class="rit-p${ok('acciones')}" data-pil="acciones"><h3>${PILARES[3][1]}</h3><p class="muted small">${PILARES[3][2]}</p>${acciones}</div>
  <div class="rit-p${ok('identidad')}" data-pil="identidad"><h3>${PILARES[4][1]}</h3><p class="muted small">${PILARES[4][2]}</p>
    <textarea class="rit-auto" id="rit-id" rows="2">${esc(r.identidad || ident)}</textarea>
    <label class="rit-chk"><input type="checkbox" id="rit-dicha"${r.dicha ? ' checked' : ''}> La dije en voz alta</label></div>
  <div class="row between rit-pie"><span class="muted small" id="rit-est"></span><button type="button" class="btn" id="rit-ok"${ritCompleto(r) ? '' : ' disabled'}>Ritual hecho ✓</button></div>
  <p class="small rit-min">Día difícil: con una gratitud, tu acción de ${dom ? 'hoy' : 'Construir'} y la frase dicha, <button type="button" class="linkbtn small" id="rit-min"${ritMinimo(r) ? '' : ' disabled'}>hice la versión mínima (cuenta igual)</button></p>
</section>`;
  }
  function montarRitual(hoyI, getR, setR, ident) {
    const box = $('#ritual'); if (!box) return;
    let t;
    const guardar = (ya) => {
      clearTimeout(t);
      const go = async () => { try { await DB.guardarRitual(hoyI, getR()); if ($('#rit-est')) $('#rit-est').textContent = 'Guardado'; } catch (e) { toast('No se guardó el ritual. Probá de nuevo.', true); } };
      if (ya) return go(); if ($('#rit-est')) $('#rit-est').textContent = 'Guardando…'; t = setTimeout(go, 700);
    };
    const repintar = () => {
      const r = getR();
      $$('.rit-p', box).forEach((p) => p.classList.toggle('on', !!ritPilar(r, p.dataset.pil)));
      if ($('#rit-ok')) $('#rit-ok').disabled = !ritCompleto(r);
      if ($('#rit-min')) $('#rit-min').disabled = !ritMinimo(r);
    };
    const cambio = (fn) => { const r = getR(); fn(r); setR(r); repintar(); guardar(); };
    const on = (sel, ev, fn) => $$(sel, box).forEach((el) => el.addEventListener(ev, () => fn(el)));
    // En el celu: cada campo crece con lo que escribís, para leerlo entero.
    const alto = (el) => { el.style.height = 'auto'; el.style.height = el.scrollHeight + 2 + 'px'; };
    $$('.rit-auto', box).forEach((el) => { alto(el); el.addEventListener('input', () => alto(el)); });
    requestAnimationFrame(() => $$('.rit-auto', box).forEach(alto));
    on('#rit-quien', 'input', (el) => cambio((r) => { r.quien = el.value; }));
    on('[data-rg]', 'input', (el) => cambio((r) => { r.gracias[+el.dataset.rg] = el.value; }));
    on('#rit-vis', 'input', (el) => cambio((r) => { r.vision = el.value; }));
    on('[data-rat]', 'input', (el) => cambio((r) => { r.acciones[+el.dataset.rat].t = el.value; }));
    on('[data-racc]', 'change', (el) => cambio((r) => { r.acciones[+el.dataset.racc].h = el.checked; el.closest('.rit-acc').classList.toggle('on', el.checked); }));
    on('#rit-id', 'input', (el) => cambio((r) => { r.identidad = el.value; }));
    on('#rit-logro', 'input', (el) => cambio((r) => { r.logro = el.value; }));
    on('#rit-dicha', 'change', (el) => cambio((r) => { r.dicha = el.checked; if (!r.identidad.trim()) r.identidad = $('#rit-id').value || ident; }));
    if ($('#rit-ok')) $('#rit-ok').onclick = async () => { const r = getR(); if (!ritCompleto(r)) return; r.hecho = true; r.hecho_en = new Date().toISOString(); setR(r); await guardar(true); toast('Ritual hecho ✓ Un día más.'); ruta(); };
    if ($('#rit-min')) $('#rit-min').onclick = async () => { const r = getR(); if (!ritMinimo(r)) return; r.hecho = true; r.minima = true; r.hecho_en = new Date().toISOString(); setR(r); await guardar(true); toast('Versión mínima ✓ Cuenta igual. Nunca dos días seguidos sin ritual.'); ruta(); };
    if ($('#rit-abrir')) $('#rit-abrir').onclick = async () => { const r = getR(); r.hecho = false; r.minima = false; setR(r); await guardar(true); ruta(); };
    on('[data-racc2]', 'click', (el) => cambio((r) => { const a = r.acciones[+el.dataset.racc2]; a.h = !a.h; el.classList.toggle('on', a.h); el.setAttribute('aria-pressed', a.h); }));
  }
  // ---------- Ciclo de alumnas (Flor, 09/12): el SOP de cierre, solo. En qué etapa está cada una y qué te toca. ----------
  // Semana 16 → mail de wins y testimonio · 30 días antes → conversación de renovación · terminó → renovó o baja.
  function finDe(a) { if (!a.fecha_inicio) return null; const d = new Date(String(a.fecha_inicio).slice(0, 10) + 'T12:00:00'); d.setMonth(d.getMonth() + (Number(a.programa_meses) || 5)); return d; }
  function cicloHTML(al) {
    const hoy = new Date(); hoy.setHours(12, 0, 0, 0);
    const act = (al || []).filter((a) => a.rol !== 'admin' && a.activa !== false);
    const nom = (a) => esc(apodoDe(a) || a.nombre || a.email);
    const dias = (d) => Math.round((d - hoy) / 864e5);
    const fila = (a, txt, btns) => `<li data-cid="${a.id}" data-mail="${esc(a.email || '')}"><div class="fbitem" style="gap:4px"><span><a href="#alumnas/${a.id}"><b>${nom(a)}</b></a> <span class="muted small">· ${txt}</span></span><span class="row" style="gap:6px;flex-wrap:wrap">${btns}</span></div></li>`;
    const B = (acc, l, gh = true) => `<button type="button" class="btn ${gh ? 'ghost ' : ''}sm" data-ciclo="${acc}">${l}</button>`;
    const termino = [], renov = [], wins = [], sinFecha = [];
    act.forEach((a) => {
      if (Number(a.programa_meses) === 0) return; // continuidad sin fecha de fin (suscripción)
      const f = finDe(a); if (!f) return sinFecha.push(a);
      const d = dias(f), sem = Math.floor((hoy - new Date(String(a.fecha_inicio).slice(0, 10) + 'T12:00:00')) / (7 * 864e5)) + 1;
      const ren = a.renovacion === 'renueva' ? ' · <span class="pill ok">renueva</span>' : a.renovacion === 'no_renueva' ? ' · <span class="pill warn">no renueva</span>' : '';
      if (d < 0) termino.push([a, fila(a, `terminó el ${fecha(diaISO(f), { day: 'numeric', month: 'short' })}${ren}`, B('renovo', 'Renovó: arranca otro ciclo') + B('baja', 'No sigue: dar de baja', false))]);
      else if (d <= 30) renov.push([a, fila(a, `termina el ${fecha(diaISO(f), { day: 'numeric', month: 'short' })} (en ${d} días)${ren}`, a.renovacion === 'sin_confirmar' ? B('renueva', 'Renueva') + B('no_renueva', 'No renueva') : B('sin_confirmar', 'Cambiar respuesta'))]);
      if (sem >= 16 && d >= 0 && a.testimonio !== 'recibido' && a.testimonio !== 'no_aplica') wins.push([a, fila(a, `semana ${sem}${a.testimonio === 'pedido' ? ' · testimonio pedido' : ''}`, a.testimonio === 'pedido' ? B('t_recibido', 'Testimonio recibido') : B('t_pedido', 'Ya le mandé wins y pedí testimonio') + B('t_no', 'No aplica'))]);
    });
    const sec = (t, sub, L) => L.length ? `<p class="hab-sec">${t} <span class="muted small">· ${sub}</span></p><ul class="tasks">${L.sort((x, y) => (finDe(x[0]) - finDe(y[0]))).map((x) => x[1]).join('')}</ul>` : '';
    const total = termino.length + renov.length + wins.length + sinFecha.length;
    if (!total) return '';
    return `<section class="card" id="ciclo"><div class="row between"><h2>Ciclo de tus alumnas</h2><span class="pill warn">${total}</span></div>
  <p class="muted small">Lo que te toca con cada una para cerrar bien su proceso. Se actualiza solo con su fecha de inicio.</p>
  ${sec('🔴 Ya terminaron', 'decidí: renovó o se da de baja (cierra la app y la comunidad)', termino)}
  ${sec('🟠 Terminan en menos de 30 días', 'abrí la conversación de renovación', renov)}
  ${sec('🏆 Semana 16 o más', 'mandale el mail de wins y pedile su testimonio', wins)}
  ${sinFecha.length ? `<p class="hab-sec">⚪ Sin fecha de inicio <span class="muted small">· cargala en su ficha para que el ciclo funcione</span></p><p class="small">${sinFecha.map((a) => `<a href="#alumnas/${a.id}">${nom(a)}</a>`).join(' · ')}</p>` : ''}
</section>`;
  }
  function montarCiclo() {
    const c = $('#ciclo'); if (!c) return;
    c.onclick = async (e) => {
      const bt = e.target.closest('[data-ciclo]'); if (!bt) return;
      const li = bt.closest('li'), id = li.dataset.cid, acc = bt.dataset.ciclo;
      const a = ((await DB.alumnas()) || []).find((x) => String(x.id) === String(id)); if (!a) return;
      bt.disabled = true;
      try {
        if (acc === 'baja') {
          if (!confirm(`¿Dar de baja a ${apodoDe(a) || a.nombre}? Deja de entrar a la app y pierde la comunidad. Se puede reactivar.`)) { bt.disabled = false; return; }
          await intentar(() => DB.darDeBaja(a.email, false), 'Dada de baja: app y comunidad cerradas');
        } else if (acc === 'renovo') {
          const f = finDe(a);
          await intentar(() => DB.actualizarPerfil(id, { fecha_inicio: diaISO(f), renovacion: 'sin_confirmar', testimonio: 'pendiente' }), `Listo: su nuevo ciclo empezó el ${fecha(diaISO(f), { day: 'numeric', month: 'short' })}`);
        } else if (/^t_/.test(acc)) {
          await intentar(() => DB.actualizarPerfil(id, { testimonio: { t_pedido: 'pedido', t_recibido: 'recibido', t_no: 'no_aplica' }[acc] }), 'Guardado');
        } else {
          await intentar(() => DB.actualizarPerfil(id, { renovacion: acc }), acc === 'no_renueva' ? 'Anotado. El día que termine te aparece para darla de baja.' : 'Guardado');
        }
        ruta();
      } catch (er) { bt.disabled = false; }
    };
  }
  V.inicio = {
    async html() {
      const F = Object.assign({ foco: {} }, st.programa.flor || {});
      st._flor = F;
      const hoy = new Date(), hoyI = diaISO(hoy), lun = DB.lunes();
      const desde = new Date(lun + 'T12:00:00'); desde.setDate(desde.getDate() - 56);
      const [rows, b, hd, rd, lv] = await Promise.all([DB.habitos(diaISO(desde)).catch(() => null), cargarBandeja().catch(() => null), DB.hoyFlor ? DB.hoyFlor(hoyI).catch(() => []) : [], DB.ritualDias ? DB.ritualDias().catch(() => []) : [], DB.llamadasVenta ? DB.llamadasVenta(hoyI).catch(() => null) : null]);
      const ventasHoy = (lv || []).filter((x) => x.fecha === hoyI);
      st._hoyD = hd || [];
      const semaf = await semaforoHTML(st._hoyD).catch(() => '');
      const H = {}; (rows || []).forEach((r) => { H[r.fecha] = r; });
      st._hab = H; st._habOk = !!rows;
      const r = H[hoyI] || { hechos: {}, minima: false }, sem = H[lun] || { hechos: {} };
      st._rit = ritNorm(r.ritual);
      const ritN = ritDia(rd, hoyI, st._rit);
      const n = HAB.dia.filter(([k]) => r.hechos[k]).length;
      const dias = [...Array(7)].map((_, i) => { const d = new Date(lun + 'T12:00:00'); d.setDate(d.getDate() + i); return d; });
      const cuenta = (iso) => { const x = H[iso]; return x ? HAB.dia.filter(([k]) => x.hechos[k]).length : 0; };
      const ayer = new Date(hoy); ayer.setDate(ayer.getDate() - 1); const ayI = diaISO(ayer);
      const yaEmpezo = Object.keys(H).some((f) => f < ayI);
      const fallóAyer = !esDomingo(hoy) && !esDomingo(ayer) && st._habOk && yaEmpezo && cuenta(ayI) === 0 && !(H[ayI] && H[ayI].minima) && n === 0 && !r.minima;
      const item = (k, l, on) => `<button type="button" class="hab${on ? ' on' : ''}" data-hab="${k}" aria-pressed="${!!on}"><span class="hab-box" aria-hidden="true">✓</span><span class="hab-t">${esc(l)}</span></button>`;
      let bloque = '';
      HAB.dia.forEach(([k, l, g], i) => { if (i === 0 || HAB.dia[i - 1][2] !== g) bloque += `<p class="hab-sec">${g}</p>`; bloque += item(k, l, r.hechos[k]); });
      const fo = F.foco || {};
      const diasFoco = fo.desde ? Math.max(0, 30 - Math.floor((Date.now() - new Date(fo.desde + 'T12:00:00')) / 864e5)) : null;
      const pendW = b ? b.sinResp.length : 0, pendT = b ? b.pend.length : 0;
      const sinW = b ? b.activas.filter((a) => !b.W.some((w) => w.semana === lun && String(w.email || '').toLowerCase() === a.email && wHecho(w))) : [];
      const esLunes = hoy.getDay() === 1;
      const G = clasesPorGrabar(b, F), g0 = G[0];
      return `<div class="head"><div><span class="eyebrow">${saludo()}, ${esc((st.perfil.nombre || 'Flor').split(' ')[0])}</span><h1>Inicio</h1></div></div>
<p class="identidad" id="ident" title="Tocá para editar">${esc(F.identidad || IDENTIDAD)}</p>
<form id="ident-f" style="display:none" class="grid" ><textarea id="ident-t" rows="2">${esc(F.identidad || IDENTIDAD)}</textarea><div class="row"><button class="btn sm" type="submit">Guardar</button><button class="linkbtn small" type="button" id="ident-x">Cancelar</button></div></form>
${ritualHTML(st._rit, ritN, F.identidad || IDENTIDAD, (F.foco || {}).texto || '')}
${registroHTML(rd, hoyI, st._rit, H)}
${semaf}
${b ? cicloHTML(b.al) : ''}
<section class="card midia">
  <div class="row between"><h2>Mi día</h2><span class="muted small" id="hab-n">${fecha(hoyI, { weekday: 'long', day: 'numeric' })} · ${esDomingo(hoy) ? 'descanso' : `${n} de ${HAB.dia.length}`}</span></div>
  ${esDomingo(hoy) ? '<p class="descanso">Hoy es domingo, tu día de descanso 🌿<br><span class="muted small">No hay hábitos para tildar ni nada que grabar. Si querés, hacé las compras y dejá lista la semana.</span></p>' : ''}
  ${fallóAyer ? '<p class="note small">Ayer no se dio, y está bien. Hoy no se falla dos veces: con la versión mínima alcanza.</p>' : ''}
  ${!st._habOk ? '<p class="note small">Todavía no se puede guardar: falta activar la tabla de hábitos.</p>' : ''}
  ${esDomingo(hoy) ? '' : `<div class="hab-list">${bloque}</div>
  <p class="hab-sec">Si se da (no cuenta para el día)</p>
  <div class="hab-list">${HAB.extra.map(([k, l]) => item(k, l, r.hechos[k])).join('')}</div>`}
  <details class="minima-d"${r.minima ? ' open' : ''}${esDomingo(hoy) ? ' hidden' : ''}><summary class="small">Día difícil · ver la versión mínima</summary>
    <ul class="small">${HAB.minima.map(([h, m]) => `<li><b>${esc(h)}:</b> ${esc(m)}</li>`).join('')}</ul>
    <button type="button" class="linkbtn small minima${r.minima ? ' on' : ''}" id="minima" aria-pressed="${!!r.minima}">${r.minima ? '✓ Hice la versión mínima (cuenta igual)' : 'Hice la versión mínima'}</button>
  </details>
  <p class="hab-sec">Esta semana</p>
  <div class="hab-list">${HAB.semana.map(([k, l]) => item(k, l, sem.hechos[k])).join('')}</div>
  <div class="hab-sem" id="hab-sem">${dias.map((d) => { const iso = diaISO(d), c = cuenta(iso), m = H[iso] && H[iso].minima; if (esDomingo(d) && !c) return `<div><span>${d.toLocaleDateString('es', { weekday: 'narrow' })}</span><b class="desc${iso === hoyI ? ' hoy' : ''}" data-dsem="${iso}" title="Descanso">🌿</b></div>`; return `<div><span>${d.toLocaleDateString('es', { weekday: 'narrow' })}</span><b class="${c === HAB.dia.length || m ? 'full' : c ? 'part' : ''}${iso === hoyI ? ' hoy' : ''}" data-dsem="${iso}">${m && c < HAB.dia.length ? '½' : c || ''}</b></div>`; }).join('')}</div>
  <p class="muted small hab-pie">Cada tilde es un voto por quien querés ser. Se guarda en tu Notion (“Mis hábitos”).</p>
</section>
${primeroHTML(F)}
<section class="card${esDomingo(hoy) ? '' : ' feature'} unica">
  ${esDomingo(hoy) ? '<span class="eyebrow">Domingo · descanso</span><p class="small muted">Hoy no hay nada para grabar. Si te sirve, mirá tu foco para arrancar el lunes.</p>' : `<span class="eyebrow">Hoy, una sola cosa · grabar</span>
  ${g0 ? `<h2>${esc(g0.t.texto)}</h2>
  <p class="small">${g0.ya ? `${g0.quienes.filter((x) => x.n >= g0.mod).length} ${g0.quienes.filter((x) => x.n >= g0.mod).length === 1 ? 'alumna ya está' : 'alumnas ya están'} en el Módulo ${g0.mod}.` : g0.quienes.length ? `Es del Módulo ${g0.mod}: la necesitan las que están terminando el módulo anterior.` : `Es del Módulo ${g0.mod}. Te ${G.length === 1 ? 'queda esta sola' : 'quedan ' + G.length} para terminar el programa.`}</p>
  <div class="row" style="gap:8px;flex-wrap:wrap">${linkGrabar(F, g0.t.id) ? `<a class="btn" href="${esc(linkGrabar(F, g0.t.id))}" target="_blank" rel="noopener">🎬 Abrir todo para grabar</a>` : `<button type="button" class="btn" data-glink="${esc(g0.t.id)}">+ Pegar el link del material</button>`}<button type="button" class="btn ghost sm" data-grab="${esc(g0.t.id)}">Ya la grabé</button></div>
  ${G.length > 1 ? `<p class="muted small" style="margin-top:10px">Después: ${esc(G[1].t.texto)} · <a href="#progreso">quedan ${G.length - 1} más</a>. No las mires hoy: de a una.</p>` : ''}`
  : '<h2>No te queda ninguna clase por grabar 🎉</h2><p class="muted small">El programa está completo. Hoy grabá contenido.</p>'}
  <p class="small" style="margin-top:10px"><a href="#contenido">📲 Contenido de hoy →</a> · <a href="#atwork">🎬 Todo el programa →</a></p>`}
  <details class="foco"><summary class="small">${fo.texto ? `Tu foco de 30 días: <b>${esc(fo.texto)}</b>${diasFoco != null ? ` · ${diasFoco ? 'quedan ' + diasFoco + ' días' : 'revisalo el lunes'}` : ''}` : 'Definí tu foco de 30 días'}</summary>
    ${fo.resuelto ? `<p class="small"><b>Resuelto cuando:</b> ${esc(fo.resuelto)}</p>` : ''}${fo.paso ? `<p class="small"><b>Smart Scale:</b> ${esc(fo.paso)}</p>` : ''}
    <form class="grid" id="foco-f">
      <div class="field"><label>Mi única cosa (30 días)</label><input type="text" id="fo-t" value="${esc(fo.texto || '')}" placeholder="Terminar de grabar el programa"></div>
      <div class="field"><label>Resuelto cuando (un número)</label><input type="text" id="fo-r" value="${esc(fo.resuelto || '')}" placeholder="Las ${G.length || 'X'} clases en grabación, grabadas y subidas"></div>
      <div class="field"><label>Dónde estoy en Smart Scale</label><input type="text" id="fo-p" value="${esc(fo.paso || '')}" placeholder="Implementación · paso 3"></div>
      <div class="row"><button class="btn sm" type="submit">Guardar</button></div>
    </form></details>
</section>
${pruebaHTML()}
<section class="card"><div class="row between"><h3>${esDomingo(hoy) ? 'El lunes te esperan' : 'Hoy te necesitan'}</h3><a class="small" href="#alumnas">Alumnas</a></div>
  ${esDomingo(hoy) ? '<p class="muted small">Hoy no se trabaja: esto queda para el lunes.</p>' : tuDia(st._hoyD, hoyI, 'clases') || '<p class="muted small">Hoy no tenés clases cargadas.</p>'}
  <ul class="neg">
    ${ventasHoy.map((x) => `<li><a href="#ventas">📞 <b>${x.inicio ? hora(x.inicio) : 'Hoy'}</b> · llamada de venta con ${esc(x.nombre)} · todo listo</a></li>`).join('')}
    ${pendW ? `<li><a href="#bandeja/weeklies"><b>${pendW}</b> ${pendW === 1 ? 'weekly espera' : 'weeklies esperan'} tu respuesta</a></li>` : ''}
    ${pendT ? `<li><a href="#bandeja/pedidos"><b>${pendT}</b> ${pendT === 1 ? 'tarea espera' : 'tareas esperan'} tu feedback</a></li>` : ''}
    ${!pendW && !pendT ? '<li>La bandeja está al día ✓</li>' : ''}
    ${esLunes && sinW.length ? `<li><b>${sinW.length}</b> sin weekly: ${sinW.map((a) => esc(String(a.nombre).split(' ')[0])).join(', ')}</li>` : ''}
  </ul>
  ${esLunes ? '<p class="note small"><b>Hoy 15:30, Lunes CEO:</b> mirá <a href="#progreso">Mis números</a>, tus hábitos de la semana pasada y tu foco. Ajustá una sola cosa.</p>' : ''}
</section>
<p class="muted small" style="text-align:center;margin-top:18px"><a href="?demo" target="_blank" rel="noopener">Ver la app como alumna</a> · con datos de ejemplo</p>`;
    },
    async mount() {
      montarCiclo();
      const hoyI = diaISO(new Date()), lun = DB.lunes();
      const fila = (f) => (st._hab[f] = st._hab[f] || { fecha: f, hechos: {}, minima: false });
      const guardar = async (f) => { const x = fila(f); try { await DB.marcarHabito(f, x.hechos, x.minima); } catch (e) { toast('No se guardó. Probá de nuevo.', true); } };
      const pintarHoy = () => {
        const x = fila(hoyI), n = HAB.dia.filter(([k]) => x.hechos[k]).length;
        if (!esDomingo()) $('#hab-n').textContent = fecha(hoyI, { weekday: 'long', day: 'numeric' }) + ' · ' + n + ' de ' + HAB.dia.length;
        const dot = $(`[data-dsem="${hoyI}"]`);
        if (dot && !esDomingo()) { dot.className = (n === HAB.dia.length || x.minima ? 'full' : n ? 'part' : '') + ' hoy'; dot.textContent = x.minima && n < HAB.dia.length ? '½' : n || ''; }
      };
      $$('[data-hab]').forEach((bt) => (bt.onclick = () => {
        const k = bt.dataset.hab, f = k.startsWith('w:') ? lun : hoyI, x = fila(f);
        x.hechos = { ...x.hechos, [k]: !x.hechos[k] };
        bt.classList.toggle('on', !!x.hechos[k]); bt.setAttribute('aria-pressed', !!x.hechos[k]);
        pintarHoy(); guardar(f);
      }));
      $('#minima').onclick = () => {
        const x = fila(hoyI); x.minima = !x.minima;
        const bt = $('#minima'); bt.classList.toggle('on', x.minima); bt.setAttribute('aria-pressed', x.minima);
        bt.textContent = x.minima ? '✓ Hice la versión mínima (cuenta igual)' : 'Hice la versión mínima';
        pintarHoy(); guardar(hoyI);
      };
      $$('[data-copiar]').forEach((bt) => (bt.onclick = async () => { const t = bt.parentElement.querySelector('pre').textContent; try { await navigator.clipboard.writeText(t); toast('Copiado'); } catch (e) { toast('No se pudo copiar', true); } }));
      $$('[data-tdok]').forEach((bt) => (bt.onclick = async () => {
        const x = (st._hoyD || []).find((y) => y.clave === bt.dataset.tdok); if (!x) return;
        x.hecho = !x.hecho; bt.classList.toggle('on', x.hecho); bt.setAttribute('aria-pressed', x.hecho); bt.textContent = x.hecho ? '✓ Hecho' : 'Marcar hecho';
        bt.closest('.td-i').classList.toggle('hecho', x.hecho);
        try { await DB.hoyHecho(x.fecha || hoyI, x.clave, x.hecho); } catch (e) { toast('No se guardó. Probá de nuevo.', true); }
      }));
      montarOk(() => st._hoyD);
      montarPrueba();
      montarRitual(hoyI, () => st._rit, (x) => { st._rit = x; }, st._flor.identidad || IDENTIDAD);
      const abrirId = (si) => { $('#ident-f').style.display = si ? '' : 'none'; $('#ident').style.display = si ? 'none' : ''; if (si) $('#ident-t').focus(); };
      $('#ident').onclick = () => abrirId(true);
      $('#ident-x').onclick = () => abrirId(false);
      $('#ident-f').onsubmit = async (e) => { e.preventDefault(); const t = $('#ident-t').value.trim(); if (!t) return; await guardarF({ identidad: t }, 'Guardado'); $('#ident').textContent = t; abrirId(false); };
      $$('[data-glink]').forEach((bt) => (bt.onclick = async () => { if (await pegarLinkGrabar(bt.dataset.glink)) ruta(); }));
      $$('[data-grab]').forEach((bt) => (bt.onclick = async () => { await guardarF({ grabadas: [...(st._flor.grabadas || []), bt.dataset.grab] }, '✓ Grabada: ' + ((P.camino.flatMap((m) => m.semanas.flatMap((x) => x.tareas)).find((t) => t.id === bt.dataset.grab) || {}).texto || '') + '. Si fue sin querer, la desmarcás en Mis números.'); ruta(); }));
      $('#foco-f').onsubmit = async (e) => {
        e.preventDefault();
        const prev = st._flor.foco || {}, texto = $('#fo-t').value.trim();
        await guardarF({ foco: { texto, resuelto: $('#fo-r').value.trim(), paso: $('#fo-p').value.trim(), desde: texto !== prev.texto ? hoyI : prev.desde || hoyI } }, 'Guardado');
        ruta();
      };
    }
  };

  // El resumen de clase como lo recibe la alumna: el formato de los mails de Flor (Open Sans, títulos marrones,
  // tareas en lista, «Tus frases para el post-it» en tabla, links que se tocan). paraMail = el div con la fuente para Gmail.
  function resumenHTML(t, paraMail) {
    const BR = '#82552E', TE = '#C68C6C', CR = '#FFF8E7';
    const linkear = (h) => h.replace(/(https:\/\/[^\s<]+[^\s<.,;:!?)])/g, (u) => `<a href="${u}" style="color:${BR};font-weight:bold" target="_blank" rel="noopener">${/docs\.google\.com\/document/.test(u) ? 'Abrir el documento' : /academy\./.test(u) ? 'Abrir la clase' : 'Abrir el link'}</a>`);
    const lin = String(t || '').replace(/\r/g, '').split('\n');
    const esTit = (l) => l.length >= 5 && l.length <= 70 && /[A-ZÁÉÍÓÚÑ]{3}/.test(l) && l === l.toUpperCase() && !/^https?:/i.test(l);
    const td = `style="border:1px solid ${TE};padding:6px 8px;vertical-align:top"`, th = `style="border:1px solid ${TE};padding:6px 8px;background:${CR};color:${BR};text-align:left"`;
    let out = '', ul = [], filas = [], enFrases = false;
    const cerrar = () => {
      if (ul.length) { out += '<ul style="margin:4px 0 10px 18px;padding:0">' + ul.map((x) => '<li>' + linkear(esc(x)) + '</li>').join('') + '</ul>'; ul = []; }
      if (filas.length) { out += `<table style="border-collapse:collapse;width:100%;margin:6px 0 12px 0"><tr><th ${th}>Lo que dijiste</th><th ${th}>Cómo va</th><th ${th}>¿Por qué?</th></tr>` + filas.map((f) => `<tr><td ${td}>${esc(f[0])}</td><td ${td}><b style="color:#1E8449">${esc(f[1])}</b></td><td ${td}>${linkear(esc(f[2]))}</td></tr>`).join('') + '</table>'; filas = []; }
    };
    lin.forEach((l0) => {
      const l = l0.trim();
      if (!l) { cerrar(); return; }
      if (esTit(l)) { cerrar(); enFrases = /POST-IT|FRASES/.test(l); out += `<h3 style="color:${BR};font-size:16px;margin:18px 0 6px 0">${esc(l.charAt(0) + l.slice(1).toLowerCase())}</h3>`; return; }
      const m = enFrases && l.match(/^\d+[.)]\s*(.+?)\s*→\s*(.+?)(?:\s+·\s+(.+))?$/);
      if (m) { if (ul.length) cerrar(); filas.push([m[1], m[2], m[3] || '']); return; }
      if (/^[-•]\s+/.test(l)) { if (filas.length) cerrar(); ul.push(l.replace(/^[-•]\s+/, '')); return; }
      cerrar(); out += '<p style="margin:0 0 8px 0">' + linkear(esc(l)) + '</p>';
    });
    cerrar();
    return paraMail ? `<div style="font-family:'Open Sans',Arial,sans-serif;font-size:14px;color:#222;max-width:680px">${out}</div>` : `<div class="rv-mail">${out}</div>`;
  }

  // ---------- Ventas (Flor, 30/11: "la llamada de venta del día y todas las cosas listas que voy a necesitar") ----------
  // Lee la tabla llamadas_venta (migración 25). Cada llamada trae sus links de Drive; acá Flor anota cómo le fue.
  const ESTADOS_VENTA = ['agendada', 'pagó', 'lo piensa', 'no por ahora', 'no se presentó'];
  V.ventas = {
    async html() {
      const hoyI = diaISO(new Date());
      const [prox, pas] = await Promise.all([DB.llamadasVenta ? DB.llamadasVenta(hoyI) : null, DB.llamadasVentaPasadas ? DB.llamadasVentaPasadas(hoyI) : []]);
      const head = '<div class="head"><div><span class="eyebrow">Panel de Flor</span><h1>Ventas</h1></div></div>';
      if (prox === null) return head + '<section class="card"><p class="note small">Falta activar la tabla de llamadas de venta (migración 25 en Supabase).</p></section>';
      st._ventas = (prox || []).concat(pas || []);
      const lk = (u, t, cl = 'btn ghost sm') => (url(u) ? `<a class="${cl}" href="${esc(u)}" target="_blank" rel="noopener">${t}</a>` : '');
      const lista = (t) => String(t || '').split('\n').map((l) => l.replace(/^\s*[-•·]\s*/, '').trim()).filter(Boolean);
      const ul = (t) => (lista(t).length ? '<ul class="small">' + lista(t).map((l) => '<li>' + esc(l) + '</li>').join('') + '</ul>' : '');
      const cuando = (x) => (x.fecha === hoyI ? 'Hoy' : fecha(x.fecha, { weekday: 'long', day: 'numeric', month: 'numeric' })) + (x.inicio ? ' · ' + hora(x.inicio) : '');
      const form = (x) => `<form class="grid vt-f" data-vt="${x.id}" style="margin-top:12px">
        <div class="grid g-2e"><div class="field"><label>Cómo quedó</label><select class="vt-e">${ESTADOS_VENTA.map((e) => `<option${e === x.estado ? ' selected' : ''}>${e}</option>`).join('')}</select></div>
        <div class="field"><label>Le escribo el</label><input type="date" class="vt-s" value="${esc(x.seguimiento || '')}"></div></div>
        <div class="field"><label>Lo que pasó (sus palabras, su objeción, qué quedó)</label><textarea class="vt-n" rows="3">${esc(x.notas || '')}</textarea></div>
        <div class="row"><button class="btn sm" type="submit">Guardar</button></div></form>`;
      // Sin «feature» (fondo marrón): ahí los subtítulos y el «Ojo, Flor» no se leían (Flor, 30/11).
      const tarjeta = (x, grande) => `<section class="card"${grande ? ' style="border-left:4px solid #82552E"' : ''}>
        <span class="eyebrow">${esc(cuando(x))}${x.estado && x.estado !== 'agendada' ? ' · ' + esc(x.estado) : ''}</span>
        <h2>${esc(x.nombre)}${x.pais ? ` <span class="muted small">· ${esc(x.pais)}</span>` : ''}</h2>
        ${x.origen ? `<p class="small muted">${esc(x.origen)}</p>` : ''}
        <div class="row" style="gap:8px;flex-wrap:wrap;margin:10px 0">${lk(x.meet, '📞 Entrar a la llamada', 'btn sm')}${lk(x.hoja, '📋 Hoja de llamada')}${lk(x.propuesta_pdf, '📄 Propuesta (PDF)')}${lk(x.propuesta_doc, '✏️ Propuesta (Word)')}${lk(x.carpeta, '📁 Carpeta')}${url(x.link_pago) ? `<button type="button" class="btn ghost sm" data-vpago="${esc(x.link_pago)}">💳 Copiar link de pago</button>` : ''}</div>
        ${grande ? `${lista(x.sabes).length ? '<p class="hab-sec">Lo que ya sabés (por DM)</p>' + ul(x.sabes) : ''}
        ${lista(x.falta).length ? '<p class="hab-sec">Lo que falta averiguar</p>' + ul(x.falta) : ''}
        ${lista(x.ojo).length ? '<div class="note small"><b>Ojo, Flor</b>' + ul(x.ojo) + '</div>' : ''}` : ''}
        ${form(x)}</section>`;
      const hoy = (prox || []).filter((x) => x.fecha === hoyI), luego = (prox || []).filter((x) => x.fecha !== hoyI);
      const seg = (pas || []).filter((x) => x.estado === 'lo piensa' && x.seguimiento && x.seguimiento <= hoyI);
      return head + `
${seg.length ? `<section class="card"><h3>Hoy le escribís</h3><ul class="neg">${seg.map((x) => `<li><b>${esc(x.nombre)}</b> · quedó pensándolo el ${fecha(x.fecha)}${x.notas ? ' · ' + esc(lista(x.notas)[0] || '') : ''}</li>`).join('')}</ul></section>` : ''}
${hoy.length ? hoy.map((x) => tarjeta(x, true)).join('') : '<section class="card"><p class="muted small">Hoy no tenés llamadas de venta.</p></section>'}
<details class="card"><summary><b>Cómo llevar la llamada</b> <span class="muted small">· las 3 partes</span></summary>
  <ol class="small"><li><b>Ella habla (~20 min):</b> qué le pasa, para cuándo, qué pierde si sigue igual, qué probó, quién paga. Escuchala en inglés.</li>
  <li><b>Resumís (2 min):</b> con sus palabras, en ese orden, y cerrás con lo que quiere. "¿Es así?" y silencio hasta el sí.</li>
  <li><b>Proponés (5 min):</b> qué va a lograr → la semana acompañada → "Son 5 meses, arrancamos el 4 de enero. Si reservás hasta el 18/12, USD 250 por mes. Después, 350." Silencio.</li></ol>
  <p class="small muted">Si dice "suena bien": precio y próximo paso, no expliques más. Nunca termines sin una fecha.</p></details>
${luego.length ? '<p class="hab-sec">Próximas</p>' + luego.map((x) => tarjeta(x, true)).join('') : ''}
${(pas || []).length ? `<p class="hab-sec">Anteriores</p><section class="card"><ul class="td-l">${pas.map((x) => `<li class="td-i"><details><summary><b>${esc(x.nombre)}</b> <span class="muted small">· ${fecha(x.fecha)} · ${esc(x.estado || '')}${x.seguimiento ? ' · le escribís el ' + fecha(x.seguimiento) : ''}</span></summary>${tarjeta(x, false)}</details></li>`).join('')}</ul></section>` : ''}`;
    },
    mount() {
      $$('[data-vpago]').forEach((b) => (b.onclick = async () => { try { await navigator.clipboard.writeText(b.dataset.vpago); toast('Link de pago copiado'); } catch (e) { toast('No se pudo copiar', true); } }));
      $$('.vt-f').forEach((f) => (f.onsubmit = async (e) => {
        e.preventDefault();
        const c = { estado: $('.vt-e', f).value, seguimiento: $('.vt-s', f).value || null, notas: $('.vt-n', f).value.trim() };
        await intentar(() => DB.guardarLlamadaVenta(+f.dataset.vt, c), 'Guardado');
        ruta();
      }));
    }
  };

  // ---------- Bandeja ----------
  V.bandeja = {
    async html(tab = 'pedidos') {
      const b = await cargarBandeja();
      st._bandeja = b;
      // Resúmenes de clase (Flor, 25/11): la tarea de clases los deja como borrador; Flor los lee, los edita y los manda desde acá.
      const RV = (esFlor() || DB.demo) && DB.resumenesRevisar ? await DB.resumenesRevisar().catch(() => []) : [];
      const rvB = RV.filter((r) => r.estado === 'borrador');
      const T = [['pedidos', 'Pedidos de feedback', feedbacksPend(b.pend)], ['resumenes', 'Resúmenes de clase', rvB.length], ['weeklies', 'Weeklies sin responder', b.sinResp.length], ['respondidos', 'Weeklies respondidos', b.resp.length], ['tareas', 'Tareas con feedback', b.tResp.length]];
      const resps = (x) => wq(x.perfil).map(([id, l]) => (x.respuestas[id] ? `<p class="small"><b>${l}</b><br>${esc(x.respuestas[id])}</p>` : '')).join('') +
        Object.keys(x.respuestas || {}).filter((k) => !wq(x.perfil).some(([id]) => id === k) && String(x.respuestas[k] || '').trim()).map((k) => `<p class="small"><b>${esc(k)}</b><br>${esc(x.respuestas[k])}</p>`).join('');
      const porMail = (t) => /^flor te respondi[oó] por mail\.?$/i.test(String(t || '').trim());
      const grupo = (titulo, extra, html) => `<section class="card sem-grupo"><div class="row between"><h3>${esc(titulo)}</h3>${extra || ''}</div>${html}</section>`;
      let cuerpo = '';
      // Si la alumna lo subió el día de su clase, antes de la clase: se trabaja EN la clase y el feedback va después (Flor, 13/11).
      const ch = tab === 'pedidos' && esFlor() ? await clasesHoy().catch(() => null) : null;
      const normN = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const claseHoyDe = (x) => {
        if (!ch || !ch.length || diaISO(new Date(x.creado)) !== diaISO(new Date())) return null;
        const m = String((x.perfil || {}).email || x.email || '').toLowerCase(), n = normN(apodoDe(x.perfil || { nombre: x.nombre }));
        const c = ch.find((y) => (y.invitadas || []).includes(m)) || (n.length >= 3 ? ch.find((y) => normN(y.titulo).split(/[^a-zñ]+/).includes(n)) : null);
        if (!c || !c.inicio) return null;
        const ini = new Date(c.inicio), fin = new Date(ini.getTime() + 60 * 60000);
        return new Date(x.creado) < ini && Date.now() < fin ? { c, hora: hora(c.inicio), link: hojaDe(c) || c.descripcion || '', meet: c.meet } : null;
      };
      // Nota de contexto para Flor (13/11): qué es, cuándo lo subió, antes o después de su clase, si era una tarea suya
      // y si después ya le respondió otra cosa. Solo la ve Flor.
      const RES = tab === 'pedidos' && (esFlor() || DB.demo) && DB.todosResumenes ? await DB.todosResumenes().catch(() => []) : [];
      const fCorta = (d) => fecha(d, { weekday: 'short', day: 'numeric', month: 'short' });
      const contexto = (x) => {
        const aid = x.alumna_id || (x.perfil || {}).id, mail = String((x.perfil || {}).email || x.email || '').toLowerCase();
        const dia = diaISO(new Date(x.creado)), dias = Math.floor((Date.now() - new Date(x.creado)) / 864e5);
        const cl = RES.filter((r) => r.alumna_id === aid).map((r) => r.fecha).sort();
        const antes = cl.filter((f) => f < dia).pop(), mismo = cl.includes(dia), despues = cl.filter((f) => f > dia);
        const rAntes = RES.find((r) => r.alumna_id === aid && r.fecha === antes);
        const tarea = rAntes ? (() => { const m = /(?:TU TAREA|Tu tarea|TAREA)[^\n]*\n([\s\S]*?)(?:\n\s*\n[A-ZÁÉÍÓÚ]{3}|$)/.exec(rAntes.texto || ''); return m ? m[1].replace(/\s+/g, ' ').trim().slice(0, 220) : ''; })() : '';
        const resp = b.tResp.filter((y) => String((y.perfil || {}).email || y.email || '').toLowerCase() === mail && (y.respondido_en || '') > x.creado).length
          + b.W.filter((w) => String(w.email || '').toLowerCase() === mail && w.respuesta_flor && (w.respondido_en || '') > x.creado).length;
        const via = /^mail:/.test(x.origen || '') ? 'por mail' : /^drive:/.test(x.origen || '') ? 'a su carpeta de Drive' : /^camino:/.test(x.origen || '') ? 'desde Mi camino, al lado de una clase' : 'desde la app';
        const hoyK = claseHoyDe(x);
        const cuando = hoyK ? `<b>antes de su clase de hoy (${esc(hoyK.hora)})</b>` : mismo ? 'el mismo día de una clase' : antes ? `después de su clase del ${fCorta(antes)}` : 'antes de su primera clase registrada';
        const viejo = dias > 21 || despues.length >= 2 || resp > 0;
        return `<div class="note small ctx"><b>Para vos · qué es:</b> ${esc(tipoNombre(x.tipo))}${x.titulo ? ' · «' + esc(x.titulo) + '»' : ''}. Lo mandó ${via} el <b>${fCorta(dia)}</b> (${dias === 0 ? 'hoy' : dias === 1 ? 'ayer' : 'hace ' + dias + ' días'}), ${cuando}.
          ${tarea ? `<br><b>En esa clase le habías dejado:</b> ${esc(tarea)}` : antes ? '<br>En el resumen de su clase anterior no figura una tarea: puede ser algo que mandó por su cuenta.' : ''}
          ${despues.length ? `<br><b>Después:</b> tuvieron ${despues.length === 1 ? 'una clase' : despues.length + ' clases'} (la última, ${fCorta(despues[despues.length - 1])})${resp ? ` y ya le respondiste ${resp} ${resp === 1 ? 'cosa' : 'cosas'}` : ''}.` : resp ? `<br><b>Después</b> ya le respondiste ${resp} ${resp === 1 ? 'cosa' : 'cosas'}.` : ''}
          ${viejo && !hoyK ? '<br><b>⚠️ Es viejo:</b> probablemente ya lo trabajaron. Si es así, borralo sin mandar nada (abajo, «Borrar pedido»).' : ''}</div>`;
      };
      // Qué hago con esto (Flor, 23/11): esto es lo nuevo, cuándo es su próxima clase, y elegís: preparar el feedback o verlo en clase.
      const [prox, fichasB] = tab === 'pedidos' && esFlor() ? await Promise.all([proximasClases(), DB.todasFichas ? DB.todasFichas() : []]) : [[], []];
      const sinDrive = (t) => String(t || '').replace(/^Desde Drive:\s*/i, '');
      const decidir = (x) => {
        const c = x.src === 'app' ? proximaDe(prox, x.perfil) : null;
        const ya = c && new Date(c.inicio) < Date.now();
        // Lo que manda por la app es nuevo sí o sí; lo que aparece en su Drive se avisa igual, marcado (Flor, 23/11).
        const via = (y) => !y.origen ? '📲 por la app' : /^drive:/.test(y.origen) ? '📁 apareció en su Drive' : /^mail:/.test(y.origen) ? '✉️ por mail' : '';
        return `<div class="note decide"><b>🆕 Lo nuevo que mandó:</b> ${(x._grupo || [x]).map((y) => '«' + esc(sinDrive(y.titulo) || tipoNombre(y.tipo)) + '»' + (via(y) ? ' <span class="muted small">(' + via(y) + ')</span>' : '')).join(', ')}.
          ${esFlor() ? `<br>📅 ${c ? `Su próxima clase: <b>${esc(cuandoClase(c))}</b>${ya ? ' · ya empezó: si no se dio, preparale el feedback.' : '.'}` : 'No tiene clases en tu calendario en los próximos 8 días.'}` : ''}
          <div class="row" style="gap:8px;margin-top:8px"><button type="button" class="btn sm prep">✍️ Preparame el feedback</button>${c && !ya ? `<button type="button" class="btn ghost sm aclase" data-f="${diaISO(new Date(c.inicio))}" data-cuando="${esc(cuandoClase(c))}">📌 Lo vemos en la clase</button>` : ''}</div></div>`;
      };
      if (tab === 'pedidos') {
        // Varias cosas de la misma alumna en los mismos días = UNA tarjeta y UN solo feedback (Flor, 21/11).
        const pendG = [];
        [...b.pend].sort((p1, p2) => String(p1.creado).localeCompare(String(p2.creado))).forEach((x) => {
          if (x.src !== 'app') return pendG.push(x);
          const g = pendG.find((y) => y.src === 'app' && y.alumna_id === x.alumna_id && Math.abs(new Date(x.creado) - new Date(y._grupo[y._grupo.length - 1].creado)) <= 3 * 864e5);
          if (g) g._grupo.push(x); else pendG.push({ ...x, _grupo: [x] });
        });
        const entregas = (x) => x._grupo && x._grupo.length > 1 ? `<div class="note small entregas"><b>Mandó ${x._grupo.length} cosas: va UN solo feedback de todo.</b> Cuando lo mandes, se cierran todas.
          <ul class="tasks" style="margin-top:6px">${x._grupo.map((y) => `<li data-gid="${y.id}"><div class="fbitem" style="gap:2px"><span><b>${esc(y.titulo || tipoNombre(y.tipo))}</b> <span class="muted small">· ${tipoNombre(y.tipo)} · ${fecha(y.creado, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span> <button type="button" class="linkbtn small quitar1" data-qid="${y.id}">Quitar</button></span>
          ${y.texto ? `<span class="small muted">${esc(String(y.texto).slice(0, 220))}</span>` : ''}${adjunto(y)}${url(y.link) ? ` <a class="small" href="${esc(y.link)}" target="_blank" rel="noopener">Abrir</a>` : ''}</div></li>`).join('')}</ul></div>` : '';
        cuerpo = pendG.length ? porSemana(pendG, (x) => lunesDe(x.creado)).map((g) => grupo(nombreSemana(g.s), `<span class="pill warn">${g.items.length}</span>`, g.items.map((x) => x.src === 'app' ? `<div class="fbitem" data-pid="${x.id}" data-grupo="${(x._grupo || [x]).map((y) => y.id).join(',')}" data-aid="${x.alumna_id}" data-tit="${esc(x.titulo || '')}" data-mail="${esc(String((x.perfil || {}).email || '').toLowerCase())}" data-or="${esc(x.origen || '')}" data-mas="${esc(((x._grupo || [x]).find((y) => y.mail_asunto) || {}).mail_asunto || '')}">
        ${x._grupo && x._grupo.length > 1 ? `<div class="row between"><b>${esc(x.nombre)} · ${x._grupo.length} cosas para un solo feedback</b><span class="muted small">${fecha(x._grupo[0].creado, { day: 'numeric', month: 'short' })}${diaISO(new Date(x._grupo[0].creado)) !== diaISO(new Date(x._grupo[x._grupo.length - 1].creado)) ? ' al ' + fecha(x._grupo[x._grupo.length - 1].creado, { day: 'numeric', month: 'short' }) : ''}</span></div>` : `<div class="row between"><b>${esc(x.nombre)} · ${esc(x.titulo || tipoNombre(x.tipo))}</b><span class="muted small">${tipoNombre(x.tipo)} · ${fecha(x.creado, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span></div>`}
        ${(() => { const mb = (x._grupo || [x]).map((y) => y.mail_borrador).filter(Boolean).sort().pop(); return mb ? `<p class="note small gm">Ya armaste el borrador en tu Gmail (${fecha(mb, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}). Cuando lo mandes, esto se marca respondido solo.</p>` : ''; })()}
        ${x._grupo && x._grupo.length > 1 ? entregas(x) : `${x.texto ? `<pre>${esc(x.texto)}</pre>` : ''}${adjunto(x)}${url(x.link) ? ` <a class="small" href="${esc(x.link)}" target="_blank" rel="noopener">Abrir el link que mandó</a>` : ''}`}
        ${decidir(x)}
        ${notaBox(x.alumna_id, (fichasB.find((f) => f.alumna_id === x.alumna_id) || {}).texto)}
        ${esFlor() || DB.demo ? contexto(x) : ''}
        <div class="resp-zona" hidden>
        <p class="aviso-audio note small" hidden></p>
        ${(x._grupo || [x]).some((y) => ['audio', 'reunion'].includes(y.tipo) || y.archivo || /drive\.google/.test(y.link || '')) ? `<div class="field"><label>¿Quién es ella en la grabación?</label><small>Si en la reunión hablan varias personas, escribe su nombre (o "la que presenta el reporte") y toca «Armar de nuevo con IA». Si lo dejas vacío, la IA la busca sola.</small><input type="text" class="quien" placeholder="${esc(String(x.nombre || '').split(' ')[0])}"></div>` : ''}
        <div class="field"><label>Tu respuesta</label><small>Lo que funcionó, tu foco para ella y qué clase ver. Las correcciones van abajo: ella las ve como ejercicio (primero las encuentra, después ve tus respuestas).</small><textarea class="r" rows="6"></textarea></div>
        <div class="field"><label>Correcciones · solo las ves tú así</label><small>Ella primero ve solo su frase, la corrige y dice por qué; recién después ve tu corrección y tu por qué. Toca «Ver cómo lo ve ella».</small><div class="corrs"></div><button type="button" class="linkbtn small addc">+ Agregar corrección</button></div>
        <div class="field colorv" hidden></div>
        <p class="notas small muted" hidden></p>
        <div class="field asigz"><label>Clase relacionada con este feedback</label><small>Si tu respuesta nombra una clase del programa, aparece elegida sola. Al asignarla, le sale primero en Mi semana y Mi camino como «Te la sugirió Flor».</small>
          <div class="row" style="gap:8px;flex-wrap:wrap"><select class="asig sm"><option value="">Ninguna</option>${P.modulos.map((m) => `<optgroup label="M${m.n} · ${esc(m.nombre)}">${m.clases.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}</optgroup>`).join('')}</select><button type="button" class="btn ghost sm asig-ok" disabled>Asignarle esta clase</button></div></div>
        <div class="row"><button class="btn send-ya" type="button">Enviar ya</button><button class="btn ghost send" type="button">Armar borrador en Gmail</button><button class="btn ghost ia" type="button">Borrador con IA</button><button class="btn ghost ver" type="button">Ver cómo lo ve ella</button><button class="btn ghost borrarp" type="button">🗑️ ${x._grupo && x._grupo.length > 1 ? `Borrar los ${x._grupo.length}` : 'Borrar'}</button></div>
        <div class="vista" hidden><span class="eyebrow">Así lo ve ella en su app</span><div class="reply"></div></div>
        </div>
      </div>` : `<div class="fbitem" data-pimp="${esc(x.email)}" data-origen="${esc(x.origen || '')}" data-mail="${esc(String(x.email || '').toLowerCase())}" data-or="${esc(x.origen || '')}">
        <div class="row between"><b>${esc(x.nombre)} · ${esc(x.titulo || tipoNombre(x.tipo))}</b><span class="muted small">${tipoNombre(x.tipo)} · ${fecha(x.creado)} · todavía sin cuenta</span></div>
        ${x.texto ? `<pre>${esc(x.texto)}</pre>` : ''}${url(x.link) ? ` <a class="small" href="${esc(x.link)}" target="_blank" rel="noopener">Abrir el link</a>` : ''}
        <div class="field"><label>Tu respuesta</label><textarea class="r" rows="5"></textarea></div>
        <div class="field"><label>Correcciones</label><div class="corrs"></div><button type="button" class="linkbtn small addc">+ Agregar corrección</button></div>
        <div class="row"><button class="btn sendi" type="button">Armar borrador en Gmail</button></div>
      </div>`).join(''))).join('') : '<section class="card"><p class="muted">No hay pedidos pendientes. 🎉</p></section>';
      }
      const filaBorrar = (x, linea) => `<div class="editrow" data-vid="${x.src === 'app' ? x.id : ''}"><span>${esc(x.nombre)} · ${esc(x.titulo || tipoNombre(x.tipo))}<br><span class="muted small">${linea}</span></span>${x.src === 'app' ? '<button type="button" class="btn ghost sm viejo-borrar">Borrar sin mandar nada</button>' : ''}</div>`;
      if (tab === 'pedidos' && b.enClase && b.enClase.length) cuerpo += `<details class="card viejos" open><summary><b>${b.enClase.length === 1 ? '1 ya lo vieron en clase' : b.enClase.length + ' ya los vieron en clase'}</b> <span class="muted small">· después de que lo subió tuvo clase y ya le mandaste el resumen: no va otro feedback. Borralo.</span></summary>
          ${b.enClase.map((x) => filaBorrar(x, `Lo mandó el ${fecha(x.creado, { day: 'numeric', month: 'long' })} · clase y resumen del ${fecha(x.clase, { day: 'numeric', month: 'long' })}`)).join('')}</details>`;
      if (tab === 'pedidos' && b.paraClase && b.paraClase.length) cuerpo += `<details class="card viejos" open><summary><b>📌 ${b.paraClase.length === 1 ? '1 para ver en clase' : b.paraClase.length + ' para ver en clase'}</b> <span class="muted small">· elegiste trabajarlo en la clase en vez de mandar feedback. Después de la clase y el resumen, sale de acá solo.</span></summary>
          ${b.paraClase.map((x) => `<div class="editrow" data-pc="${x.id}" data-vid="${x.id}"><span>${esc(x.nombre)} · ${esc(sinDrive(x.titulo) || tipoNombre(x.tipo))}<br><span class="muted small">Lo mandó el ${fecha(x.creado, { day: 'numeric', month: 'long' })} · para la clase del ${fecha(x.en_clase, { weekday: 'long', day: 'numeric', month: 'numeric' })}</span></span><span class="row" style="gap:6px"><button type="button" class="btn ghost sm pc-volver">Volver a la bandeja</button><button type="button" class="btn ghost sm viejo-borrar">Borrar</button></span></div>`).join('')}</details>`;
      if (tab === 'pedidos' && b.viejos && b.viejos.length) cuerpo += `<details class="card viejos"><summary><b>${b.viejos.length} ${b.viejos.length === 1 ? 'pedido viejo' : 'pedidos viejos'}</b> <span class="muted small">· de antes de la semana pasada: no se les manda feedback. Borralos.</span></summary>
          ${b.viejos.map((x) => filaBorrar(x, `Lo mandó el ${fecha(x.creado, { day: 'numeric', month: 'long' })}`)).join('')}</details>`;
      if (tab === 'pedidos' && b.filtrados && b.filtrados.length) cuerpo += `<details class="card viejos"><summary class="small muted">🧹 No son entregas: ${b.filtrados.length === 1 ? '1 archivo viejo o repetido' : b.filtrados.length + ' archivos viejos o repetidos'} que aparecieron en sus carpetas de Drive (por ejemplo, cuando ordenan el Drive). No hace falta hacer nada; ábrelo solo si querés chequear.</summary>
          <div class="row" style="margin:6px 0"><button type="button" class="btn ghost sm f-borrar-todo">Borrar todos (no se manda nada)</button></div>
          ${b.filtrados.map((x) => `<div class="editrow" data-filt="${x.id}" data-vid="${x.id}"><span>${esc(x.nombre)} · ${esc(sinDrive(x.titulo) || tipoNombre(x.tipo))}${url(x.link) ? ` <a class="small" href="${esc(x.link)}" target="_blank" rel="noopener">Abrir</a>` : ''}<br><span class="muted small">Subido el ${fecha(x.creado, { day: 'numeric', month: 'long' })} · ${esc(x.filtrado || 'filtrado')}</span></span><span class="row" style="gap:6px"><button type="button" class="btn ghost sm f-volver">Es nuevo: a la bandeja</button><button type="button" class="btn ghost sm viejo-borrar">Borrar</button></span></div>`).join('')}</details>`;
      if (tab === 'resumenes') {
        const quien = (r) => { const a = (b.al || []).find((x) => x.id === r.alumna_id) || {}; return apodoDe(a) || a.nombre || 'Alumna'; };
        const env = RV.filter((r) => r.estado === 'enviado');
        cuerpo = (rvB.length ? rvB.map((r) => `<section class="card rv" data-rid="${r.id}">
          <div class="row between"><h3>${esc(quien(r))} · ${esc(fecha(r.fecha, { weekday: 'long', day: 'numeric', month: 'long' }))}</h3><span class="pill warn">Para revisar</span></div>
          <p class="muted small">Asunto: ${esc(r.asunto || 'Resumen de tu clase')} · le llega por mail y vos quedás en copia oculta${r.editado ? ' · lo editaste ' + esc(fecha(r.editado, { day: 'numeric', month: 'short' })) : ''}</p>
          <div class="rv-vista">${resumenHTML(r.texto || '')}</div>
          <textarea class="rv-txt" rows="18" hidden>${esc(r.texto || '')}</textarea>
          <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:10px">
            <button type="button" class="btn sm rv-enviar">Enviar</button>
            <button type="button" class="btn ghost sm rv-editar">Editar</button>
            <button type="button" class="btn ghost sm rv-guardar" hidden>Guardar cambios</button>
            <button type="button" class="linkbtn small rv-ya">Ya se lo mandé por mail</button>
          </div></section>`).join('')
          : '<section class="card empty-state"><h3>No hay resúmenes para revisar</h3><p class="muted small">Después de cada clase, la tarea de clases arma el resumen y aparece acá. Lo leés, lo editás si hace falta y lo mandás: en ese momento le llega el mail y se actualiza su app.</p></section>')
          // Los enviados quedan a la vista (Flor, 25/11: «ya le mandé el resumen y no me aparece»), el más nuevo primero.
          + (env.length ? `<section class="card"><div class="row between"><h3>✓ Enviados (últimos 7 días)</h3><span class="pill ok">${env.length}</span></div><p class="muted small">Ya les llegó el mail y lo ven en su app. Tocá uno para releerlo.</p>${env.slice().sort((p, q) => (String(p.enviado_en) < String(q.enviado_en) ? 1 : -1)).map((r) => `<details class="fbitem"><summary><span class="pill ok">✓ enviado</span> <b>${esc(quien(r))}</b> <span class="muted small">· clase del ${esc(fecha(r.fecha, { weekday: 'short', day: 'numeric', month: 'short' }))} · enviado ${esc(fecha(r.enviado_en, { weekday: 'short', day: 'numeric', month: 'short' }))} a las ${esc(hora(r.enviado_en))}</span></summary>${resumenHTML(r.texto || '')}</details>`).join('')}</section>` : '');
      }
      if (tab === 'weeklies') {
        cuerpo = b.sinResp.length ? porSemana(b.sinResp, (x) => x.semana).map((g) => grupo(nombreSemana(g.s), `<span class="pill warn">${g.items.length} sin responder</span>`, g.items.map((x) => `<div class="fbitem" ${x.src === 'app' ? `data-wid="${x.id}" data-aid="${x.aid}"` : `data-wimp="${esc(x.email)}"`} data-sem="${esc(x.semana)}" data-mail="${esc(String(x.email || '').toLowerCase())}">
        <div class="row between"><b>${esc(x.nombre)}</b><span class="muted small">${x.enviado_en ? 'Enviado ' + fecha(x.enviado_en, { weekday: 'short', day: 'numeric', month: 'short' }) : 'En su Google Doc'}${x.src === 'imp' ? ' · todavía sin cuenta' : ''}</span></div>
        ${x.pasada ? `<div class="note small ctx"><b>⚠️ Es de la semana pasada</b> (lo mandó el ${fecha(x.enviado_en || x.semana, { weekday: 'short', day: 'numeric', month: 'short' })}). ${x.pasada.clase ? `Después ya tuvieron clase (${fecha(x.pasada.clase, { weekday: 'short', day: 'numeric', month: 'short' })}) y le mandaste el resumen.` : 'Después no tuvieron clase con resumen.'} ${x.pasada.resp ? 'Y después ya le respondiste otra cosa.' : 'Después no le respondiste nada.'}${x.pasada.clase || x.pasada.resp ? ' Si ya está cubierto, no hace falta responderlo.' : ''}</div>` : ''}
        ${x.mail_borrador ? `<p class="note small gm">Ya armaste el borrador en tu Gmail (${fecha(x.mail_borrador, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}). Cuando lo mandes, esto se marca respondido solo.</p>` : ''}
        ${resps(x) || '<p class="muted small">(Lo escribió en su doc y todavía no se copió.)</p>'}
        <div class="field"><label>Tu respuesta</label><textarea class="r" rows="6" placeholder="Su próximo paso para esta semana. Si le corriges frases, escríbelas así: frase de ella → frase corregida. Por qué. Ella las ve como ejercicio."></textarea></div>
        ${x.src === 'app' ? `<div class="plan" hidden><span class="eyebrow">Para su “Mi semana”</span>
          <div class="field"><label>Foco de la semana</label><input type="text" class="pf"></div>
          <div class="field"><label>Por qué</label><input type="text" class="pft"></div>
          <div class="field"><label>Tareas (una por línea: tarea | dónde)</label><textarea class="pt" rows="3"></textarea></div>
          <label class="row small"><input type="checkbox" class="aplicar" checked> Cargarle este foco y estas tareas al enviar</label></div>` : ''}
        <p class="notas small muted" hidden></p>
        <div class="row"><button class="btn sendw-ya" type="button">Enviar ya</button><button class="btn ghost sendw" type="button">Armar borrador en Gmail</button><button class="btn ghost iaw" type="button">Borrador con IA</button>${x.src === 'app' ? '<button class="btn ghost wlisto" type="button">🗑️ Borrar</button>' : ''}</div>
      </div>`).join(''))).join('') : '<section class="card"><p class="muted">No hay weeklies sin responder. 🎉</p></section>';
        if (b.wViejos && b.wViejos.length) cuerpo += `<details class="card viejos"><summary><b>${b.wViejos.length} ${b.wViejos.length === 1 ? 'weekly viejo' : 'weeklies viejos'} sin responder</b> <span class="muted small">· de antes de la semana pasada o con uno más nuevo de ella: no se responden y no cuentan como pendientes.</span></summary><p class="small muted">${b.wViejos.map((x) => esc(String(x.nombre).split(' ')[0]) + ' (' + fecha(x.semana, { day: 'numeric', month: 'short' }) + ')').join(', ')}</p></details>`;
      }
      if (tab === 'respondidos') {
        const gs = porSemana(b.resp, (x) => x.semana);
        if (!gs.some((g) => g.s === DB.lunes())) gs.unshift({ s: DB.lunes(), items: [] });
        cuerpo = gs.map((g) => {
          const conW = new Set(b.W.filter((w) => w.semana === g.s && wHecho(w)).map((w) => String(w.email || '').toLowerCase()));
          const faltan = g.s >= lunesDe(Date.now() - 14 * 864e5) ? b.activas.filter((a) => !conW.has(a.email)) : [];
          return grupo(nombreSemana(g.s), `<span class="pill ok">${g.items.length} respondido${g.items.length === 1 ? '' : 's'}</span>`,
            (faltan.length ? `<p class="small muted">Todavía no mandaron su weekly: ${faltan.map((a) => esc(String(a.nombre).split(' ')[0])).join(', ')}.</p>` : '') +
            (g.items.length ? g.items.map((x) => `<details class="fbitem"><summary><b>${esc(x.nombre)}</b> <span class="muted small">${porMail(x.respuesta_flor) ? 'respondido por mail (el texto no se copió)' : 'respondido ' + fecha(x.respondido_en || x.enviado_en)}</span></summary>
            <span class="eyebrow">Lo que escribió</span>${resps(x) || '<p class="muted small">(No se copió lo que escribió.)</p>'}
            ${porMail(x.respuesta_flor) ? '' : `<div class="reply"><span class="eyebrow">Tu respuesta</span>${parrafos(x.respuesta_flor)}</div>`}</details>`).join('') : '<p class="muted small">Todavía no respondiste ningún weekly de esta semana.</p>'));
        }).join('');
      }
      if (tab === 'tareas') {
        cuerpo = b.tResp.length ? porSemana(b.tResp, (x) => lunesDe(x.respondido_en || x.creado)).map((g) => grupo(nombreSemana(g.s), `<span class="pill ok">${g.items.length}</span>`, g.items.map((x) => `<details class="fbitem"><summary><b>${esc(x.nombre)} · ${esc(x.titulo || tipoNombre(x.tipo))}</b> <span class="muted small">${tipoNombre(x.tipo)} · ${fecha(x.respondido_en || x.creado)}</span></summary>
          <span class="eyebrow">Lo que mandó</span>${x.texto ? `<pre>${esc(x.texto)}</pre>` : ''}${x.src === 'app' ? adjunto(x) : ''}${url(x.link) ? ` <a class="small" href="${esc(x.link)}" target="_blank" rel="noopener">Abrir el link</a>` : ''}
          <div class="reply"><span class="eyebrow">Tu respuesta</span>${parrafos(x.respuesta)}${fixes(x.correcciones)}</div>
          ${x.src === 'app' ? `<div class="row"><button type="button" class="linkbtn small" data-resp-edit="${x.id}">Editar mi respuesta</button><button type="button" class="linkbtn small" data-resp-del="${x.id}">Borrar</button></div>
          <form class="grid" data-resp-form="${x.id}" hidden><textarea class="re-txt" rows="8">${esc(x.respuesta || '')}</textarea><p class="muted small">Las correcciones quedan como están.</p><div class="row"><button class="btn sm" type="submit">Guardar</button></div></form>` : ''}</details>`).join(''))).join('') : '<section class="card"><p class="muted">Todavía no hay tareas con feedback.</p></section>';
      }
      return `<div class="head"><div><span class="eyebrow">Panel de Flor</span><h1>Bandeja</h1></div></div>
<div class="tabs">${T.map(([id, l, n]) => `<button type="button" data-tab="${id}" aria-pressed="${tab === id}">${l}${n !== '' ? ' (' + n + ')' : ''}</button>`).join('')}</div>
${cuerpo}`;
    },
    async mount() {
      $$('.viejo-borrar').forEach((bt) => (bt.onclick = async () => { const row = bt.closest('[data-vid]'); await intentar(() => DB.borrarPedido(+row.dataset.vid), 'Borrado'); row.remove(); }));
      // Flor, 25/11: los archivos viejos o repetidos de Drive se pueden borrar todos juntos.
      $$('.f-borrar-todo').forEach((bt) => (bt.onclick = async () => {
        const filas = $$('[data-filt]', bt.closest('details'));
        if (!filas.length || !confirm(`¿Borro ${filas.length === 1 ? 'este archivo' : 'estos ' + filas.length + ' archivos'} de la bandeja? No se le manda nada a nadie y no se borra nada de su Drive.`)) return;
        bt.disabled = true;
        for (const row of filas) { try { await DB.borrarPedido(+row.dataset.vid); row.remove(); } catch (e) { /* si uno falla, sigue con los demás */ } }
        toast('Borrados'); ruta();
      }));
      $$('.pc-volver').forEach((bt) => (bt.onclick = async () => { await intentar(() => DB.editarPedido(+bt.closest('[data-pc]').dataset.pc, { en_clase: null }), 'De vuelta en la bandeja'); ruta(); }));
      $$('.f-volver').forEach((bt) => (bt.onclick = async () => { await intentar(() => DB.editarPedido(+bt.closest('[data-filt]').dataset.filt, { estado: 'pendiente', filtrado: null }), 'De vuelta en la bandeja'); ruta(); }));
      $$('[data-tab]').forEach((b) => (b.onclick = () => (location.hash = 'bandeja/' + b.dataset.tab)));
      $$('[data-rid]').forEach((it) => {
        const id = +it.dataset.rid || it.dataset.rid, txt = $('.rv-txt', it), vista = $('.rv-vista', it), env = $('.rv-enviar', it), ed = $('.rv-editar', it), gu = $('.rv-guardar', it);
        ed.onclick = () => { const abrir = txt.hidden; txt.hidden = !abrir; vista.hidden = abrir; gu.hidden = !abrir; ed.textContent = abrir ? 'Ver cómo le llega' : 'Editar'; if (!abrir) vista.innerHTML = resumenHTML(txt.value); };
        gu.onclick = async () => { await intentar(() => DB.guardarResumen(id, txt.value.trim()), 'Guardado'); vista.innerHTML = resumenHTML(txt.value); };
        // Se toca dos veces, para no mandarlo sin querer (como «Enviar ya»).
        env.onclick = async () => {
          if (!env._seguro) { env._seguro = true; env.textContent = 'Tocá de nuevo para enviarlo'; setTimeout(() => { env._seguro = false; env.textContent = 'Enviar'; }, 5000); return; }
          env._seguro = false; env.disabled = true; env.textContent = 'Enviando…';
          try { await DB.enviarResumen(id, txt.value.trim(), resumenHTML(txt.value, true)); toast('Enviado ✓ Le llegó el mail y ya lo ve en su app'); it.remove(); }
          catch (er) { toast(er.message || 'No se pudo enviar', true); env.disabled = false; env.textContent = 'Enviar'; }
        };
        $('.rv-ya', it).onclick = async () => { if (!confirm('¿Ya se lo mandaste desde Gmail? Lo marco como enviado y aparece en su app (no se manda nada).')) return; await intentar(() => DB.resumenYaEnviado(id), 'Marcado como enviado'); it.remove(); };
      });
      const filaCorr = (box, mal = '', bien = '', pq = '') => {
        box.insertAdjacentHTML('beforeend', `<div class="corr"><input type="text" class="mal" placeholder="Lo que dijo" value="${esc(mal)}"><input type="text" class="bien" placeholder="Cómo se dice" value="${esc(bien)}"><input type="text" class="pq" placeholder="Por qué (corto)" value="${esc(pq)}"><button type="button" class="linkbtn small quitar">Quitar</button></div>`);
      };
      const leerCorr = (it) => $$('.corr', it).map((c) => ({ mal: $('.mal', c).value.trim(), bien: $('.bien', c).value.trim(), por_que: $('.pq', c).value.trim() })).filter((c) => c.mal && c.bien);
      // Responder = armar el mail completo como borrador en Gmail. No se le manda nada a la alumna:
      // Flor lo revisa y lo envía desde Gmail, y la sincronización lo marca respondido acá.
      const aGmail = async (it, q, btn) => {
        // Enviar ya (Flor, 22/11): sale directo a la alumna, con Flor en copia oculta. Se toca dos veces para no mandarlo sin querer.
        if (q.enviar) {
          if (!btn._seguro) { btn._seguro = true; btn.textContent = 'Tocá de nuevo para enviarlo'; setTimeout(() => { btn._seguro = false; btn.textContent = 'Enviar ya'; }, 5000); return false; }
          btn._seguro = false;
        } else if ($('.gm', it) && !confirm('Ya hay un borrador para esto en tu Gmail. ¿Lo reemplazo con lo que escribiste acá? (Si lo editaste en Gmail, esos cambios se pierden.)')) return false;
        const t0 = q.enviar ? 'Enviar ya' : btn.textContent; btn.disabled = true; btn.textContent = q.enviar ? 'Enviando…' : 'Armando el borrador…';
        try {
          const out = await DB.borradorMail(q);
          if (q.enviar && out.enviado) { toast('Enviado, con copia oculta para vos'); quitarDeLista(it); return true; }
          if (q.enviar && out.aviso) toast(out.aviso, true);
          let n = $('.gm', it);
          if (!n) { $('.row.between', it).insertAdjacentHTML('afterend', '<p class="note small gm"></p>'); n = $('.gm', it); }
          n.innerHTML = `Listo: ${out.reemplazado ? 'actualicé el borrador que ya tenías' : 'el borrador está'} en tu Gmail${out.link ? ` · <a href="${esc(gmLink(out.link))}" target="_blank" rel="noopener"><b>Abrir el borrador</b></a>` : ''}. Revísalo y mándalo desde ahí: cuando lo mandes, esto se marca respondido solo.`;
          btn.textContent = 'Armar el borrador de nuevo';
          toast('Borrador listo en tu Gmail');
          return true;
        } catch (e) { toast(e.message || 'No se pudo armar el borrador.', true); btn.textContent = t0; return false; }
        finally { btn.disabled = false; }
      };
      const quitarDeLista = (it) => { const g = it.closest('.sem-grupo'); it.remove(); if (g && !$('.fbitem', g)) g.remove(); contarBandeja(); };
      // Borrar un weekly de la bandeja (Flor, 22/11: si ya le respondió por otro lado): no se le manda nada, queda como respondido.
      $$('[data-wid] .wlisto').forEach((bt) => (bt.onclick = async () => {
        if (!confirm('¿Lo saco de la bandeja sin mandarle nada? (Por ejemplo, si ya le respondiste por otro lado.)')) return;
        const it = bt.closest('[data-wid]');
        await intentar(() => DB.responderWeekly(+it.dataset.wid || it.dataset.wid, 'Flor te respondió por mail.'), 'Sacado de la bandeja');
        quitarDeLista(it);
      }));
      $$('[data-resp-edit]').forEach((bt) => (bt.onclick = () => { const fm = $(`[data-resp-form="${bt.dataset.respEdit}"]`); fm.hidden = !fm.hidden; }));
      $$('[data-resp-form]').forEach((fm) => (fm.onsubmit = async (e) => { e.preventDefault(); await intentar(() => DB.editarPedido(+fm.dataset.respForm || fm.dataset.respForm, { respuesta: $('.re-txt', fm).value.trim() }), 'Respuesta actualizada'); ruta(); }));
      $$('[data-resp-del]').forEach((bt) => (bt.onclick = async () => { if (!confirm('¿Borrar este pedido y tu respuesta? Ella tampoco lo va a ver más.')) return; await intentar(() => DB.borrarPedido(+bt.dataset.respDel || bt.dataset.respDel), 'Borrado'); ruta(); }));
      $$('[data-pimp]').forEach((it) => {
        const box = $('.corrs', it);
        $('.addc', it).onclick = () => filaCorr(box);
        box.onclick = (e) => { if (e.target.classList.contains('quitar')) e.target.parentElement.remove(); };
        $('.sendi', it).onclick = async () => {
          const r = $('.r', it).value.trim(); if (!r) return toast('Escribe tu respuesta.', true);
          await aGmail(it, { imp_pedido: { email: it.dataset.pimp, origen: it.dataset.origen, titulo: $('b', it).textContent.split(' · ').slice(1).join(' · ') }, respuesta: r, correcciones: leerCorr(it) }, $('.sendi', it));
        };
      });
      $$('[data-pid]').forEach((it) => {
        const box = $('.corrs', it);
        const grupo = () => String(it.dataset.grupo || it.dataset.pid).split(',').filter(Boolean).map((v) => +v || v);
        $$('.quitar1', it).forEach((bq) => (bq.onclick = async () => {
          if (!confirm('¿Sacar esto del feedback? Se borra el pedido y ella tampoco lo va a ver más.')) return;
          await intentar(() => DB.borrarPedido(+bq.dataset.qid || bq.dataset.qid), 'Sacado del feedback');
          ruta();
        }));
        $('.addc', it).onclick = () => filaCorr(box);
        box.onclick = (e) => { if (e.target.classList.contains('quitar')) e.target.parentElement.remove(); };
        const zona = $('.resp-zona', it);
        // Clase relacionada (Flor, 09/12): se detecta en la respuesta y Flor decide si se la asigna.
        const sel = $('.asig', it), bAs = $('.asig-ok', it);
        if (sel && bAs && it.dataset.aid) {
          const nrm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
          const todas = P.modulos.flatMap((m) => m.clases);
          const detectar = () => { if (sel.dataset.tocado) return; const t = nrm($('.r', it).value); const c = todas.filter((x) => nrm(x).length > 4 && t.includes(nrm(x))).sort((a, b) => b.length - a.length)[0]; if (c) { sel.value = c; bAs.disabled = false; } };
          $('.r', it).addEventListener('input', detectar); it._detectar = detectar;
          sel.onchange = () => { sel.dataset.tocado = '1'; bAs.disabled = !sel.value; bAs.textContent = 'Asignarle esta clase'; };
          bAs.onclick = async () => {
            const c = sel.value; if (!c) return; bAs.disabled = true;
            try {
              const al = ((await DB.alumnas()) || []).find((a) => String(a.id) === String(it.dataset.aid)) || {};
              const ya = (al.clases_asignadas || []).filter((x) => x !== c);
              await intentar(() => DB.actualizarPerfil(it.dataset.aid, { clases_asignadas: ya.concat(c) }), 'Listo: le aparece primero en su camino');
              bAs.textContent = 'Asignada ✓';
            } catch (er) { bAs.disabled = false; }
          };
        }
        it._aplicar = (r) => {
          if (zona) zona.hidden = false;
          it._datos = r;
          const pb = $('.prep', it); if (pb) pb.textContent = '🔁 Prepararlo de nuevo';
          $('.r', it).value = r.respuesta || ''; box.innerHTML = ''; (r.correcciones || []).forEach((c) => filaCorr(box, c.mal, c.bien, c.por_que || ''));
          if (it._detectar) it._detectar();
          // Color Method y tareas: van en el mail debajo de las correcciones; acá se ven para revisarlos (Flor, 23/11).
          const cv = $('.colorv', it);
          if (cv) {
            const arr = (v) => { if (Array.isArray(v)) return v; try { const j = JSON.parse(v || '[]'); return Array.isArray(j) ? j : []; } catch (e) { return []; } };
            const col = arr(r.color), tas = arr(r.tareas);
            cv.hidden = !col.length && !tas.length;
            cv.innerHTML = (col.length ? `<label>Color Method · va en el mail, debajo de las correcciones</label><ul class="tasks">${col.map((c) => `<li><span class="muted small">${esc(c.cat || '')}</span> «${esc(c.mal || '')}» → <b>${esc(c.bien || '')}</b></li>`).join('')}</ul>` : '')
              + (tas.length ? `<label style="margin-top:8px">Su tarea · va al final del mail</label><ul class="tasks">${tas.map((t) => `<li>${esc(t.texto || '')}${t.donde ? ` <span class="muted small">· ${esc(t.donde)}</span>` : ''}</li>`).join('')}</ul>` : '');
          }
          const av = $('.aviso-audio', it);
          if (av) { av.hidden = !r.sin_audio; av.textContent = r.sin_audio ? r.notas : ''; }
          if (r.notas && !r.sin_audio) { $('.notas', it).hidden = false; $('.notas', it).textContent = 'Notas para ti: ' + r.notas; }
          const vieja = $('.trans', it); if (vieja) vieja.remove();
          if (r.transcripcion) $('.notas', it).insertAdjacentHTML('afterend', `<details class="trans small"><summary>Ver la transcripción del audio</summary><pre>${esc(r.transcripcion)}</pre></details>`);
        };
        // sinClase: Flor eligió mandar el feedback ahora, así que va completo aunque el calendario diga que hoy tiene clase.
        it._generar = async (sinClase) => {
          const b = $('.ia', it), pb = $('.prep', it); b.disabled = true; b.textContent = 'Armando borrador…';
          if (pb) { pb.disabled = true; pb.textContent = 'Escuchando y preparando… (puede tardar un minuto)'; }
          let ok = true;
          try {
            const pid = +it.dataset.pid || it.dataset.pid;
            let r = await DB.borrador({ pedido_id: pid, grupo: grupo().length > 1 ? grupo() : undefined, quien: $('.quien', it) ? $('.quien', it).value.trim() : '', sin_clase: sinClase === true || undefined });
            // Se arma en segundo plano (lee todas las entregas y después escribe): la voy a buscar hasta que aparece (Flor, 25/11).
            if (r && r.armando) {
              const n = grupo().length || 1, desde = r.desde || '';
              b.textContent = n > 1 ? `Leyendo las ${n} entregas y armando… (1 a 4 min)` : 'Leyendo y armando… (1 a 3 min)';
              if (pb) pb.textContent = b.textContent;
              r = null;
              for (let i = 0; i < 45 && !r; i++) {
                await new Promise((fin) => setTimeout(fin, 8000));
                if (!document.body.contains(it)) return true;
                r = DB.borradorListo ? await DB.borradorListo(pid, desde).catch(() => null) : null;
              }
              if (!r) throw new Error('Sigue armándose: cuando esté listo aparece acá (recargá la Bandeja en un rato).');
              if (r.ia_error && r.respuesta) { ok = false; toast(r.ia_error, true); } else it._aplicar(r);
            } else it._aplicar(r);
          } catch (er) { ok = false; toast(er.message, true); }
          b.disabled = false; b.textContent = ok ? 'Armar de nuevo con IA' : 'Borrador con IA';
          if (pb) { pb.disabled = false; pb.textContent = ok ? '🔁 Prepararlo de nuevo' : '✍️ Preparame el feedback'; }
          return ok;
        };
        // Nunca pisar un borrador sin preguntar (Flor, 23/11: se perdió el feedback de Adri).
        $('.ia', it).onclick = () => { if ($('.r', it).value.trim() && !confirm('Ya tenés un feedback armado acá. ¿Lo reemplazo por uno nuevo de la IA? (Se pierde el que está.)')) return; it._generar(true); };
        // Lo que Flor cambia en el texto o en las correcciones se guarda solo, así no se pierde al recargar.
        let tGuardar;
        const guardar = () => { clearTimeout(tGuardar); tGuardar = setTimeout(async () => {
          const r = $('.r', it).value; if (!r.trim() || !DB.guardarBorrador) return;
          const datos = { ...(it._datos || {}), respuesta: r, correcciones: leerCorr(it), grupo: grupo() };
          try { await DB.guardarBorrador('pedidos', grupo()[0], datos); it._datos = datos; } catch (e) { toast('No se pudo guardar tu cambio: ' + (e.message || ''), true); }
        }, 1200); };
        $('.r', it).addEventListener('input', guardar); box.addEventListener('input', guardar); box.addEventListener('click', (e) => { if (e.target.classList.contains('quitar')) guardar(); });
        if ($('.prep', it)) $('.prep', it).onclick = async () => {
          const yaHay = zona && !zona.hidden && $('.r', it).value.trim();
          if (yaHay && !confirm('Ya está preparado abajo. ¿Lo armo de nuevo? (Se pierde lo que cambiaste.)')) { $('.r', it).scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
          if (zona) zona.hidden = false;
          if (await it._generar(true)) $('.r', it).scrollIntoView({ behavior: 'smooth', block: 'center' });
        };
        // Lo vemos en la clase: sale de la bandeja y queda en «Para ver en clase» hasta que mandes el resumen de esa clase.
        if ($('.aclase', it)) $('.aclase', it).onclick = async (e) => {
          const bt = e.currentTarget;
          await intentar(async () => { for (const id of grupo()) await DB.editarPedido(id, { en_clase: bt.dataset.f }); }, 'Queda para la clase de ' + bt.dataset.cuando);
          ruta();
        };
        $('.ver', it).onclick = () => {
          const v = $('.vista', it); v.hidden = !v.hidden; if (v.hidden) return;
          $('.reply', v).innerHTML = devolucion($('.r', it).value, leerCorr(it), '') || '<p class="muted small">Todavía no escribiste nada.</p>';
          $$('textarea', v).forEach((t) => (t.disabled = true)); $$('button', v).forEach((x) => (x.disabled = true));
        };
        $('.borrarp', it).onclick = async () => {
          const ids = grupo();
          if (!confirm(ids.length > 1 ? `¿Borrar los ${ids.length} pedidos? Ella tampoco los va a ver más.` : '¿Borrar este pedido? Ella tampoco lo va a ver más.')) return;
          await intentar(async () => { for (const id of ids) await DB.borrarPedido(id); }, ids.length > 1 ? 'Pedidos borrados' : 'Pedido borrado'); quitarDeLista(it);
        };
        const mandar = async (enviar, btn) => {
          const r = $('.r', it).value.trim(); if (!r) return toast('Escribe tu respuesta.', true);
          await aGmail(it, { pedido_id: +it.dataset.pid || it.dataset.pid, grupo: grupo().length > 1 ? grupo() : undefined, respuesta: r, correcciones: leerCorr(it), enviar }, btn);
        };
        $('.send', it).onclick = () => mandar(false, $('.send', it));
        $('.send-ya', it).onclick = () => mandar(true, $('.send-ya', it));
      });
      $$('[data-wid]').forEach((it) => {
        const id = +it.dataset.wid || it.dataset.wid;
        it._aplicar = (r) => {
          $('.r', it).value = r.respuesta || '';
          if (r.foco || (r.tareas || []).length) { $('.plan', it).hidden = false; $('.pf', it).value = r.foco || ''; $('.pft', it).value = r.foco_texto || ''; $('.pt', it).value = (r.tareas || []).map((t) => t.texto + (t.donde ? ' | ' + t.donde : '')).join('\n'); }
          if (r.notas) { $('.notas', it).hidden = false; $('.notas', it).textContent = 'Notas para ti: ' + r.notas; }
        };
        it._generar = async () => {
          const b = $('.iaw', it); b.disabled = true; b.textContent = 'Armando borrador…';
          let ok = true;
          try { it._aplicar(await DB.borrador({ weekly_id: id })); } catch (er) { ok = false; toast(er.message, true); }
          b.disabled = false; b.textContent = ok ? 'Armar de nuevo con IA' : 'Borrador con IA';
          return ok;
        };
        $('.iaw', it).onclick = it._generar;
        const mandarW = async (enviar, btn) => {
          const r = $('.r', it).value.trim(); if (!r) return toast('Escribe tu respuesta.', true);
          if (!(await aGmail(it, { weekly_id: id, respuesta: r, enviar }, btn))) return;
          if (!$('.plan', it).hidden && $('.aplicar', it).checked && !it._planCargado) {
            it._planCargado = true;
            const aid = it.dataset.aid, foco = $('.pf', it).value.trim();
            if (foco) await intentar(() => DB.actualizarPerfil(aid, { foco_titulo: foco, foco_texto: $('.pft', it).value.trim() })).catch(() => {});
            const ts = $('.pt', it).value.split('\n').map((l) => l.split('|')).filter((p) => p[0].trim());
            for (const [t, d = ''] of ts) await DB.crearTarea(aid, t.trim(), d.trim(), Date.now() % 1e9).catch(() => {});
            if (foco || ts.length) toast(enviar ? 'Enviado y su semana actualizada' : 'Borrador en tu Gmail y su semana actualizada');
          }
        };
        $('.sendw', it).onclick = () => mandarW(false, $('.sendw', it));
        $('.sendw-ya', it).onclick = () => mandarW(true, $('.sendw-ya', it));
      });
      $$('[data-wimp]').forEach((it) => {
        const imp = { email: it.dataset.wimp, semana: it.dataset.sem };
        it._aplicar = (r) => { $('.r', it).value = r.respuesta || ''; if (r.notas) { $('.notas', it).hidden = false; $('.notas', it).textContent = 'Notas para ti: ' + r.notas; } };
        $('.iaw', it).onclick = async (e) => {
          const b = e.target; b.disabled = true; b.textContent = 'Armando borrador…';
          try { it._aplicar(await DB.borrador({ imp })); b.textContent = 'Armar de nuevo con IA'; } catch (er) { toast(er.message, true); b.textContent = 'Borrador con IA'; }
          b.disabled = false;
        };
        $('.sendw', it).onclick = async () => {
          const r = $('.r', it).value.trim(); if (!r) return toast('Escribe tu respuesta.', true);
          await aGmail(it, { imp, respuesta: r }, $('.sendw', it));
        };
      });
      // ¿Ya hay un borrador en Gmail para esto (el de la rutina de la mañana o uno anterior)? Se marca, para no armar dos.
      (async () => {
        const gd = await DB.borradoresGmail().catch(() => []);
        if (!gd.length) return;
        const base = (a) => String(a || '').replace(/^\s*((re|rv|fwd?)\s*:\s*)+/i, '').replace(/[^\wÀ-ÿ\/·:.\- ]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
        const usados = new Set();
        // Abrir el borrador directo desde la app (Flor, 19/11), también en los weeklies y cuando ya lo habías armado.
        const abrir = (d) => d.link ? ` · <a class="gm-abrir" href="${esc(gmLink(d.link))}" target="_blank" rel="noopener"><b>Abrir el borrador</b></a>` : '';
        const roto = (d) => d.roto ? ' <b>⚠️ Tiene emojis rotos:</b> tocá «Armar borrador en Gmail» de nuevo y queda bien.' : '';
        const marcar = (it, d) => {
          if (!document.body.contains(it)) return;
          const ya = $('.gm', it);
          if (ya) { if (!$('.gm-abrir', ya)) ya.insertAdjacentHTML('beforeend', abrir(d) + roto(d)); return; }
          $('.row.between', it).insertAdjacentHTML('afterend', `<p class="note small gm">Ya tenés un borrador para esto en tu Gmail${abrir(d)}. Si armás el borrador desde acá, reemplaza ese.${roto(d)}</p>`);
        };
        $$('[data-mail]').forEach((it) => {
          const mail = it.dataset.mail, or = String(it.dataset.or || ''), mas = base(it.dataset.mas), sem = it.dataset.sem;
          const ddmm = sem ? `${sem.slice(8, 10)}/${sem.slice(5, 7)}` : '';
          const d = gd.find((g) => g.para === mail && (
            (or.startsWith('mail:') && (g.hilo || []).includes(or.slice(5))) ||
            (mas && base(g.asunto) === mas) ||
            (ddmm && /^re:.*weekly report/i.test(g.asunto) && g.asunto.includes(ddmm))));
          if (d) { usados.add(d); marcar(it, d); }
        });
        // Borradores para una alumna que no se pudieron unir a un pedido: aviso suave en sus pendientes.
        $$('[data-mail]').forEach((it) => {
          if ($('.gm', it)) return;
          // El recordatorio de los lunes («Your weekly report · semana del …», sin «Re:») no es un feedback: no se avisa (Lourdes, 30/11).
          const otros = gd.filter((g) => g.para === it.dataset.mail && !usados.has(g) && !/^\s*your weekly report/i.test(String(g.asunto || '')));
          if (otros.length) $('.row.between', it).insertAdjacentHTML('afterend', `<p class="note small gm-otro">Ojo: tenés ${otros.length === 1 ? 'un borrador' : otros.length + ' borradores'} para ella en Gmail (${otros.map((g) => g.link ? `<a href="${esc(gmLink(g.link))}" target="_blank" rel="noopener">«${esc(g.asunto)}»</a>` : `«${esc(g.asunto)}»`).join(', ')}). Fijate que no sea de esto antes de armar otro.</p>`);
        });
      })();

      // Borradores: los que ya armó la IA se cargan solos. Los pedidos que no tienen, esperan a que Flor elija
      // «Preparame el feedback» o «Lo vemos en la clase» (Flor, 23/11). Los weeklies se siguen armando solos.
      const items = $$('[data-pid],[data-wid]');
      if (items.length) {
        const bs = await DB.borradores().catch(() => []);
        const m = {}; bs.forEach((b) => { m[b.tabla + ':' + b.ref] = b.datos; });
        const faltan = [];
        items.forEach((it) => {
          let k = it.dataset.pid ? 'pedidos:' + it.dataset.pid : 'weekly:' + it.dataset.wid;
          const ids = String(it.dataset.grupo || '').split(',').filter(Boolean);
          if (ids.length > 1) {
            // Sirve solo un borrador que ya cubre todo el grupo; los sueltos de cada archivo no.
            const deTodo = ids.map((id) => m['pedidos:' + id]).find((d) => d && Array.isArray(d.grupo) && ids.every((id) => d.grupo.map(String).includes(id)));
            if (deTodo) m[k] = deTodo; else delete m[k];
          }
          if (m[k]) { it._aplicar(m[k]); const b = $('.ia,.iaw', it); if (b) b.textContent = 'Armar de nuevo con IA'; }
          else if (it.dataset.wid) faltan.push(it);
        });
        (async () => { for (const it of faltan) { if (!document.body.contains(it) || $('.r', it).value.trim()) continue; if (!(await it._generar())) break; } })();
      }
    }
  };

  // ---------- Alumnas ----------
  // ---------- Alumnas: quién tiene clase hoy y el resumen de cada una (para Flor) ----------
  async function clasesHoy() {
    if (esDomingo()) return [];
    if (st._clasesHoy && st._clasesHoy.dia === diaISO(new Date())) return st._clasesHoy.clases;
    let c = DB.clasesHoy ? await DB.clasesHoy().catch(() => null) : null;
    // Respaldo: las clases que dejó cargadas la preparación de la madrugada (tabla hoy_flor)
    if (!c || !c.length) {
      const h = DB.hoyFlor ? await DB.hoyFlor(diaISO(new Date())).catch(() => null) : null;
      const hc = (h || []).filter((x) => x.tipo === 'clase').map((x) => ({ titulo: x.titulo, inicio: x.inicio, meet: x.meet, descripcion: x.link || '', invitadas: (x.invitadas || []).map((m) => String(m).toLowerCase()) }));
      if (hc.length || !c) c = hc.length ? hc : c;
    }
    // Solo se guarda si hay clases: si el calendario falló o todavía no se cargaron, se vuelve a buscar en la próxima vista.
    if (c && c.length) st._clasesHoy = { dia: diaISO(new Date()), clases: c };
    return c;
  }
  const hora = (iso) => (iso ? new Date(iso).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false }) : '');
  // Próximas clases de los próximos 8 días, desde el Calendar de Flor (Flor, 23/11: «¿tiene clase o no?»).
  async function proximasClases() {
    if (!esFlor() || !DB.clasesProximas) return [];
    if (st._prox && Date.now() - st._prox.t < 10 * 60e3) return st._prox.clases;
    // El Calendar a veces tarda: espero hasta 6 s para no trabar la Bandeja; si llega después, queda para la próxima vista.
    const p = st._proxP || (st._proxP = DB.clasesProximas().then((c) => { if (c) st._prox = { t: Date.now(), clases: c }; return c; }).catch(() => null).finally(() => { st._proxP = null; }));
    const c = await Promise.race([p, new Promise((r) => setTimeout(() => r(undefined), 6000))]);
    return c || (st._prox ? st._prox.clases : []);
  }
  // La próxima clase de una alumna: por su dirección invitada o por su nombre/apodo en el título. Cuenta la que está en curso.
  function proximaDe(clases, p) {
    const n = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const dir = String((p || {}).email || '').toLowerCase(), noms = [apodoDe(p), String((p || {}).nombre || '').split(' ')[0]].map(n).filter((x) => x.length >= 3);
    // Las 1:1 van al lab como invitadas: para ellas cuenta su clase 1:1, no el lab.
    const esLab = (c) => /\blab\b/i.test(c.titulo || '');
    // En pausa (vacaciones): no cuenta ninguna clase antes de que retome (Flor, 23/11).
    const retoma = (p || {}).sin_clases_hasta || '';
    const otras = (c) => (c.invitadas || []).map((m) => String(m).toLowerCase()).filter((m) => !/breakingbarriers/.test(m));
    return (clases || []).filter((c) => c.inicio && new Date(c.inicio).getTime() + 60 * 60e3 > Date.now() && (!esLab(c) || (p || {}).formato !== '1:1') && !(retoma && diaISO(new Date(c.inicio)) < retoma))
      // Por nombre solo si el evento no tiene invitada a otra alumna («alejandra deco» es de Ale Rossi, no de Alejandra Santos).
      .filter((c) => otras(c).includes(dir) || (!esLab(c) && !otras(c).length && n(c.titulo).split(/[^a-zñ]+/).some((w) => w.length >= 3 && noms.some((x) => x.startsWith(w)))))
      .sort((a, b) => (a.inicio < b.inicio ? -1 : 1))[0] || null;
  }
  const cuandoClase = (c) => {
    const hoyI = diaISO(new Date()), dI = diaISO(new Date(c.inicio)), man = diaISO(new Date(Date.now() + 864e5));
    return (dI === hoyI ? 'hoy' : dI === man ? 'mañana' : fecha(c.inicio, { weekday: 'long', day: 'numeric', month: 'numeric' })) + ' a las ' + hora(c.inicio);
  };
  const hojaDe = (c) => { const m = /(https:\/\/docs\.google\.com\/document\/d\/[\w-]+[^\s"<]*)/.exec(c.descripcion || ''); const a = (c.adjuntos || []).find((x) => !/Recording|Notes by Gemini|Notas de Gemini/i.test(x.titulo || '')); return m ? m[1] : a ? a.url : ''; };
  // La fila de hoy_flor de su clase (para el OK): por mail invitado o, si no, por la hora de la clase.
  const filaHoyDe = (mail, clase) => { const L = (st._hoyA || []).filter((x) => x.tipo === 'clase'); return L.find((x) => (x.invitadas || []).map((m) => String(m).toLowerCase()).includes(mail)) || (clase && clase.inicio ? L.find((x) => x.inicio && Math.abs(new Date(x.inicio) - new Date(clase.inicio)) < 6e4) : null); };
  // Nota rápida sobre una alumna (Flor, 23/11: "un espacio para poner lo que vengo hablando con ella").
  // Se guarda con fecha en «Lo que sabes de ella» y el borrador de feedback la usa.
  const notasDe = (txt) => String(txt || '').split('\n').filter((l) => /^- \(\d{2}\/\d{2}\)/.test(l.trim())).slice(-5).reverse();
  function notaBox(aid, txt) {
    if (!esFlor() || !aid || !DB.notaRapida) return '';
    const ns = notasDe(txt);
    return `<div class="nrap" data-nr="${esc(aid)}"><p class="hab-sec">📝 Lo que hablaste con ella · entra en el próximo feedback</p>
      ${ns.length ? `<ul class="neg small nr-lista">${ns.map((l) => `<li>${esc(l.replace(/^- /, ''))}</li>`).join('')}</ul>` : ''}
      <div class="row" style="gap:6px;align-items:flex-start"><textarea class="nr-t" rows="2" placeholder="Ej.: le dije que la grabación de 2 minutos es opcional; si no llega, la hacemos en clase el viernes."></textarea><button type="button" class="btn ghost sm nr-save">Guardar nota</button></div></div>`;
  }
  // Recordatorio del weekly desde el tablero (Flor, 23/11). Se toca dos veces para no mandarlo sin querer.
  document.addEventListener('click', async (e) => {
    const bt = e.target.closest && e.target.closest('.rec-weekly'); if (!bt || !DB.avisar) return;
    if (!bt._seguro) { bt._seguro = true; bt.textContent = `Tocá de nuevo para mandárselo a ${bt.dataset.n}`; setTimeout(() => { if (bt._seguro) { bt._seguro = false; bt.textContent = '📨 Recordarle el weekly'; } }, 5000); return; }
    bt._seguro = false; bt.disabled = true; bt.textContent = 'Mandando…';
    const r = await DB.avisar({ alumna_id: bt.dataset.aid, que: 'recordar_weekly' });
    bt.textContent = r && r.ok ? '✓ Recordatorio enviado' : 'No se pudo mandar'; if (!(r && r.ok)) bt.disabled = false;
  });
  document.addEventListener('click', async (e) => {
    const bt = e.target.closest && e.target.closest('.nr-save'); if (!bt) return;
    const box = bt.closest('[data-nr]'), t = $('.nr-t', box), txt = t.value.trim(); if (!txt) return toast('Escribí la nota primero.', true);
    bt.disabled = true;
    try {
      const nuevo = await DB.notaRapida(box.dataset.nr, txt); t.value = '';
      let ul = $('.nr-lista', box); if (!ul) { box.querySelector('.hab-sec').insertAdjacentHTML('afterend', '<ul class="neg small nr-lista"></ul>'); ul = $('.nr-lista', box); }
      ul.innerHTML = notasDe(nuevo).map((l) => `<li>${esc(l.replace(/^- /, ''))}</li>`).join('');
      const fi = $('#f-ficha'); if (fi) fi.value = nuevo;
      toast('Nota guardada');
    } catch (er) { toast('No se guardó. Probá de nuevo.', true); }
    bt.disabled = false;
  });
  // Historial de una alumna (Flor, 23/11: «qué me mandó, qué le respondí y qué quedó pendiente»): las últimas 6 semanas.
  function historialHTML(a, b, resus) {
    const dir = String(a.email || '').toLowerCase(), desde = Date.now() - 42 * 864e5;
    const deElla = (x) => String((x.perfil || {}).email || x.email || '').toLowerCase() === dir;
    const T = (b.T || []).filter((x) => deElla(x) && new Date(x.creado) > desde);
    const filt = T.filter((x) => x.estado === 'filtrado').length;
    const sinD = (t) => String(t || '').replace(/^Desde Drive:\s*/i, '').replace(/^Weekly \(desde Drive\):\s*/i, '');
    // Lo que Flor le mandó por mail sin pedido de la app («Feedback · …») va como respuesta, no como entrega.
    const ev = [];
    T.filter((x) => x.estado !== 'filtrado' && !/^(gmail|flor):/.test(x.origen || '')).forEach((x) => {
      const r = x.estado === 'respondido';
      const est = r ? `<span class="pill ok">✓ respondido ${fecha(x.respondido_en || x.creado, { day: 'numeric', month: 'short' })}</span>`
        : x.en_clase ? `<span class="pill">📌 para la clase del ${fecha(x.en_clase, { day: 'numeric', month: 'short' })}</span>`
        : (b.enClase || []).some((y) => y.id === x.id) ? '<span class="pill">✓ lo vieron en clase</span>'
        : '<a class="pill warn" href="#bandeja/pedidos">⏳ falta tu feedback</a>';
      ev.push({ f: x.creado, h: `<li><span class="muted small">${fecha(x.creado, { weekday: 'short', day: 'numeric', month: 'short' })}</span> · 📥 ${esc(sinD(x.titulo) || tipoNombre(x.tipo))} ${est}${r && x.respuesta && !/^flor te respondi/i.test(x.respuesta) ? `<details class="small"><summary>Lo que le respondiste</summary>${parrafos(x.respuesta)}</details>` : ''}</li>` });
    });
    T.filter((x) => /^(gmail|flor):/.test(x.origen || '') && x.respuesta).forEach((x) => ev.push({ f: x.respondido_en || x.creado, h: `<li><span class="muted small">${fecha(x.respondido_en || x.creado, { weekday: 'short', day: 'numeric', month: 'short' })}</span> · ✉️ Le mandaste: ${esc(sinD(x.titulo).replace(/^Feedback · /, 'feedback de '))}<details class="small"><summary>Ver</summary>${parrafos(x.respuesta)}</details></li>` }));
    (b.W || []).filter((w) => String(w.email || '').toLowerCase() === dir && new Date(w.semana + 'T12:00:00') > desde && (w.enviado_en || w.respuesta_flor)).forEach((w) => {
      ev.push({ f: w.enviado_en || w.semana + 'T12:00', h: `<li><span class="muted small">${fecha(w.enviado_en || w.semana, { weekday: 'short', day: 'numeric', month: 'short' })}</span> · 📝 Weekly de la semana del ${fecha(w.semana, { day: 'numeric', month: 'short' })} ${w.respuesta_flor ? `<span class="pill ok">✓ respondido</span>${/^flor te respondi/i.test(w.respuesta_flor) ? '' : `<details class="small"><summary>Lo que le respondiste</summary>${parrafos(w.respuesta_flor)}</details>`}` : '<a class="pill warn" href="#bandeja/weeklies">⏳ falta responderlo</a>'}</li>` });
    });
    (resus || []).filter((r) => new Date(r.fecha + 'T12:00:00') > desde).forEach((r) => ev.push({ f: r.fecha + 'T20:00', h: `<li><span class="muted small">${fecha(r.fecha, { weekday: 'short', day: 'numeric', month: 'short' })}</span> · 🎓 Clase · resumen enviado<details class="small"><summary>Ver el resumen</summary>${parrafos(r.texto || '')}</details></li>` }));
    ev.sort((x, y) => (String(x.f) < String(y.f) ? 1 : -1));
    const pend = T.filter((x) => x.estado === 'pendiente' && !x.en_clase && !(b.enClase || []).some((y) => y.id === x.id)).length
      + (b.W || []).filter((w) => String(w.email || '').toLowerCase() === dir && !w.respuesta_flor && w.enviado_en && (b.sinResp || []).some((y) => y.id === w.id)).length;
    return `<section class="card"><div class="row between"><h3>Lo que te mandó y lo que le respondiste</h3><span class="pill ${pend ? 'warn' : 'ok'}">${pend ? pend + ' sin responder' : '✓ nada sin responder'}</span></div>
      <p class="muted small">Últimas 6 semanas, de lo más nuevo a lo más viejo.${filt ? ` No cuento ${filt} ${filt === 1 ? 'archivo repetido o viejo' : 'archivos repetidos o viejos'} que la app filtró.` : ''}</p>
      ${ev.length ? `<ul class="neg hist">${ev.map((e) => e.h).join('')}</ul>` : '<p class="muted small">Nada en las últimas 6 semanas.</p>'}</section>`;
  }
  async function resumenAlumna(a, b, clase, enFicha) {
    const mail = String(a.email || '').toLowerCase(), lun = DB.lunes();
    const [tareas, resus, notas] = await Promise.all([a.id ? DB.tareas(a.id).catch(() => []) : [], a.id && DB.resumenes ? DB.resumenes(a.id).catch(() => []) : [], esFlor() || DB.demo ? DB.notasClase(mail).catch(() => null) : []]);
    const ws = b.W.filter((w) => String(w.email || '').toLowerCase() === mail).sort((x, y) => (x.semana < y.semana ? 1 : -1));
    const wEsta = ws.find((w) => w.semana === lun && (w.enviado_en || Object.keys(w.respuestas || {}).length));
    const ult = ws.find((w) => Object.keys(w.respuestas || {}).length);
    const pend = b.pend.filter((x) => String((x.perfil || {}).email || x.email || '').toLowerCase() === mail);
    const fbs = [...ws.filter((w) => w.respuesta_flor).map((w) => ({ f: w.respondido_en || w.semana, t: w.respuesta_flor, de: 'Weekly del ' + fecha(w.semana, { day: 'numeric', month: 'short' }) })),
      ...b.tResp.filter((x) => String((x.perfil || {}).email || x.email || '').toLowerCase() === mail).map((x) => ({ f: x.respondido_en || x.creado, t: x.respuesta || '', de: x.titulo || tipoNombre(x.tipo) }))]
      .sort((x, y) => (String(x.f) < String(y.f) ? 1 : -1));
    const fb = fbs[0], res = resus[0], n = semanaDe(a), mod = P.modulos.find((m) => m.n === +a.modulo_actual);
    const corto = (t, k = 180) => { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > k ? t.slice(0, k) + '…' : t; };
    const tp = tareas.filter((t) => !t.hecha);
    const hoja = clase ? hojaDe(clase) : '';
    return `<section class="card resu">
  <div class="row between"><h3>${esc(a.nombre || a.email)}</h3>${clase ? `<span class="pill">Hoy ${hora(clase.inicio)}</span>` : ''}</div>
  ${clase ? `<div class="row okc-row" style="gap:8px;flex-wrap:wrap;align-items:center">${clase.meet ? `<a class="btn sm" href="${esc(clase.meet)}" target="_blank" rel="noopener">Entrar a la clase</a>` : ''}${hoja ? `<a class="btn ghost sm" href="${esc(hoja)}" target="_blank" rel="noopener">Hoja de la clase</a>` : ''}${a.drive_url ? `<a class="btn ghost sm" href="${esc(a.drive_url)}" target="_blank" rel="noopener">Su carpeta</a>` : ''}${okClase(filaHoyDe(mail, clase))}</div>` : ''}
  <ul class="resu-l">
    <li><b>Dónde va:</b> ${n ? `semana ${n} de 20` : 'sin fecha de inicio'}${mod ? ` · M${mod.n} ${esc(mod.nombre)}` : ''}${a.foco_titulo ? `<br><span class="muted small">Foco: ${esc(a.foco_titulo)}</span>` : ''}</li>
    ${enFicha && esFlor() ? (() => {
      const txt = () => { if (!st._prox) return '<span class="muted">no pude ver tu calendario ahora; volvé a abrir la ficha en un rato</span>'; const c = proximaDe(st._prox ? st._prox.clases : [], a); return c ? esc(cuandoClase(c)) : '<span class="muted">nada en tu calendario en los próximos 8 días</span>'; };
      // Si el calendario todavía no respondió, se completa solo cuando llega.
      if (!st._prox) { (st._proxP || proximasClases()).then(() => { const el = document.getElementById('prox-' + a.id); if (el) el.innerHTML = txt(); }); return `<li><b>Próxima clase:</b> <span id="prox-${a.id}"><span class="muted">buscando en tu calendario…</span></span></li>`; }
      return `<li><b>Próxima clase:</b> ${txt()}</li>`;
    })() : ''}
    <li><b>Weekly de esta semana:</b> ${wEsta ? (wEsta.respuesta_flor ? '✓ mandado y respondido' : '✓ mandado · <a href="#bandeja/weeklies">te falta responderlo</a>') : '✗ todavía no lo mandó'}</li>
    ${ult ? `<li><b>Cómo está</b> <span class="muted small">(weekly del ${fecha(ult.semana, { day: 'numeric', month: 'short' })})</span>: ${esc(corto(ult.respuestas.wins || ult.respuestas.donde, 160))}${ult.respuestas.necesito ? `<br><span class="muted small">Necesita: ${esc(corto(ult.respuestas.necesito, 140))}</span>` : ''}</li>` : ''}
    <li><b>Tareas:</b> ${tp.length ? tp.map((t) => '○ ' + esc(t.texto)).join('<br>') : '✓ nada pendiente'}${pend.length ? `<br><a href="#bandeja/pedidos">${pend.length === 1 ? 'Te mandó 1 cosa' : `Te mandó ${pend.length} cosas`} que espera${pend.length === 1 ? '' : 'n'} tu feedback</a>` : ''}</li>
    ${res ? `<li><b>Última clase</b> <span class="muted small">(${fecha(res.fecha, { weekday: 'short', day: 'numeric', month: 'short' })})</span>: ${esc(corto(res.texto.replace(/^Hola[^\n]*\n/, ''), 200))}</li>` : ''}
    ${fb ? `<li><b>Tu último feedback</b> <span class="muted small">(${esc(fb.de)} · ${fecha(fb.f, { day: 'numeric', month: 'short' })})</span>: ${esc(corto(fb.t.replace(/^Hola[^\n]*\n/, ''), 200))}</li>` : ''}
  </ul>
  ${notasHTML(mail, clase, notas)}
  ${enFicha && a.id ? notaBox(a.id, await DB.ficha(a.id).catch(() => '')) : ''}
  ${a.id && !enFicha ? `<div class="row"><a class="small" href="#alumnas/${a.id}">Abrir su ficha</a></div>` : ''}
</section>${enFicha ? historialHTML(a, b, resus) : ''}`;
  }
  // Asistencia y notas internas (solo Flor). Con clase hoy: se marca. Siempre: las últimas notas.
  function notasHTML(mail, clase, notas) {
    if (notas == null) return '<p class="note small">Para marcar asistencia y dejar notas falta activar la tabla (Supabase).</p>';
    const hoyI = diaISO(new Date()), r = (notas || []).find((x) => x.fecha === hoyI) || {};
    const pasadas = (notas || []).filter((x) => x.fecha !== hoyI && (x.vino != null || x.nota));
    const est = (x) => (x.vino === true ? '✓ vino' : x.vino === false ? '✗ no vino' + (x.recuperar === 'ofrecida' ? ' · le ofreciste recuperar' : x.recuperar === 'no' ? ' · no se recupera' : '') : '');
    const b = (campo, val, txt, on) => `<button type="button" class="chip${on ? ' on' : ''}" data-cn="${esc(mail)}" data-campo="${campo}" data-val="${val}" aria-pressed="${!!on}">${txt}</button>`;
    return `<div class="cnotas" data-mail="${esc(mail)}">
    ${clase ? `<p class="hab-sec">Clase de hoy · solo para vos</p>
    <div class="row" style="gap:6px;flex-wrap:wrap">${b('vino', 'true', 'Vino', r.vino === true)}${b('vino', 'false', 'No vino', r.vino === false)}
      <span class="cn-rec" ${r.vino === false ? '' : 'hidden'}>${b('recuperar', 'ofrecida', 'Le ofrecí recuperar', r.recuperar === 'ofrecida')}${b('recuperar', 'no', 'No se recupera', r.recuperar === 'no')}</span></div>
    <textarea class="cn-t" rows="2" placeholder="Nota para vos: algo para recordar de la clase…">${esc(r.nota || '')}</textarea>
    <div class="row"><button type="button" class="btn ghost sm" data-cnsave="${esc(mail)}">Guardar nota</button></div>` : ''}
    ${pasadas.length ? `<details><summary class="small">Tus notas de clases anteriores (${pasadas.length})</summary><ul class="neg">${pasadas.map((x) => `<li class="small"><b>${fecha(x.fecha, { weekday: 'short', day: 'numeric', month: 'short' })}</b> ${est(x)}${x.nota ? '<br>' + esc(x.nota) : ''}</li>`).join('')}</ul></details>` : ''}
  </div>`;
  }
  function montarNotas() {
    const hoyI = diaISO(new Date());
    const leer = (box) => ({ email: box.dataset.mail, fecha: hoyI, vino: (box.querySelector('[data-campo="vino"].on') ? box.querySelector('[data-campo="vino"].on').dataset.val === 'true' : null), recuperar: box.querySelector('[data-campo="recuperar"].on') ? box.querySelector('[data-campo="recuperar"].on').dataset.val : null, nota: (box.querySelector('.cn-t') || {}).value || '' });
    const guardar = async (box, msg) => { try { await DB.guardarNotaClase(leer(box)); if (msg) toast(msg); } catch (e) { toast('No se guardó. Probá de nuevo.', true); } };
    $$('.cnotas [data-campo]').forEach((bt) => (bt.onclick = () => {
      const box = bt.closest('.cnotas'), grupo = box.querySelectorAll(`[data-campo="${bt.dataset.campo}"]`), yaOn = bt.classList.contains('on');
      grupo.forEach((x) => { x.classList.remove('on'); x.setAttribute('aria-pressed', 'false'); });
      if (!yaOn) { bt.classList.add('on'); bt.setAttribute('aria-pressed', 'true'); }
      if (bt.dataset.campo === 'vino') { const rec = box.querySelector('.cn-rec'); if (rec) rec.hidden = !(bt.dataset.val === 'false' && !yaOn); if (rec && rec.hidden) rec.querySelectorAll('.chip').forEach((x) => x.classList.remove('on')); }
      guardar(box, 'Guardado');
    }));
    $$('[data-cnsave]').forEach((bt) => (bt.onclick = () => guardar(bt.closest('.cnotas'), 'Nota guardada')));
  }

  V.alumnas = {
    async html(sel) {
      const al = (await DB.alumnas()).filter((x) => x.rol !== 'admin' || DB.demo);
      const ya = new Set(al.map((x) => String(x.email || '').toLowerCase()));
      st._pend = DB.pendientesImportacion ? (await DB.pendientesImportacion().catch(() => [])).filter((x) => !ya.has(x.email)) : [];
      const a = al.find((x) => String(x.id) === sel);
      let det = '';
      const bh = esFlor() ? await cargarBandeja().catch(() => null) : null;
      let ch = esFlor() ? await clasesHoy() : null;
      st._hoyA = esFlor() && DB.hoyFlor ? await DB.hoyFlor(diaISO(new Date())).catch(() => []) : [];
      // Si el calendario no respondió, las clases de hoy salen de lo que cargaron las tareas automáticas (hoy_flor).
      if (esFlor() && (!ch || !ch.length)) {
        const hc = (st._hoyA || []).filter((x) => x.tipo === 'clase').map((x) => ({ titulo: x.titulo, inicio: x.inicio, meet: x.meet, descripcion: x.link || '', invitadas: (x.invitadas || []).map((m) => String(m).toLowerCase()) }));
        if (hc.length) ch = hc;
      }
      // Por mail invitado; si no está invitada (p. ej. un grupal con una sola en la invitación), por su nombre o apodo en el título o la descripción ("Lina y Cori").
      const norm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const pila = (x) => norm(String(x.nombre || '').split(' ')[0]);
      const activasN = al.filter((x) => x.rol !== 'admin' && x.activa !== false);
      const nombraA = (c, x) => {
        const n = pila(x); if (n.length < 3) return false;
        const pal = norm(c.titulo + ' ' + String(c.descripcion || '').split('\n').slice(0, 3).join(' ')).split(/[^a-zñ]+/).filter((w) => w.length >= 4 || w === n);
        return pal.some((w) => n.startsWith(w) && activasN.filter((y) => pila(y).startsWith(w)).length === 1);
      };
      const claseDe = (x) => (ch || []).find((c) => (c.invitadas || []).includes(String(x.email || '').toLowerCase())) || (ch || []).find((c) => nombraA(c, x));
      // Tablero «Cómo está cada una» (Flor, 23/11: "necesito entender dónde está cada una, su última tarea, qué feedback
      // le di, si está de vacaciones y cuándo retoma"). Arriba, las que esperan algo de vos.
      let tablero = '';
      if (!a && esFlor() && bh) {
        const [fichas, tareasT, prox] = await Promise.all([DB.todasFichas ? DB.todasFichas() : [], DB.todasTareas ? DB.todasTareas() : [], proximasClases().catch(() => [])]);
        const hoyI = diaISO(new Date()), dias = (f) => Math.floor((Date.now() - new Date(f)) / 864e5);
        const hace = (f) => { const d = dias(f); return d <= 0 ? 'hoy' : d === 1 ? 'ayer' : 'hace ' + d + ' días'; };
        const filas = al.filter((x) => x.rol !== 'admin' && x.activa !== false).map((x) => {
          const dir = String(x.email || '').toLowerCase(), deElla = (y) => String((y.perfil || {}).email || y.email || '').toLowerCase() === dir;
          const espera = bh.pend.filter(deElla).length + bh.sinResp.filter((w) => String(w.email || '').toLowerCase() === dir).length;
          const resp = [...bh.tResp.filter(deElla).map((y) => ({ f: y.respondido_en || y.creado, q: 'feedback' })),
            ...bh.W.filter((w) => String(w.email || '').toLowerCase() === dir && w.respuesta_flor).map((w) => ({ f: w.respondido_en || w.semana, q: 'weekly' })),
            ...(bh.res || []).filter((r) => r.alumna_id === x.id).map((r) => ({ f: r.creado || r.fecha, q: 'resumen de clase' }))].sort((p, q) => (String(p.f) < String(q.f) ? 1 : -1))[0];
          const ult = bh.W.filter((w) => String(w.email || '').toLowerCase() === dir && w.enviado_en).sort((p, q) => (p.semana < q.semana ? 1 : -1))[0];
          const tp = tareasT.filter((t) => t.alumna_id === x.id && !t.hecha);
          const nota = notasDe((fichas.find((f) => f.alumna_id === x.id) || {}).texto)[0];
          const pausa = x.sin_clases_hasta && x.sin_clases_hasta >= hoyI ? x.sin_clases_hasta : null;
          return { x, espera, resp, ult, tp, nota, pausa, c: proximaDe(prox, x) };
        }).sort((p, q) => (q.espera - p.espera) || ((p.c ? p.c.inicio : 'z') < (q.c ? q.c.inicio : 'z') ? -1 : 1));
        const nEspera = filas.filter((r) => r.espera).length;
        tablero = `<section class="card"><div class="row between"><h2>Cómo está cada una</h2><span class="pill ${nEspera ? 'warn' : 'ok'}">${nEspera ? nEspera + (nEspera === 1 ? ' espera algo de vos' : ' esperan algo de vos') : '✓ ninguna espera nada de vos'}</span></div>
          <p class="muted small">Arriba, las que esperan algo de vos; después, por su próxima clase. Tocá su nombre para ver todo lo que te mandó y lo que le respondiste.</p>
          <div class="tbl"><table class="tablero"><thead><tr><th>Alumna</th><th>Próxima clase</th><th>Espera de vos</th><th>Le toca a ella</th><th>Lo último que le mandaste</th><th>Último weekly recibido</th></tr></thead><tbody>
          ${filas.map((r) => `<tr>
            <td><a href="#alumnas/${r.x.id}"><b>${esc((filas.filter((y) => apodoDe(y.x) === apodoDe(r.x)).length > 1 ? r.x.nombre : apodoDe(r.x)) || r.x.nombre || r.x.email)}</b></a> <span class="muted small">${esc(fmt(r.x))}</span>${r.pausa ? `<br><span class="pill">🌴 retoma el ${fecha(r.pausa, { day: 'numeric', month: 'numeric' })}</span>` : ''}${r.nota ? `<br><span class="small muted">📝 ${esc(r.nota.replace(/^- /, '').slice(0, 90))}</span>` : ''}</td>
            <td class="small" data-proxa="${esc(r.x.id)}">${r.c ? esc(cuandoClase(r.c)) : r.pausa ? '<span class="muted">en pausa</span>' : st._prox ? '<span class="muted">nada en 8 días</span>' : '<span class="muted">buscando…</span>'}</td>
            <td class="small">${r.espera ? `<a class="pill warn" href="#bandeja/pedidos">⏳ ${r.espera}</a>` : '<span class="pill ok">✓ al día</span>'}</td>
            <td class="small">${r.tp.length ? `${r.tp.length} ${r.tp.length === 1 ? 'tarea' : 'tareas'}<br><span class="muted">${esc(String(r.tp[0].texto).replace(/\s+/g, ' ').slice(0, 70))}${String(r.tp[0].texto).length > 70 ? '…' : ''}</span>` : '<span class="muted">nada pendiente</span>'}</td>
            <td class="small">${r.resp ? `${esc(r.resp.q)}<br><span class="muted">${hace(r.resp.f)}</span>` : '<span class="muted">—</span>'}</td>
            <td class="small">${r.ult ? `semana del ${fecha(r.ult.semana, { day: 'numeric', month: 'numeric' })}` : '<span class="muted">no hay en la app</span>'}${!r.pausa && (!r.ult || dias(r.ult.semana) > 6) ? `<br><button type="button" class="linkbtn small rec-weekly" data-aid="${esc(r.x.id)}" data-n="${esc(apodoDe(r.x))}">📨 Recordarle el weekly</button>` : ''}</td></tr>`).join('')}
          </tbody></table></div></section>`;
        // Si el calendario tardó más que la página, las próximas clases se completan solas cuando llega.
        if (!st._prox && st._proxP) st._proxP.then(() => filas.forEach((r) => {
          const td = document.querySelector(`[data-proxa="${r.x.id}"]`); if (!td) return;
          const c = proximaDe(st._prox ? st._prox.clases : [], r.x);
          td.innerHTML = c ? esc(cuandoClase(c)) : r.pausa ? '<span class="muted">en pausa</span>' : st._prox ? '<span class="muted">nada en 8 días</span>' : '<span class="muted">no pude ver tu calendario</span>';
        }));
      }
      if (!a && esFlor()) {
        const hoyCon =al.filter((x) => x.rol !== 'admin' && claseDe(x)).sort((x, y) => (claseDe(x).inicio < claseDe(y).inicio ? -1 : 1));
        det = `<section class="card"><div class="row between"><h2>Hoy tienen clase</h2><span class="muted small">${fecha(diaISO(new Date()), { weekday: 'long', day: 'numeric', month: 'long' })}</span></div>
          ${esDomingo() ? '<p class="muted">Hoy es domingo, tu día de descanso 🌿 No hay clases.</p>' : ch == null ? `<p class="note small">Hoy no pude ver tu calendario. No es urgente: avisale a Claude y lo resolvemos.${DB.errClases ? `<br><span class="muted">Para Claude: ${esc(DB.errClases)}</span>` : ''}</p>` : hoyCon.length ? '' : '<p class="muted">Hoy no tenés clases 1:1 con alumnas.</p>'}</section>`
          + (bh ? (await Promise.all(hoyCon.map((x) => resumenAlumna(x, bh, claseDe(x))))).join('') : '');
        det = tablero + det;
      }
      if (!a && !esFlor()) det = '<section class="card empty-state"><h3>Elige una alumna</h3><p class="muted small">Desde acá le cargas su foco de la semana, sus tareas, las clases que tiene que ver, su progreso y sus patrones de error. Todo lo ve en su app y lo usa Flor AI.</p></section>';
      if (a && esFlor()) await proximasClases().catch(() => []);
      const resuSel = a && bh ? `<p class="small"><a href="#alumnas">← Todas las alumnas</a> · <b>Ficha de ${esc(apodoDe(a) || a.nombre || '')}</b></p>` + await resumenAlumna(a, bh, claseDe(a), true) : '';
      if (a) {
        const [t, pat, docs, ficha] = await Promise.all([DB.tareas(a.id), DB.patrones(a.id), DB.documentos(a.id), DB.ficha(a.id)]);
        st._docs = docs;
        st._alumna = a;
        const v = (k) => esc(a[k] ?? '');
        det = resuSel + `<form class="card" id="aform" novalidate>
  <div class="row between"><h2>${esc(a.nombre || a.email)}</h2><span class="muted small">${esc(a.email || '')}</span></div>
  <div class="grid g-2e">
    <div class="field"><label for="f-nombre">Nombre</label><input id="f-nombre" type="text" value="${v('nombre')}"></div>
    <div class="field"><label for="f-formato">Formato</label><select id="f-formato">${['LAB', '1:1'].map((o) => `<option ${a.formato === o ? 'selected' : ''}>${o}</option>`).join('')}</select></div>
  </div>
  ${'apodo' in a ? `<div class="field"><label for="f-apodo">Cómo la llamás</label><small>Su nombre corto para el saludo de su inicio. Ej.: Vir, Lau, Gaby</small><input id="f-apodo" type="text" value="${v('apodo')}"></div>` : ''}
  <div class="field"><label for="f-trabajo">Su trabajo</label><small>A qué se dedica, con quién habla en inglés. Lo usa Flor AI.</small><input id="f-trabajo" type="text" value="${v('trabajo')}"></div>
  <div class="field"><label for="f-objetivo">Objetivo a 5 meses</label><textarea id="f-objetivo" rows="2">${v('objetivo')}</textarea></div>
  <div class="field"><label for="f-ficha">Lo que sabes de ella</label><small>Solo lo ves tú y lo usa Flor AI para guiarla como tú: su historia, su contexto, cómo trabaja, qué le funciona, qué la frena. Ella no lo ve.</small><textarea id="f-ficha" rows="6">${esc(ficha)}</textarea></div>
  <h3>Su semana</h3>
  <div class="field"><label for="f-foco_titulo">Foco de esta semana</label><input id="f-foco_titulo" type="text" value="${v('foco_titulo')}" placeholder="Ej.: Ordenar tu mensaje antes de hablar"></div>
  <div class="field"><label for="f-foco_texto">Por qué ese foco</label><textarea id="f-foco_texto" rows="2">${v('foco_texto')}</textarea></div>
  <div class="field"><label for="f-horario_clase">Su clase en vivo</label><small>Día y horario que ella ve en su inicio. Ej.: Viernes 08:00 (Argentina)</small><input id="f-horario_clase" type="text" value="${v('horario_clase')}"></div>
  <div class="field"><label for="f-link_clase">Link de su clase</label><input id="f-link_clase" type="url" value="${v('link_clase')}" placeholder="https://meet.google.com/..."></div>
  ${'sin_clases_hasta' in a ? `<div class="field"><label for="f-sin_clases_hasta">De vacaciones o en pausa hasta</label><small>Si no tiene clases por un tiempo (vacaciones, viaje, pausa), poné cuándo retoma. Vacío = cursando normal.</small><input id="f-sin_clases_hasta" type="date" value="${v('sin_clases_hasta')}"></div>` : ''}
  <div class="field"><label for="f-fecha_inicio">Fecha de inicio del programa</label><small>Con esto la app calcula en qué semana de los 20 está y qué le toca.</small><input id="f-fecha_inicio" type="date" value="${v('fecha_inicio')}"></div>
  <p class="small muted">Camino: ${(a.camino_hecho || []).length} tareas tildadas${semanaDe(a) ? ' · semana ' + semanaDe(a) + ' de 20' : ''} · Compromisos: ${(a.compromisos || []).length} de ${P.compromisos.length}</p>
  <div class="field"><label for="f-modulo_actual">Dónde está</label><select id="f-modulo_actual">${P.modulos.map((m) => `<option value="${m.n}" ${+a.modulo_actual === m.n ? 'selected' : ''}>M${m.n} · ${esc(m.nombre)}</option>`).join('')}</select></div>
  <div class="field"><label>Clases asignadas</label><small>Toca para asignar o sacar.</small>
    ${P.modulos.map((m) => `<div class="lessons" style="margin-bottom:4px"><span class="muted small" style="border:0;padding-left:0">M${m.n}</span>${m.clases.map((c) => `<button type="button" class="cl" data-cl="${esc(c)}" aria-pressed="${(a.clases_asignadas || []).includes(c)}">${esc(c)}</button>`).join('')}</div>`).join('')}
  </div>
  <h3>Progreso</h3>
  <div class="grid g-3">
    <div class="field"><label for="f-confianza_inicio">Confianza al empezar (1-10)</label><input id="f-confianza_inicio" type="number" min="1" max="10" value="${v('confianza_inicio')}"></div>
    <div class="field"><label for="f-confianza_hoy">Confianza hoy (1-10)</label><input id="f-confianza_hoy" type="number" min="1" max="10" value="${v('confianza_hoy')}"></div>
    <div class="field"><label for="f-audio_inicio">Audio de punto de partida</label><input id="f-audio_inicio" type="date" value="${v('audio_inicio')}"></div>
  </div>
  <div class="field"><label for="f-drive_url">Link a su carpeta de Drive</label><input id="f-drive_url" type="url" value="${v('drive_url')}" placeholder="https://drive.google.com/…"></div>
  <input type="checkbox" id="f-activa" hidden ${a.activa !== false ? 'checked' : ''}>
  <div class="note small" style="margin:6px 0">${a.activa !== false
    ? `<b>Alumna activa.</b> Si terminó o se dio de baja: <button type="button" class="btn ghost sm" id="f-baja" data-mail="${esc(a.email || '')}">Dar de baja</button> <span class="muted">(deja de entrar a la app y pierde la comunidad de goSkalo; su carpeta de Drive no se toca)</span>`
    : `<b>Dada de baja:</b> no puede entrar a la app ni a la comunidad. <button type="button" class="btn ghost sm" id="f-reactivar" data-mail="${esc(a.email || '')}">Reactivarla</button>`}</div>
  <div class="row"><button class="btn" type="submit">Guardar cambios</button><span class="muted small">Onboarding: ${(a.onboarding || []).length} de ${onbDe(a).checklist.length}</span></div>
</form>
<section class="card">
  <h3>Documentos</h3><p class="muted small">Su Acuerdo de Trabajo firmado, su Starting Point, su plan de acción. Ella los ve en “Mi progreso”.</p>
  ${docs.length ? `<ul class="dates">${docs.map((d) => `<li><b>${esc((P.tiposDoc.find((x) => x[0] === d.tipo) || [, 'Documento'])[1])}</b><span><button type="button" class="linkbtn" data-archivo="${esc(d.path)}">${esc(d.nombre)}</button> <button type="button" class="linkbtn small" data-deldoc="${d.id}">Quitar</button></span></li>`).join('')}</ul>` : '<p class="muted small">Sin documentos.</p>'}
  <form class="editrow" id="adform"><select id="ad-tipo">${P.tiposDoc.map(([v2, l]) => `<option value="${v2}">${l}</option>`).join('')}</select><input type="file" id="ad-file" accept=".pdf,image/*,.doc,.docx"><button class="btn sm" type="submit">Subir</button></form>
</section>
<section class="card">
  <div class="row between"><h3>Tareas extra de la semana</h3><button class="linkbtn small" id="limpiar">Borrar las hechas</button></div>
  <ul class="tasks">${t.map((x) => `<li><div class="fbitem" style="flex-direction:row;align-items:center;justify-content:space-between"><span>${x.hecha ? '✓ ' : ''}<b>${esc(x.texto)}</b>${x.donde ? '<br><span class="muted small">' + esc(x.donde) + '</span>' : ''}</span><button type="button" class="linkbtn small" data-deltarea="${x.id}">Quitar</button></div></li>`).join('') || '<li class="muted small">Sin tareas.</li>'}</ul>
  <form class="editrow" id="tform"><input type="text" id="t-texto" placeholder="Tarea (ej.: Ver la clase Dar un update)"><input type="text" id="t-donde" placeholder="Dónde / detalle (opcional)"><button class="btn sm" type="submit">Agregar</button></form>
</section>
<form class="card" id="fbform" novalidate>
  <h3>Feedback de un audio o archivo</h3>
  <p class="muted small">¿Te mandó un audio por WhatsApp o un documento por mail? Súbelo acá: queda en su espacio y en tu Bandeja. Con «Borrador con IA» la app lo transcribe y te arma el feedback con tu criterio (pronunciación incluida). Tú lo revisas y lo envías.</p>
  <input type="text" id="fb-tit" placeholder="Qué es (ej.: Audio de su update del lunes)">
  <textarea id="fb-texto" rows="2" placeholder="Contexto para el feedback (opcional): qué quería practicar, para qué reunión…"></textarea>
  <input type="file" id="fb-file" accept="audio/*,video/*,.pdf,.txt,image/*">
  <button class="btn sm" type="submit">Llevar a mi Bandeja</button>
</form>
<section class="card">
  <h3>Patrones de error</h3>
  ${pat.map((x) => `<div class="editrow" data-pat="${x.id}"><span>${esc(x.patron)} <span class="muted small">· ${esc(x.tipo)}</span></span><select class="pat-estado">${['Practicando', 'Resuelto'].map((o) => `<option ${x.estado === o ? 'selected' : ''}>${o}</option>`).join('')}</select><button type="button" class="linkbtn small pat-del">Quitar</button></div>`).join('') || '<p class="muted small">Sin patrones cargados.</p>'}
  <form class="editrow" id="patform"><input type="text" id="pa-patron" placeholder="Patrón (ej.: each + singular)"><select id="pa-tipo"><option>Fosilizado</option><option>Falta de base</option><option>Falso amigo</option></select><button class="btn sm" type="submit">Agregar</button></form>
</section>`;
      }
      return `<div class="head"><div><span class="eyebrow">Panel de Flor</span><h1>Alumnas</h1></div><span class="pill">${al.filter((x) => x.activa !== false && x.rol !== 'admin').length} activas</span></div>
<div class="grid" style="grid-template-columns:minmax(0,280px) minmax(0,1fr);align-items:start" id="agrid">
  <div class="grid">
    <form class="card" id="invform" novalidate><h3>Agregar alumna nueva</h3><p class="muted small">Completas esto y la app hace todo sola: le crea su usuario y su carpeta de Drive (compartida con ella), le da acceso a la comunidad AT WORK en goSkalo y le manda el mail de bienvenida desde tu cuenta, contigo en copia oculta.</p>
      <input type="text" id="inv-nombre" placeholder="Nombre y apellido"><input type="text" id="inv-apodo" placeholder="Apodo (cómo la llamas: Bren, Lau…)"><input type="email" id="inv-email" placeholder="Mail">
      <select id="inv-formato"><option value="1:1">Private (clase 1:1 semanal)</option><option value="LAB">Lab (grupal)</option></select>
      <input type="text" id="inv-horario" placeholder="Día y horario de su clase (solo Private, ej.: martes 10:00)">
      <input type="email" id="inv-gmail" placeholder="Gmail para su carpeta de Drive (solo si su mail no es de Google)">
      <input type="url" id="inv-drive" placeholder="Link de su carpeta de Drive (si lo dejas vacío, la app se la crea)">
      <input type="text" id="inv-pw" placeholder="Contraseña provisoria"><button class="btn sm" type="submit">Crear alumna y mandarle todo</button>
      <div id="inv-ok" hidden class="note small"></div></form>
    ${st._pend && st._pend.length ? `<section class="card" id="pendcard"><h3>Por crear (${st._pend.length})</h3><p class="muted small">Ya están cargadas con su formato, su carpeta, sus weeklies y tu ficha. Toca «Crear» y mándale el mensaje: cuando entre, ve todo lo suyo.</p>
      <div class="alist">${st._pend.map((x) => `<div class="editrow" data-pend="${esc(x.email)}"><span>${esc(x.nombre)}<br><span class="muted small">${esc(x.datos && x.datos.formato === 'LAB' ? 'Lab' : 'Private')} · ${esc(x.email)}</span></span><button type="button" class="btn sm pend-crear">Crear</button></div>`).join('')}</div></section>` : ''}
    <div class="alist" id="alist">${al.map((x) => `<button type="button" data-a="${x.id}" ${String(x.id) === sel ? 'aria-current="true"' : ''}><span>${esc(x.nombre || x.email)}${x.activa === false ? ' <span class="muted small">(inactiva)</span>' : ''}${esFlor() && claseDe(x) ? ` <span class="pill small">hoy ${hora(claseDe(x).inicio)}</span>` : ''}</span><span class="muted small">${esc(x.formato || '')}</span></button>`).join('')}</div>
  </div>
  <div class="grid" style="align-content:start">${det}</div>
</div>`;
    },
    mount(sel) {
      montarNotas();
      montarOk(() => st._hoyA);
      if (window.matchMedia('(max-width:860px)').matches) $('#agrid').style.gridTemplateColumns = '1fr';
      $$('[data-a]').forEach((b) => (b.onclick = () => (location.hash = 'alumnas/' + b.dataset.a)));
      const genPw = () => 'atwork-' + Math.random().toString(36).slice(2, 7);
      $('#inv-pw').value = genPw();
      const mensajeAlta = (nom, em, pw) => 'Hola' + (nom ? ' ' + nom.split(' ')[0] : '') + '! Ya tienes tu espacio de AT WORK 🎉\nEntra acá: ' + location.origin + location.pathname + '\nMail: ' + em + '\nContraseña provisoria: ' + pw + '\nCuando entres, ve a "Empieza acá" y crea tu propia contraseña.';
      const mostrarMsg = (ok, msg) => {
        ok.hidden = false;
        ok.innerHTML = '<b>Mándale esto por WhatsApp:</b><pre style="white-space:pre-wrap;font:inherit;margin:6px 0">' + esc(msg) + '</pre><button type="button" class="btn sm">Copiar mensaje</button> <a class="btn ghost sm" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(msg) + '">Abrir WhatsApp</a>';
        ok.querySelector('button').onclick = () => navigator.clipboard && navigator.clipboard.writeText(msg).then(() => toast('Copiado'));
      };
      $$('[data-pend] .pend-crear').forEach((b) => (b.onclick = async () => {
        const fila = b.closest('[data-pend]'), em = fila.dataset.pend, x = st._pend.find((p) => p.email === em), pw = genPw();
        b.disabled = true;
        try {
          await intentar(() => DB.invitar(em, x.nombre, pw), 'Cuenta creada');
          const ok = document.createElement('div'); ok.className = 'note small';
          fila.after(ok); fila.querySelector('button').remove();
          mostrarMsg(ok, mensajeAlta(x.nombre, em, pw));
          st._pend = st._pend.filter((p) => p.email !== em);
        } catch (er) { b.disabled = false; }
      }));
      $('#invform').onsubmit = async (e) => {
        e.preventDefault();
        const em = $('#inv-email').value.trim(), nom = $('#inv-nombre').value.trim(), pw = $('#inv-pw').value.trim();
        if (!em) return toast('Escribe el mail.', true);
        const btn = $('#invform button[type=submit]'); btn.disabled = true;
        try {
          const dr = $('#inv-drive').value.trim();
          if (dr && !/drive\.google\.com/.test(dr)) { toast('El link de Drive tiene que ser de drive.google.com', true); btn.disabled = false; return; }
          const formato = $('#inv-formato').value, horario = $('#inv-horario').value.trim();
          if (formato === '1:1' && !horario && !confirm('No pusiste el día y horario de su clase. ¿Seguimos igual?')) { btn.disabled = false; return; }
          btn.textContent = 'Creando y mandando todo…';
          const nueva = await intentar(() => DB.invitar(em, nom, pw, dr, { completa: true, apodo: $('#inv-apodo').value.trim(), formato, horario, gmail_drive: $('#inv-gmail').value.trim() }));
          // Resumen de lo que hizo la app (Flor, 09/12): qué salió y qué le queda a ella.
          const est = (v, ok, no, sin) => (v === 'ok' ? '✅ ' + ok : v === 'sin_configurar' ? '⚠️ ' + sin : '❌ ' + no);
          const ok = $('#inv-ok'); ok.hidden = false;
          ok.innerHTML = '<b>' + esc(nom || em) + ' ya está dada de alta.</b><ul style="margin:6px 0 0 18px">'
            + '<li>✅ Usuario en la app (' + (formato === 'LAB' ? 'Lab' : 'Private') + ')</li>'
            + '<li>' + (nueva && nueva.drive ? '✅ Carpeta de Drive creada y compartida con ella' : '❌ No pude crear su carpeta de Drive: pégala en su ficha') + '</li>'
            + '<li>' + est(nueva && nueva.goskalo, 'Acceso a la comunidad AT WORK en goSkalo (le llega su mail de acceso)', 'goSkalo no respondió: dale acceso a la comunidad a mano', 'Falta conectar goSkalo: dale acceso a la comunidad a mano') + '</li>'
            + '<li>' + est(nueva && nueva.mail, 'Mail de bienvenida enviado (tú vas en copia oculta)', 'No se pudo mandar el mail de bienvenida: mándale el mensaje de abajo', 'El mail automático no está conectado: mándale el mensaje de abajo') + '</li></ul>';
          if (!(nueva && nueva.mail === 'ok')) { const extra = document.createElement('div'); ok.appendChild(extra); mostrarMsg(extra, mensajeAlta(nom, em, pw)); }
          $('#inv-drive').value = ''; $('#inv-apodo').value = ''; $('#inv-horario').value = ''; $('#inv-gmail').value = '';
          $('#inv-email').value = ''; $('#inv-nombre').value = ''; $('#inv-pw').value = genPw();
          const lista = await DB.alumnas();
          $('#alist').innerHTML = lista.filter((x) => x.rol !== 'admin' || DB.demo).map((x) => `<button type="button" data-a="${x.id}"><span>${esc(x.nombre || x.email)}</span><span class="muted small">${esc(x.formato || '')}</span></button>`).join('');
          $$('[data-a]').forEach((b) => (b.onclick = () => (location.hash = 'alumnas/' + b.dataset.a)));
        } catch (er) { /* ya avisó */ }
        btn.disabled = false; btn.textContent = 'Crear alumna y mandarle todo';
      };
      const a = st._alumna; if (!a || String(a.id) !== sel) return;
      const aid = a.id;
      $('#fbform').onsubmit = async (e) => {
        e.preventDefault();
        const file = $('#fb-file').files[0];
        if (!file) return toast('Elige el audio o el archivo.', true);
        if (file.size > 50 * 1024 * 1024) return toast('El archivo pesa más de 50 MB.', true);
        const btn = $('#fbform button[type=submit]'); btn.disabled = true; btn.textContent = 'Subiendo…';
        try {
          await intentar(async () => {
            const archivo = await DB.subirArchivo(file, 'feedback', aid);
            await DB.pedidoDeFlor({ alumna_id: aid, tipo: /^(audio|video)\//.test(file.type) ? 'audio' : 'tarea', titulo: $('#fb-tit').value.trim() || file.name, texto: $('#fb-texto').value.trim(), archivo, archivo_nombre: file.name });
          }, 'Listo, está en tu Bandeja');
          location.hash = 'bandeja/pedidos';
        } catch (er) { btn.disabled = false; btn.textContent = 'Llevar a mi Bandeja'; }
      };
      $$('.cl').forEach((b) => (b.onclick = () => b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true')));
      // Baja / reactivar (Flor, 09/12): app bloqueada + comunidad de goSkalo, en un toque.
      [['#f-baja', false], ['#f-reactivar', true]].forEach(([sel, re]) => { const b = $(sel); if (!b) return; b.onclick = async () => {
        if (!re && !confirm('¿Dar de baja a esta alumna? Deja de entrar a la app y pierde la comunidad de goSkalo. Se puede reactivar después.')) return;
        b.disabled = true;
        try { const r = await intentar(() => DB.darDeBaja(b.dataset.mail, re)); toast(`${re ? 'Reactivada' : 'Dada de baja'} · app: ${r.app || '?'} · goSkalo: ${r.goskalo === 'ok' ? 'ok' : r.goskalo === 'sin_configurar' ? 'falta conectar' : 'error'}`); ruta(); }
        catch (er) { b.disabled = false; }
      }; });
      $('#aform').onsubmit = async (e) => {
        e.preventDefault();
        const g = (k) => $('#f-' + k).value.trim();
        const n = (k) => { const x = parseInt(g(k), 10); return isNaN(x) ? null : Math.min(10, Math.max(1, x)); };
        const c = {
          nombre: g('nombre'), formato: g('formato'), trabajo: g('trabajo'), objetivo: g('objetivo'),
          foco_titulo: g('foco_titulo'), foco_texto: g('foco_texto'), modulo_actual: +g('modulo_actual'),
          clases_asignadas: $$('.cl[aria-pressed="true"]').map((b) => b.dataset.cl),
          confianza_inicio: n('confianza_inicio'), confianza_hoy: n('confianza_hoy'), audio_inicio: g('audio_inicio') || null,
          drive_url: g('drive_url'), activa: $('#f-activa').checked, fecha_inicio: g('fecha_inicio') || null,
          horario_clase: g('horario_clase'), link_clase: g('link_clase')
        };
        if ($('#f-sin_clases_hasta')) c.sin_clases_hasta = g('sin_clases_hasta') || null;
        if ($('#f-apodo')) c.apodo = g('apodo') || null;
        await intentar(() => Promise.all([DB.actualizarPerfil(aid, c), DB.guardarFicha(aid, $('#f-ficha').value)]), 'Guardado');
        if (aid === st.perfil.id) Object.assign(st.perfil, c);
      };
      $('#adform').onsubmit = async (e) => {
        e.preventDefault(); const f = $('#ad-file').files[0]; if (!f) return toast('Elige un archivo.', true);
        const b = $('#adform button'); b.disabled = true; b.textContent = 'Subiendo…';
        try { await intentar(() => DB.subirDocumento(aid, f, $('#ad-tipo').value, f.name), 'Documento subido'); ruta(); }
        catch (er) { b.disabled = false; b.textContent = 'Subir'; }
      };
      $$('[data-deldoc]').forEach((b) => (b.onclick = async () => {
        const d = (st._docs || []).find((x) => String(x.id) === b.dataset.deldoc); if (!d || !confirm('¿Quitar este documento?')) return;
        await intentar(() => DB.borrarDocumento(d), 'Documento quitado'); ruta();
      }));
      $('#tform').onsubmit = async (e) => {
        e.preventDefault(); const tx = $('#t-texto').value.trim(); if (!tx) return;
        await intentar(() => DB.crearTarea(aid, tx, $('#t-donde').value.trim(), Date.now() % 1e9)); ruta();
      };
      $$('[data-deltarea]').forEach((b) => (b.onclick = async () => { await intentar(() => DB.borrarTarea(+b.dataset.deltarea || b.dataset.deltarea)); ruta(); }));
      $('#limpiar').onclick = async () => { await intentar(() => DB.borrarTareasHechas(aid), 'Listo'); ruta(); };
      $$('[data-pat]').forEach((r) => {
        const pid = +r.dataset.pat || r.dataset.pat;
        $('.pat-estado', r).onchange = (e) => intentar(() => DB.actualizarPatron(pid, { estado: e.target.value }), 'Guardado').catch(() => {});
        $('.pat-del', r).onclick = async () => { await intentar(() => DB.borrarPatron(pid)); ruta(); };
      });
      $('#patform').onsubmit = async (e) => {
        e.preventDefault(); const tx = $('#pa-patron').value.trim(); if (!tx) return;
        await intentar(() => DB.crearPatron(aid, tx, $('#pa-tipo').value, 'Practicando')); ruta();
      };
    }
  };

  // ---------- Programa (ajustes generales) ----------
  V.ajustes = {
    async html() {
      const nuevo = labAlDia();
      if (nuevo) { try { await DB.guardarPrograma({ proximo_lab: nuevo }); st.programa.proximo_lab = nuevo; } catch (e) { st.programa.proximo_lab = nuevo; } }
      const l = lab(), k = links(), pr = st.programa;
      const inp = (id, lab_, val, ph = '', type = 'text') => `<div class="field"><label for="${id}">${lab_}</label><input id="${id}" type="${type}" value="${esc(val || '')}" placeholder="${esc(ph)}"></div>`;
      return `<div class="head"><div><span class="eyebrow">Panel de Flor</span><h1>Programa</h1></div></div>
<p class="muted intro">Lo que cargas acá lo ven todas tus alumnas (y lo sabe Flor AI). Las clases y módulos se editan en <code>app/programa.js</code>.</p>
<form class="grid" id="prform" novalidate>
  <section class="card feature unica"><span class="eyebrow">Tu próximo lab</span>
    <h2>${esc(l.fecha || '')} · 15:30</h2>
    <p class="small">${l.tema ? '<b>Tema:</b> ' + esc(l.tema) : 'Todavía no tiene tema: se arma solo los jueves a la mañana.'}</p>${l.porque ? `<p class="small muted">Por qué: ${esc(l.porque)}</p>` : ''}
    <div class="row" style="gap:8px;flex-wrap:wrap">${url(l.material) ? `<a class="btn" href="${esc(l.material)}" target="_blank" rel="noopener">🎬 Abrir todo para darlo</a>` : ''}<a class="btn ${url(l.material) ? 'ghost sm' : ''}" href="${esc(l.link || MEET_LAB)}" target="_blank" rel="noopener">Entrar al Meet</a></div>
  </section>
  <section class="card"><h3>Próximo lab · lo que ven tus alumnas</h3>
    <div class="grid g-2e">${inp('l-fecha', 'Fecha', l.fecha, 'Sábado 14 de noviembre')}${inp('l-horario', 'Horario', l.horario, HORARIO_LAB)}</div>
    ${inp('l-tema', 'Tema', l.tema, 'Small talk después de una capacitación')}${inp('l-link', 'Link de Meet', l.link, MEET_LAB, 'url')}
    ${inp('l-material', 'Material listo para darlo (carpeta con playbook, deck y guion) · solo lo ves vos', l.material, 'https://drive.google.com/drive/folders/…', 'url')}
  </section>
  <section class="card"><h3>Links</h3>
    ${inp('k-plataforma', 'Plataforma con las clases grabadas', k.plataforma, 'https://academy.breakingbarriers.site', 'url')}
    ${inp('k-reservar', 'Reservar 1:1', k.reservar, 'https://calendly.com/…', 'url')}
    ${inp('k-comunidad', 'Comunidad de WhatsApp', k.comunidad, 'https://chat.whatsapp.com/…', 'url')}
    ${inp('k-whatsapp_flor', 'Tu WhatsApp', k.whatsapp_flor, 'https://wa.me/54911…', 'url')}
  </section>
  <section class="card"><h3>Fechas importantes</h3>
    <div class="field"><label for="fechas">Una por línea: cuándo | qué</label><textarea id="fechas" rows="5" placeholder="Sáb 7 nov | Lab · 18:00 Argentina">${esc((pr.fechas || []).map((f) => f.cuando + ' | ' + f.que).join('\n'))}</textarea></div>
  </section>
  <section class="card"><h3>Aviso para todas</h3>
    <div class="field"><label for="aviso">Aparece arriba de “Mi semana”. Déjalo vacío para no mostrar nada.</label><textarea id="aviso" rows="2">${esc(pr.aviso || '')}</textarea></div>
  </section>
  <div class="row"><button class="btn" type="submit">Guardar</button></div>
</form>`;
    },
    mount() {
      $('#prform').onsubmit = async (e) => {
        e.preventDefault();
        const g = (id) => $('#' + id).value.trim();
        const c = {
          proximo_lab: { iso: (st.programa.proximo_lab || {}).iso || proximoSabado().iso, fecha: g('l-fecha'), horario: g('l-horario'), tema: g('l-tema'), link: g('l-link'), material: g('l-material') },
          links: { plataforma: g('k-plataforma'), reservar: g('k-reservar'), comunidad: g('k-comunidad'), whatsapp_flor: g('k-whatsapp_flor') },
          fechas: g('fechas').split('\n').map((x) => x.split('|')).filter((x) => x[0].trim()).map(([a, b]) => ({ cuando: a.trim(), que: (b || '').trim() })),
          aviso: g('aviso')
        };
        await intentar(() => DB.guardarPrograma(c), 'Guardado');
        Object.assign(st.programa, c);
      };
    }
  };

  boot();
})();
