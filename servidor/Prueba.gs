/* Nido · comprobación en el servidor real. Solo desde el editor: guarda datos de mentira, los relee, los borra del todo y mide tiempos. */
function autoPrueba() {
  COLS_ = {}; CASA_ = false;
  var t0 = Date.now(), R = [], paso = function (n, ok, x) { R.push((ok ? 'ok ' : 'FALLA ') + n + (x === undefined ? '' : ' ' + x)); }, t = function (fn) { var a = Date.now(); fn(); return (Date.now() - a) + ' ms'; }, id = 'prueba-' + Date.now(), D, e, r;
  var x = { id: id, t: '=SUMA(1;1)', f: '2026-12-24', h: '09:05', hf: '10:00', q: 'ab', c: 'plan', n: '+34 & "ñ"\n🎄', av: '1440,60', rep: 's', cada: '2' };
  try {
    paso('guardar', guardar_('a', '', [{ t: 'eventos', x: x }, { t: 'tareas', x: { id: id, t: '-1', f: '2027-01-03', h: '00:30', q: 'b' } }, { t: 'compra', x: { id: id, t: '0012', l: 'Compra' } }, { t: 'notas', x: { id: id, t: '1/2', n: '@hola', pv: '1', k: 'idea', tags: 'casa, ideas' } }, { t: 'obras', x: { id: id, k: 'libro', t: 'Prueba', est: 'ahora', nota: '4', pv: '1' } }]).ok);
    turnos_('a', '', [{ f: '2199-01-01', q: 'a', t: 'N' }, { f: '2199-01-01', q: 'b', t: 'L' }]);
    paso('leer', true, t(function () { D = todo_(); })); e = D.eventos.filter(function (y) { return y.id === id; })[0] || {};
    paso('evento intacto', ['t', 'f', 'h', 'hf', 'n', 'av', 'cada'].every(function (k) { return e[k] === x[k]; }), JSON.stringify(e));
    var f = function (k) { return D[k].filter(function (y) { return y.id === id; })[0] || {}; }; paso('fechas y ceros', f('tareas').f === '2027-01-03' && f('tareas').h === '00:30' && f('tareas').t === '-1' && f('compra').t === '0012' && f('notas').t === '1/2' && f('notas').n === '@hola' && f('notas').tags === 'casa, ideas' && f('obras').nota === '4');
    paso('turnos', D.turnos.filter(function (y) { return y.f === '2199-01-01'; }).length === 2); paso('privado', JSON.stringify(visto_(D, 'b')).indexOf('@hola') < 0);
    paso('sin fórmulas', libro_().getSheets().every(function (h) { return h.getDataRange().getFormulas().every(function (F) { return F.every(function (c) { return !c; }); }); }));
  } finally {
    Object.keys(T_).forEach(function (k) { var h = hojaT_(k), F = filas_(h, 1); for (var i = F.length - 1; i >= 0; i--) if (String(F[i][0]).trim() === id) h.deleteRow(i + 2); }); turnos_('a', '', [{ f: '2199-01-01', q: 'a', t: '' }, { f: '2199-01-01', q: 'b', t: '' }]); P_().deleteProperty('COLA');
  }
  subeRev_(); D = todo_(); paso('limpio', !D.eventos.concat(D.tareas, D.compra, D.notas, D.obras).some(function (y) { return y.id === id; }) && !D.turnos.some(function (y) { return y.f === '2199-01-01'; }));
  paso('contraseña', true, t(function () { r = claveNueva_('una-clave-1'); })); paso('  comprobación', claveOk_(r, 'una-clave-1') && !claveOk_(r, 'otra-clave-1'));
  var d = azar_(32), Q = p256Por_(aNum_(d), P256_.G), m = utf8_('hola'), s; paso('firma', true, t(function () { s = firmar_(m, d); })); paso('Face ID', firmaOk_(m, [aNum_(s.slice(0, 32)), aNum_(s.slice(32))], Q) && !firmaOk_(utf8_('adiós'), [aNum_(s.slice(0, 32)), aNum_(s.slice(32))], Q), t(function () { firmaOk_(m, [aNum_(s.slice(0, 32)), aNum_(s.slice(32))], Q); }));
  paso('aviso cifrado', true, t(function () { vapid_('https://web.push.apple.com/x'); cifrarAviso_('hola', { k: aB64_(p256Bytes_(Q)), a: aB64_(azar_(16)) }); })); paso('minutero', true, t(minutero)); paso('búsqueda de libros', true, (buscaObra_('a', '', 'libro', 'el principito').L || []).slice(0, 2).map(function (x) { return x.t + ' ' + !!x.img; }).join(' / ')); var pe = buscaObra_('a', '', 'peli', 'el laberinto del fauno').L || [], sr = buscaObra_('a', '', 'serie', 'la casa de papel').L || []; paso('búsqueda de series', sr.length > 0, sr.length ? sr[0].t + ' ' + !!sr[0].img : ''); paso('búsqueda de pelis', pe.length > 0, pe.slice(0, 2).map(function (x) { return x.t + ' ' + !!x.img; }).join(' / ')); paso('leer con caché', true, t(function () { todo_(); })); paso('nombres y zona', nombres_().a !== nombres_().b, ahora_());
  Logger.log(R.join('\n') + '\nTOTAL ' + (Date.now() - t0) + ' ms · ' + (R.some(function (l) { return /^FALLA/.test(l); }) ? 'HAY FALLOS' : 'TODO BIEN'));
}
