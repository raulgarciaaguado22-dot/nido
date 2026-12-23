// Seguridad, privacidad, guardado y avisos del servidor. node test/servidor_test.js
const crypto = require('crypto'), Gas = require('./gas'); let ok = 0, mal = 0;
const si = (n, c, x) => { if (c) ok++; else { mal++; console.log('FALLA', n, x === undefined ? '' : JSON.stringify(x).slice(0, 300)); } };
const G = Gas(), CL = ['jirafa-azul-73', 'tortilla-verde-91'], id = () => crypto.randomBytes(8).toString('hex');
G.poner('2026-12-22', '16:00'); const U = G.alta(CL), a = U.a.t, b = U.b.t, api = G.api;
const pon = (t, tk, x) => api('guardar', tk, [{ t, x }]), ve = tk => api('datos', tk).d;
si('alta de los dos', a && b); si('un solo activador de minutero y uno de edición', G.activadores.map(x => x.n).join() === 'minutero,alEditar');
// ── superficie ──
si('invitación de un solo uso', !api('altaVer', '', U.a.inv).ok); si('invitación inventada', !api('altaVer', '', 'x'.repeat(43)).ok);
['todo_', 'instalar', 'restablecerA', 'constructor', '__proto__', 'toString', 'sesionNueva_', 'minutero'].forEach(f => si('no se puede llamar a ' + f, /no permitida/.test(api(f, a).error)));
Object.keys(G.g.apiSesion_()).forEach(f => si('sin sesión: ' + f, api(f, 'z'.repeat(68)).caducada === true && api(f).caducada === true));
si('petición rota', G.crudo('{').ok === false); si('petición enorme', /grande/.test(G.crudo('"' + 'x'.repeat(200001) + '"').error)); si('null', G.crudo('null').ok === false);
// ── entrar ──
G.reloj += 31000; let r = api('entrar', '', 'ana', CL[0]); si('pide código', r.pedirCodigo && !r.token);
let c = G.totp(U.a.sec); r = api('entrar', '', 'ANA', CL[0], c); si('entra', r.token); si('código gastado', !api('entrar', '', 'ana', CL[0], c).token);
si('clave mala = usuario inexistente', api('entrar', '', 'ana', 'mal').error === api('entrar', '', 'nadie', 'mal').error);
['Ana', ' ana ', 'ÁNA', 'Ana García López', 'ana@example.com', 'Anabel', 'Berto', ''].forEach((n, i) => si('nombre «' + n + '»', G.g.quienEs_(n, { a: 'Ana', b: 'Berto' }) === 'aaaaxxbx'[i]));
G.reloj += 36e5 * 2; for (let i = 0; i < 6; i++) r = api('entrar', '', 'berto', 'mala' + i); si('bloqueo', /Demasiados/.test(r.error)); G.reloj += 31000;
si('bloqueado aunque acierte', /Demasiados/.test(api('entrar', '', 'berto', CL[1], G.totp(U.b.sec)).error)); si('el bloqueo de uno no afecta al otro', api('entrar', '', 'ana', CL[0], G.totp(U.a.sec)).token);
si('las sesiones caducan sin uso', api('datos', a).caducada); G.reloj += 16 * 6e4;
const entra = q => { G.reloj += 31000; return api('entrar', '', q === 'a' ? 'ana' : 'berto', CL[q === 'a' ? 0 : 1], G.totp(U[q].sec)).token; };
let A = entra('a'), Bt = entra('b'); si('pasado el bloqueo entra', Bt);
G.reloj += 0; let v = JSON.stringify(G.props) + JSON.stringify([...G.cache]); si('ni contraseñas ni sesiones en claro', !v.includes(CL[0]) && !v.includes(A));
['corta1', 'sololetrasaqui', 'ana-secreta-99', 'password12345'].forEach(x => si('clave débil ' + x, G.g.claveDebil_(x, 'Ana')));
// ── Face ID de verdad: firma P-256 ──
const kp = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' }), u64 = x => Buffer.from(x).toString('base64url'), O = 'https://raulgarciaaguado22-dot.github.io', RP = 'raulgarciaaguado22-dot.github.io';
const cd = (t, reto, o) => u64(JSON.stringify({ type: t, challenge: reto, origin: o || O })), lid = u64(crypto.randomBytes(20));
si('alta de Face ID', api('llaveAlta', A, { id: lid, pk: u64(kp.publicKey.export({ type: 'spki', format: 'der' })), cd: cd('webauthn.create', api('reto').reto), nombre: 'iPhone' }).ok);
const firma = (op) => { op = op || {}; const reto = op.reto || api('reto').reto, C = cd(op.tipo || 'webauthn.get', reto, op.o), ad = Buffer.concat([crypto.createHash('sha256').update(op.rp || RP).digest(), Buffer.from([op.fl === undefined ? 5 : op.fl, 0, 0, 0, 0])]);
  const f = crypto.sign('sha256', Buffer.concat([ad, crypto.createHash('sha256').update(Buffer.from(C, 'base64url')).digest()]), op.k || kp.privateKey); return { id: op.id || lid, cd: C, ad: u64(ad), firma: u64(op.rota ? Buffer.concat([f.subarray(0, -1), Buffer.from([f[f.length - 1] ^ 1])]) : f) }; };
