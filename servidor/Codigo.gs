/* Nido · servidor (Apps Script). Agenda compartida de dos personas.
   Datos: una hoja de Google privada. Reglas comunes: Logica.gs (idéntico a logica.js de la app).
   Aquí no hay claves, contraseñas ni nombres: están en las propiedades del script. */
var TZ = 'Europe/Madrid', APP = 'https://nido-casa.github.io/nido/',
  // Direcciones desde las que vale entrar con Face ID. La segunda es la antigua: se quita cuando los dos usen la nueva.
  SITIOS = ['https://nido-casa.github.io', 'https://raulgarciaaguado22-dot.github.io'];
var SESION_MIN = 60, SESION_MAX_H = 12, MAX_FALLOS = 5, BLOQUEO_MIN = 15, RONDAS_HASH = 1500, PAPELERA_DIAS = 30;

/* ── Tablas ── cada campo: [clave, título en la hoja, regla] */
var T_ = {
  eventos: { hoja: 'EVENTOS', c: [['id', 'Id', 'id'], ['t', 'Título', 't120!'], ['f', 'Fecha', 'f!'], ['ff', 'Hasta el día', 'f'], ['h', 'Hora', 'h'], ['hf', 'Hora fin', 'h'], ['q', 'De quién', 'q'], ['c', 'Categoría', 'c'],
    ['l', 'Lugar', 't160'], ['n', 'Notas', 't2000'], ['rep', 'Repite', 'r'], ['cada', 'Cada', 'n'], ['hasta', 'Repite hasta', 'f'], ['quitar', 'Días anulados', 'fs'], ['av', 'Avisos (min antes)', 'ns'], ['est', 'Propuesta', 'e'], ['pv', 'Solo yo', 'b']] },
  tareas: { hoja: 'TAREAS', c: [['id', 'Id', 'id'], ['t', 'Tarea', 't160!'], ['f', 'Fecha', 'f'], ['h', 'Hora', 'h'], ['q', 'De quién', 'q'], ['c', 'Categoría', 'c'], ['n', 'Notas', 't2000'], ['pr', 'Importante', 'b'],
    ['rep', 'Repite', 'r'], ['cada', 'Cada', 'n'], ['hasta', 'Repite hasta', 'f'], ['alt', 'Se turnan', 'b'], ['ok', 'Hecha el', 'f'], ['okq', 'La hizo', 'q1'], ['pv', 'Solo yo', 'b']] },
  compra: { hoja: 'LISTAS', c: [['id', 'Id', 'id'], ['t', 'Qué', 't120!'], ['l', 'Lista', 't40!'], ['ok', 'Cogido el', 'f'], ['n', 'Nota', 't200']] },
  notas: { hoja: 'NOTAS', c: [['id', 'Id', 'id'], ['t', 'Título', 't120!'], ['n', 'Texto', 't8000'], ['fij', 'Fijada', 'b'], ['pv', 'Solo yo', 'b']] },
  casa: { hoja: 'CASA', c: [['id', 'Id', 'id'], ['t', 'Tarea de casa', 't80!'], ['i', 'Icono', 't12'], ['z', 'Zona', 't30'], ['f', 'Toca el', 'f'], ['q', 'A quién', 'q'], ['rep', 'Repite', 'r'], ['cada', 'Cada', 'n'], ['fijo', 'Día fijo', 'b'], ['alt', 'Se turnan', 'b'], ['min', 'Minutos', 'm'], ['n', 'Notas', 't500']] },
  logros: { hoja: 'HECHO', c: [['id', 'Id', 'id'], ['t', 'Qué', 't160!'], ['i', 'Icono', 't12'], ['f', 'Día', 'f!'], ['q', 'Quién', 'q'], ['min', 'Puntos', 'm'], ['de', 'De la tarea', 'id'], ['af', 'Tocaba el', 'f'], ['aq', 'Le tocaba a', 'q'], ['ap', 'Aplauso', 'b']] }
};
var FIN_ = [['por', 'Creado por'], ['mod', 'Modificado'], ['modq', 'Modificado por'], ['v', 'Versión'], ['bor', 'Borrado']];
var H_TURNOS = 'TURNOS', H_AJUSTES = 'AJUSTES', H_REG = 'REGISTRO', H_COPIAS = 'COPIAS';
function campos_(t) { return T_[t].c.map(function (x) { return x[0]; }).concat(FIN_.map(function (x) { return x[0]; })); }

