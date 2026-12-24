/* Nido · base de la 3.0: navegación para cada pantalla, transiciones, documentos personales, fotos y estilo de cada uno. */
'use strict';
Object.assign(I, {
  panel: '<rect x="3.5" y="4" width="8" height="9" rx="2.500"/><rect x="14.500" y="4" width="6" height="5" rx="2"/><rect x="3.500" y="16" width="8" height="4.500" rx="2"/><rect x="14.500" y="12" width="6" height="8.500" rx="2.200"/>', hacer: '<path d="M4 6.500l1.800 1.800L9 5M4 13l1.800 1.800L9 11.500M12.500 7H20M12.500 13.500H20M4.500 19.500H20"/>',
  cerebro: '<path d="M9.500 4.200A3 3 0 006.600 7 3.300 3.300 0 004 10.200c0 1 .4 1.800 1 2.400a3.300 3.300 0 001.200 5.300A2.900 2.900 0 0012 18V6.200a2.400 2.400 0 00-2.500-2zM14.500 4.200A3 3 0 0117.400 7 3.300 3.300 0 0120 10.200c0 1-.4 1.800-1 2.400a3.300 3.300 0 01-1.200 5.300A2.900 2.900 0 0112 18"/>', rincon: '<path d="M12 20.500v-9M12 14c-4 0-6.500-2-6.500-6 4 0 6.500 2 6.500 6zM12 11.500c0-4 2-7 6.500-7.500 0 4.500-2.500 7.500-6.500 7.500zM8 20.500h8"/>',
  biblio: '<path d="M5 4.500h3v15H5zM10 4.500h3v15h-3zM15.200 5.300l2.900-.8 3.600 14.300-2.900.8z"/>', jardin: '<path d="M12 20.500v-9M12 14c-4 0-6.500-2-6.500-6 4 0 6.500 2 6.500 6zM12 11.500c0-4 2-7 6.500-7.500 0 4.500-2.500 7.500-6.500 7.500zM8 20.500h8"/>', chispa: '<path d="M12 3.500l1.900 5.100a2 2 0 001.200 1.200L20.500 12l-5.400 2.200a2 2 0 00-1.200 1.200L12 20.500l-1.900-5.100a2 2 0 00-1.200-1.200L3.500 12l5.400-2.200a2 2 0 001.200-1.200z"/>',
  lapiz: '<path d="M5 19l.8-3.800L16 5a2 2 0 013 3L8.800 18.200z"/>', foto: '<rect x="3.500" y="5" width="17" height="14" rx="3.500"/><circle cx="9" cy="10" r="1.600"/><path d="M4.500 17l5-4.500 3.500 3 3-2.500 4 3.500"/>', play: '<path d="M8 5.500l11 6.500-11 6.500z"/>', pausa: '<path d="M8.500 5.500v13M15.500 5.500v13"/>', nota: '<path d="M6 4h12v16H6zM9 8.500h6M9 12h6M9 15.500h3"/>', gota: '<path d="M12 3.500s6 6.300 6 10.800a6 6 0 01-12 0C6 9.800 12 3.500 12 3.500z"/>'
});

