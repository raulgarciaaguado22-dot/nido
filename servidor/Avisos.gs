/* Nido · avisos: recordatorios a su hora, resúmenes y notificaciones (Web Push cifrado, RFC 8291).
   minutero() lo ejecuta un activador cada 5 minutos. Si no hay nada que hacer, solo lee propiedades y termina. */
var CADA_MIN = 5;
function mAhora_() { var a = ahora_(); return momento(a.slice(0, 10), a.slice(11)); }
function minutero() {
  COLS_ = {}; CASA_ = false;
  var p = P_(), T = p.getProperties(), ahora = mAhora_(), hoy = hoy_(), D = null, datos = function () { return D || (D = todo_()); };
  if (T.COLA && T.COLA !== '[]') enviaCola_();
  // 1. recordatorios
  var A = T.AGENDA ? JSON.parse(T.AGENDA) : null;
  if (!A || T.sucio === '1' || ahora > A.k + 360) {
    p.deleteProperty('sucio');                                                          // antes de leer: un cambio que llegue ahora lo vuelve a marcar
    A = { k: ahora, L: avisosEntre(vivos_(datos()), ahora - 20, ahora + 1440).slice(0, 110).map(function (x) { return [x.m, x.q, x.id, x.f]; }) }; p.setProperty('AGENDA', JSON.stringify(A));
  }
  var env = T.ENVIADOS ? JSON.parse(T.ENVIADOS).filter(function (k) { return +k.split('|')[0] > ahora - 60; }) : [];
  var tocan = A.L.filter(function (x) { return x[0] <= ahora + 2 && x[0] >= ahora - 20 && env.indexOf(x.join('|')) < 0; });
  if (tocan.length) {
    p.setProperty('ENVIADOS', JSON.stringify(env.concat(tocan.map(function (x) { return x.join('|'); })).slice(-120)));   // antes de enviar: mejor que repetir
    tocan.forEach(function (x) { var a = textoAviso_(datos(), x, ahora); if (a) envia_(x[1], a); });
  }
  // 2. resúmenes
  ['a', 'b'].forEach(function (q) {
    if (!T['U_' + q]) return; var pr = prefsDe_(q), H = T['HECHO_' + q] ? JSON.parse(T['HECHO_' + q]) : {}, m = ahora - momento(hoy, '00:00');
    ['dia', 'noche', 'semana'].forEach(function (k) {
      if (!pr[k] || H[k] === hoy || (k === 'semana' && diaSem(hoy) !== 0) || m < mins(pr[k])) return;
      var h = mins(pr[k]);
      if (k === 'dia' && pr.descanso && h < DESCANSO_NOCHE) { var t = tipoTurno(tipos_(), mapaTurnos(datos().turnos)[q + masDias(hoy, -1)]); if (t && !t.libre && mins(t.a) <= mins(t.de)) h = DESCANSO_NOCHE; }   // sale de noche: déjale dormir
      if (m < h) return;
      H[k] = hoy; p.setProperty('HECHO_' + q, JSON.stringify(H)); if (m > h + 120) return;
      var a = resumen_(k, q, visto_(datos(), q), hoy); if (a) envia_(q, a);
    });
  });
  // 3. de madrugada: copia de seguridad y papelera
  if (T.COPIA !== hoy && ahora - momento(hoy, '00:00') >= 240) { p.setProperty('COPIA', hoy); copia_(datos()); }
}
function vivos_(D) { return { eventos: D.eventos.filter(function (x) { return !x.bor; }), tareas: D.tareas.filter(function (x) { return !x.bor; }) }; }
function textoAviso_(D, x, ahora) {
  var e = null, ev = false; D.eventos.forEach(function (y) { if (y.id === x[2] && !y.bor) { e = y; ev = true; } }); D.tareas.forEach(function (y) { if (y.id === x[2] && !y.bor && !y.ok) e = y; });
  if (!e || (e.pv && e.por !== x[1])) return null;
  var cuando = x[3] === hoy_() ? 'Hoy' : fechaCorta(x[3], hoy_()), c = CATS[e.c || 'otro'];
  return { t: (ev ? c.i : '☑️') + ' ' + e.t, b: cuando + (e.h ? ' a las ' + e.h : '') + (e.l ? ' · ' + e.l : ''), v: ev ? 'e:' + x[2] + ':' + x[3] : 'tareas' };
}
function nomTurno_(D, m, q, f) { var t = tipoTurno(D.tipos, m[q + f]); return t ? t.n + (t.libre ? '' : ' ' + t.de + '–' + t.a) : ''; }
function resumen_(k, q, D, hoy) {
  var m = mapaTurnos(D.turnos), o = q === 'a' ? 'b' : 'a', L = [], f = k === 'noche' ? masDias(hoy, 1) : hoy, N = D.nombres;
  if (k === 'semana') {
    var E = eventosEntre(D.eventos.filter(function (e) { return e.est !== 'no'; }), masDias(hoy, 1), masDias(hoy, 7)), T = D.tareas.filter(function (t) { return !t.ok && t.f && t.f <= masDias(hoy, 7) && t.q !== o; }), lib = [];
    for (var i = 1; i < 8; i++) { var x = masDias(hoy, i), a = tipoTurno(D.tipos, m['a' + x]), b = tipoTurno(D.tipos, m['b' + x]); if (a && b && a.libre && b.libre && !a.fuera && !b.fuera) lib.push(DIAS_[diaSem(x)]); }
    if (lib.length) L.push('💚 Libráis los dos: ' + lib.join(', '));
    E.slice(0, 5).forEach(function (v) { L.push(CATS[v.e.c || 'otro'].i + ' ' + fechaCorta(v.f, hoy) + (v.e.h ? ' ' + v.e.h : '') + ' ' + v.e.t); }); if (E.length > 5) L.push('y ' + (E.length - 5) + ' más');
    if (T.length) L.push('☑️ ' + T.length + (T.length === 1 ? ' tarea' : ' tareas'));
    return { t: '🗓️ Vuestra semana', b: L.join('\n') || 'Sin nada apuntado todavía', v: 'cal' };
  }
  var mio = nomTurno_(D, m, q, f), suyo = nomTurno_(D, m, o, f), ev = eventosEntre(D.eventos.filter(function (e) { return e.est !== 'no'; }), f, f);
  var ta = D.tareas.filter(function (t) { return !t.ok && t.q !== o && t.f && t.f === f; }), at = D.tareas.filter(function (t) { return !t.ok && t.q !== o && t.f && t.f < (k === 'noche' ? f : hoy); });
  if (suyo) L.push(N[o] + ': ' + suyo);
  ev.slice(0, 5).forEach(function (v) { L.push(CATS[v.e.c || 'otro'].i + ' ' + (v.e.h && v.f === f ? v.e.h + ' ' : '') + v.e.t + (v.e.q === o ? ' (' + N[o] + ')' : '')); });
  if (ta.length) L.push('☑️ ' + ta.slice(0, 3).map(function (t) { return t.t; }).join(', ') + (ta.length > 3 ? ' y ' + (ta.length - 3) + ' más' : ''));
  var ca = casaEntre(D.casa, f, f, hoy).filter(function (v) { return v.q !== o; });
  if (ca.length) L.push('🧹 ' + ca.slice(0, 4).map(function (v) { return v.c.t; }).join(', ') + (ca.length > 4 ? ' y ' + (ca.length - 4) + ' más' : ''));
  if (at.length) L.push('⚠️ Sin hacer: ' + at.slice(0, 3).map(function (t) { return t.t; }).join(', ') + (at.length > 3 ? ' y ' + (at.length - 3) + ' más' : ''));
  if (k === 'noche' && !ev.length && !ta.length && !at.length && !ca.length && !mio) return null;
  return { t: (k === 'noche' ? '🌙 Mañana' : '☀️ Hoy') + (mio ? ': ' + mio : ''), b: L.join('\n') || 'Nada apuntado', v: k === 'noche' ? 'd:' + f : 'hoy' };
}

