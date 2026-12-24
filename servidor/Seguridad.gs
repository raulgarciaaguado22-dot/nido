/* Nido · acceso: contraseña + código de 6 dígitos (TOTP) y llaves de acceso (Face ID / Touch ID) comprobadas en el servidor.
   Cada persona ('a' o 'b') tiene su cuenta en la propiedad U_a / U_b. */
function hex_(b) { return b.map(function (x) { return ('0' + (x & 255).toString(16)).slice(-2); }).join(''); }
function sha_(b) { return sinSigno_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, conSigno_(b))); }
function huella_(t) { return hex_(sha_(utf8_(String(t)))); }
function hashClave_(clave, sal, rondas) {
  var k = conSigno_(utf8_(sal)), h = Utilities.computeHmacSha256Signature(conSigno_(utf8_(String(clave))), k);
  for (var i = 1; i < rondas; i++) h = Utilities.computeHmacSha256Signature(h, k);
  return hex_(h);
}
function iguales_(a, b) { a = String(a || ''); b = String(b || ''); var d = a.length ^ b.length; for (var i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0); return d === 0; }
function cuenta_(q) { return pj_('U_' + q, null); }
function claveOk_(u, clave) { var m = String(u.hash).match(/^v2\$(\d+)\$([0-9a-f]+)$/); return !!m && iguales_(hashClave_(String(clave || '').slice(0, 200), u.sal, +m[1]), m[2]); }
function claveNueva_(clave) { var sal = Utilities.getUuid() + Utilities.getUuid(); return { sal: sal, hash: 'v2$' + RONDAS_HASH + '$' + hashClave_(clave, sal, RONDAS_HASH) }; }
function claveDebil_(c, nombre) {
  c = String(c || '');
  if (c.length < 10) return 'La contraseña debe tener al menos 10 caracteres';
  if (c.length > 128) return 'La contraseña es demasiado larga';
  if (!/[a-zñA-ZÑ]/.test(c) || !/\d/.test(c)) return 'Mezcla letras y números';
  if (nombre && llano(c).indexOf(llano(nombre)) >= 0) return 'No puede contener tu nombre';
  if (/^(.)\1+$/.test(c) || /12345|abcdef|qwerty|password|contrase/i.test(c)) return 'Es demasiado fácil de adivinar';
  return '';
}
function apunta_(evento, q, info) {
  try {
    var h = hoja_(H_REG, ['Cuándo', 'Qué', 'Quién', 'Dispositivo']); h.insertRowBefore(2);
    pon_(h, 2, [[ahora_(), limpio_(evento, 120), q ? nombres_()[q] : '', limpio_(info, 160)]]);
    if (h.getLastRow() > 1501) h.deleteRows(1502, h.getLastRow() - 1501);
  } catch (e) { console.error('registro: ' + e.message); }
}
/** Aviso de seguridad a su dueño: notificación y correo (si lo ha puesto). */
function avisarSeg_(q, asunto, texto) {
  var a = { t: '🔒 ' + asunto, b: texto + ' Si no has sido tú, entra en Ajustes › Seguridad y cierra todas las sesiones.', v: 'seg' };
  try { empuja_(q, a); } catch (e) { console.error(e.message); }
  try { var c = prefsDe_(q).correo; if (c) MailApp.sendEmail({ to: c, name: 'Nido', subject: a.t, body: a.b + '\n\n' + ahora_() + '\n' + APP }); } catch (e) { console.error('correo: ' + e.message); }
}

