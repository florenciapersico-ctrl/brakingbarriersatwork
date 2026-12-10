// Capa de datos de la app. Dos versiones con las mismas funciones:
//  - Supabase (la real), cuando config.js tiene la URL y la clave pública.
//  - Demo (en este navegador, con datos de ejemplo), cuando config.js está vacío o la URL tiene ?demo.
(function () {
  const cfg = window.ATW_CONFIG || {};
  const DEMO = !cfg.SUPABASE_URL || !cfg.SUPABASE_ANON_KEY || /[?&]demo\b/.test(location.search);

  function lunes(d = new Date()) {
    const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const dia = (x.getDay() + 6) % 7; // 0 = lunes
    x.setDate(x.getDate() - dia);
    return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
  }

  // ======================= Supabase =======================
  function supa() {
    const sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'implicit' }
    });
    const ok = ({ data, error }) => { if (error) throw new Error(error.message); return data; };
    let uid = null;
    const fn = cfg.SUPABASE_URL.replace(/\/$/, '') + '/functions/v1/flor-ai';

    // La sesión se renueva sola, pero si la pestaña quedó abierta (o la compu dormida) el token puede estar vencido:
    // lo renovamos antes de llamar a la función y, si igual da 401, renovamos y reintentamos una vez (Flor, 17/11).
    async function token(forzar) {
      const { data } = await sb.auth.getSession();
      const s = data.session;
      if (!s) return null;
      if (forzar || !s.expires_at || s.expires_at * 1000 - Date.now() < 120000) {
        const { data: r } = await sb.auth.refreshSession();
        if (r && r.session) return r.session.access_token;
      }
      return s.access_token;
    }
    async function llamar(body, url) {
      const ir = async (t) => fetch(url || fn, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: cfg.SUPABASE_ANON_KEY, Authorization: 'Bearer ' + t }, body: JSON.stringify(body) });
      let r = await ir(await token());
      if (r.status === 401) {
        const t = await token(true);
        if (t) r = await ir(t);
      }
      return r;
    }
    async function errorDe(r) { try { const j = await r.json(); return j.error || ('Error ' + r.status); } catch (e) { return 'Error ' + r.status; } }

    return {
      demo: false, lunes,
      // ---- sesión ----
      async sesion() { const { data } = await sb.auth.getSession(); uid = data.session ? data.session.user.id : null; return data.session; },
      onAuth(cb) { sb.auth.onAuthStateChange((ev, s) => { uid = s ? s.user.id : null; cb(ev, s); }); },
      async login(email, clave) { ok(await sb.auth.signInWithPassword({ email, password: clave })); },
      async logout() { await sb.auth.signOut(); },
      async recuperar(email) { ok(await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname })); },
      async cambiarClave(clave) { ok(await sb.auth.updateUser({ password: clave })); },

      // ---- alumna ----
      async miPerfil() { return ok(await sb.from('perfiles').select('*').eq('id', uid).single()); },
      async marcarCoaches(si) { ok(await sb.rpc('marcar_coaches', { p_instalados: !!si })); },
      async guardarMiPerfil(c) { ok(await sb.rpc('guardar_mi_perfil', { p_nombre: c.nombre ?? null, p_objetivo: c.objetivo ?? null, p_onboarding: c.onboarding ?? null, p_camino: c.camino_hecho ?? null, p_compromisos: c.compromisos ?? null, p_modulo: c.modulo_actual ?? null, p_sentir: c.sentir_inicio ?? null })); },
      // ---- archivos y documentos (bucket privado "atwork", carpeta = id de la alumna) ----
      async subirArchivo(file, carpeta, a = uid) {
        const limpio = file.name.normalize('NFD').replace(/[^\w.\-]+/g, '_').slice(-80);
        const path = a + '/' + carpeta + '/' + Date.now() + '-' + limpio;
        ok(await sb.storage.from('atwork').upload(path, file, { contentType: file.type || undefined }));
        return path;
      },
      async urlArchivo(path) { if (/^https?:\/\//.test(path || '')) return path; const d = ok(await sb.storage.from('atwork').createSignedUrl(path, 3600)); return d.signedUrl; },
      async documentos(a = uid) { return ok(await sb.from('documentos').select('*').eq('alumna_id', a).order('creado', { ascending: false })); },
      async agregarDocumento(tipo, nombre, path, a = uid) { ok(await sb.from('documentos').insert({ alumna_id: a, tipo, nombre, path })); },
      async subirDocumento(a, file, tipo, nombre) {
        const path = await this.subirArchivo(file, 'documentos', a);
        const d = ok(await sb.from('documentos').insert({ alumna_id: a, tipo, nombre: nombre || file.name, path }).select().single());
        this.copiarDrive({ path, tipo, nombre: nombre || file.name, tabla: 'documentos', id: d.id });
      },
      // Copia a la carpeta de Drive de la alumna (si Flor lo configuró). Nunca frena a la alumna si falla.
      // Copia de seguridad diaria de toda la app (la hace la función; acá solo se dispara, una vez por día y por navegador).
      async backupDiario() { try { const k = 'atw-backup', hoy = new Date().toISOString().slice(0, 10); if (localStorage.getItem(k) === hoy) return; const r = await llamar({ modo: 'backup' }); if (r.ok) localStorage.setItem(k, hoy); } catch (e) { /* nunca frena la app */ } },
      async copiarDrive(q) { try { const r = await llamar({ modo: 'drive', ...q }); return r.ok ? r.json() : null; } catch (e) { return null; } },
      async borrarDocumento(d) { await sb.storage.from('atwork').remove([d.path]); ok(await sb.from('documentos').delete().eq('id', d.id)); },
      async tareas(a = uid) { return ok(await sb.from('tareas').select('*').eq('alumna_id', a).order('orden').order('id')); },
      async marcarTarea(id, hecha) { ok(await sb.rpc('marcar_tarea', { p_id: id, p_hecha: hecha })); },
      async weeklies(a = uid) { return ok(await sb.from('weekly').select('*').eq('alumna_id', a).order('semana', { ascending: false }).limit(30)); },
      async guardarWeekly(semana, respuestas, enviar) {
        // Nunca se guarda un weekly fechado en una semana futura: va siempre a la semana en curso.
        if (semana > lunes()) semana = lunes();
        const fila = { alumna_id: uid, semana, respuestas };
        if (enviar) fila.enviado_en = new Date().toISOString();
        const w = ok(await sb.from('weekly').upsert(fila, { onConflict: 'alumna_id,semana' }).select('id').single());
        if (enviar && w) llamar({ modo: 'auto', weekly_id: w.id }).catch(() => {});
      },
      // Solo los resúmenes que Flor ya mandó cuentan como «resumen enviado» (Flor, 25/11: los borradores los revisa y los manda ella desde la Bandeja).
      async todosResumenes() { try { return ok(await sb.from('resumenes').select('alumna_id, fecha, asunto, texto, creado').eq('estado', 'enviado').order('fecha', { ascending: false }).limit(1000)); } catch (e) { return []; } },
      async resumenes(a = uid) { try { return ok(await sb.from('resumenes').select('*').eq('alumna_id', a).eq('estado', 'enviado').order('fecha', { ascending: false }).limit(60)); } catch (e) { return []; } },
      async resumenesRevisar() { const desde = new Date(Date.now() - 7 * 864e5).toISOString(); return ok(await sb.from('resumenes').select('id, alumna_id, fecha, asunto, texto, estado, enviado_en, editado, creado').or('estado.eq.borrador,enviado_en.gte.' + desde).order('fecha', { ascending: false }).limit(80)); },
      async guardarResumen(id, texto) { ok(await sb.from('resumenes').update({ texto, editado: new Date().toISOString() }).eq('id', id)); },
      async enviarResumen(id, texto, html) { const r = await sb.rpc('enviar_resumen', { p_id: id, p_texto: texto, p_html: html }); if (r.error) throw new Error(String(r.error.message || '').replace(/^.*?No se pudo/, 'No se pudo') || 'No se pudo enviar.'); return r.data; },
      async resumenYaEnviado(id) { ok(await sb.from('resumenes').update({ estado: 'enviado', enviado_en: new Date().toISOString() }).eq('id', id)); },
      // Lo filtrado (repetidos, grabaciones viejas) no es una entrega: no se le muestra (Flor, 23/11).
      async pedidos(a = uid) { return ok(await sb.from('pedidos').select('*').eq('alumna_id', a).neq('estado', 'filtrado').order('creado', { ascending: false }).limit(50)); },
      async crearPedido(p) {
        const x = ok(await sb.from('pedidos').insert({ ...p, alumna_id: uid }).select().single());
        llamar({ modo: 'auto', pedido_id: x.id }).catch(() => {});
        if (p.archivo) this.copiarDrive({ path: p.archivo, tipo: p.tipo, nombre: p.archivo_nombre, tabla: 'pedidos', id: x.id });
        return x;
      },
      async patrones(a = uid) { return ok(await sb.from('patrones').select('*').eq('alumna_id', a).order('id')); },
      async programa() { return ok(await sb.from('programa').select('*').eq('id', 1).single()); },

      // ---- chats ----
      async chats() { return ok(await sb.from('chats').select('*').eq('alumna_id', uid).order('creado', { ascending: false }).limit(60)); },
      async crearChat(coach) { return ok(await sb.from('chats').insert({ alumna_id: uid, coach }).select().single()); },
      async borrarChat(id) { ok(await sb.from('chats').delete().eq('id', id)); },
      async mensajes(chatId) { return ok(await sb.from('mensajes').select('*').eq('chat_id', chatId).order('id')); },
      async enviar(chatId, mensaje, onDelta) {
        const r = await llamar({ chat_id: chatId, mensaje });
        if (!r.ok) throw new Error(await errorDe(r));
        const lector = r.body.getReader(), dec = new TextDecoder();
        let todo = '';
        for (;;) { const { done, value } = await lector.read(); if (done) break; todo += dec.decode(value, { stream: true }); onDelta(todo); }
        return todo;
      },

      // ---- admin (Flor) ----
      async alumnas() { return ok(await sb.from('perfiles').select('*').order('nombre')); },
      async actualizarPerfil(id, c) { ok(await sb.from('perfiles').update(c).eq('id', id)); },
      // Baja (Flor, 09/12): bloquea la app y le quita la comunidad de goSkalo. «reactivar» lo deshace.
      async darDeBaja(email, reactivar) {
        const r = await llamar({ modo: reactivar ? 'reactivar' : 'baja', email });
        if (!r.ok) throw new Error(await errorDe(r));
        return r.json().catch(() => ({}));
      },
      async invitar(email, nombre, password, drive_url, extra) {
        const r = await llamar({ modo: 'invitar', email, nombre, password, drive_url: drive_url || '', redirect: location.origin + location.pathname, ...(extra || {}) });
        if (!r.ok) throw new Error(await errorDe(r));
        return r.json().catch(() => ({}));
      },
      async pedidoDeFlor(p) {
        const x = ok(await sb.from('pedidos').insert({ ...p, estado: 'pendiente' }).select().single());
        llamar({ modo: 'auto', pedido_id: x.id }).catch(() => {});
        return x;
      },
      async borradores() { return ok(await sb.from('borradores').select('tabla,ref,datos')); },
      // Guarda lo que Flor edita en un borrador (23/11), para que no se pierda ni lo pise la IA.
      async guardarBorrador(tabla, ref, datos) {
        const up = ok(await sb.from('borradores').update({ datos, creado: new Date().toISOString() }).eq('tabla', tabla).eq('ref', ref).select('ref'));
        if (!up || !up.length) ok(await sb.from('borradores').insert({ tabla, ref, datos }));
      },
      async habitos(desde) { return ok(await sb.from('habitos_flor').select('*').gte('fecha', desde)); },
      // Lo de hoy + el video de YouTube de la semana (se carga un día y vale para toda la semana).
      async hoyFlor(f) {
        const [d, y] = await Promise.all([sb.from('hoy_flor').select('*').eq('fecha', f).not('clave', 'like', 'lab:%').order('orden'), sb.from('hoy_flor').select('*').like('clave', 'youtube:%').gte('fecha', lunes(new Date(f + 'T12:00:00'))).lte('fecha', f).order('fecha', { ascending: false })]);
        const L = ok(d) || [];
        const yt = (y.data || []).find((x) => !L.some((z) => z.clave === x.clave));
        return yt ? L.concat(yt) : L;
      },
      // La semana de contenido completa (Flor, 18/11: «me tiene que aparecer toda la semana ya lista, no solo lo que toca en el día»).
      async contenidoRango(desde, hasta) {
        return ok(await sb.from('hoy_flor').select('*').gte('fecha', desde).lte('fecha', hasta).or('clave.like.pieza:%,clave.like.historias:%,clave.like.youtube:%,clave.like.email:%,clave.like.semana:%,clave.like.publicado:%').order('fecha').order('orden'));
      },
      // Carruseles (Flor, 25/11): el diseño de cada pieza vive en hoy_flor.carrusel; las fotos nuevas, en el bucket público 'carruseles'.
      async editarPieza(fecha, clave, cambios) { const d = ok(await sb.from('hoy_flor').update({ ...cambios, actualizado: new Date().toISOString() }).eq('fecha', fecha).eq('clave', clave).select('clave')); if (!d || !d.length) throw new Error('No encontré la pieza'); },
      async guardarCarrusel(fecha, clave, carrusel) { ok(await sb.from('hoy_flor').update({ carrusel, actualizado: new Date().toISOString() }).eq('fecha', fecha).eq('clave', clave).select('clave')); },
      async fotosCarrusel() { return ok(await sb.from('fotos_carrusel').select('*').eq('excluir', false).order('creado')); },
      async subirFotoCarrusel(blob, nombre, ancho, alto, tipo) {
        const archivo = 'subida-' + Date.now() + '-' + (String(nombre || 'foto').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\.[a-z0-9]+$/, '').replace(/[^a-z0-9]+/g, '-').slice(0, 40) || 'foto') + '.jpg';
        ok(await sb.storage.from('carruseles').upload(archivo, blob, { contentType: 'image/jpeg' }));
        const url = sb.storage.from('carruseles').getPublicUrl(archivo).data.publicUrl;
        const meta = { archivo, url, tipo: tipo === 'objeto' ? 'objeto' : 'persona', ancho, alto };
        ok(await sb.from('fotos_carrusel').insert(meta));
        return meta;
      },
      // Lo que ya publicó (Flor, 25/11): el link del posteo de Instagram en ig_link. Lo que no salió del plan va como fila 'publicado:<n>' (tipo 'publicado').
      async publicados() { return ok(await sb.from('hoy_flor').select('fecha,clave,tipo,titulo,ig_link').not('ig_link', 'is', null).order('fecha', { ascending: false }).limit(300)); },
      async guardarIgLink(fecha, clave, link) { const c = { ig_link: link || null, actualizado: new Date().toISOString() }; if (link) c.hecho = true; ok(await sb.from('hoy_flor').update(c).eq('fecha', fecha).eq('clave', clave).select('clave')); },
      async agregarPublicado(fecha, titulo, link) { ok(await sb.from('hoy_flor').insert({ fecha, clave: 'publicado:' + Date.now(), tipo: 'publicado', orden: 98, titulo, ig_link: link, hecho: true, actualizado: new Date().toISOString() })); },
      async quitarPublicado(fecha, clave) { if (/^publicado:/.test(clave)) ok(await sb.from('hoy_flor').delete().eq('fecha', fecha).eq('clave', clave)); else ok(await sb.from('hoy_flor').update({ ig_link: null }).eq('fecha', fecha).eq('clave', clave)); },
      // Labs (panel de Flor): filas de hoy_flor con clave 'lab:guion' (guion + feedback) y 'lab:registro' (qué se hizo), tipo 'otro'.
      async labsFlor() { return ok(await sb.from('hoy_flor').select('*').like('clave', 'lab:%').order('fecha', { ascending: false }).limit(200)); },
      async guardarLabFlor(f, clave, c) {
        const fila = { fecha: f, clave, tipo: 'otro', orden: 99, actualizado: new Date().toISOString(), ...c };
        const r = await sb.from('hoy_flor').update(c).eq('fecha', f).eq('clave', clave).select('clave');
        if (r.error) throw new Error(r.error.message);
        if (!r.data || !r.data.length) ok(await sb.from('hoy_flor').insert(fila));
      },
      // Semáforo (migración 18): el último "latido" de cada tarea automática.
      async latidos() { try { return ok(await sb.from('latidos').select('*')) || []; } catch (e) { return null; } },
      async clasesDe(f) { try { return ok(await sb.from('hoy_flor').select('clave, titulo, inicio, hecho, enviado_en, estado').eq('fecha', f).eq('tipo', 'clase')) || []; } catch (e) { return []; } },
      async hoyHecho(f, clave, hecho) { ok(await sb.from('hoy_flor').update({ hecho, actualizado: new Date().toISOString() }).eq('fecha', f).eq('clave', clave)); },
      // Llamadas de venta (migración 25): solo Flor. null = la tabla todavía no existe.
      async llamadasVenta(desde) { try { return ok(await sb.from('llamadas_venta').select('*').gte('fecha', desde).order('fecha').order('inicio')) || []; } catch (e) { return null; } },
      async llamadasVentaPasadas(antes) { try { return ok(await sb.from('llamadas_venta').select('*').lt('fecha', antes).order('fecha', { ascending: false }).limit(30)) || []; } catch (e) { return []; } },
      async guardarLlamadaVenta(id, c) { ok(await sb.from('llamadas_venta').update({ ...c, actualizado: new Date().toISOString() }).eq('id', id)); },
      // OK de una clase: la marca como dada. La tarea "🎓 Clases del día" ve el OK, arma el resumen, se lo manda y actualiza su app.
      // Si la base todavía no tiene la columna ok_en (migración 15), guarda solo el "hecho".
      async claseOk(f, clave, on) {
        const base = { hecho: on, actualizado: new Date().toISOString() };
        const r = await sb.from('hoy_flor').update({ ...base, ok_en: on ? new Date().toISOString() : null }).eq('fecha', f).eq('clave', clave);
        if (r.error) ok(await sb.from('hoy_flor').update(base).eq('fecha', f).eq('clave', clave));
      },
      async notasClase(email) { return ok(await sb.from('clase_notas').select('*').eq('email', email).order('fecha', { ascending: false }).limit(10)); },
      async guardarNotaClase(r) { ok(await sb.from('clase_notas').upsert({ ...r, actualizado: new Date().toISOString() })); },
      async marcarHabito(fecha, hechos, minima) { ok(await sb.from('habitos_flor').upsert({ fecha, hechos, minima, actualizado: new Date().toISOString() })); },
      // Ritual de la mañana (migración 19): va en la fila del día de habitos_flor.
      async guardarRitual(fecha, ritual) { ok(await sb.from('habitos_flor').upsert({ fecha, ritual, actualizado: new Date().toISOString() })); },
      async ritualDias() { return (ok(await sb.from('habitos_flor').select('fecha, ritual').not('ritual', 'is', null).order('fecha')) || []); },
      // My Day de la alumna (migración 20): una fila por día, privada de ella.
      async miDia(desde) { return (ok(await sb.from('mi_dia').select('fecha, datos').eq('alumna_id', uid).gte('fecha', desde).order('fecha')) || []); },
      async guardarMiDia(fecha, datos) { ok(await sb.from('mi_dia').upsert({ alumna_id: uid, fecha, datos, actualizado: new Date().toISOString() })); },
      async clasesHoy() { const r = await llamar({ modo: 'clases_hoy' }); const j = await r.json().catch(() => ({})); this.errClases = j.ok ? '' : String(j.error || (r.ok ? '' : 'error ' + r.status)); return j.ok ? j.clases || [] : null; },
      async todasFichas() { try { return ok(await sb.from('fichas').select('alumna_id,texto')) || []; } catch (e) { return []; } },
      async todasTareas() { try { return ok(await sb.from('tareas').select('alumna_id,texto,hecha')) || []; } catch (e) { return []; } },
      // Nota rápida de Flor sobre una alumna (23/11): se suma con fecha a «Lo que sabes de ella», que lee el borrador de feedback.
      async notaRapida(a, texto) {
        const { data } = await sb.from('fichas').select('texto').eq('alumna_id', a).maybeSingle();
        const d = new Date(), f = String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0');
        const nuevo = (((data && data.texto) || '').trim() + '\n- (' + f + ') ' + texto.trim()).trim();
        ok(await sb.from('fichas').upsert({ alumna_id: a, texto: nuevo, actualizado: d.toISOString() }));
        return nuevo;
      },
      async clasesProximas() { const r = ok(await sb.rpc('clases_proximas')); return r && r.ok ? r.clases || [] : null; },
      async borradoresGmail() { try { const r = await llamar({ modo: 'borradores_gmail' }); const j = await r.json(); return j.borradores || []; } catch (e) { return []; } },
      async borradorMail(q) { const r = await llamar({ modo: 'borrador_mail', ...q }); const j = await r.json().catch(() => ({})); if (!r.ok || !j.ok) throw new Error(j.error || 'No se pudo armar el borrador en Gmail.'); return j; },
      async avisar(q) { try { const r = await llamar({ modo: 'avisar', link: location.origin + location.pathname, ...q }); return r.ok ? r.json() : null; } catch (e) { return null; } },
      async pendientesImportacion() { return ok(await sb.from('importacion').select('email,nombre,datos').is('aplicado', null).order('orden')); },
      async todosPedidos() { return ok(await sb.from('pedidos').select('*').order('creado', { ascending: false }).limit(200)); },
      async responderPedido(id, respuesta, correcciones) { ok(await sb.from('pedidos').update({ respuesta, correcciones, estado: 'respondido', respondido_en: new Date().toISOString() }).eq('id', id)); },
      async todosWeeklies() { return ok(await sb.from('weekly').select('*').not('enviado_en', 'is', null).order('enviado_en', { ascending: false }).limit(200)); },
      async responderWeekly(id, texto) { ok(await sb.from('weekly').update({ respuesta_flor: texto, respondido_en: new Date().toISOString() }).eq('id', id)); },
      async crearTarea(a, texto, donde, orden) { ok(await sb.from('tareas').insert({ alumna_id: a, texto, donde, orden })); },
      async actualizarTarea(id, c) { ok(await sb.from('tareas').update(c).eq('id', id)); },
      async borrarTarea(id) { ok(await sb.from('tareas').delete().eq('id', id)); },
      async borrarTareasHechas(a) { ok(await sb.from('tareas').delete().eq('alumna_id', a).eq('hecha', true)); },
      async crearPatron(a, patron, tipo, estado) { ok(await sb.from('patrones').insert({ alumna_id: a, patron, tipo, estado })); },
      async actualizarPatron(id, c) { ok(await sb.from('patrones').update(c).eq('id', id)); },
      async borrarPatron(id) { ok(await sb.from('patrones').delete().eq('id', id)); },
      async ficha(a) { const { data } = await sb.from('fichas').select('texto').eq('alumna_id', a).maybeSingle(); return (data && data.texto) || ''; },
      async guardarFicha(a, texto) { ok(await sb.from('fichas').upsert({ alumna_id: a, texto, actualizado: new Date().toISOString() })); },
      async guardarPrograma(c) { ok(await sb.from('programa').update(c).eq('id', 1)); },
      // Auditor con el criterio de Ann (función «auditor»), y el banco de hooks validados (Flor, 25/11).
      async auditar(q) {
        const r = await llamar(q, cfg.SUPABASE_URL.replace(/\/$/, '') + '/functions/v1/auditor');
        if (!r.ok) throw new Error(await errorDe(r));
        return r.json();
      },
      async usarHook(q) { return this.auditar(q); },
      async hooksValidados() { return ok(await sb.from('hooks_validados').select('id,cuenta,hook,formato,metrica,veces,link,fecha,descartado,usado_fecha,usado_clave').order('veces', { ascending: false, nullsFirst: false }).limit(200)); },
      async borrador(q) {
        const r = await llamar({ modo: 'borrador', ...q });
        if (!r.ok) throw new Error(await errorDe(r));
        return r.json();
      },
      // El borrador de un pedido se arma en segundo plano: la app lo va a buscar hasta que aparece (Flor, 25/11).
      async borradorListo(ref, desde) {
        const { data } = await sb.from('borradores').select('datos').eq('tabla', 'pedidos').eq('ref', ref).maybeSingle();
        const d = data && data.datos;
        return d && d.ia_en && d.ia_en >= desde ? d : null;
      },
      // ---- bandeja completa: también las alumnas que todavía no crearon su cuenta (tabla importacion) ----
      async importacionTodas() { return ok(await sb.from('importacion').select('email,nombre,datos,weeklies,aplicado').order('orden')); },
      async todosWeekliesAdmin() { return ok(await sb.from('weekly').select('*').order('semana', { ascending: false }).limit(1000)); },
      async todosPedidosAdmin() { return ok(await sb.from('pedidos').select('*').order('creado', { ascending: false }).limit(1000)); },
      async responderWeeklyImp(email, semana, texto) { const r = ok(await sb.rpc('admin_responder_weekly', { p_email: email, p_semana: semana, p_texto: texto })); if (r === 'no_encontrada') throw new Error('No encontré a esa alumna.'); },
      async responderPedidoImp(email, origen, respuesta, correcciones) { ok(await sb.rpc('admin_responder_pedido_imp', { p_email: email, p_origen: origen, p_respuesta: respuesta, p_correcciones: correcciones })); },
      // ---- intentos de la alumna en la tabla de corrección ----
      async intento(clave) { const { data } = await sb.from('intentos').select('*').eq('alumna_id', uid).eq('clave', clave).maybeSingle(); return data; },
      async guardarIntento(clave, respuestas, revelado) { ok(await sb.from('intentos').upsert({ alumna_id: uid, clave, respuestas, revelado: !!revelado, actualizado: new Date().toISOString() })); },
      // ---- Flor AI escucha un audio (transcripción con las palabras dudosas marcadas) ----
      async escuchar(path) {
        const r = await llamar({ modo: 'escuchar', path });
        if (!r.ok) throw new Error(await errorDe(r));
        return (await r.json()).transcripcion;
      },
      async guardarFlor(flor) { ok(await sb.from('programa').update({ flor }).eq('id', 1)); },
      async winsComunidad() { return ok(await sb.rpc('wins_comunidad')) || []; },
      // ---- editar o borrar un pedido (la alumna: mientras Flor no respondió; Flor: siempre) ----
      async editarPedido(id, c) { const d = ok(await sb.from('pedidos').update(c).eq('id', id).select('id')); if (!d || !d.length) throw new Error('Ya no se puede editar: Flor ya lo respondió.'); },
      async borrarPedido(id) { const d = ok(await sb.from('pedidos').delete().eq('id', id).select('id')); if (!d || !d.length) throw new Error('Ya no se puede borrar: Flor ya lo respondió.'); }
    };
  }

  // ======================= Demo =======================
  function demo() {
    const KEY = 'atw-demo-v1';
    const hoy = lunes();
    const semanaAnt = (n) => { const d = new Date(hoy + 'T12:00:00'); d.setDate(d.getDate() - 7 * n); return lunes(d); };
    const seed = () => ({
      sesion: true, seq: 100,
      perfiles: [
        { id: 'flor', email: 'flor@demo', nombre: 'Flor', rol: 'admin', formato: 'LAB', trabajo: '', objetivo: '', foco_titulo: '', foco_texto: '', modulo_actual: 0, clases_asignadas: [], onboarding: [], activa: true },
        { id: 'val', email: 'valeria@demo', nombre: 'Valeria', rol: 'alumna', formato: 'LAB', trabajo: 'Finanzas (forecast, capex) en una multinacional; presenta números a equipos de EE.UU.',
          objetivo: 'Controlar los nervios, no enredarme al explicar y animarme a dar ideas en reuniones grandes.',
          foco_titulo: 'Ordenar tu mensaje antes de hablar',
          foco_texto: 'Cuando hablas rápido es porque estás ordenando la idea mientras hablas. Esta semana entrenas la estructura antes de entrar a la reunión.',
          modulo_actual: 2, clases_asignadas: ['Organiza tus ideas de manera simple', 'Numbers and Figures'],
          confianza_inicio: 6, confianza_hoy: 7, audio_inicio: '2026-10-31', fecha_inicio: semanaAnt(5), camino_hecho: ['1.1', '1.2', '1.3', '1.4', '1.5', '1.6', '2.1', '2.2', '2.3', '3.1', '3.2', '3.3', '4.1', '4.2', '4.3', '5.1', '5.2'], compromisos: [0, 1, 2], drive_url: 'https://drive.google.com/', onboarding: [0, 1, 2, 3], activa: true },
        { id: 'car', email: 'carla@demo', nombre: 'Carla', rol: 'alumna', formato: '1:1', trabajo: 'Product manager en una startup', objetivo: '', foco_titulo: '', foco_texto: '', modulo_actual: 0, clases_asignadas: [], onboarding: [0], activa: true }
      ],
      tareas: [
        { id: 1, alumna_id: 'val', texto: 'Ver la clase "Organiza tus ideas de manera simple"', donde: 'Módulo 2 · Communicate in Real Time', hecha: true, orden: 1 },
        { id: 2, alumna_id: 'val', texto: 'Grabar un audio de 2–3 min con Main point → Why → Next', donde: 'Mándalo desde "Pedir feedback"', hecha: false, orden: 2 },
        { id: 3, alumna_id: 'val', texto: 'Mandar una reunión real de esta semana', donde: 'Cambia los datos confidenciales si quieres', hecha: false, orden: 3 },
        { id: 4, alumna_id: 'val', texto: 'Ver la clase "Numbers and Figures"', donde: 'Módulo 3 · million, billion, trillion', hecha: false, orden: 4 }
      ],
      weekly: [1, 2, 3, 4, 5, 6].map((n, i) => ({ id: 10 + i, alumna_id: 'val', semana: semanaAnt(n), respuestas: { wins: 'Hablé en la daily sin leer.', situacion: 'Update de capex' }, enviado_en: semanaAnt(n) + 'T10:00:00Z', respuesta_flor: n === 1 ? 'Muy bien el win. Esta semana trabajamos el orden: Main point → Why → Next.' : 'Leído. Seguimos con tu foco.' }))
        .concat([{ id: 30, alumna_id: 'car', semana: hoy, respuestas: { wins: 'Me animé a preguntar en la reunión de producto.', donde: 'Semana 1, onboarding', foco: 'Grabar mi Starting Point', training1: 'Martes 8 h · Role Play del roadmap', situacion: 'Presentar el roadmap del trimestre', necesito: 'Me trabo cuando me interrumpen.' }, enviado_en: new Date().toISOString(), respuesta_flor: null }]),
      pedidos: [
        { id: 40, alumna_id: 'val', tipo: 'audio', titulo: 'Audio del update de capex', texto: 'Les comparto el update de capex: we are ten millions dollars below forecast and the main reason is because the directors of each businesses delayed approvals.', link: '', estado: 'respondido',
          respuesta: 'Explicaste la variación, las causas y lo que seguía. Ahora vamos a ordenarlo: primero el dato principal, después el por qué. Marca una pausa en cada first y second para darte tiempo a pensar.',
          correcciones: [{ mal: 'ten millions dollars', bien: 'ten million dollars' }, { mal: 'the main reason is because…', bien: 'the main reason is… / this is because…' }, { mal: 'the directors of each businesses', bien: 'the directors of each business' }],
          creado: semanaAnt(1) + 'T15:00:00Z', respondido_en: semanaAnt(1) + 'T20:00:00Z' },
        { id: 41, alumna_id: 'car', tipo: 'mail', titulo: 'Mail al equipo de diseño', texto: 'Hi team, I want to ask you if is possible to move the review for next week because we dont have the data yet.', link: '', estado: 'pendiente', respuesta: null, correcciones: [], creado: new Date().toISOString() }
      ],
      patrones: [
        { id: 50, alumna_id: 'val', patron: '"million" con número exacto, sin s', tipo: 'Falta de base', estado: 'Practicando' },
        { id: 51, alumna_id: 'val', patron: '"the reason is because" → "the reason is"', tipo: 'Fosilizado', estado: 'Practicando' },
        { id: 52, alumna_id: 'val', patron: '"each" + singular', tipo: 'Fosilizado', estado: 'Resuelto' },
        { id: 53, alumna_id: 'val', patron: 'Billion = mil millones', tipo: 'Falso amigo', estado: 'Resuelto' }
      ],
      programa: {
        id: 1,
        proximo_lab: { fecha: 'Sábado 7 de noviembre', horario: '18:00 Argentina · 15:00 Costa Rica · 15:00 México', tema: 'Cómo dar un update claro en una reunión', link: 'https://zoom.us/' },
        links: { plataforma: 'https://academy.breakingbarriers.site', reservar: 'https://calendly.com/', comunidad: 'https://chat.whatsapp.com/', whatsapp_flor: 'https://wa.me/' },
        fechas: [{ cuando: 'Sáb 7 nov', que: 'Lab · 18:00 Argentina' }, { cuando: 'Lun 9 nov', que: 'Weekly report' }, { cuando: 'Antes del 30 nov', que: 'Reserva tu 1:1 de noviembre' }, { cuando: 'Fin de año', que: 'Receso de labs' }],
        aviso: ''
      },
      documentos: [{ id: 60, alumna_id: 'val', tipo: 'acuerdo', nombre: 'Acuerdo de Trabajo firmado.pdf', path: 'val/documentos/acuerdo.pdf', creado: semanaAnt(5) + 'T12:00:00Z' }],
      chats: [], mensajes: []
    });
    let S;
    try { S = JSON.parse(localStorage.getItem(KEY)) || seed(); } catch (e) { S = seed(); }
    // Demo de la pestaña «Resúmenes de clase» (Flor, 25/11): uno para revisar y enviar.
    if (!(S.resumenes || []).some((r) => r.estado === 'borrador')) (S.resumenes = S.resumenes || []).unshift({ id: 9001, alumna_id: 'val', fecha: new Date().toISOString().slice(0, 10), asunto: 'Resumen de tu clase · hoy', estado: 'borrador', creado: new Date().toISOString(),
      texto: 'Hola!\n\nEn la clase practicamos cómo dar un update corto con la noticia primero.\n\nTU TAREA PARA LA SEMANA\n- Grábate dando tu update en 60 segundos y súbelo a tu carpeta de Drive.\n- Mira la clase M2 · The Message Map.\n\nVOCABULARIO\nforecast (proyección) · on track (en camino)\n\nTUS FRASES PARA EL POST-IT\n1. "We are in track." → "We are on track." · Con track va on.\n2. "The numbers was good." → "The numbers were good." · Numbers es plural: were.\n\nLO QUE SIGUE\nPracticamos tu update con preguntas difíciles.\n\nMaterial de la clase: https://docs.google.com/document/d/demo/edit\n\nNos vemos el jueves! 💙\nFlor' });
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
    // Un carrusel de ejemplo para probar el diseñador en la demo.
    const demoCarrusel = (f) => ({ fecha: f, clave: 'pieza:demo-carrusel', tipo: 'subir', orden: 2, ig_link: ((S.publicados || []).find((x) => x.clave === 'pieza:demo-carrusel' && x.fecha === f) || {}).ig_link || null, titulo: 'Carrusel · Belem entró tarde a la reunión', detalle: 'Demanda · Idea D6 · auditado 9/10', texto: 'Caption de ejemplo…', texto2: 'PLACAS:\n1 · …',
      carrusel: (S.carruseles || {})['pieza:demo-carrusel|' + f] || { receta: 'historia', formato: 'carrusel', semilla: 0, placas: [
        { forma: 'portada_profundidad', pre: 'Entró tarde a la reunión. Y le tocó explicar sus', palabra: 'NÚMEROS', pill: 'Lo explicó en orden.' },
        { forma: 'oscura', texto: 'Su equipo se volvió referencia para otros países.', texto_i: 'Y a ella le daba más miedo explicarlo que hacerlo.' },
        { forma: 'foto_frase', pre: 'Entró tarde. Venía de otra reunión.', frase_i: 'Y aun así lo explicó de principio a fin.' },
        { forma: 'tachado', pre: 'Lo que muchas creemos:', tachado: 'si mi trabajo es bueno, se va a notar', verdad_i: 'Tu trabajo no habla solo. El otro escucha cómo lo explicas.' },
        { forma: 'recorte_lado', titulo: 'Lo que entrenamos:', titulo_i: 'su reunión real, no un temario.', cuerpo: 'El QUÉ: su mensaje. El CÓMO: sus frases. El QUIÉN: entrar segura aunque llegue tarde.' },
        { forma: 'cierre', titulo: '¿Tu trabajo ya es referencia', titulo_i: 'y explicarlo te da más miedo que hacerlo?', cta: 'Comenta ENTRENAR' }] } });
    const id = () => ++S.seq;
    const yo = () => (new URLSearchParams(location.search).get('como') === 'flor' ? 'flor' : 'val');
    const copia = (x) => JSON.parse(JSON.stringify(x));
    const espera = (ms) => new Promise((r) => setTimeout(r, ms));
    let authCb = () => {};

    return {
      demo: true, lunes,
      reiniciar() { S = seed(); save(); },
      async sesion() { return S.sesion ? { user: { id: yo() } } : null; },
      onAuth(cb) { authCb = cb; },
      async login() { S.sesion = true; save(); authCb('SIGNED_IN', { user: { id: yo() } }); },
      async logout() { S.sesion = false; save(); authCb('SIGNED_OUT', null); },
      async recuperar() {}, async cambiarClave() {},
      async miPerfil() { const p = copia(S.perfiles.find((x) => x.id === yo())); if (p.id === 'val') p.rol = 'admin'; return p; },
      async marcarCoaches(si) { const p = S.perfiles.find((x) => x.id === yo()); p.coaches_instalados = si ? new Date().toISOString() : null; save(); },
      async guardarMiPerfil(c) { const p = S.perfiles.find((x) => x.id === yo()); for (const k of ['nombre', 'objetivo', 'onboarding', 'camino_hecho', 'compromisos', 'modulo_actual', 'sentir_inicio']) if (c[k] != null) p[k] = c[k]; save(); },
      async subirArchivo(file, carpeta, a = yo()) { await espera(200); return a + '/' + carpeta + '/' + file.name; },
      async urlArchivo() { return '#'; },
      async documentos(a = yo()) { return copia((S.documentos || []).filter((d) => d.alumna_id === a)); },
      async agregarDocumento(tipo, nombre, path, a = yo()) { (S.documentos = S.documentos || []).unshift({ id: id(), alumna_id: a, tipo, nombre, path, creado: new Date().toISOString() }); save(); },
      async subirDocumento(a, file, tipo, nombre) { (S.documentos = S.documentos || []).unshift({ id: id(), alumna_id: a, tipo, nombre: nombre || file.name, path: a + '/documentos/' + file.name, creado: new Date().toISOString() }); save(); },
      async borrarDocumento(d) { S.documentos = (S.documentos || []).filter((x) => x.id !== d.id); save(); },
      async tareas(a = yo()) { return copia(S.tareas.filter((t) => t.alumna_id === a).sort((x, y) => x.orden - y.orden)); },
      async marcarTarea(tid, hecha) { const t = S.tareas.find((x) => x.id === tid); if (t) t.hecha = hecha; save(); },
      async weeklies(a = yo()) { return copia(S.weekly.filter((w) => w.alumna_id === a).sort((x, y) => (x.semana < y.semana ? 1 : -1))); },
      async guardarWeekly(semana, respuestas, enviar) {
        let w = S.weekly.find((x) => x.alumna_id === yo() && x.semana === semana);
        if (!w) { w = { id: id(), alumna_id: yo(), semana, respuestas: {}, enviado_en: null, respuesta_flor: null }; S.weekly.push(w); }
        w.respuestas = respuestas; if (enviar) w.enviado_en = new Date().toISOString(); save();
      },
      async todosResumenes() { return copia((S.resumenes || []).filter((r) => (r.estado || 'enviado') === 'enviado')); },
      async resumenes(a = yo()) { return copia((S.resumenes || []).filter((r) => r.alumna_id === a && (r.estado || 'enviado') === 'enviado')); },
      async resumenesRevisar() { return copia((S.resumenes || []).filter((r) => r.estado === 'borrador' || (r.enviado_en && Date.now() - new Date(r.enviado_en) < 7 * 864e5))); },
      async guardarResumen(rid, texto) { const r = (S.resumenes || []).find((x) => x.id === rid); if (r) { r.texto = texto; r.editado = new Date().toISOString(); } save(); },
      async enviarResumen(rid, texto) { await espera(500); const r = (S.resumenes || []).find((x) => x.id === rid); if (r) { r.texto = texto; r.estado = 'enviado'; r.enviado_en = new Date().toISOString(); } save(); return { ok: true }; },
      async resumenYaEnviado(rid) { const r = (S.resumenes || []).find((x) => x.id === rid); if (r) { r.estado = 'enviado'; r.enviado_en = new Date().toISOString(); } save(); },
      async pedidos(a = yo()) { return copia(S.pedidos.filter((p) => p.alumna_id === a).sort((x, y) => (x.creado < y.creado ? 1 : -1))); },
      async crearPedido(p) { S.pedidos.push({ id: id(), alumna_id: yo(), estado: 'pendiente', respuesta: null, correcciones: [], creado: new Date().toISOString(), ...p }); save(); },
      async patrones(a = yo()) { return copia(S.patrones.filter((p) => p.alumna_id === a)); },
      async programa() { return copia(S.programa); },
      async chats() { return copia(S.chats.filter((c) => c.alumna_id === yo()).sort((x, y) => y.id - x.id)); },
      async crearChat(coach) { const c = { id: id(), alumna_id: yo(), coach, titulo: 'Nueva conversación', creado: new Date().toISOString() }; S.chats.push(c); save(); return copia(c); },
      async borrarChat(cid) { S.chats = S.chats.filter((c) => c.id !== cid); S.mensajes = S.mensajes.filter((m) => m.chat_id !== cid); save(); },
      async mensajes(cid) { return copia(S.mensajes.filter((m) => m.chat_id === cid)); },
      async enviar(cid, mensaje, onDelta) {
        const c = S.chats.find((x) => x.id === cid);
        if (!S.mensajes.some((m) => m.chat_id === cid)) c.titulo = mensaje.slice(0, 60);
        S.mensajes.push({ id: id(), chat_id: cid, rol: 'user', contenido: mensaje });
        const txt = 'Esta es la **versión demo**, así que todavía no respondo de verdad. Cuando Flor conecte la app a Supabase y a su clave de Anthropic, acá vas a hablar con ' +
          (c.coach === 'flor' ? 'Flor AI' : 'tu coach') + ', que ya conoce tu foco, tus tareas, tu feedback y tu progreso.\n\nMientras tanto, fíjate: ¿cuál es la situación real de tu trabajo que, si la entrenas esta semana, más cambia cómo te sientes hablando inglés?';
        let out = '';
        for (const w of txt.split(/(\s+)/)) { out += w; onDelta(out); await espera(12); }
        S.mensajes.push({ id: id(), chat_id: cid, rol: 'assistant', contenido: out }); save();
        return out;
      },
      async alumnas() { return copia(S.perfiles); },
      async actualizarPerfil(pid, c) { Object.assign(S.perfiles.find((x) => x.id === pid), c); save(); },
      async invitar(email, nombre) { S.perfiles.push({ id: 'a' + id(), email, nombre: nombre || email.split('@')[0], rol: 'alumna', formato: 'LAB', trabajo: '', objetivo: '', foco_titulo: '', foco_texto: '', modulo_actual: 0, clases_asignadas: [], onboarding: [], activa: true }); save(); },
      async pedidoDeFlor(p) { S.pedidos.push({ id: id(), estado: 'pendiente', respuesta: null, correcciones: [], creado: new Date().toISOString(), ...p }); save(); },
      async pendientesImportacion() { return []; },
      async borradores() { return []; },
      async habitos(desde) { return copia((S.habitos || []).filter((r) => r.fecha >= desde)); },
      async latidos() { const h = new Date().toISOString(); return [{ clave: 'tudia', nombre: '📌 Tu día', ok: true, mensaje: '', cuando: h }, { clave: 'clases', nombre: '🎓 Clases del día', ok: true, mensaje: '', cuando: h }]; },
      async clasesDe() { return []; },
      async hoyFlor(f) { const i = new Date(); i.setHours(15, 0, 0, 0); return [{ fecha: f, clave: 'clase:demo', tipo: 'clase', orden: 1, titulo: 'Ana · 1:1 · Week 5 · Dar un update', detalle: 'Objetivo: contar el avance del proyecto en tres frases.', link: 'https://docs.google.com/document/d/demo/edit', meet: 'https://meet.google.com/demo', inicio: i.toISOString(), invitadas: ['ana@demo.com'] }, { fecha: f, clave: 'reel:demo', tipo: 'grabar', orden: 1, titulo: 'Reel a cámara · Te faltan TUS frases', detalle: '≈40 s, vertical, mirá al lente.', link: 'https://www.canva.com/folder/demo', link2: 'https://app.notion.com/p/demo', texto: 'Caption de ejemplo…', texto2: 'Tu inglés en las reuniones no está mal…\nsolo te faltan tres palabras.' }, demoCarrusel(f)]; },
      async hoyHecho() {},
      async llamadasVenta(desde) { const i = new Date(); i.setHours(20, 0, 0, 0); return [{ id: 1, fecha: desde, inicio: i.toISOString(), nombre: 'Prospecta de ejemplo', pais: 'Chile', origen: 'Escribió READY por DM', meet: 'https://meet.google.com/demo', carpeta: 'https://drive.google.com/drive/folders/demo', hoja: 'https://drive.google.com/file/d/demo/view', propuesta_pdf: 'https://drive.google.com/file/d/demo/view', propuesta_doc: '', link_pago: 'https://buy.stripe.com/demo', sabes: 'Entró a un trabajo nuevo con mucho inglés\nAntes presentaba en inglés: hoy se siente oxidada', falta: 'Situación concreta, fecha, qué pierde, quién paga', ojo: 'Cuando diga "suena bien": precio y próximo paso\nDespués del precio, silencio', estado: 'agendada', seguimiento: null, notas: '' }]; },
      async llamadasVentaPasadas() { return []; },
      async guardarLlamadaVenta() {},
      async guardarCarrusel(fecha, clave, carrusel) { S.carruseles = S.carruseles || {}; S.carruseles[clave + '|' + fecha] = carrusel; save(); },
      async fotosCarrusel() { return []; },
      async editarPieza() { /* demo: los cambios quedan en pantalla */ },
      async contenidoRango(desde, hasta) {
        const lun = lunes(), dia = (n) => { const d = new Date(lun + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
        const pub = (c, f) => ((S.publicados || []).find((x) => x.clave === c && x.fecha === f) || {}).ig_link || null;
        const filas = [
          { fecha: lun, clave: 'semana:' + lun, tipo: 'otro', titulo: 'No era el inglés: era el orden', texto: 'Gran idea: cuando te trabas, casi nunca te falta inglés. Te falta haberlo ordenado y dicho antes, con tu reunión real.' },
          { fecha: lun, clave: 'youtube:' + lun, tipo: 'grabar', orden: 9, titulo: 'YouTube · Video 3: Por qué te trabas en inglés aunque sabes', detalle: 'El video largo de la semana. Todo lo demás lleva acá.', link: 'https://app.notion.com/p/demo' },
          { fecha: lun, clave: 'email:' + lun, tipo: 'otro', orden: 10, titulo: 'Email · La reunión en la que me quedé muda', texto: 'Asunto: La reunión en la que me quedé muda\n\nHola,\nTe cuento algo…' },
          { fecha: dia(1), clave: 'pieza:demo-mar', tipo: 'grabar', orden: 1, titulo: 'Reel a cámara · ¿Llevas años trabajando en inglés y aun así te congelas cuando te preguntan?', detalle: 'Valor · Idea V5 · Auditoría 9/10: hook más corto. HOOK MODELADO de @inglescon_neil (35.753 vistas, ~4,5x su mediana): «Llevas años estudiando inglés y aun así…»', link: 'https://www.instagram.com/p/demo/', texto: 'Caption del reel…', texto2: 'TEXTO EN PANTALLA: ¿Te congelas cuando te preguntan?\nTono: tranquila, como a una colega.\n\n¿Llevas años trabajando en inglés / y aun así te congelas cuando te hacen una pregunta? / Mira, no te falta inglés. / Te falta una frase para ganar tiempo.\n\n📱 HISTORIAS DEL DÍA\n1 · selfie: «¿Te pasó esta semana?»', carrusel: { receta: 'serif', formato: 'reel', placas: [{ forma: 'portada_serif', pre: 'Llevas años trabajando en inglés', titulo: '¿Y te congelas?', titulo_i: 'cuando te preguntan' }] }, ig_link: pub('pieza:demo-mar', dia(1)) },
          Object.assign(demoCarrusel(dia(2)), { clave: 'pieza:demo-mie', carrusel: (S.carruseles || {})['pieza:demo-mie|' + dia(2)] || demoCarrusel(dia(2)).carrusel, ig_link: pub('pieza:demo-mie', dia(2)) }),
          { fecha: dia(3), clave: 'pieza:demo-jue', tipo: 'grabar', orden: 1, titulo: 'Reel a cámara · ¿Para tu primera reunión preparas un SPEECH o tus PREGUNTAS?', detalle: 'Demanda · Idea D8 · Auditoría 8/10. HOOK MODELADO de @conversationhackers (37.856 vistas, ~2,9x): «¿HACE MUCHO CALOR…»', texto: 'Caption…', texto2: 'TEXTO EN PANTALLA: ¿Speech o preguntas?\n\nPrompter…', carrusel: (S.carruseles || {})['pieza:demo-jue|' + dia(3)] || null },
          { fecha: dia(4), clave: 'pieza:demo-vie', tipo: 'subir', orden: 1, titulo: 'Carrusel · Tu inglés no está mal… te faltan estas 7 frases', detalle: 'Valor · Idea V4 · Auditoría 9/10. HOOK VALIDADO TEXTUAL de @inglescon_neil (13x, 23.902 vistas): «Tu inglés no está mal…»', texto: 'Caption…', texto2: 'PLACAS:\n1 · …', carrusel: (S.carruseles || {})['pieza:demo-vie|' + dia(4)] || { receta: 'tarjetas', formato: 'carrusel', placas: [{ forma: 'portada_botones', titulo: 'Tu inglés no está mal…', titulo_2: 'te faltan estas 7 frases.', bajada: 'Las que más escucho en clase', opciones: 'I have 14 years in the company\nMy equipment is great' }, { forma: 'error', intro: 'En español: «tengo 14 años en la empresa».', mal: 'I have 14 years in the company.', bien: "I've been with the company for 14 years.", nota: '' }, { forma: 'cierre', titulo: 'No es que tu inglés esté mal.', titulo_i: 'Tu cabeza arma la frase en español primero.', cuerpo: '', cta: 'Guárdalo' }] }, ig_link: pub('pieza:demo-vie', dia(4)) },
          { fecha: dia(5), clave: 'historias:demo-sab', tipo: 'otro', orden: 1, titulo: 'Historias · Sábado de lab', texto2: '📱 HISTORIAS DEL DÍA\n1 · Consciencia: …\n2 · Prueba: …' },
        ].concat((S.publicados || []).filter((x) => /^publicado:/.test(x.clave)));
        return copia(filas.filter((x) => x.fecha >= desde && x.fecha <= hasta));
      },
      async publicados() { return copia((S.publicados || []).slice().sort((a, b) => (a.fecha < b.fecha ? 1 : -1))); },
      async guardarIgLink(fecha, clave, link) { S.publicados = (S.publicados || []).filter((x) => !(x.clave === clave && x.fecha === fecha)); if (link) S.publicados.push({ fecha, clave, tipo: 'subir', titulo: 'Carrusel · Belem entró tarde a la reunión', ig_link: link }); save(); },
      async agregarPublicado(fecha, titulo, link) { (S.publicados = S.publicados || []).push({ fecha, clave: 'publicado:' + Date.now(), tipo: 'publicado', titulo, ig_link: link }); save(); },
      async quitarPublicado(fecha, clave) { S.publicados = (S.publicados || []).filter((x) => !(x.clave === clave && x.fecha === fecha)); save(); },
      async labsFlor() { return copia(S.labs || [{ fecha: S.programa.proximo_lab.iso || lunes(), clave: 'lab:guion', tipo: 'otro', titulo: 'Lab de ejemplo', texto: '## Step 1 · Welcome\n- **"Hi everyone!"**\n- Paste in the chat: A, B or C', texto2: '', link: 'https://docs.google.com/document/d/demo/edit' }]); },
      async guardarLabFlor(f, clave, c) { S.labs = S.labs || []; let x = S.labs.find((r) => r.fecha === f && r.clave === clave); if (!x) S.labs.push((x = { fecha: f, clave, tipo: 'otro' })); Object.assign(x, c); save(); },
      async claseOk() {},
      async notasClase(email) { return copia((S.notas || []).filter((r) => r.email === email)); },
      async guardarNotaClase(r) { S.notas = (S.notas || []).filter((x) => !(x.email === r.email && x.fecha === r.fecha)).concat([r]); save(); },
      async marcarHabito(fecha, hechos, minima) { const v = (S.habitos || []).find((r) => r.fecha === fecha) || {}; S.habitos = (S.habitos || []).filter((r) => r.fecha !== fecha).concat([{ ...v, fecha, hechos, minima }]); save(); },
      async guardarRitual(fecha, ritual) { const v = (S.habitos || []).find((r) => r.fecha === fecha) || { hechos: {}, minima: false }; S.habitos = (S.habitos || []).filter((r) => r.fecha !== fecha).concat([{ ...v, fecha, ritual }]); save(); },
      async ritualDias() { return copia((S.habitos || []).filter((r) => r.ritual).sort((x, y) => (x.fecha < y.fecha ? -1 : 1))); },
      async miDia(desde) { return copia((S.midia || []).filter((r) => r.alumna_id === yo() && r.fecha >= desde).sort((x, y) => (x.fecha < y.fecha ? -1 : 1))); },
      async guardarMiDia(fecha, datos) { S.midia = (S.midia || []).filter((r) => !(r.alumna_id === yo() && r.fecha === fecha)).concat([{ alumna_id: yo(), fecha, datos }]); save(); },
      async clasesHoy() { return []; },
      async borradoresGmail() { return []; },
      async borradorMail() { return { ok: true, link: '' }; },
      async avisar() { return null; },
      async todosPedidos() { return copia(S.pedidos.sort((x, y) => (x.creado < y.creado ? 1 : -1))); },
      async responderPedido(pid, respuesta, correcciones) { Object.assign(S.pedidos.find((x) => x.id === pid), { respuesta, correcciones, estado: 'respondido', respondido_en: new Date().toISOString() }); save(); },
      async todosWeeklies() { return copia(S.weekly.filter((w) => w.enviado_en).sort((x, y) => (x.enviado_en < y.enviado_en ? 1 : -1))); },
      async responderWeekly(wid, texto) { Object.assign(S.weekly.find((x) => x.id === wid), { respuesta_flor: texto, respondido_en: new Date().toISOString() }); save(); },
      async crearTarea(a, texto, donde, orden) { S.tareas.push({ id: id(), alumna_id: a, texto, donde, orden, hecha: false }); save(); },
      async actualizarTarea(tid, c) { Object.assign(S.tareas.find((x) => x.id === tid), c); save(); },
      async borrarTarea(tid) { S.tareas = S.tareas.filter((x) => x.id !== tid); save(); },
      async borrarTareasHechas(a) { S.tareas = S.tareas.filter((x) => !(x.alumna_id === a && x.hecha)); save(); },
      async crearPatron(a, patron, tipo, estado) { S.patrones.push({ id: id(), alumna_id: a, patron, tipo, estado }); save(); },
      async actualizarPatron(pid, c) { Object.assign(S.patrones.find((x) => x.id === pid), c); save(); },
      async borrarPatron(pid) { S.patrones = S.patrones.filter((x) => x.id !== pid); save(); },
      async guardarPrograma(c) { Object.assign(S.programa, c); save(); },
      async auditar() { await espera(600); return { ok: true, auditoria: { puntaje: 6, clasificacion: 'Brecha', funciona: ['(Demo) El caso real con escena.'], problema: '(Demo) El hook habla del caso, no de tu clienta.', donde: 'Lámina 1', por_que: ['No se reconoce en la portada.'], cambio: '(Demo) Subí a la portada la contradicción que vive ella.', hooks: [{ titulo: 'Tu trabajo ya es referencia.', titulo_i: 'Explicarlo en inglés te da más miedo.', por_que: 'Nombra su contradicción.', modelado_de: { cuenta: 'sofisandovalenglishcoach', hook: 'Tenés años de experiencia… y arrancás con un Sorry for my English.', link: 'https://www.instagram.com/p/DfshQOiBzpV/' } }], laminas: [], cta: '', proximo_paso: '(Demo) Cambiá el hook.' } }; },
      async hooksValidados() { return [{ cuenta: 'inglescon_neil', hook: '(Demo) Cometiste un error en el trabajo... y tu disculpa en inglés lo empeoró.', formato: 'carrusel', metrica: '228 likes', veces: 2.5, link: 'https://www.instagram.com/p/DfsKcyalRt3/' }]; },
      async borrador() { await espera(400); return { respuesta: '(Demo) Acá aparece el borrador que arma la IA con tu voz y tu criterio. Lo editas y lo envías.', correcciones: [{ mal: 'if is possible', bien: 'if it is possible' }, { mal: 'we dont have', bien: "we don't have" }], foco: 'Ordenar tu update antes de hablar', foco_texto: 'Tu mensaje se pierde cuando arrancas por el detalle.', tareas: [{ texto: 'Ver M2 · The Message Map', donde: 'Módulo 2' }], notas: '(Demo) Notas para ti.' }; },
      async ficha(a) { return (S.fichas || {})[a] || ''; },
      async guardarFicha(a, t) { (S.fichas = S.fichas || {})[a] = t; save(); },
      async backupDiario() { return null; },
      async copiarDrive() { return null; },
      async importacionTodas() { return []; },
      async todosWeekliesAdmin() { return copia(S.weekly); },
      async todosPedidosAdmin() { return copia(S.pedidos); },
      async responderWeeklyImp() {}, async responderPedidoImp() {},
      async intento(clave) { return copia((S.intentos || {})[clave] || null); },
      async guardarIntento(clave, respuestas, revelado) { (S.intentos = S.intentos || {})[clave] = { clave, respuestas, revelado }; save(); },
      async escuchar() { await espera(400); return 'TRANSCRIPCIÓN AUTOMÁTICA (demo): So overall we are on [track?] and the main reason is because the directors delayed the [approvals?].'; },
      async guardarFlor(flor) { S.programa.flor = flor; save(); },
      async winsComunidad() { return S.weekly.filter((w) => w.enviado_en && w.respuestas.win).map((w) => ({ nombre: (S.perfiles.find((p) => p.id === w.alumna_id) || {}).nombre, semana: w.semana, wins: w.respuestas.win })); },
      async editarPedido(pid, c) { Object.assign(S.pedidos.find((x) => x.id === pid), c); save(); },
      async borrarPedido(pid) { S.pedidos = S.pedidos.filter((x) => x.id !== pid); save(); }
    };
  }

  window.DB = DEMO ? demo() : supa();
})();