/* ── Lo que hace el otro ── */
function novedad_(t, n, antes, yo) {
  if (n.pv || t === 'casa' || t === 'diario') return null; if (t === 'notas') { var com = antes && !antes.pv && n.hilo && n.hilo !== antes.hilo; return n.bor || (!com && antes && !antes.pv) ? null : { t: (com ? '💬 ' : '💡 ') + n.t, b: N0_(yo) + (com ? ' ha comentado' : ' comparte una nota contigo'), v: 'n:' + n.id }; } if (antes && antes.pv) return null; var N = nombres_(), o = yo === 'a' ? 'b' : 'a', cuando = n.f ? ' · ' + fechaCorta(n.f, hoy_()) + (n.h ? ' ' + n.h : '') : '', v = t === 'eventos' ? 'e:' + n.id + ':' + n.f : 'tareas';
  if (t === 'logros') return n.ap && !n.bor && (!antes || !antes.ap) && n.q !== yo ? { t: '👏 ' + N[yo] + ' te aplaude', b: 'Por: ' + n.t, v: 'casa' } : null;
  if (t === 'eventos') {
    if (n.bor) return antes && !antes.bor ? { t: '🗑️ ' + n.t, b: N[yo] + ' lo ha quitado' + cuando, v: 'd:' + n.f } : null;
    if (n.est === 'p' + o && (!antes || antes.est !== n.est)) return { t: '💡 ' + N[yo] + ' propone: ' + n.t, b: 'Dile si puedes' + cuando, v: v };
    if (antes && antes.est === 'p' + yo && n.est === 'si') return { t: '✅ ' + n.t, b: N[yo] + ' puede' + cuando, v: v };
    if (antes && antes.est === 'p' + yo && n.est === 'no') return { t: '❌ ' + n.t, b: N[yo] + ' no puede' + cuando, v: v };
    if (!antes) return { t: CATS[n.c || 'otro'].i + ' ' + n.t, b: 'Lo ha apuntado ' + N[yo] + cuando, v: v };
    if (antes.f !== n.f || antes.h !== n.h) return { t: '🔁 ' + n.t, b: N[yo] + ' lo ha cambiado' + cuando, v: v };
  }
  if (t === 'tareas' && !n.bor && !n.ok && n.q !== yo && (!antes || antes.q !== n.q)) return { t: '☑️ ' + n.t, b: (antes && n.alt ? 'Ahora te toca a ti' : 'Te lo ha apuntado ' + N[yo]) + cuando, v: v };
  return null;
}
function N0_(q) { return nombres_()[q]; }
/** Siempre dentro de con_(). */
function encola_(yo, L) { var o = yo === 'a' ? 'b' : 'a'; if (!prefsDe_(o).otro || !P_().getProperty('U_' + o)) return; pjPon_('COLA', pj_('COLA', []).concat(L.map(function (a) { return { q: o, t: a.t.slice(0, 120), b: a.b.slice(0, 160), v: a.v }; })).slice(-14)); }
function enviaCola_() {
  var L = con_(function () { var c = pj_('COLA', []); P_().deleteProperty('COLA'); return c; });
  ['a', 'b'].forEach(function (q) { var x = L.filter(function (a) { return a.q === q; }); if (x.length > 3) x = [{ t: '🔔 ' + nombres_()[q === 'a' ? 'b' : 'a'] + ' ha hecho ' + x.length + ' cambios', b: x.slice(0, 4).map(function (a) { return a.t; }).join('\n'), v: 'hoy' }]; x.forEach(function (a) { empuja_(q, a); }); });
}
function avisarOtro_() { enviaCola_(); return { ok: true }; }