/* ── Puerta de entrada ── lista blanca; con sesión, el primer argumento de la función es quién llama ('a' o 'b') */
function apiAbierta_() { return { entrar: entrar_, reto: reto_, entrarLlave: entrarLlave_, altaVer: altaVer_, altaClave: altaClave_, altaFin: altaFin_ }; }
function apiSesion_() {
  return { datos: datos_, guardar: guardar_, turnos: turnos_, ajustes: ajustes_, prefs: prefs_, salir: salir_, avisarOtro: avisarOtro_,
    pushClave: pushClave_, pushAlta: pushAlta_, pushQuitar: pushQuitar_, pushProbar: pushProbar_,
    seguridad: seguridad_, llaveAlta: llaveAlta_, llaveQuitar: llaveQuitar_, cambiarClave: cambiarClave_, cerrarTodo: cerrarTodo_ };
}
function doGet() { return ContentService.createTextOutput('Nido'); }
function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) return json_({ ok: false, error: 'Petición vacía' });
    if (e.postData.contents.length > 200000) return json_({ ok: false, error: 'Petición demasiado grande' });
    var b = JSON.parse(e.postData.contents), A = apiAbierta_(), S = apiSesion_(), tiene = function (o) { return typeof b.fn === 'string' && Object.prototype.hasOwnProperty.call(o, b.fn); };
    var args = Array.isArray(b.args) ? b.args.slice(0, 5) : [];
    if (tiene(A)) return json_(A[b.fn].apply(null, args));
    if (!tiene(S)) return json_({ ok: false, error: 'Acción no permitida' });
    var yo = sesion_(b.token); if (!yo) return json_({ ok: false, caducada: true });
    return json_(S[b.fn].apply(null, [yo, b.token].concat(args)));
  } catch (err) {
    if (err && err.nido) return json_({ ok: false, error: err.message });
    console.error('doPost: ' + (err && err.stack || err)); return json_({ ok: false, error: 'No se ha podido completar. Inténtalo de nuevo.' });
  }
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function falla_(m) { var e = new Error(m); e.nido = true; throw e; }