/* ── Sesiones ── en la caché: 60 min sin uso, 12 h como máximo */
function sesionNueva_(q) { var t = Utilities.getUuid() + Utilities.getUuid().replace(/-/g, ''); C_().put('s_' + huella_(t), JSON.stringify({ q: q, g: cuenta_(q).gen, i: Date.now() }), SESION_MIN * 60); return t; }
function sesionDatos_(t) { if (typeof t !== 'string' || t.length < 60 || t.length > 90) return null; var x = C_().get('s_' + huella_(t)); return x ? JSON.parse(x) : null; }
function sesion_(t) {
  if (typeof t === 'string' && t.slice(0, 2) === 'p_') return panelSesion_(t);
  var s = sesionDatos_(t); if (!s) return null; var u = cuenta_(s.q), k = 's_' + huella_(t);
  if (!u || u.gen !== s.g || Date.now() - s.i > SESION_MAX_H * 36e5) { C_().remove(k); return null; }
  C_().put(k, JSON.stringify(s), SESION_MIN * 60); return s.q;
}
/* ── Panel de cocina ── un dispositivo que se queda abierto. Su llave dura 180 días, solo sirve para lo común y se quita desde Ajustes. */
function panelAlta_(yo, token, nombre) {
  var t = 'p_' + Utilities.getUuid() + Utilities.getUuid().replace(/-/g, ''); nombre = limpio_(nombre, 30) || 'Panel';
  con_(function () { var L = pj_('PANELES', []); if (L.length >= 5) falla_('Ya hay 5 paneles. Quita uno en Ajustes › Seguridad.'); L.push({ h: huella_(t), q: yo, n: nombre, c: hoy_(), id: huella_('id' + t).slice(0, 16) }); pjPon_('PANELES', L); });
  apunta_('Panel de cocina activado: ' + nombre, yo, ''); avisarSeg_(yo, 'Panel activado', 'Un dispositivo se queda abierto como panel de cocina con lo común de los dos.'); return { ok: true, token: t };
}
function panelSesion_(t) { if (t.length < 60 || t.length > 90) return null; var h = huella_(t), hoy = hoy_(), r = null; pj_('PANELES', []).forEach(function (p) { if (iguales_(p.h, h) && difDias(p.c, hoy) <= 180 && cuenta_(p.q)) r = p.q; }); if (r) CASA_ = true; return r; }
function panelQuita_(yo, token, id) { con_(function () { pjPon_('PANELES', pj_('PANELES', []).filter(function (p) { return p.id !== id; })); }); apunta_('Panel de cocina quitado', yo, ''); return { ok: true }; }
function salir_(yo, token) { C_().remove('s_' + huella_(token)); return { ok: true }; }
function abre_(q, como, info) { apunta_('Entrada · ' + como, q, info); return { ok: true, token: sesionNueva_(q), d: visto_(todo_(), q), llaves: (cuenta_(q).llaves || []).length }; }

/* ── Intentos ── se cuentan ANTES de comprobar, así no sirve lanzar muchos a la vez */
function intento_(k, info) {
  return con_(function () {
    var c = C_(); if (c.get('blq_' + k)) falla_('Demasiados intentos. Espera ' + BLOQUEO_MIN + ' minutos' + (k !== 'x' ? ' o entra con Face ID.' : '.'));
    var n = +(c.get('int_' + k) || 0) + 1; c.put('int_' + k, String(n), 3600);
    if (n > MAX_FALLOS) { c.put('blq_' + k, '1', BLOQUEO_MIN * 60); c.remove('int_' + k); return 'bloqueo'; }
    return '';
  });
}
/** 'a', 'b' o 'x' si no se reconoce. Vale con apellidos detrás: Safari a veces rellena el nombre completo. */
function quienEs_(usuario, N) { var q = llano(limpio_(usuario, 80)), es = function (n) { n = llano(n); return q === n || q.indexOf(n + ' ') === 0; }, a = es(N.a), b = es(N.b); return a === b ? 'x' : a ? 'a' : 'b'; }
function entrar_(usuario, clave, codigo, info) {
  var N = nombres_(), k = quienEs_(usuario, N), u = k === 'x' ? null : cuenta_(k); info = limpio_(info, 160);
  if (intento_(k, info)) { apunta_('Acceso bloqueado ' + BLOQUEO_MIN + ' min por intentos fallidos', k === 'x' ? '' : k, info); if (u) avisarSeg_(k, 'Intentos fallidos', 'Alguien ha fallado varias veces al entrar en tu cuenta.'); falla_('Demasiados intentos. Espera ' + BLOQUEO_MIN + ' minutos' + (u ? ' o entra con Face ID.' : '.')); }
  if (!u) { hashClave_(String(clave || '').slice(0, 200), 'nadie', RONDAS_HASH); Utilities.sleep(500); return { ok: false, error: MAL_ENTRADA_ }; }
  if (!claveOk_(u, clave)) { apunta_('Contraseña incorrecta', k, info); Utilities.sleep(500); return { ok: false, error: MAL_ENTRADA_ }; }
  if (!codigo) { descuenta_(k); return { ok: false, pedirCodigo: true }; }
  if (!gastaTotp_(k, codigo)) { apunta_('Código incorrecto', k, info); Utilities.sleep(500); return { ok: false, pedirCodigo: true, error: 'Ese código no es correcto o ya se ha usado' }; }
  C_().remove('int_' + k); return abre_(k, 'contraseña y código', info);
}
var MAL_ENTRADA_ = 'Nombre o contraseña incorrectos. El nombre es solo el de pila, sin correo.';
function descuenta_(k) { var c = C_(), n = +(c.get('int_' + k) || 0); if (n > 0) c.put('int_' + k, String(n - 1), 3600); }