/* ── Copia de seguridad diaria dentro de la propia hoja (7 días) y vaciado de la papelera ── */
function copia_(D) {
  con_(function () {
    var h = hoja_(H_COPIAS, ['Día', 'Parte', 'Datos']), hoy = hoy_(), tope = masDias(hoy, -7), viejas = filas_(h, 3).filter(function (f) { var d = leido_(f[0]); return d > tope && d !== hoy; }), s = JSON.stringify({ eventos: D.eventos, tareas: D.tareas, compra: D.compra, notas: D.notas, obras: D.obras, diario: D.diario, docs: D.docs, casa: D.casa, logros: D.logros, meses: D.meses, turnos: D.turnos }), n = [];
    for (var i = 0; i * 45000 < s.length; i++) n.push([hoy, String(i + 1), s.substr(i * 45000, 45000)]);
    var L = n.concat(viejas), u = h.getLastRow(); pon_(h, 2, L); if (u > L.length + 1) h.getRange(L.length + 2, 1, u - L.length - 1, 3).clearContent();
    // lo hecho hace más de dos meses se queda resumido por meses: primero el resumen, después se borran las filas (si se corta, no se cuenta dos veces)
    var M = pj_('MESES', { hasta: '', m: {} }), corte = masDias(hoy, -62), viejos = D.logros.filter(function (x) { return !x.bor && x.f <= corte && x.f > M.hasta; });
    if (corte > M.hasta) { viejos.forEach(function (x) { var k = x.f.slice(0, 7), s = sumaHecho([x]), v = M.m[k] || [0, 0, 0, 0]; M.m[k] = [v[0] + s.n.a, v[1] + s.p.a, v[2] + s.n.b, v[3] + s.p.b]; }); M.hasta = corte; pjPon_('MESES', M); }
    var hl = hojaT_('logros'), jf = campos_('logros').indexOf('f'), FL = filas_(hl, jf + 1); for (var z = FL.length - 1; z >= 0; z--) if (leido_(FL[z][jf]) && leido_(FL[z][jf]) <= M.hasta) hl.deleteRow(z + 2);
    var lim = masDias(hoy, -PAPELERA_DIAS);
    Object.keys(T_).forEach(function (t) {
      var H = hojaT_(t), k = campos_(t), ib = k.indexOf('bor'), io = k.indexOf('ok'), F = filas_(H, k.length);
      for (var r = F.length - 1; r >= 0; r--) { var b = leido_(F[r][ib]), ok = t === 'compra' ? leido_(F[r][io]) : ''; if ((b && b < lim) || (ok && ok < lim)) H.deleteRow(r + 2); }
    });
    subeRev_();                                                                          // lo cacheado ya no vale
  });
}