/* ── Utilidades ── */
function P_() { return PropertiesService.getScriptProperties(); }
function C_() { return CacheService.getScriptCache(); }
function pj_(k, d) { try { var x = P_().getProperty(k); return x ? JSON.parse(x) : d; } catch (e) { return d; } }
function pjPon_(k, v) { P_().setProperty(k, JSON.stringify(v)); }
function ahora_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm'); }
function hoy_() { return ahora_().slice(0, 10); }
function libro_() { return SpreadsheetApp.openById(P_().getProperty('HOJA_ID')); }
function con_(fn) { var l = LockService.getScriptLock(); if (!l.tryLock(20000)) falla_('Hay otro cambio guardándose. Prueba otra vez.'); try { return fn(); } finally { SpreadsheetApp.flush(); l.releaseLock(); } }
function rev_() { return +(P_().getProperty('rev') || 0); }
function subeRev_() { var r = rev_() + 1; P_().setProperties({ rev: String(r), sucio: '1' }); return r; }
function limpio_(v, n) { return String(v === null || v === undefined ? '' : v).replace(/[\u0000-\u0009\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, ' ').trim().slice(0, n); }
/** Un texto que empiece por = + - @ ' nunca llega a la hoja como fórmula: lleva un espacio delante, que se quita al leer. */
function celda_(v) { v = v === null || v === undefined ? '' : typeof v === 'number' ? String(v) : String(v); return /^[=+\-@']/.test(v) ? ' ' + v : v; }
function leido_(v) {
  if (v instanceof Date) { var s = Utilities.formatDate(v, TZ, 'yyyy-MM-dd HH:mm'); return s.slice(0, 4) === '1899' ? s.slice(11) : s.slice(0, 10); }   // si alguien edita la hoja a mano
  return typeof v === 'number' ? String(v) : String(v === true ? '1' : v === false ? '' : v).trim();
}
function hoja_(n, cab) {
  var L = libro_(), h = L.getSheetByName(n); if (h) return h;
  h = L.insertSheet(n); h.getRange(1, 1, h.getMaxRows(), cab.length).setNumberFormat('@');
  h.getRange(1, 1, 1, cab.length).setValues([cab]).setFontWeight('bold').setBackground('#e8eefc'); h.setFrozenRows(1); return h;
}
function hojaT_(t) { return hoja_(T_[t].hoja, T_[t].c.map(function (x) { return x[1]; }).concat(FIN_.map(function (x) { return x[1]; }))); }
function filas_(h, n) { var u = h.getLastRow(); return u < 2 ? [] : h.getRange(2, 1, u - 1, n).getValues(); }
function pon_(h, fila, filas) { h.getRange(fila, 1, filas.length, filas[0].length).setNumberFormat('@').setValues(filas.map(function (f) { return f.map(celda_); })); }

/* ── Validación ── nada entra en la hoja sin pasar por aquí */
function valor_(regla, v, nombre) {
  var ob = /!$/.test(regla); regla = regla.replace('!', ''); var s = limpio_(v, 9000);
  if (!s || s === 'false') { if (ob) falla_('Falta: ' + nombre.toLowerCase()); return regla === 'q' ? 'ab' : ''; }
  var mal = function () { falla_('No es válido: ' + nombre.toLowerCase()); };
  if (/^t\d+$/.test(regla)) return s.slice(0, +regla.slice(1));
  if (regla === 'id') return /^[a-z0-9-]{8,40}$/.test(s) ? s : mal();
  if (regla === 'f') return fechaOk(s) ? s : mal();
  if (regla === 'h') return horaOk(s) ? s : mal();
  if (regla === 'q') return /^(a|b|ab)$/.test(s) ? s : mal();
  if (regla === 'q1') return /^[ab]$/.test(s) ? s : mal();
  if (regla === 'c') return Object.prototype.hasOwnProperty.call(CATS, s) ? s : mal();
  if (regla === 'r') return /^[dsma]$/.test(s) ? s : mal();
  if (regla === 'n') return /^\d{1,2}$/.test(s) && +s > 0 ? s : mal();
  if (regla === 'm') return /^\d{1,3}$/.test(s) && +s > 0 && +s <= 240 ? s : mal();
  if (regla === 'b') return s === '1' || s === 'true' ? '1' : '';
  if (regla === 'e') return /^(pa|pb|si|no)$/.test(s) ? s : mal();                       // pa / pb: falta que conteste esa persona
  if (regla === 'fs') { var L = s.split(','); return L.length < 400 && L.every(fechaOk) ? s : mal(); }
  if (regla === 'ns') { var N = s.split(','); return N.length < 7 && N.every(function (x) { return /^\d{1,6}$/.test(x) && +x <= 43200; }) ? s : mal(); }
  mal();
}

/* ── Leer ── */
function tabla_(t) {
  var k = campos_(t);
  return filas_(hojaT_(t), k.length).map(function (f) { var o = {}; k.forEach(function (c, i) { var v = leido_(f[i]); if (v !== '') o[c] = v; }); return o; }).filter(function (o) { return o.id && o.t; });
}
function leerTurnos_() { return filas_(hoja_(H_TURNOS, ['Fecha', 'Persona', 'Turno', 'Apuntado']), 3).map(function (f) { return { f: leido_(f[0]), q: leido_(f[1]), t: leido_(f[2]) }; }).filter(function (x) { return fechaOk(x.f) && /^[ab]$/.test(x.q) && x.t; }); }
function nombres_() { return pj_('NOMBRES', { a: 'Persona 1', b: 'Persona 2' }); }
function tipos_() { return pj_('TIPOS', TURNOS_INI); }
function todo_() {
  var D = { turnos: leerTurnos_(), tipos: tipos_(), nombres: nombres_(), rev: rev_(), meses: pj_('MESES', { hasta: '', m: {} }), premio: pj_('PREMIO', null) };
  Object.keys(T_).forEach(function (t) { D[t] = tabla_(t); }); return D;
}
/** Lo que puede ver cada uno: lo privado del otro llega como «Ocupado», sin título, notas ni lugar. */
function visto_(D, yo) {
  var o = { turnos: D.turnos, tipos: D.tipos, nombres: D.nombres, rev: D.rev, yo: yo, hoy: hoy_(), prefs: prefsDe_(yo), meses: D.meses.m, premio: D.premio };
  Object.keys(T_).forEach(function (t) {
    o[t] = [];
    D[t].forEach(function (x) {
      if (x.bor || (t === 'logros' && x.f <= D.meses.hasta)) return;
      if (x.pv && x.por !== yo) {
        if (t === 'eventos' && x.est !== 'no') o[t].push({ id: x.id, t: 'Ocupado', f: x.f, ff: x.ff, h: x.h, hf: x.hf, q: x.por, c: 'otro', rep: x.rep, cada: x.cada, hasta: x.hasta, quitar: x.quitar, pv: '1', por: x.por, tapado: 1 });
        return;
      }
      o[t].push(x);
    });
  });
  return o;
}
function datos_(yo, token, rev) {
  if (typeof rev === 'number' && rev === rev_()) return { ok: true, igual: true, hoy: hoy_() };
  return { ok: true, d: visto_(todo_(), yo) };
}

/* ── Guardar ── cambios: [{t: tabla, x: {…}}]. Borrar = x.bor '1' (papelera, 30 días). v = versión que se estaba editando. */
function guardar_(yo, token, cambios) {
  if (!Array.isArray(cambios) || !cambios.length || cambios.length > 60) falla_('Nada que guardar');
  return con_(function () {
    var hojas = {}, hechos = [], noved = [], ahora = ahora_();
    cambios.forEach(function (c) {
      if (!c || !Object.prototype.hasOwnProperty.call(T_, c.t) || !c.x || typeof c.x !== 'object') falla_('Dato no válido');
      var k = campos_(c.t), H = hojas[c.t] || (hojas[c.t] = { h: hojaT_(c.t), nuevas: [] }), n = {};
      if (!H.ids) { H.f = filas_(H.h, k.length); H.ids = {}; H.f.forEach(function (f, i) { H.ids[leido_(f[0])] = i; }); }
      T_[c.t].c.forEach(function (d) { n[d[0]] = valor_(d[2], c.x[d[0]], d[1]); });
      if (!n.id) falla_('Falta el identificador');
      if (n.ff && n.ff < n.f) falla_('El día final es anterior al inicial');
      if (n.ff && difDias(n.f, n.ff) > 366) falla_('Es demasiado largo');
      if (n.hasta && n.hasta < n.f) falla_('«Repite hasta» es anterior a la fecha');
      if (c.t === 'compra' || c.t === 'notas') { } else if (n.rep && !n.f) falla_('Para repetirse necesita una fecha');
      var i = H.ids[n.id], antes = null;
      if (i !== undefined) {
        antes = {}; k.forEach(function (x, j) { antes[x] = leido_(H.f[i][j]); });
        if (antes.bor && !c.x.v && !c.x.bor) c.x.v = antes.v;                                   // vuelve de la papelera (tarea marcada, desmarcada y marcada otra vez)
        if (antes.pv && antes.por !== yo) falla_('Eso es privado de la otra persona');
        if (String(c.x.v || 0) !== String(antes.v || 0)) { var igual = T_[c.t].c.every(function (d) { return (antes[d[0]] || '') === (n[d[0]] || ''); }) && !!antes.bor === !!c.x.bor; if (!igual) { hechos.push({ t: c.t, choque: 1, x: limpiaVacios_(antes) }); return; } }   // reintento idéntico: no es choque
      }
      if (n.pv && n.est) n.est = '';
      n.por = antes ? antes.por : yo; n.mod = ahora; n.modq = yo; n.v = String((antes ? +antes.v || 0 : 0) + 1); n.bor = c.x.bor ? hoy_() : '';
      var fila = k.map(function (x) { return n[x]; });
      if (antes) { pon_(H.h, i + 2, [fila]); H.f[i] = fila; } else { H.ids[n.id] = H.f.length; H.f.push(fila); H.nuevas.push(fila); }
      hechos.push({ t: c.t, x: limpiaVacios_(n) });
      var a = novedad_(c.t, n, antes, yo); if (a) noved.push(a);
    });
    Object.keys(hojas).forEach(function (t) {
      var H = hojas[t]; if (H.f.length > 6000) falla_('Hay demasiados apuntes. Toca hacer limpieza.');
      if (H.nuevas.length) pon_(H.h, Math.max(2, H.h.getLastRow() + 1), H.nuevas.map(function (f) { return f; }));
    });
    if (noved.length) encola_(yo, noved);
    return { ok: true, hechos: hechos, rev: subeRev_() };
  });
}
function limpiaVacios_(o) { var r = {}; Object.keys(o).forEach(function (k) { if (o[k] !== '') r[k] = o[k]; }); return r; }

/** Pone o quita turnos: [{f, q, t}] con t '' para quitar. Una sola fila por persona y día. */
function turnos_(yo, token, cs) {
  if (!Array.isArray(cs) || !cs.length || cs.length > 800) falla_('Nada que guardar');
  var ids = {}; tipos_().forEach(function (t) { ids[t.id] = 1; });
  cs.forEach(function (c) { if (!c || !fechaOk(String(c.f)) || !/^[ab]$/.test(c.q) || (c.t && !Object.prototype.hasOwnProperty.call(ids, c.t))) falla_('Turno no válido'); });
  return con_(function () {
    var h = hoja_(H_TURNOS, ['Fecha', 'Persona', 'Turno', 'Apuntado']), m = {}, u = h.getLastRow();
    leerTurnos_().forEach(function (x) { m[x.f + x.q] = x; });
    cs.forEach(function (c) { if (c.t) m[c.f + c.q] = { f: c.f, q: c.q, t: c.t }; else delete m[c.f + c.q]; });
    var L = Object.keys(m).sort().map(function (k) { return [m[k].f, m[k].q, m[k].t, '']; });
    if (L.length > 6000) falla_('Demasiados turnos');
    // escribe primero y recorta después: si algo se corta a medias, no se pierde ningún turno
    if (L.length) pon_(h, 2, L);
    if (u > L.length + 1) h.getRange(L.length + 2, 1, u - L.length - 1, 4).clearContent();
    var de = {}; cs.forEach(function (c) { de[c.q] = (de[c.q] || 0) + 1; });
    Object.keys(de).forEach(function (q) { encola_(yo, [{ t: '🗓️ Turnos de ' + nombres_()[q], b: nombres_()[yo] + ' ha cambiado ' + de[q] + (de[q] === 1 ? ' día' : ' días'), v: 'cal' }]); });
    return { ok: true, rev: subeRev_() };
  });
}

/** Ajustes comunes: nombres y tipos de turno. */
function ajustes_(yo, token, a) {
  a = a || {};
  if (a.nombres) { var x = limpio_(a.nombres.a, 20), y = limpio_(a.nombres.b, 20); if (!x || !y || llano(x) === llano(y)) falla_('Pon dos nombres distintos'); pjPon_('NOMBRES', { a: x, b: y }); }
  if (a.tipos) {
    if (!Array.isArray(a.tipos) || !a.tipos.length || a.tipos.length > 14) falla_('Tipos de turno no válidos');
    var vis = {}, usados = {}; leerTurnos_().forEach(function (t) { usados[t.t] = 1; });
    var L = a.tipos.map(function (t) {
      var o = { id: limpio_(t && t.id, 3).toUpperCase(), n: limpio_(t && t.n, 20), c: /^#[0-9a-fA-F]{6}$/.test(t && t.c) ? t.c : '#8E8E93' };
      if (!/^[A-ZÑ0-9]{1,3}$/.test(o.id) || !o.n || Object.prototype.hasOwnProperty.call(vis, o.id)) falla_('Cada turno necesita nombre y unas letras distintas (máximo 3)'); vis[o.id] = 1;
      if (t.libre) o.libre = true; else { if (!horaOk(String(t.de)) || !horaOk(String(t.a)) || t.de === t.a) falla_('Pon la hora de entrada y de salida de «' + o.n + '»'); o.de = t.de; o.a = t.a; }
      return o;
    });
    Object.keys(usados).forEach(function (u) { if (!vis[u]) falla_('El turno «' + u + '» está puesto en el calendario: no se puede quitar'); });
    pjPon_('TIPOS', L);
  }
  if (a.premio !== undefined) { if (a.premio === null) P_().deleteProperty('PREMIO'); else { var pt = limpio_(a.premio.t, 60), pp = +a.premio.p, pd = +a.premio.de; if (!pt || !(pp >= 50 && pp <= 20000) || !(pd >= 0 && pd < 1e7)) falla_('Pon un premio y entre 50 y 20.000 puntos'); pjPon_('PREMIO', { t: pt, p: Math.round(pp), de: Math.round(pd) }); } }
  subeRev_(); return { ok: true, premio: pj_('PREMIO', null), tipos: tipos_(), nombres: nombres_(), rev: rev_() };
}
/* Preferencias de cada uno: avisos y tema */
var PREFS_INI_ = { dia: '08:00', noche: '21:30', semana: '19:00', otro: '1', descanso: '1', correo: '' };
function prefsDe_(q) { var g = pj_('PREFS_' + q, {}), o = {}; Object.keys(PREFS_INI_).forEach(function (k) { o[k] = g[k] === undefined ? PREFS_INI_[k] : g[k]; }); return o; }
function prefs_(yo, token, p) {
  var o = prefsDe_(yo); p = p || {};
  ['dia', 'noche', 'semana'].forEach(function (k) { if (p[k] !== undefined) { if (p[k] !== '' && !horaOk(String(p[k]))) falla_('Hora no válida'); o[k] = String(p[k]); } });
  ['otro', 'descanso'].forEach(function (k) { if (p[k] !== undefined) o[k] = p[k] ? '1' : ''; });
  if (p.correo !== undefined) { var c = limpio_(p.correo, 120); if (c && !/^[^@\s,;<>]+@[^@\s,;<>]+\.[a-zA-Z]{2,}$/.test(c)) falla_('Correo no válido'); if (c !== o.correo) avisarSeg_(yo, 'Correo de avisos cambiado', 'Los avisos de tu cuenta irán ahora a otra dirección.'); o.correo = c; }
  pjPon_('PREFS_' + yo, o); return { ok: true, prefs: o };
}