/* ── Código de 6 dígitos (TOTP, RFC 6238) ── */
var B32_ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function secreto_() { var b = azar_(32), s = ''; for (var i = 0; i < 32; i++) s += B32_.charAt(b[i] % 32); return s; }
function b32_(s) { var bits = '', o = []; for (var i = 0; i < s.length; i++) bits += ('0000' + B32_.indexOf(s.charAt(i)).toString(2)).slice(-5); for (var j = 0; j + 8 <= bits.length; j += 8) o.push(parseInt(bits.substr(j, 8), 2)); return o; }
function totp_(sec, paso) {
  var m = [], c = paso; for (var i = 7; i >= 0; i--) { m[i] = c % 256; c = Math.floor(c / 256); }
  var h = sinSigno_(Utilities.computeHmacSignature(Utilities.MacAlgorithm.HMAC_SHA_1, conSigno_(m), conSigno_(b32_(sec)))), o = h[19] & 15;
  return ('000000' + (((h[o] & 127) << 24 | h[o + 1] << 16 | h[o + 2] << 8 | h[o + 3]) % 1000000)).slice(-6);
}
/** El paso (30 s) al que corresponde el código, o 0. Vale el actual y los vecinos. */
function pasoTotp_(sec, codigo) { codigo = String(codigo || '').replace(/\D/g, ''); if (codigo.length !== 6) return 0; var p = Math.floor(Date.now() / 30000), r = 0; [p - 1, p, p + 1].forEach(function (x) { if (iguales_(totp_(sec, x), codigo)) r = x; }); return r; }
/** Comprueba y gasta el código: cada uno vale una sola vez. */
function gastaTotp_(q, codigo) { return con_(function () { var u = cuenta_(q), p = pasoTotp_(u.totp, codigo); if (!p || p <= (u.ult || 0)) return false; u.ult = p; pjPon_('U_' + q, u); return true; }); }

/* ── Alta con invitación ── enlace de un solo uso, 7 días. El código va detrás de # y no pasa por ningún servidor web. */
function invita_(q) { var c = aB64_(azar_(32)); pjPon_('ALTA_' + q, { h: huella_(c), x: Date.now() + 7 * 864e5 }); return APP + '#alta=' + c; }
function alta_(codigo) {
  if (typeof codigo === 'string' && codigo.length > 30 && codigo.length < 80) { var h = huella_(codigo), r = null; ['a', 'b'].forEach(function (q) { var A = pj_('ALTA_' + q, null); if (A && A.x > Date.now() && iguales_(A.h, h)) r = { q: q, A: A }; }); if (r) return r; }
  Utilities.sleep(400); falla_('Este enlace ya se ha usado o ha caducado. Pide otro.');
}
function altaVer_(codigo) { return { ok: true, nombre: nombres_()[alta_(codigo).q] }; }
function altaClave_(codigo, clave) {
  var r = alta_(codigo), n = nombres_()[r.q], d = claveDebil_(clave, n); if (d) falla_(d);
  var c = claveNueva_(clave), s = secreto_(); r.A.p = { sal: c.sal, hash: c.hash, totp: s }; r.A.n = 0; pjPon_('ALTA_' + r.q, r.A);
  return { ok: true, secreto: s, uri: 'otpauth://totp/' + encodeURIComponent('Nido:' + n) + '?secret=' + s + '&issuer=Nido&digits=6&period=30' };
}
function altaFin_(codigo, totp, info) {
  var r = con_(function () {
    var r = alta_(codigo); if (!r.A.p) falla_('Empieza otra vez');
    var p = pasoTotp_(r.A.p.totp, totp);
    if (!p) { r.A.n = (r.A.n || 0) + 1; if (r.A.n > 10) P_().deleteProperty('ALTA_' + r.q); else pjPon_('ALTA_' + r.q, r.A); falla_('Ese código no es correcto. Espera al siguiente y prueba otra vez.'); }
    pjPon_('U_' + r.q, { sal: r.A.p.sal, hash: r.A.p.hash, totp: r.A.p.totp, ult: p, gen: Utilities.getUuid(), llaves: [] }); P_().deleteProperty('ALTA_' + r.q); return r;
  });
  apunta_('Cuenta creada o restablecida', r.q, limpio_(info, 160)); return abre_(r.q, 'alta', info);
}