/* ── Envío ── */
function envia_(q, a) {
  if (empuja_(q, a)) return; var c = prefsDe_(q).correo;
  if (c) try { MailApp.sendEmail({ to: c, name: 'Nido', subject: a.t, body: a.b + '\n\n' + APP }); } catch (e) { console.error('correo: ' + e.message); }
}
function subs_(q) { return pj_('SUBS_' + q, []); }
function pushClave_() { return { ok: true, clave: avisoClave_().pub }; }
function pushAlta_(yo, token, s) {
  s = s || {}; var k = s.keys || {}, url = String(s.endpoint || '');
  if (url.length > 800 || !/^https:\/\/(web\.push\.apple\.com|fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.notify\.windows\.com)\/[^\s]+$/.test(url)) falla_('Este navegador no admite avisos');
  try { if (deB64_(k.p256dh).length !== 65 || deB64_(k.auth).length !== 16) throw 0; p256Punto_(deB64_(k.p256dh)); } catch (e) { falla_('Dispositivo no válido'); }
  con_(function () { ['a', 'b'].forEach(function (q) { var L = subs_(q), M = L.filter(function (x) { return x.u !== url; }); if (q === yo) M.push({ u: url, k: String(k.p256dh), a: String(k.auth) }); pjPon_('SUBS_' + q, M.slice(-6)); }); });
  return { ok: true };
}
function pushQuitar_(yo, token, url) { con_(function () { pjPon_('SUBS_' + yo, subs_(yo).filter(function (x) { return x.u !== url; })); }); return { ok: true }; }
function pushProbar_(yo) { return empuja_(yo, { t: '🔔 Nido', b: 'Los avisos funcionan en este dispositivo', v: 'hoy' }) ? { ok: true } : { ok: false, error: 'No ha llegado. Desactiva los avisos y vuelve a activarlos.' }; }
/** Envía a todos los dispositivos de una persona y quita los que ya no existen. Devuelve cuántos lo han aceptado. */
function empuja_(q, a) {
  var n = 0, fuera = []; subs_(q).forEach(function (s) {
    try {
      var c = UrlFetchApp.fetch(s.u, { method: 'post', muteHttpExceptions: true, contentType: 'application/octet-stream', headers: { TTL: '43200', Urgency: 'high', 'Content-Encoding': 'aes128gcm', Authorization: vapid_(s.u) }, payload: conSigno_(cifrarAviso_(JSON.stringify(a), s)) }).getResponseCode();
      if (c >= 200 && c < 300) n++; else console.error('aviso: respuesta ' + c); if (c === 404 || c === 410) fuera.push(s.u);
    } catch (e) { console.error('aviso: ' + e.message); }
  });
  if (fuera.length) pjPon_('SUBS_' + q, subs_(q).filter(function (x) { return fuera.indexOf(x.u) < 0; }));
  return n;
}