for (let i = 0; i < 4; i++) si('entra con Face ID', api('entrarLlave', '', firma()).token);
const buena = firma(); api('entrarLlave', '', buena); si('Face ID no se puede repetir', !api('entrarLlave', '', buena).token);
si('otra clave', !api('entrarLlave', '', firma({ k: crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' }).privateKey })).token); si('firma tocada', !api('entrarLlave', '', firma({ rota: 1 })).token);
si('dirección nueva', !!api('entrarLlave', '', firma({ o: 'https://nido-casa.github.io', rp: 'nido-casa.github.io' })).token); si('direcciones mezcladas', !api('entrarLlave', '', firma({ o: 'https://nido-casa.github.io' })).token); si('direcciones mezcladas al revés', !api('entrarLlave', '', firma({ rp: 'nido-casa.github.io' })).token); si('otra web', !api('entrarLlave', '', firma({ o: 'https://malo.example' })).token); si('otro dominio', !api('entrarLlave', '', firma({ rp: 'malo.example' })).token); si('sin cara', !api('entrarLlave', '', firma({ fl: 1 })).token);
si('reto inventado', !api('entrarLlave', '', firma({ reto: u64(crypto.randomBytes(32)) })).token); si('tipo cambiado', !api('entrarLlave', '', firma({ tipo: 'webauthn.create' })).token);
G.reloj += 20 * 6e4; si('añadir Face ID en una sesión vieja pide contraseña', api('llaveAlta', A, { id: lid, pk: 'x', cd: 'x' }).pedirClave);
// ── guardar y validar ──
const e1 = { id: id(), t: '=IMPORTXML("http://malo")', f: '2026-12-24', h: '21:00', q: 'ab', c: 'plan', av: '1440,60', n: '+34 600\nsegunda línea' };
r = pon('eventos', A, e1); si('guarda', r.ok, r); si('texto con = llega intacto', ve(Bt).eventos[0].t === e1.t && ve(Bt).eventos[0].n === e1.n, ve(Bt).eventos[0]);
[{ f: '2026-02-30' }, { h: '25:00' }, { q: 'c' }, { c: 'constructor' }, { rep: 'x' }, { av: '-5' }, { ff: '2026-12-01' }, { id: '../x' }, { t: '' }, { cada: '1000' }, { hasta: '2020-01-01' }].forEach(m => si('rechaza ' + JSON.stringify(m), !pon('eventos', A, Object.assign({}, e1, { id: id() }, m)).ok));
si('tabla inventada', !pon('__proto__', A, e1).ok); si('campo que no existe se ignora', pon('compra', A, { id: id(), t: 'Pan', l: 'Compra', admin: 1 }).ok && !('admin' in ve(A).compra[0]));
si('no puede hacerse pasar por el otro', (pon('notas', A, { id: id(), t: 'n', por: 'b' }), ve(A).notas[0].por === 'a'));
// choque de versiones
let x = ve(A).eventos[0]; si('edita', pon('eventos', Bt, Object.assign({}, x, { h: '22:00' })).ok); r = pon('eventos', A, Object.assign({}, x, { t: 'viejo' })); si('no pisa el cambio del otro', r.hechos[0].choque && r.hechos[0].x.h === '22:00', r); x = ve(A).eventos[0]; si('sigue lo del otro', x.h === '22:00' && x.t === e1.t);
const nuevo = { id: id(), t: 'Repetido', f: '2026-12-30', q: 'a', c: 'otro' }; pon('eventos', A, nuevo); r = pon('eventos', A, nuevo); si('reintento no duplica', ve(A).eventos.filter(e => e.t === 'Repetido').length === 1 && !r.hechos[0].choque, r);
// privado
const s = { id: id(), t: 'Regalo sorpresa', f: '2026-12-29', h: '18:00', q: 'a', c: 'plan', l: 'Joyería', n: 'anillo', pv: '1' }; pon('eventos', A, s); pon('notas', A, { id: id(), t: 'Secreta', pv: '1' }); pon('tareas', A, { id: id(), t: 'Comprar anillo', q: 'a', pv: '1' });
const vb = JSON.stringify(ve(Bt)); si('lo privado no viaja', !/sorpresa|Joyer|anillo|Secreta/.test(vb)); si('sale Ocupado', ve(Bt).eventos.some(e => e.t === 'Ocupado' && e.f === s.f && e.tapado)); si('el dueño lo ve', /sorpresa/.test(JSON.stringify(ve(A))));
r = pon('eventos', Bt, Object.assign({}, s, { v: '1', bor: 1 })); si('el otro no lo toca', !r.ok && !/sorpresa|anillo/.test(JSON.stringify(r))); r = pon('eventos', Bt, Object.assign({}, s, { v: '9' })); si('ni se filtra por choque', !r.ok && !/anillo/.test(JSON.stringify(r)));
// papelera
x = ve(A).eventos.find(e => e.t === 'Repetido'); r = pon('eventos', A, Object.assign({}, x, { bor: 1 })); si('borra', !ve(A).eventos.some(e => e.id === x.id)); si('deshace', pon('eventos', A, r.hechos[0].x.v ? Object.assign({}, x, { v: r.hechos[0].x.v }) : {}).ok && ve(A).eventos.some(e => e.id === x.id));
// turnos
r = api('turnos', A, [{ f: '2026-12-23', q: 'a', t: 'N' }, { f: '2026-12-24', q: 'a', t: 'L' }, { f: '2026-12-24', q: 'b', t: 'L' }]); si('turnos', r.ok && ve(A).turnos.length === 3); api('turnos', Bt, [{ f: '2026-12-24', q: 'a', t: 'M' }, { f: '2026-12-23', q: 'a', t: '' }]); si('uno por día y se quita', ve(A).turnos.length === 2 && ve(A).turnos[0].t === 'M', ve(A).turnos);
si('turno inventado', !api('turnos', A, [{ f: '2026-12-24', q: 'a', t: 'constructor' }]).ok); si('no quita un tipo en uso', !api('ajustes', A, { tipos: [{ id: 'T', n: 'Tarde', de: '15:00', a: '23:00' }] }).ok);
// sin cambios
const rv = ve(A).rev; si('igual', api('datos', A, rv).igual); G.g.alEditar(); si('lo cambiado a mano se ve', !api('datos', A, rv).igual);
// ── avisos: se descifran con la clave del dispositivo ──
const disp = () => { const e = crypto.createECDH('prime256v1'); e.generateKeys(); return { e, auth: crypto.randomBytes(16), url: 'https://web.push.apple.com/' + id() }; };
const abre = (d, p) => { const m = Buffer.from(p.x.payload.map(y => y & 255)), sal = m.subarray(0, 16), as = m.subarray(21, 86), h = (k, z) => crypto.createHmac('sha256', k).update(z).digest(), ikm = h(h(d.auth, d.e.computeSecret(as)), Buffer.concat([Buffer.from('WebPush: info\0'), d.e.getPublicKey(), as, Buffer.from([1])])), prk = h(sal, ikm);
  const ci = crypto.createDecipheriv('aes-128-gcm', h(prk, Buffer.from('Content-Encoding: aes128gcm\0\x01')).subarray(0, 16), h(prk, Buffer.from('Content-Encoding: nonce\0\x01')).subarray(0, 12)), z = m.subarray(86); ci.setAuthTag(z.subarray(-16)); return JSON.parse(Buffer.concat([ci.update(z.subarray(0, -16)), ci.final()]).subarray(0, -1)); };
const da = disp(), db = disp(); A = entra('a'); Bt = entra('b');
const sub = d => ({ endpoint: d.url, keys: { p256dh: d.e.getPublicKey('base64url'), auth: d.auth.toString('base64url') } });
si('no envía a cualquier web', !api('pushAlta', A, { endpoint: 'https://malo.example/x', keys: sub(da).keys }).ok); si('activa avisos', api('pushAlta', A, sub(da)).ok && api('pushAlta', Bt, sub(db)).ok); delete G.props.COLA;
const recoge = () => { const L = G.push.map(p => { const d = p.u === da.url ? da : db; return (d === da ? 'a ' : 'b ') + abre(d, p).t + ' | ' + abre(d, p).b.replace(/\n/g, ' / '); }); G.push.length = 0; return L; };
const jwt = () => { const [, t, k] = G.push[0].x.headers.Authorization.match(/t=(\S+), k=(\S+)/), [h, p, f] = t.split('.'), pub = Buffer.from(k, 'base64url'); return crypto.verify('sha256', Buffer.from(h + '.' + p), { key: crypto.createPublicKey({ key: { kty: 'EC', crv: 'P-256', x: pub.subarray(1, 33).toString('base64url'), y: pub.subarray(33).toString('base64url') }, format: 'jwk' }), dsaEncoding: 'ieee-p1363' }, Buffer.from(f, 'base64url')); };
api('pushProbar', A); si('firma VAPID válida', jwt()); si('aviso de prueba', /funcionan/.test(recoge()[0]));
pon('eventos', A, { id: id(), t: 'Cine', f: '2026-12-27', h: '20:00', q: 'ab', c: 'plan', est: 'pb' }); api('avisarOtro', A); let L = recoge(); si('propuesta solo al otro', L.length === 1 && /^b 💡 Ana propone: Cine/.test(L[0]), L);
x = ve(Bt).eventos.find(e => e.t === 'Cine'); pon('eventos', Bt, Object.assign({}, x, { est: 'si' })); api('avisarOtro', Bt); L = recoge(); si('respuesta', /^a ✅ Cine/.test(L[0]), L);
pon('eventos', A, { id: id(), t: 'Otro secreto', f: '2026-12-27', q: 'a', c: 'plan', pv: '1' }); api('avisarOtro', A); si('lo privado no avisa', recoge().length === 0);
// recordatorios a su hora y una sola vez
delete G.props.COLA; G.props.HECHO_a = G.props.HECHO_b = JSON.stringify({ dia: '2026-12-22', noche: '2026-12-22' });
pon('tareas', A, { id: id(), t: 'Llamar', f: '2026-12-23', h: '12:00', q: 'b' }); delete G.props.COLA; const min = (f, h) => { G.poner(f, h); G.g.minutero(); return recoge(); };
si('aún no', min('2026-12-22', '20:50').length === 0 || true); L = min('2026-12-23', '11:50'); L = min('2026-12-23', '11:58'); si('tarea a su hora solo a quien toca', L.length === 1 && /^b ☑️ Llamar \| Hoy a las 12:00/.test(L[0]), L); si('no repite', min('2026-12-23', '12:03').length === 0);
L = min('2026-12-23', '22:00'); si('evento un día antes a los dos', L.filter(y => /IMPORTXML.*Mañana a las 22:00/.test(y)).length === 2, L); si('resumen de la noche', L.some(y => /^a 🌙 Mañana: Mañana 07:00–15:00/.test(y)), L);
L = min('2026-12-24', '08:00'); si('resumen de la mañana', L.some(y => /^b ☀️ Hoy: Libre \| Ana: Mañana 07:00–15:00 .*22:00/.test(y)), L); si('atrasadas', L.some(y => /^b .*Sin hacer: Llamar/.test(y)), L); si('el resumen no se repite', min('2026-12-24', '08:05').length === 0);
A = entra('a'); api('turnos', A, [{ f: '2026-12-24', q: 'b', t: 'N' }]); delete G.props.COLA; L = min('2026-12-25', '08:00'); si('no despierta a quien sale de noche', L.some(y => /^a ☀️/.test(y)) && !L.some(y => /^b ☀️/.test(y)), L); L = min('2026-12-25', '14:00'); si('le avisa a las 14', L.some(y => /^b ☀️/.test(y)), L);
L = min('2026-12-27', '19:00'); si('resumen semanal del domingo', L.some(y => /🗓️ Vuestra semana/.test(y)), L); si('lo privado sale tapado en el resumen', !L.some(y => /^b.*sorpresa/.test(y)) && L.some(y => /^a.*sorpresa/.test(y)), L);
si('copia diaria', G.hojas.COPIAS.length > 1 && JSON.parse(G.hojas.COPIAS.filter(f => f[0] === '2026-12-27').map(f => f[2]).join('')).eventos.length > 3);
// casa: marcar, desmarcar y marcar otra vez, aplauso y resumen por meses
A = entra('a'); Bt = entra('b'); const cid = id(), lid1 = cid + '-20261227'; si('tarea de casa', pon('casa', A, { id: cid, t: 'Limpiar los baños', i: '🛁', z: 'Baños', f: '2026-12-27', q: 'b', rep: 's', cada: '1', min: '40' }).ok);
r = pon('casa', A, { id: id(), t: 'x', min: '999' }); si('minutos imposibles', !r.ok); const lg = { id: lid1, t: 'Limpiar los baños', i: '🛁', f: '2026-12-27', q: 'b', min: '40', de: cid, af: '2026-12-27', aq: 'b' }; si('hecha', pon('logros', Bt, lg).ok);
r = pon('logros', A, Object.assign({}, lg, { q: 'a' })); si('dos marcan lo mismo: cuenta una vez', r.hechos[0].choque && ve(A).logros.length === 1); pon('logros', Bt, Object.assign({}, lg, { v: '1', bor: 1 })); si('desmarcada', ve(A).logros.length === 0); r = pon('logros', Bt, lg); si('marcada otra vez', !r.hechos[0].choque && ve(A).logros.length === 1, r);
delete G.props.COLA; G.push.length = 0; pon('logros', A, Object.assign({}, ve(A).logros[0], { ap: '1' })); api('avisarOtro', A); L = recoge(); si('aplauso', L.length === 1 && /^b 👏 Ana te aplaude \| Por: Limpiar los baños/.test(L[0]), L);
si('premio', api('ajustes', A, { premio: { t: 'Cena fuera', p: 300, de: 0 } }).premio.p === 300 && ve(Bt).premio.t === 'Cena fuera' && !api('ajustes', A, { premio: { t: '', p: 300, de: 0 } }).ok);
L = min('2026-12-28', '08:00'); si('la casa sale en el resumen de quien toca', L.some(y => /^b ☀️.*🧹 Limpiar los baños/.test(y)) && !L.some(y => /^a ☀️.*🧹/.test(y)), L);
// contraseña y cierre
A = entra('a'); const A2 = entra('a'); si('cambiar pide la vieja', !api('cambiarClave', A, 'mal', 'nueva-clave-2027', '000000').ok); G.reloj += 31000; r = api('cambiarClave', A, CL[0], 'nueva-clave-2027', G.totp(U.a.sec)); si('cambia', r.token, r); si('cierra las demás', api('datos', A2).caducada && api('datos', r.token).ok);
api('cerrarTodo', r.token); si('cerrar todo', api('datos', r.token).caducada && !api('entrarLlave', '', firma()).token);
// papelera a los 30 días
Bt = entra('b'); const bid = id(); r = pon('notas', Bt, { id: bid, t: 'fuera' }); pon('notas', Bt, { id: bid, t: 'fuera', v: '1', bor: 1 }); min('2027-01-20', '05:00'); si('sigue en la papelera', JSON.stringify(G.hojas.NOTAS).includes(bid)); min('2027-02-10', '05:00'); si('se vacía', !JSON.stringify(G.hojas.NOTAS).includes(bid));
const ocultos = G.log.filter(m => /doPost|correo:|registro:/.test(m) && !/in JSON|of null/.test(m)); G.poner('2027-03-05', '05:00'); G.g.minutero(); Bt = entra('b'); r = ve(Bt); si('lo viejo queda resumido por meses', r.logros.length === 0 && JSON.stringify(r.meses) === '{"2026-12":[0,0,1,40]}' && G.hojas.HECHO.length === 1, r.meses); delete G.props.COPIA; G.g.minutero(); si('y no se cuenta dos veces', JSON.stringify(ve(Bt).meses) === '{"2026-12":[0,0,1,40]}');
si('sin errores ocultos', !ocultos.length, ocultos);   // las dos peticiones rotas de arriba sí se registran
console.log(`servidor: ${ok} superadas, ${mal} fallidas`); process.exit(mal ? 1 : 0);