/* ── Llaves de acceso (WebAuthn) ── la clave privada no sale del iPhone o del Mac; aquí solo está la pública */
function reto_() { var r = aB64_(azar_(32)); C_().put('r_' + r, '1', 300); return { ok: true, reto: r, rp: dominio_(SITIOS[1]) }; }
function dominio_(o) { return o.replace(/^https?:\/\/|:\d+$/g, ''); }
function cliente_(cd, tipo) {
  var b = deB64_(limpio_(cd, 4000)), o = JSON.parse(Utilities.newBlob(conSigno_(b)).getDataAsString('UTF-8')), k = 'r_' + limpio_(o.challenge, 100), c = C_();
  if (o.type !== tipo || SITIOS.indexOf(o.origin) < 0 || !c.get(k)) falla_('Ha caducado. Prueba otra vez.');
  c.remove(k); b.sitio = dominio_(o.origin); return b;
}
var SPKI_ = [48, 89, 48, 19, 6, 7, 42, 134, 72, 206, 61, 2, 1, 6, 8, 42, 134, 72, 206, 61, 3, 1, 7, 3, 66, 0];
function llaveAlta_(yo, token, x, clave) {
  x = x || {}; var u = cuenta_(yo);
  if (Date.now() - sesionDatos_(token).i > 15 * 6e4) { if (!clave) return { ok: false, pedirClave: true }; exigeClave_(yo, clave); }
  cliente_(x.cd, 'webauthn.create'); var pk = deB64_(limpio_(x.pk, 300)), id = limpio_(x.id, 400);
  if (pk.length !== 91 || pk.slice(0, 26).join() !== SPKI_.join() || !/^[A-Za-z0-9_-]{16,}$/.test(id)) falla_('Este dispositivo no admite Face ID aquí');
  p256Punto_(pk.slice(26));
  con_(function () { u = cuenta_(yo); u.llaves = (u.llaves || []).filter(function (l) { return l.id !== id; }).concat([{ id: id, pk: aB64_(pk.slice(26)), n: limpio_(x.nombre, 30) || 'Dispositivo', c: hoy_() }]).slice(-8); pjPon_('U_' + yo, u); });
  apunta_('Face ID activado', yo, x.nombre); avisarSeg_(yo, 'Face ID activado', 'Se ha activado Face ID en un dispositivo para entrar en tu cuenta.'); return { ok: true };
}
function entrarLlave_(x, info) {
  x = x || {}; var no = function () { Utilities.sleep(300); falla_('No he podido comprobar tu Face ID. Entra con tu contraseña.'); }, q = null, L = null, id = String(x.id || '');
  ['a', 'b'].forEach(function (k) { var u = cuenta_(k); (u && u.llaves || []).forEach(function (l) { if (iguales_(l.id, id)) { q = k; L = l; } }); });
  if (!L) no();
  var cd = cliente_(x.cd, 'webauthn.get'), ad = deB64_(limpio_(x.ad, 2000)), ok = false;
  // el dominio correcto (32 bytes), la persona presente (1) y verificada con la cara o la huella (4)
  if (ad.length < 37 || hex_(ad.slice(0, 32)) !== huella_(cd.sitio) || (ad[32] & 5) !== 5) no();
  try { ok = firmaOk_(ad.concat(sha_(cd)), der_(deB64_(limpio_(x.firma, 300))), p256Punto_(deB64_(L.pk))); } catch (e) { }
  if (!ok) { apunta_('Face ID no válido', q, info); no(); }
  return abre_(q, 'Face ID (' + L.n + ')', info);
}
function der_(b) {
  if (b[0] !== 48 || b[1] !== b.length - 2 || b[2] !== 2) throw new Error('firma'); var n = b[3], r = b.slice(4, 4 + n), i = 4 + n; if (b[i] !== 2 || b[i + 1] !== b.length - i - 2) throw new Error('firma');
  return [aNum_(r), aNum_(b.slice(i + 2))];
}
function firmaOk_(m, rs, Q) {
  var n = P256_.n, r = rs[0], s = rs[1], O = BigInt(0); if (r <= O || s <= O || r >= n || s >= n) return false;
  var w = inv_(s, n), z = aNum_(sha_(m)), R = p256Suma_(p256Por_(z * w, P256_.G), p256Por_(r * w, Q)); return !!R && mod_(R[0], n) === r;
}