/* ── Documentos personales ── se ven al momento; si el otro (u otro móvil tuyo) cambió algo, tu cambio se repite sobre lo suyo */
var DP = {}, LIBRE = { t: 1, tx: 1, n: 1, u: 1, e: 1, c: 1, ci: 1, peg: 1, frases: 1, saludo: 1, it: 1 };
/** Lo que no es texto escrito por vosotros (ids, colores, medidas) no puede llevar signos de HTML. El texto se escapa al pintarlo. */
function seguro(o, k) { if (typeof o === 'string') return LIBRE[k] ? o : o.replace(/[<>"'&]/g, ''); if (o && typeof o === 'object') Object.keys(o).forEach(function (x) { o[x] = seguro(o[x], Array.isArray(o) ? k : x); }); return o; }
function doc(id) { var d = S.D.docs[id]; if (!d) return {}; if (!d.o) { try { d.o = seguro(JSON.parse(d.j)); } catch (e) { d.o = {}; } } return d.o; }
function docCambia(id, fn, callado) { var d = S.D.docs[id] || (S.D.docs[id] = { j: '{}', v: '0' }); fn(doc(id)); d.o = d.o || doc(id); if (!d.o) d.o = {}; var p = DP[id] || (DP[id] = { f: [], n: 0 }); p.f.push(fn); clearTimeout(p.t); p.t = setTimeout(docManda, 700, id); if (!callado) pinta(1); }
function docManda(id) {
  var p = DP[id]; if (!p || p.m || !p.f.length || !S.D) return; var fs = p.f, tok = S.token; p.f = []; p.m = fs;
  pide('docPon', id, doc(id), S.D.docs[id].v).then(function (r) {
    p.m = 0; if (tok !== S.token) return; if (!r.ok) { aviso(r.error); S.D.rev = -1; return; }
    if (r.choque) { p.n++; S.D.docs[id] = { j: r.doc.j, v: r.doc.v }; p.f = fs.concat(p.f); p.f.forEach(function (f) { f(doc(id)); }); pinta(1); if (p.n < 6) docManda(id); return; }
    p.n = 0; S.D.docs[id].v = r.v; revSube(r.rev); if (p.f.length) docManda(id);
  }).catch(function (e) { p.m = 0; if (e.cad || tok !== S.token) return; p.f = fs.concat(p.f); setTimeout(docManda, 7000, id); });
}
function docsPend() { return Object.keys(DP).some(function (k) { return DP[k].m || DP[k].f.length; }); }
function docsReaplica() { Object.keys(DP).forEach(function (id) { var p = DP[id], L = (p.m || []).concat(p.f); if (!L.length) return; if (!S.D.docs[id]) S.D.docs[id] = { j: '{}', v: '0' }; L.forEach(function (f) { f(doc(id)); }); }); }
var mio = function (n) { return n + '-' + S.D.yo; };

/* ── Fotos ── se reducen en el teléfono antes de subirlas y se piden solo cuando hacen falta */
var FO = {}, FQ = {}, tFo;
function fotosPide() {
  document.querySelectorAll('[data-foto]').forEach(function (e) { var id = e.dataset.foto; if (FO[id]) return fotoPone(e, FO[id]); if (FO[id] === undefined) FQ[id] = 1; }); clearTimeout(tFo);
  if (Object.keys(FQ).length) tFo = setTimeout(function () { var L = Object.keys(FQ).slice(0, 8); L.forEach(function (i) { delete FQ[i]; FO[i] = ''; }); pide('fotos', L).then(function (r) { if (!r.ok) return; Object.keys(r.fotos).forEach(function (i) { FO[i] = r.fotos[i]; }); document.querySelectorAll('[data-foto]').forEach(function (e) { if (FO[e.dataset.foto]) fotoPone(e, FO[e.dataset.foto]); }); aplicaEstilo(); if (Object.keys(FQ).length) fotosPide(); }).catch(function () { L.forEach(function (i) { delete FO[i]; }); }); }, 60);
}
function fotoPone(e, d) { if (e.tagName === 'IMG') { if (e.src !== d) e.src = d; } else e.style.backgroundImage = 'url(' + d + ')'; e.classList.add('hay'); }
/** Elige una foto, la reduce hasta que quepa y la guarda. Devuelve su id. */
function fotoSube(lado, privada) {
  return new Promise(function (ok, no) {
    var i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.style.display = 'none'; document.body.appendChild(i);
    i.onchange = function () {
      var f = i.files[0]; i.remove(); if (!f) return no({ cad: 1 }); var u = URL.createObjectURL(f), m = new Image(); m.onerror = function () { no({ msg: 'No puedo abrir esa foto' }); };
      m.onload = function () {
        URL.revokeObjectURL(u); var e = Math.min(1, lado / Math.max(m.naturalWidth, m.naturalHeight)), d = '', q = .82, c = document.createElement('canvas');
        do { c.width = Math.max(1, m.naturalWidth * e | 0); c.height = Math.max(1, m.naturalHeight * e | 0); var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(m, 0, 0, c.width, c.height); d = c.toDataURL('image/jpeg', q); if (q > .55) q -= .09; else e *= .82; } while (d.length > 330000);
        var id = nid(); aviso('Subiendo la foto…'); pideOk('fotoPon', { id: id, d: d, pv: privada ? 1 : 0 }).then(function () { FO[id] = d; aviso('Foto guardada'); ok(id); }, no);
      }; m.src = u;
    }; i.click();
  });
}
var fotoAdios = function (id) { if (id) pide('fotoQuita', id).catch(function () { }); };
/** Portada o foto: propia (foto:id) o de internet. */
function imagen(src, cl, alt) { if (!src) return ''; return /^foto:/.test(src) ? '<img class="' + cl + '" data-foto="' + esc(src.slice(5)) + '" alt="' + esc(alt || '') + '">' : '<img class="' + cl + ' hay" src="' + esc(src) + '" alt="' + esc(alt || '') + '" loading="lazy" referrerpolicy="no-referrer">'; }

/* ── Estilo de cada uno ── */
var AMBS = [['', 'Cielo'], ['melo', 'Melocotón'], ['lava', 'Lavanda'], ['menta', 'Menta'], ['rosa', 'Rosa'], ['noche', 'Medianoche'], ['bosque', 'Bosque'], ['arena', 'Arena']], ACENTOS = ['', '#0a6cff', '#6d4bff', '#d6336c', '#c2410c', '#0f766e', '#15803d', '#475569'], LETRAS = [['', 'Redonda'], ['recta', 'Recta'], ['libro', 'De libro'], ['maq', 'De máquina']];
var FRASES = ['Poco a poco también es avanzar.', 'Hoy solo hace falta el siguiente paso.', 'Hecho es mejor que perfecto.', 'Descansar también cuenta como progreso.', 'Lo que riegas, crece.', 'Un hogar se hace entre dos.', 'Respira. Vas bien.', 'Las cosas pequeñas sostienen las grandes.', 'Constancia antes que intensidad.', 'Que hoy haya un rato para vosotros.'];
function estilo() { return S.D && !S.D.casaP ? doc(mio('estilo')) : {}; }
function fraseHoy() { var F = (estilo().frases || []).filter(Boolean); if (!F.length) F = FRASES; return F[difDias('2026-01-01', hoy()) % F.length]; }
function aplicaEstilo() {
  var e = estilo(), r = document.documentElement; if (!S.D) return; if (!S.D.casaP && leeL('nido_amb') !== (e.amb || '')) { guardaL('nido_amb', e.amb || null); r.dataset.amb = e.amb || ''; }
  r.dataset.letra = e.letra || ''; if (/^#[0-9a-f]{6}$/i.test(e.ac || '')) { r.style.setProperty('--ac', e.ac); r.dataset.ac = 1; } else { r.style.removeProperty('--ac'); delete r.dataset.ac; }
  var f = $('#papel'); if (e.fondo && !S.panel) { if (f.dataset.foto !== e.fondo) { f.dataset.foto = e.fondo; f.classList.remove('hay'); } if (FO[e.fondo]) fotoPone(f, FO[e.fondo]); r.dataset.papel = 1; } else { if (f.dataset.foto) { f.removeAttribute('data-foto'); f.style.backgroundImage = ''; f.classList.remove('hay'); } delete r.dataset.papel; }
  r.style.setProperty('--velo', (e.velo === undefined ? 35 : e.velo) + '%');
}
var PEGAS = ['🌷', '🌿', '🍓', '☕️', '🕯️', '🧸', '🐈', '🐶', '🦋', '🌙', '⭐️', '🎀', '📚', '🎬', '🏃', '🚓', '🏡', '🌊', '🍀', '🎧', '🪴', '🍂', '❄️', '💌'];
function vPortada() {
  var e = estilo(); if (e.sinportada) return ''; var pg = e.peg || [];
  return '<section class="porta' + (e.porta ? ' confoto' : '') + '" id="porta">' + (e.porta ? '<div class="pf" data-foto="' + esc(e.porta) + '"></div>' : '') + '<p class="pfr">' + esc(fraseHoy()) + '</p>' + pg.map(function (p, i) { return '<span class="peg" data-peg="' + i + '" style="left:' + p.x + '%;top:' + p.y + '%;font-size:calc(var(--u)*' + (p.s || 34) + ');rotate:' + (p.r || 0) + 'deg">' + esc(p.e) + '</span>'; }).join('') + '<button class="edita" data-a="miestilo" aria-label="Cambiar mi estilo">' + ic('lapiz') + '</button></section>';
}
HOJAS.miestilo = function () {
  var e = estilo(), F = (e.frases || []); return ['Mi estilo', '<p class="sec">Solo cambia cómo lo ves tú, en todos tus dispositivos.</p><h2>Ambiente</h2><div class="ambs">' + AMBS.map(function (x) { return '<button data-a="es|amb|' + x[0] + '" class="' + ((e.amb || '') === x[0] ? 'on' : '') + '" aria-pressed="' + ((e.amb || '') === x[0]) + '"><i data-amb="' + x[0] + '"></i>' + x[1] + '</button>'; }).join('') + '</div>' +
    '<h2>Color principal</h2><div class="acs">' + ACENTOS.map(function (c) { return '<button data-a="es|ac|' + c + '" class="' + ((e.ac || '') === c ? 'on' : '') + '" style="--c:' + (c || '#0a6cff') + '" aria-label="' + (c ? 'Color ' + c : 'Color de Nido') + '"></button>'; }).join('') + '<label class="libre" aria-label="Otro color"><input type="color" data-es="ac" value="' + (e.ac || '#0a6cff') + '"></label></div>' +
    '<h2>Letra</h2><div class="chs">' + LETRAS.map(function (x) { return '<button class="ch let-' + (x[0] || 'red') + ((e.letra || '') === x[0] ? ' on' : '') + '" data-a="es|letra|' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>' +
    '<h2>Fondo</h2><div class="bts"><button class="bt" data-a="esfoto|fondo">' + ic('foto') + (e.fondo ? 'Cambiar foto' : 'Poner una foto') + '</button>' + (e.fondo ? '<button class="bt r" data-a="esfotono|fondo">Quitar</button>' : '') + '</div>' + (e.fondo ? '<label class="c"><span>Cuánto se difumina la foto</span><input type="range" min="0" max="85" data-es="velo" value="' + (e.velo === undefined ? 35 : e.velo) + '"></label>' : '') +
    '<h2>Portada de Hoy</h2><div class="v lis">' + '<button class="int' + (e.sinportada ? '' : ' on') + '" role="switch" aria-checked="' + !e.sinportada + '" data-a="es|sinportada|x"><span>Mostrar la portada</span><i></i></button></div><div class="bts"><button class="bt" data-a="esfoto|porta">' + ic('foto') + (e.porta ? 'Cambiar foto' : 'Foto de portada') + '</button>' + (e.porta ? '<button class="bt r" data-a="esfotono|porta">Quitar</button>' : '') + '</div>' +
    '<div class="eti">Pegatinas. Pulsa para añadir y arrástralas en la portada; con dos toques se quitan</div><div class="chs emo2">' + PEGAS.map(function (p) { return '<button class="ch" data-a="pega|' + p + '" aria-label="Añadir ' + p + '">' + p + '</button>'; }).join('') + '</div>' + ((e.peg || []).length ? '<button class="ch mal" style="margin-top:10px" data-a="despega">Quitar todas las pegatinas</button>' : '') +
    '<label class="c"><span>Saludo</span><input data-es="saludo" value="' + esc(e.saludo) + '" maxlength="20" placeholder="Hola"></label><label class="c"><span>Mis frases, una por línea. Sale una distinta cada día</span><textarea data-es="frases" maxlength="2500" placeholder="' + esc(FRASES[0]) + '">' + esc(F.join('\n')) + '</textarea></label>'];
};
Object.assign(A, {
  miestilo: function () { abre('miestilo'); }, es: function (k, v) { docCambia(mio('estilo'), function (d) { if (k === 'sinportada') { d.sinportada ? delete d.sinportada : d.sinportada = 1; } else if (v) d[k] = v; else delete d[k]; }); aplicaEstilo(); pintaHoja(1); },
  esfoto: function (k) { fotoSube(k === 'fondo' ? 1700 : 1200, 1).then(function (id) { var v = estilo()[k]; docCambia(mio('estilo'), function (d) { d[k] = id; }); fotoAdios(v); if (H) pintaHoja(1); }, fallo); }, esfotono: function (k) { var v = estilo()[k]; docCambia(mio('estilo'), function (d) { delete d[k]; }); fotoAdios(v); pintaHoja(1); },
  pega: function (e) { var p = { e: e, x: 64 + Math.random() * 24 | 0, y: 30 + Math.random() * 28 | 0, r: Math.random() * 24 - 12 | 0, s: 38 }; docCambia(mio('estilo'), function (d) { d.peg = (d.peg || []).concat([p]).slice(-14); }); aviso(e + ' en tu portada'); }, despega: function () { docCambia(mio('estilo'), function (d) { delete d.peg; }); pintaHoja(1); }
});
document.addEventListener('input', function (e) { var k = e.target.dataset && e.target.dataset.es; if (!k) return; var v = e.target.value; clearTimeout(tEs); var f = function () { docCambia(mio('estilo'), function (d) { if (k === 'frases') d.frases = v.split('\n').map(function (x) { return x.trim().slice(0, 160); }).filter(Boolean).slice(0, 30); else if (k === 'velo') d.velo = +v; else if (v.trim()) d[k] = v.trim(); else delete d[k]; }); aplicaEstilo(); }; if (k === 'velo') document.documentElement.style.setProperty('--velo', v + '%'); tEs = setTimeout(f, 500); }); var tEs;

/* ── Arrastrar cosas ── un solo mecanismo: [data-peg] en la portada, y lo que registren la estantería, el planner y el panel */
var ARR = [], arr = null;
document.addEventListener('pointerdown', function (e) {
  if (e.button) return; for (var i = 0; i < ARR.length; i++) { var el = e.target.closest(ARR[i].s); if (!el || (ARR[i].vale && !ARR[i].vale(el, e))) continue; arr = { r: ARR[i], el: el, x: e.clientX, y: e.clientY, id: e.pointerId, dx: 0, dy: 0, va: 0, t: Date.now(), tac: e.pointerType === 'touch' }; if (arr.tac && ARR[i].largo) arr.tl = setTimeout(function () { if (arr && !arr.va) arrVa(); }, 260); break; }
});
function arrVa() { arr.va = 1; S.arrastra = 1; arr.el.classList.add('cogido'); try { arr.el.setPointerCapture(arr.id); } catch (e) { } if (arr.r.empieza) arr.r.empieza(arr); }
document.addEventListener('pointermove', function (e) {
  if (!arr || e.pointerId !== arr.id) return; arr.dx = e.clientX - arr.x; arr.dy = e.clientY - arr.y; arr.cx = e.clientX; arr.cy = e.clientY;
  if (!arr.va) { if (Math.hypot(arr.dx, arr.dy) < 8) return; if (arr.tac && arr.r.largo) { clearTimeout(arr.tl); arr = null; return; } arrVa(); }
  arr.r.mueve(arr);
});
document.addEventListener('touchmove', function (e) { if (arr && arr.va && e.cancelable) e.preventDefault(); }, { passive: false });
function arrFin(e) { if (!arr || e.pointerId !== arr.id) return; var a = arr; arr = null; clearTimeout(a.tl); if (!a.va) return; S.arrastra = 0; a.el.classList.remove('cogido'); ARRT = Date.now(); if (e.type === 'pointerup') a.r.suelta(a); else if (a.r.cancela) a.r.cancela(a); if (S.luego) { S.luego = 0; pinta(1); } }
var ARRT = 0; document.addEventListener('pointerup', arrFin); document.addEventListener('pointercancel', arrFin);
document.addEventListener('click', function (e) { if (Date.now() - ARRT < 80) { e.stopPropagation(); e.preventDefault(); } }, true);      // soltar no es pulsar
ARR.push({ s: '[data-peg]', mueve: function (a) { a.el.style.translate = a.dx + 'px ' + a.dy + 'px'; }, suelta: function (a) { var c = $('#porta').getBoundingClientRect(), b = a.el.getBoundingClientRect(), i = +a.el.dataset.peg, x = Math.max(-2, Math.min(94, (b.left - c.left) / c.width * 100)), y = Math.max(-6, Math.min(82, (b.top - c.top) / c.height * 100)); docCambia(mio('estilo'), function (d) { if (d.peg && d.peg[i]) { d.peg[i].x = +x.toFixed(1); d.peg[i].y = +y.toFixed(1); } }); } });
document.addEventListener('dblclick', function (e) { var p = e.target.closest('[data-peg]'); if (p) { var i = +p.dataset.peg; docCambia(mio('estilo'), function (d) { d.peg.splice(i, 1); }); } });

/* ── Navegación ── iPhone: barra de cinco. iPad: columna estrecha. Mac: columna con nombres. */
var PLANAS = [['hoy', 'Hoy'], ['cal', 'Agenda'], ['casa', 'Casa'], ['tareas', 'Tareas'], ['listas', 'Compra'], ['cerebro', 'Cerebro'], ['biblio', 'Biblioteca'], ['jardin', 'Jardín']], GRUPOS = [['hoy', 'Hoy', ['hoy']], ['cal', 'Agenda', ['cal']], ['hacer', 'Hacer', ['casa', 'tareas', 'listas']], ['cerebro', 'Cerebro', ['cerebro']], ['rincon', 'Rincón', ['biblio', 'jardin']]];
var ancho = matchMedia('(min-width:700px)'), ultG = { hacer: 'casa', rincon: 'biblio' };
var ord = function (t) { return PLANAS.findIndex(function (p) { return p[0] === t; }); }, grupo = function (t) { return GRUPOS.find(function (g) { return g[2].indexOf(t) >= 0; }); };
function ve(t) {
  if (ultG[t]) t = ultG[t]; if (S.tab === t) { scrollTo({ top: 0, behavior: 'smooth' }); return pinta(1); }
  var d = ord(t) > ord(S.tab) ? 1 : -1, g = grupo(t); if (ultG[g[0]]) ultG[g[0]] = t; S.tab = t; S.enc = false; if (t === 'cal' && !S.dia) S.dia = hoy(); pinta(0, d);
}
function cuentas() { var h = hoy(); return { tareas: misPend(), casa: casaEntre(S.D.casa, h, h, h).filter(function (v) { return v.q !== otro(); }).length, cerebro: S.D.eventos.length ? 0 : 0 }; }
function navPinta() {
  var n = $('#nav'), w = ancho.matches, c = cuentas(), L = w ? PLANAS : GRUPOS, act = w ? S.tab : grupo(S.tab)[0], i = L.findIndex(function (x) { return x[0] === act; }), gl = function (id) { var k = id === 'hacer' ? c.casa + c.tareas : c[id]; return k ? '<span class="gl num">' + k + '</span>' : ''; };
  if (n.dataset.w !== String(w) || !n.firstChild) { n.dataset.w = w; n.innerHTML = '<nav class="pie" aria-label="Secciones"><div class="barra">' + (w ? '<div class="lat">' + LOGO + '<b>Nido</b></div>' : '') + '<div class="bots"><span class="lente"></span>' + L.map(function (t) { return '<button data-a="tab|' + t[0] + '" data-n="' + t[0] + '">' + ic(t[0]) + '<em>' + t[1] + '</em><s></s></button>'; }).join('') + '</div>' + (w ? '<button class="bpan" data-a="panel">' + ic('panel') + '<em>Panel</em></button>' : '') + '</div><button class="mas" data-a="apuntar" aria-label="Apuntar algo">' + ic('mas') + '</button></nav>'; }
  n.querySelectorAll('[data-n]').forEach(function (b) { var on = b.dataset.n === act; b.classList.toggle('on', on); on ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); var g = gl(b.dataset.n); if ($('s', b).innerHTML !== g) $('s', b).innerHTML = g; });
  $('.bots', n).style.setProperty('--n', L.length); $('.lente', n).style.setProperty('--i', i); $('.pie', n).classList.toggle('mini', !!S.enc); document.documentElement.style.setProperty('--sec', ord(S.tab));
}
ancho.addEventListener('change', function () { if (S.D) pinta(1); });
function subNav() { var g = grupo(S.tab); return g[2].length < 2 || ancho.matches ? '' : '<div class="seg subn">' + g[2].map(function (t) { return '<button data-a="tab|' + t + '" class="' + (S.tab === t ? 'on' : '') + '">' + PLANAS[ord(t)][1] + '</button>'; }).join('') + '</div>'; }
// arrastrar el dedo por la barra: la gota de cristal lo sigue
ARR.push({ s: '#nav .bots', vale: function () { return !ancho.matches; }, empieza: function (a) { a.b = a.el.getBoundingClientRect(); a.l = $('.lente', a.el); a.l.classList.add('viva'); }, mueve: function (a) { var w = a.b.width / GRUPOS.length, x = Math.max(0, Math.min(a.b.width - w, a.cx - a.b.left - w / 2)); a.l.style.translate = x + 'px 0'; a.i = Math.round(x / w); a.el.querySelectorAll('button').forEach(function (b, i) { b.classList.toggle('cerca', i === a.i); }); }, suelta: function (a) { this.cancela(a); if (a.i !== undefined) ve(GRUPOS[a.i][0]); }, cancela: function (a) { a.l.classList.remove('viva'); a.l.style.translate = ''; a.el.querySelectorAll('.cerca').forEach(function (b) { b.classList.remove('cerca'); }); } });

/* ── Transiciones ── cortas y que se pueden cortar a medias: nunca bloquean el siguiente toque */
var quietoM = matchMedia('(prefers-reduced-motion:reduce)'), SUAVE = 'cubic-bezier(.22,.9,.28,1)';
function entraVista(d) {
  var m = $('main', app); if (!m || !m.animate) return; if (quietoM.matches) return m.animate([{ opacity: 0 }, { opacity: 1 }], 160); var lib = S.tab === 'cal' && innerWidth >= 1100 && $('.hojap', m);
  if (Math.abs(d) < 1) return (lib || m).animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' });
  if (lib) return lib.animate([{ transform: 'perspective(2200px) rotateY(' + (d > 0 ? 16 : -16) + 'deg) translateX(' + d * 26 + 'px)', opacity: .2, transformOrigin: d > 0 ? '0 50%' : '100% 50%' }, { transform: 'perspective(2200px) rotateY(0) translateX(0)', opacity: 1, transformOrigin: d > 0 ? '0 50%' : '100% 50%' }], { duration: 420, easing: SUAVE });
  m.animate([{ opacity: 0, transform: 'translate3d(' + d * 34 + 'px,0,0)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: SUAVE });
}
/* ── Deslizar entre pestañas (iPhone) ── la página de al lado va pegada al dedo, y al soltar sigue con la misma velocidad.
   Lo que ya se mueve de lado (filas de botones, baldas, el mes) manda mientras pueda moverse; desde el borde de la pantalla siempre cambia de pestaña. */
var telM = matchMedia('(max-width:699px),(max-height:499px) and (pointer:coarse)'), pg = null;
function pagAl(dir) {
  var i = ord(S.tab) + dir, t = PLANAS[i] && PLANAS[i][0]; if (!t) return null; var v = document.createElement('div'), de = S.tab; if (t === 'cal' && !S.dia) S.dia = hoy();
  S.tab = t; try { v.innerHTML = '<main>' + VISTAS[t]() + '</main>'; } finally { S.tab = de; }
  v.className = 'vec den s-' + t; v.setAttribute('aria-hidden', 'true'); v.inert = true; v.style.transform = 'translate3d(' + dir * 100 + '%,0,0)'; document.body.insertBefore(v, $('#nav')); v.querySelectorAll('[data-y]').forEach(function (e) { e.scrollTop = +e.dataset.y; }); fotosPide(); return { t: t, el: v };
}
var grI = function (t) { return ancho.matches ? ord(t) : GRUPOS.indexOf(grupo(t)); };
function pagMueve(x) {
  var w = innerWidth, d = x < 0 ? 1 : -1; if (pg.dir !== d) { if (pg.v) pg.v.el.remove(); pg.dir = d; pg.v = pagAl(d); } if (!pg.v) x = Math.sign(x) * w * .28 * (1 - 1 / (Math.abs(x) / w * 1.6 + 1));   // en la primera y la última cede un poco, como una goma
  pg.dx = x; app.style.transform = 'translate3d(' + x + 'px,0,0)'; if (pg.v) pg.v.el.style.transform = 'translate3d(' + (x + d * w) + 'px,0,0)'; var l = $('.lente'), a = grI(S.tab); if (l) l.style.setProperty('--i', pg.v ? a + (grI(pg.v.t) - a) * Math.min(1, Math.abs(x) / w) : a);
}
function pagSuelta(si) {
  var p = pg, w = innerWidth, va = si && p.v && (Math.abs(p.dx) > w * .38 || p.vel * -p.dir > .35) && !(p.vel * -p.dir < -.2), fin = va ? -p.dir * w : 0, l = $('.lente'), falta = Math.abs(fin - p.dx), ms = quietoM.matches ? 1 : Math.max(170, Math.min(380, falta / Math.max(.9, Math.abs(p.vel)) * 1.5)), op = { duration: ms, easing: SUAVE, fill: 'forwards' }; p.sue = 1;
  p.an = [app.animate([{ transform: 'translate3d(' + p.dx + 'px,0,0)' }, { transform: 'translate3d(' + fin + 'px,0,0)' }], op)]; if (p.v) p.an.push(p.v.el.animate([{ transform: 'translate3d(' + (p.dx + p.dir * w) + 'px,0,0)' }, { transform: 'translate3d(' + (fin + p.dir * w) + 'px,0,0)' }], op));
  if (va) { S.tab = p.v.t; var g = grupo(S.tab); if (ultG[g[0]]) ultG[g[0]] = S.tab; S.enc = false; } l.classList.remove('sigue'); l.style.setProperty('--i', grI(S.tab)); navPinta(); p.fin = function () { if (pg !== p) return; pg = null; clearTimeout(p.tt); S.arrastra = 0; if (va) { S.luego = 0; pinta(0); } p.an.forEach(function (a) { a.cancel(); }); app.style.transform = ''; app.classList.remove('va'); if (p.v) p.v.el.remove(); if (S.luego) { S.luego = 0; pinta(1); } };
  p.an[0].onfinish = p.fin; p.tt = setTimeout(p.fin, ms + 250);
}
document.addEventListener('touchstart', function (e) {
  if (pg && pg.sue) pg.fin(); else if (pg) { if (pg.va) pagSuelta(0); else pg = null; return; } if (!S.D || H || PE || S.panel || S.arrastra || !telM.matches || e.touches.length !== 1 || e.target.closest('#nav,#capa,#musica,input,textarea,select,[data-peg]')) return;
  var t = e.touches[0], b = t.clientX < 26 || t.clientX > innerWidth - 26; if (!b && e.target.closest('#tira,.s-cal .mes,.s-cal .dia7')) return; pg = { x: t.clientX, y: t.clientY, o: b ? null : e.target, L: [[e.timeStamp, t.clientX]], vel: 0 };
  if (!e.target.isConnected) { e.target.addEventListener('touchmove', pagSigue, { passive: false }); e.target.addEventListener('touchend', pagFin); e.target.addEventListener('touchcancel', pagFin); }   // al encadenar dos gestos, lo que tocaste ya se ha vuelto a pintar
}, { passive: true });
var pagSigue = function (e) {
  if (!pg || pg.sue) return; if (e.touches.length !== 1 || arr && arr.va || S.arrastra && !pg.va) { if (pg.va) pagSuelta(0); else pg = null; return; } var t = e.touches[0], dx = t.clientX - pg.x, dy = t.clientY - pg.y;
  if (!pg.va) { if (Math.hypot(dx, dy) < 9) return; if (Math.abs(dx) < Math.abs(dy) * 1.3 || !e.cancelable) { pg = null; return; } for (var n = pg.o; n && n !== app; n = n.parentElement) if (n.scrollWidth > n.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(n).overflowX) && (dx < 0 ? n.scrollLeft < n.scrollWidth - n.clientWidth - 2 : n.scrollLeft > 2)) { pg = null; return; } if (arr) { clearTimeout(arr.tl); arr = null; } des = null; pg.va = 1; pg.x += Math.sign(dx) * 9; dx = t.clientX - pg.x; S.arrastra = 1; if (document.activeElement) document.activeElement.blur(); app.classList.add('va'); var l = $('.lente'); if (l) l.classList.add('sigue'); }
  e.preventDefault(); pg.L.push([e.timeStamp, t.clientX]); while (pg.L.length > 2 && e.timeStamp - pg.L[0][0] > 90) pg.L.shift(); pg.nx = dx; if (!pg.raf) pg.raf = requestAnimationFrame(function () { if (!pg || pg.sue) return; pg.raf = 0; pagMueve(pg.nx); });
};
var pagFin = function (e) { if (!pg || pg.sue) return; if (!pg.va) { pg = null; return; } if (pg.raf) cancelAnimationFrame(pg.raf); pagMueve(pg.nx || 0); var a = pg.L[0], z = pg.L[pg.L.length - 1]; pg.vel = z[0] > a[0] && e.timeStamp - z[0] < 80 ? (z[1] - a[1]) / (z[0] - a[0]) : 0; ARRT = Date.now(); pagSuelta(e.type === 'touchend'); };
document.addEventListener('touchmove', pagSigue, { passive: false }); document.addEventListener('touchend', pagFin); document.addEventListener('touchcancel', pagFin);

/** La ventana que se cierra sale por donde entró, en una copia que no estorba. */
function hojaSale() { var h = $('.hoja', capa); if (!h || quietoM.matches) return; var c = h.cloneNode(true), t = h.firstElementChild.style.transform; c.classList.add('sale', 'q'); c.setAttribute('aria-hidden', 'true'); c.querySelectorAll('[id],[data-foto],[data-foco]').forEach(function (e) { e.removeAttribute('id'); e.removeAttribute('data-foco'); }); c.querySelectorAll('[data-a]').forEach(function (e) { e.removeAttribute('data-a'); }); c.querySelectorAll('iframe,audio').forEach(function (e) { e.remove(); }); document.body.appendChild(c); var w = innerWidth >= 900, d = c.firstElementChild; d.animate([{ transform: t || 'none', opacity: 1 }, { transform: w ? 'scale(.96)' : 'translateY(105%)', opacity: w ? 0 : 1 }], { duration: w ? 160 : 260, easing: 'cubic-bezier(.4,0,.8,.4)' }); c.animate([{ backgroundColor: getComputedStyle(h).backgroundColor }, { backgroundColor: 'transparent' }], { duration: 240 }).onfinish = function () { c.remove(); }; setTimeout(function () { c.remove(); }, 500); }
// una portada que no carga deja ver el título en su sitio, no un icono roto
document.addEventListener('error', function (e) { if (e.target.matches && e.target.matches('img.pim')) e.target.remove(); }, true);