/* ── Puesta en marcha ── solo desde el editor */
function instalar() {
  if (!P_().getProperty('HOJA_ID')) P_().setProperty('HOJA_ID', SpreadsheetApp.create('Nido · datos').getId());
  Object.keys(T_).forEach(hojaT_); hoja_(H_TURNOS, ['Fecha', 'Persona', 'Turno', 'Apuntado']); hoja_(H_REG, ['Cuándo', 'Qué', 'Quién', 'Dispositivo']); hoja_(H_COPIAS, ['Día', 'Parte', 'Datos']); docs_(); hoja_(H_FOTOS, F_CAB_); Object.keys(T_).forEach(campos_);
  var L = libro_(); L.setSpreadsheetTimeZone(TZ); avisoClave_();
  if (!P_().getProperty('PREFS_a')) prefs_('a', '', { correo: P_().getProperty('correo_dueno') || '' });
  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('minutero').timeBased().everyMinutes(CADA_MIN).create(); ScriptApp.newTrigger('alEditar').forSpreadsheet(L).onEdit().create();
  Logger.log('INSTALADO · ' + L.getSheets().map(function (h) { return h.getName(); }).join(', ') + ' · activadores: ' + ScriptApp.getProjectTriggers().length);
}
function alEditar() { subeRev_(); }                                                      // lo que se cambie a mano en la hoja se ve en la app
/** Manda al correo del dueño los enlaces de alta de quien aún no tenga cuenta. */
function invitar() { invitaciones_(['a', 'b'].filter(function (q) { return !cuenta_(q); })); }
function restablecerA() { invitaciones_(['a']); }
/** Una vez, desde el editor: el turno de «no estar en casa» que ya usabais pasa a ser libre y fuera de casa; si no hay, lo añade. */
function ponFuera() {
  con_(function () {
    var L = tipos_(), re = /\bno\b.*\bcasa\b|\bfuera\b/, hay = L.filter(function (t) { return t.fuera || re.test(llano(t.n)); }), ids = {}; L.forEach(function (t) { ids[t.id] = 1; });
    Logger.log('ANTES · ' + JSON.stringify(L));
    hay.forEach(function (t) { t.libre = true; t.fuera = true; delete t.de; delete t.a; });
    if (!hay.length) { var id = ['F', 'NC', 'X', 'FC'].filter(function (i) { return !ids[i]; })[0]; L.push({ id: id, n: 'No estaré en casa', libre: true, fuera: true, c: '#FF3B30' }); }
    pjPon_('TIPOS', L); subeRev_(); Logger.log('TIPOS · ' + L.map(function (t) { return t.id + ' ' + t.n + ' ' + t.c + (t.fuera ? ' FUERA' : t.libre ? ' libre' : ' ' + t.de + '-' + t.a); }).join(' | '));
  });
}
function restablecerB() { invitaciones_(['b']); }
function invitaciones_(qs) {
  var c = P_().getProperty('correo_dueno'), N = nombres_(); if (!qs.length || !c) { Logger.log('nada que enviar'); return; }
  MailApp.sendEmail({ to: c, name: 'Nido', subject: '🏡 Nido · enlaces para crear vuestras cuentas', body: 'Cada enlace es personal, vale una sola vez y caduca en 7 días.\n\n' + qs.map(function (q) { return N[q] + ':\n' + invita_(q); }).join('\n\n') + '\n\nÁbrelo en Safari en el iPhone de esa persona. Crea su contraseña y su código de 6 dígitos.\n' });
  Logger.log('INVITACIONES ENVIADAS: ' + qs.length);
}