/* ── Ajustes › Seguridad ── */
function exigeClave_(yo, clave) { if (intento_(yo)) falla_('Demasiados intentos. Espera ' + BLOQUEO_MIN + ' minutos.'); if (!claveOk_(cuenta_(yo), clave)) { Utilities.sleep(500); falla_('Contraseña incorrecta'); } C_().remove('int_' + yo); }
function seguridad_(yo) {
  var n = nombres_()[yo], h = hoja_(H_REG, ['Cuándo', 'Qué', 'Quién', 'Dispositivo']), L = h.getLastRow() < 2 ? [] : h.getRange(2, 1, Math.min(h.getLastRow() - 1, 120), 4).getValues();
  return { ok: true, llaves: (cuenta_(yo).llaves || []).map(function (l) { return { id: l.id, n: l.n, c: l.c }; }), avisos: subs_(yo).length, paneles: pj_('PANELES', []).map(function (p) { return { id: p.id, n: p.n, c: p.c, q: p.q }; }),
    registro: L.filter(function (f) { return String(f[2]).trim() === n; }).slice(0, 15).map(function (f) { return { m: leidoMin_(f[0]), e: String(f[1]), d: String(f[3]) }; }) };
}
function leidoMin_(v) { return v instanceof Date ? Utilities.formatDate(v, TZ, 'yyyy-MM-dd HH:mm') : String(v); }
function llaveQuitar_(yo, token, id) { con_(function () { var u = cuenta_(yo); u.llaves = (u.llaves || []).filter(function (l) { return l.id !== id; }); pjPon_('U_' + yo, u); }); apunta_('Face ID quitado', yo, ''); return { ok: true }; }
function cambiarClave_(yo, token, vieja, nueva, codigo) {
  exigeClave_(yo, vieja); var d = claveDebil_(nueva, nombres_()[yo]); if (d) falla_(d);
  if (intento_(yo)) falla_('Demasiados intentos. Espera ' + BLOQUEO_MIN + ' minutos.');
  if (!gastaTotp_(yo, codigo)) falla_('El código de 6 dígitos no es correcto o ya se ha usado'); C_().remove('int_' + yo);
  con_(function () { var u = cuenta_(yo), c = claveNueva_(nueva); u.sal = c.sal; u.hash = c.hash; u.gen = Utilities.getUuid(); pjPon_('U_' + yo, u); });
  apunta_('Contraseña cambiada', yo, ''); avisarSeg_(yo, 'Contraseña cambiada', 'Se ha cambiado la contraseña de tu cuenta y se han cerrado las demás sesiones.'); return { ok: true, token: sesionNueva_(yo) };
}
/** Cierra todas las sesiones y quita Face ID de todos los dispositivos de esta persona. */
function cerrarTodo_(yo) { con_(function () { pjPon_('PANELES', pj_('PANELES', []).filter(function (p) { return p.q !== yo; })); var u = cuenta_(yo); u.gen = Utilities.getUuid(); u.llaves = []; pjPon_('U_' + yo, u); }); apunta_('Todas las sesiones cerradas', yo, ''); return { ok: true }; }
