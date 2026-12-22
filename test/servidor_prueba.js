// Sirve la app con el servidor imitado y datos inventados. node test/servidor_prueba.js [puerto]
const http = require('http'), fs = require('fs'), path = require('path'), Gas = require('./gas'), PU = +process.argv[2] || 8790, D = path.join(__dirname, '..'); let G, U, caido = false;
const CL = ['jirafa-azul-73', 'tortilla-verde-91'];
function nuevo() {
  G = Gas(); G.g.RP = 'localhost'; G.g.WEB = 'http://localhost:' + PU; U = G.alta(CL); caido = false; const L = G.g, h = L.hoy_(), d = n => L.masDias(h, n), a = U.a.t, b = U.b.t, id = () => 'demo' + Math.random().toString(16).slice(2, 14); let k = 0;
  const T = [], ca = 'MMTTNNLLL', cb = 'TTLLMMMLL'; for (let i = -12; i < 40; i++) { T.push({ f: d(i), q: 'a', t: ca[(i + 90 + 5) % 9] }); if (i < 32) T.push({ f: d(i), q: 'b', t: cb[(i + 90 + 2) % 9] }); } G.api('turnos', a, T);
  const e = (t, x) => ({ t: 'eventos', x: Object.assign({ id: id(), t, q: 'ab', c: 'otro', av: '1440,60' }, x) }), t = (n, x) => ({ t: 'tareas', x: Object.assign({ id: id(), t: n, q: 'a', c: 'otro' }, x) });
  G.api('guardar', a, [e('Cena con los vecinos', { f: d(0), h: '21:30', c: 'plan', l: 'En casa' }), e('Fisio', { f: d(1), h: '12:00', hf: '13:00', q: 'a', c: 'salud' }), e('Comida con mis padres', { f: d(3), h: '14:00', c: 'familia', l: 'Humanes' }), e('Escapada a Segovia', { f: d(9), ff: d(11), c: 'viaje' }), e('Cumple de la abuela', { f: d(20), c: 'cumple', rep: 'a' }), e('ITV del coche', { f: d(48), c: 'vence', q: 'a' }), e('Pádel', { f: d(-7), h: '19:00', hf: '20:30', q: 'a', c: 'deporte', rep: 's' }), e('Regalo de aniversario', { f: d(2), h: '18:00', q: 'a', c: 'plan', pv: '1' }),
    t('Llamar al fontanero', { f: d(-2), pr: '1' }), t('Sacar la basura', { f: d(0), h: '22:00', rep: 'd', alt: '1' }), t('Renovar el DNI', { f: d(5) }), t('Colgar los cuadros del salón', { q: 'ab' }), t('Pedir presupuesto de la caldera', { f: d(16), q: 'b' }), { t: 'notas', x: { id: id(), t: 'Medidas del salón', n: 'Pared del sofá: 3,40 m\nVentana: 1,20 × 1,10', fij: '1' } }, { t: 'notas', x: { id: id(), t: 'La llave del trastero', n: 'En el cajón de la entrada' } }].concat(['Leche', 'Huevos', 'Pechuga de pollo'].map(x => ({ t: 'compra', x: { id: id(), t: x, l: 'Compra' } }))));
  G.api('guardar', b, [e('Cine', { f: d(4), h: '20:00', c: 'plan', est: 'pa' }), { t: 'compra', x: { id: id(), t: 'Tornillos', l: 'Ferretería' } }]);
}
nuevo();
http.createServer((q, r) => { let c = ''; q.on('data', x => c += x); q.on('end', () => {
  const u = q.url.split('?')[0], J = o => { r.writeHead(200, { 'Content-Type': 'application/json' }); r.end(JSON.stringify(o)); };
  if (u === '/api') { if (caido) return q.socket.destroy(); r.writeHead(200, { 'Content-Type': 'application/json' }); return setTimeout(() => r.end(G.g.doPost({ postData: { contents: c } }).t), 60); }
  if (u === '/_reset') { nuevo(); return J(1); } if (u === '/_caido') { caido = q.url.endsWith('1'); return J(1); } if (u === '/_mas') { G.reloj += 31000; return J(1); }
  if (u === '/_totp') return J({ a: G.totp(U.a.sec), b: G.totp(U.b.sec) }); if (u === '/_secreto') return J(G.totp(q.url.split('?')[1])); if (u === '/_inv') { G.g.restablecerB(); return J(G.correos.pop().body.match(/#alta=\S+/)[0]); } if (u === '/_hojas') return J(G.hojas);
  const f = path.join(D, u === '/' ? 'index.html' : u); if (!f.startsWith(D) || !/\.(html|css|js|png|webmanifest)$/.test(f) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', png: 'image/png', webmanifest: 'application/manifest+json' }[f.split('.').pop()] }); r.end(fs.readFileSync(f)); }); }).listen(PU, () => console.log('http://localhost:' + PU));