/* ── Criptografía de Web Push y curva P-256 ── viene de Mis Finanzas, ya probada contra los vectores del estándar */
function avisoClave_() {
  var p = PropertiesService.getScriptProperties(), g = p.getProperty('AVISO_CLAVE');
  if (g) return JSON.parse(g);
  var d = azar_(32), k = { priv: aB64_(d), pub: aB64_(p256Bytes_(p256Por_(aNum_(d), P256_.G))) };
  p.setProperty('AVISO_CLAVE', JSON.stringify(k));
  return k;
}
function vapid_(url) {
  var K = avisoClave_(), t = function (o) { return aB64_(utf8_(JSON.stringify(o))); };
  var m = t({ typ: 'JWT', alg: 'ES256' }) + '.' + t({ aud: url.match(/^https:\/\/[^\/]+/)[0], exp: Math.floor(Date.now() / 1000) + 43200, sub: APP });
  return 'vapid t=' + m + '.' + aB64_(firmar_(utf8_(m), deB64_(K.priv))) + ', k=' + K.pub;
}
// Bytes 0-255 ↔ los bytes con signo de Apps Script, base64 para web y números grandes
function sinSigno_(b) { return b.map(function (x) { return x & 255; }); }
function conSigno_(b) { return b.map(function (x) { return x > 127 ? x - 256 : x; }); }
function utf8_(s) { return sinSigno_(Utilities.newBlob(s).getBytes()); }
function aB64_(b) { return Utilities.base64Encode(conSigno_(b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function deB64_(s) { s = String(s).replace(/-/g, '+').replace(/_/g, '/').replace(/=+$/, ''); while (s.length % 4) s += '='; return sinSigno_(Utilities.base64Decode(s)); }
function hmac_(clave, b) { return sinSigno_(Utilities.computeHmacSha256Signature(conSigno_(b), conSigno_(clave))); }
function azar_(n) { return sinSigno_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Utilities.getUuid() + Utilities.getUuid())).slice(0, n); }
function aNum_(b) { return BigInt('0x' + b.map(function (x) { return ('0' + x.toString(16)).slice(-2); }).join('')); }
function deNum_(n, l) { var h = n.toString(16), o = []; while (h.length < l * 2) h = '0' + h; for (var i = 0; i < h.length; i += 2) o.push(parseInt(h.substr(i, 2), 16)); return o; }
// Curva P-256 (la que exigen las notificaciones web; Apps Script no la trae)
var P256_ = (function () {
  var p = BigInt('0xffffffff00000001000000000000000000000000ffffffffffffffffffffffff');
  return { p: p, a: p - BigInt(3), b: BigInt('0x5ac635d8aa3a93e7b3ebbd55769886bc651d06b0cc53b0f63bce3c3e27d2604b'),
    n: BigInt('0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551'),
    G: [BigInt('0x6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296'), BigInt('0x4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5')] };
})();
function mod_(x, m) { var r = x % m; return r < BigInt(0) ? r + m : r; }
function inv_(x, m) { var a = mod_(x, m), b = m, u = BigInt(1), v = BigInt(0), q, t; while (a > BigInt(1)) { q = b / a; t = b - q * a; b = a; a = t; t = v - q * u; v = u; u = t; } return mod_(u, m); }
function p256Suma_(A, B) {
  if (!A) return B; if (!B) return A;
  var p = P256_.p, l;
  if (A[0] === B[0]) { if (mod_(A[1] + B[1], p) === BigInt(0)) return null; l = (BigInt(3) * A[0] * A[0] + P256_.a) * inv_(BigInt(2) * A[1], p); }
  else l = (B[1] - A[1]) * inv_(B[0] - A[0], p);
  l = mod_(l, p); var x = mod_(l * l - A[0] - B[0], p);
  return [x, mod_(l * (A[0] - x) - A[1], p)];
}
function p256Por_(k, P) { var R = null, s = mod_(k, P256_.n).toString(2); for (var i = 0; i < s.length; i++) { R = p256Suma_(R, R); if (s[i] === '1') R = p256Suma_(R, P); } return R; }
function p256Bytes_(P) { return [4].concat(deNum_(P[0], 32), deNum_(P[1], 32)); }
function p256Punto_(b) {
  var x = aNum_(b.slice(1, 33)), y = aNum_(b.slice(33)), p = P256_.p;
  if (b[0] !== 4 || x >= p || y >= p || mod_(y * y - x * x * x - P256_.a * x - P256_.b, p) !== BigInt(0)) throw new Error('punto no válido');
  return [x, y];
}
function firmar_(m, priv) {
  var n = P256_.n, z = aNum_(sinSigno_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, conSigno_(m))));
  for (;;) {
    var k = mod_(aNum_(hmac_(priv, m.concat(azar_(32)))), n); if (k === BigInt(0)) continue;
    var r = mod_(p256Por_(k, P256_.G)[0], n), s = mod_(inv_(k, n) * (z + r * aNum_(priv)), n);
    if (r !== BigInt(0) && s !== BigInt(0)) return deNum_(r, 32).concat(deNum_(s, 32));
  }
}
/** Cifrado de Web Push (RFC 8291): solo el dispositivo puede leer el texto. sal y priv fijos solo en pruebas. */
function cifrarAviso_(texto, s, sal, priv) {
  sal = sal || azar_(16); priv = priv || azar_(32);
  var ua = deB64_(s.k), yo = p256Bytes_(p256Por_(aNum_(priv), P256_.G)), comun = deNum_(p256Por_(aNum_(priv), p256Punto_(ua))[0], 32);
  var ikm = hmac_(hmac_(deB64_(s.a), comun), utf8_('WebPush: info').concat([0], ua, yo, [1]));
  var prk = hmac_(sal, ikm), info = function (t) { return utf8_('Content-Encoding: ' + t).concat([0, 1]); };
  var cek = hmac_(prk, info('aes128gcm')).slice(0, 16), nonce = hmac_(prk, info('nonce')).slice(0, 12);
  return sal.concat([0, 0, 16, 0, 65], yo, gcm_(cek, nonce, utf8_(texto).concat([2])));
}
function aes_(clave) {
  var S = [], x = 1, y = 1, i, d2 = function (a) { return (a << 1 ^ (a & 128 ? 27 : 0)) & 255; };
  do { x = x ^ d2(x); y ^= y << 1; y ^= y << 2; y ^= y << 4; y &= 255; if (y & 128) y ^= 9; S[x] = (y ^ (y << 1 | y >> 7) ^ (y << 2 | y >> 6) ^ (y << 3 | y >> 5) ^ (y << 4 | y >> 4)) & 255 ^ 99; } while (x !== 1);
  S[0] = 99;
  var W = clave.slice(), rc = 1;
  for (i = 16; i < 176; i += 4) {
    var t = W.slice(i - 4, i);
    if (i % 16 === 0) { t = [S[t[1]] ^ rc, S[t[2]], S[t[3]], S[t[0]]]; rc = d2(rc); }
    for (var j = 0; j < 4; j++) W[i + j] = W[i - 16 + j] ^ t[j];
  }
  return function (b) {
    var e = b.map(function (v, k) { return v ^ W[k]; });
    for (var r = 1; r <= 10; r++) {
      var o = e.map(function (_, k) { return S[e[(k + 4 * (k % 4)) % 16]]; });
      if (r < 10) o = o.map(function (v, k) { var c = k - k % 4, q = k % 4, a1 = o[c + (q + 1) % 4]; return d2(v ^ a1) ^ a1 ^ o[c + (q + 2) % 4] ^ o[c + (q + 3) % 4]; });
      e = o.map(function (v, k) { return v ^ W[r * 16 + k]; });
    }
    return e;
  };
}
function gcm_(clave, nonce, m) {
  var E = aes_(clave), H = aNum_(E([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0])), R = BigInt('0xe1000000000000000000000000000000'), U0 = BigInt(0), U1 = BigInt(1);
  var bloque = function (i) { return E(nonce.concat([0, 0, i >> 8, i & 255])); }, c = [], i;
  for (i = 0; i < m.length; i += 16) { var k = bloque(2 + i / 16); m.slice(i, i + 16).forEach(function (v, j) { c.push(v ^ k[j]); }); }
  var g = U0, por = function (x) { var z = U0, v = H; for (var b = 127; b >= 0; b--) { if (x >> BigInt(b) & U1) z ^= v; v = v & U1 ? v >> U1 ^ R : v >> U1; } return z; };
  var d = c.slice(); while (d.length % 16) d.push(0);
  d = d.concat([0, 0, 0, 0, 0, 0, 0, 0], deNum_(BigInt(c.length * 8), 8));
  for (i = 0; i < d.length; i += 16) g = por(g ^ aNum_(d.slice(i, i + 16)));
  var t = bloque(1), G = deNum_(g, 16);
  return c.concat(G.map(function (v, j) { return v ^ t[j]; }));
}

