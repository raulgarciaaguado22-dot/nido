/* Nido · la app. Todo lo que se pinta con innerHTML pasa por esc(). Los botones llevan data-a="acción|dato". */
'use strict';
var API = /^(localhost|127\.)/.test(location.hostname) ? '/api' : 'https://script.google.com/macros/s/AKfycbzjM_Q2XKgFnqFK5kgdPaMUWU8oJ3I61CoqHK9N68XJ08gM6HcXvgy0TcgaTbX7sIQw2g/exec', VER = '1.0';
var $ = function (s, r) { return (r || document).querySelector(s); }, app = $('#app'), capa = $('#capa');
var esc = function (s) { return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
var guardaL = function (k, v) { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { } }, leeL = function (k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
var nid = function () { var b = crypto.getRandomValues(new Uint8Array(8)); return Array.from(b, function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); };
var S = { token: '', D: null, tab: 'hoy', dia: '', mes: '', modo: 'mes', fil: '', lista: 'Compra', sub: 'compra', cola: [], mandando: false, quien: '', hechas: false }, H = null;   // H: hoja abierta
try { S.token = sessionStorage.getItem('nido_t') || ''; } catch (e) { }
var I = { hoy: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.5 5.5l1.4 1.4M17.1 17.1l1.4 1.4M18.5 5.5l-1.4 1.4M6.9 17.1l-1.4 1.4"/>', cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="4"/><path d="M3.5 10h17M8 2.8V6M16 2.8V6"/>', tareas: '<circle cx="12" cy="12" r="8.8"/><path d="M8.2 12.3l2.6 2.6 5-5.4"/>',
  listas: '<path d="M9 6.5h11M9 12h11M9 17.5h11"/><circle cx="4.7" cy="6.5" r=".8"/><circle cx="4.7" cy="12" r=".8"/><circle cx="4.7" cy="17.5" r=".8"/>', mas: '<path d="M12 5v14M5 12h14"/>', lupa: '<circle cx="10.8" cy="10.8" r="6.6"/><path d="M15.8 15.8L20.5 20.5"/>', aju: '<path d="M4 7.5h9M18 7.5h2M4 16.5h2M11 16.5h9"/><circle cx="15.5" cy="7.5" r="2.4"/><circle cx="8.5" cy="16.5" r="2.4"/>',
  x: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>', iz: '<path d="M14.5 5.5L8 12l6.5 6.5"/>', de: '<path d="M9.5 5.5L16 12l-6.5 6.5"/>', ojo: '<path d="M2.8 12S6 5.8 12 5.8 21.2 12 21.2 12 18 18.2 12 18.2 2.8 12 2.8 12z"/><circle cx="12" cy="12" r="2.8"/>', cara: '<path d="M4 8V6.5A2.5 2.5 0 016.500 4H8M16 4h1.500A2.5 2.5 0 0120 6.500V8M20 16v1.500a2.5 2.5 0 01-2.500 2.500H16M8 20H6.500A2.5 2.5 0 014 17.500V16M9 9v1.500M15 9v1.500M12 9v3.500h-1M9.200 15.500c1.700 1.300 3.900 1.300 5.600 0"/>', papel: '<path d="M4.500 7h15M9.500 7V4.500h5V7M6.500 7l.8 12.500h9.400L17.500 7"/>' };
var ic = function (n) { return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">' + I[n] + '</svg>'; };
var LOGO = '<svg class="logo" viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="lg1" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#7cc0ff"/><stop offset="1" stop-color="#0a6cff"/></linearGradient><linearGradient id="lg2" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ff9dbf"/><stop offset="1" stop-color="#e0336f"/></linearGradient></defs><rect x="8" y="22" width="52" height="56" rx="26" fill="url(#lg1)" opacity=".92"/><rect x="40" y="22" width="52" height="56" rx="26" fill="url(#lg2)" opacity=".9"/><path d="M50 29.700a26 26 0 0110 20.300 26 26 0 01-10 20.300A26 26 0 0140 50a26 26 0 0110-20.300z" fill="#fff" opacity=".9"/></svg>';

/* ── Fechas de ahora ── en hora de Madrid aunque estéis de viaje */
function ahora() { var p = {}; new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; }); return { f: p.year + '-' + p.month + '-' + p.day, h: p.hour + ':' + p.minute }; }
var hoy = function () { return ahora().f; }, otro = function (q) { return (q || S.D.yo) === 'a' ? 'b' : 'a'; }, nom = function (q) { return S.D.nombres[q]; };
var deQuien = function (q) { return q === 'ab' ? 'Los dos' : q === S.D.yo ? 'Tú' : nom(q); };

/* ── Hablar con el servidor ── */
function pide(fn) {
  var args = [].slice.call(arguments, 1);
  return fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, redirect: 'follow', cache: 'no-store', body: JSON.stringify({ fn: fn, token: S.token, args: args }) })
    .then(function (r) { if (!r.ok) throw { red: 1 }; return r.json(); }, function () { throw { red: 1 }; })
    .catch(function (e) { throw e && e.red ? e : { red: 1 }; })
    .then(function (r) { if (r.caducada) { cierra(); throw { cad: 1 }; } return r; });
}
var MAL_RED = 'No hay conexión. Prueba otra vez en un momento.';
function pideOk() { return pide.apply(null, arguments).then(function (r) { if (!r.ok) throw { msg: r.error || 'No se ha podido completar', r: r }; return r; }); }
var fallo = function (e) { if (!e || e.cad) return; aviso(e.msg || (e.red ? MAL_RED : 'Algo ha fallado')); if (!e.msg && !e.red) console.error(e); };
function pon(d) { S.D = d; if (!S.dia) S.dia = d.hoy; if (!S.mes) S.mes = S.dia.slice(0, 7); S.cola.forEach(aplica); globo(); }
function entra(r) {
  S.token = r.token; try { sessionStorage.setItem('nido_t', r.token); } catch (e) { }
  guardaL('nido_u', r.d.nombres[r.d.yo]); try { S.cola = JSON.parse(leeL('nido_cola_' + r.d.yo) || '[]'); } catch (e) { S.cola = []; }
  pon(r.d); H = null; capa.innerHTML = ''; pinta(); if (S.ir) { ir(S.ir); S.ir = ''; } manda();
  if (r.llaves === 0 && fidoVale() && !leeL('nido_nofido')) setTimeout(function () { if (!H) abre('ofreceFido'); }, 500);
}
function cierra() { S.token = ''; S.D = null; S.cola = []; H = null; capa.innerHTML = ''; try { sessionStorage.removeItem('nido_t'); } catch (e) { } document.documentElement.classList.remove('fija'); acceso(); }
function refresca() {
  if (!S.token || !S.D || S.cola.length || S.mandando || document.hidden) return;
  var tok = S.token; pide('datos', S.D.rev).then(function (r) { if (!r.ok || tok !== S.token || S.cola.length) return; S.red = false; if (r.igual) { if (S.D.hoy !== r.hoy) { S.D.hoy = r.hoy; pinta(1); } return; } pon(r.d); pinta(1); }).catch(function () { });
}
setInterval(refresca, 25000);
var ido = 0; document.addEventListener('visibilitychange', function () { if (document.hidden) { ido = Date.now(); return; } if (S.token && ido && Date.now() - ido > 9e5) return pide('salir').catch(function () { }), cierra(); refresca(); manda(); });

/* ── Guardar ── se ve al momento y se manda detrás. Si no hay conexión, espera en el teléfono y se reintenta. */
function aplica(j) {
  if (j.tur) { j.tur.forEach(function (c) { S.D.turnos = S.D.turnos.filter(function (x) { return x.f !== c.f || x.q !== c.q; }); if (c.t) S.D.turnos.push(c); }); return; }
  j.c.forEach(function (c) { var L = S.D[c.t], i = L.findIndex(function (x) { return x.id === c.x.id; }); if (c.x.bor) { if (i >= 0) L.splice(i, 1); } else if (i >= 0) L[i] = c.x; else L.push(c.x); });
}
function guarda(cs, msg, deshacer) {
  cs = cs.map(function (c) { var x = Object.assign({}, c.x); if (!x.por) x.por = S.D.yo; Object.keys(x).forEach(function (k) { if (x[k] === '' || x[k] === false || x[k] === undefined) delete x[k]; }); return { t: c.t, x: x }; });
  mete({ c: cs }); if (msg) aviso(msg, deshacer);
}
function mete(j) { S.cola.push(j); aplica(j); apuntaCola(); globo(); pinta(1); manda(); }
function apuntaCola() { if (S.D) guardaL('nido_cola_' + S.D.yo, S.cola.length ? JSON.stringify(S.cola) : null); }
function manda() {
  if (S.mandando || !S.cola.length || !S.token) return; S.mandando = true; var j = S.cola[0], tok = S.token;
  (j.tur ? pide('turnos', j.tur) : pide('guardar', j.c)).then(function (r) {
    if (tok !== S.token) return; S.mandando = false; S.red = false; S.cola.shift(); 
    if (!r.ok) { apuntaCola(); aviso(r.error || 'No se ha guardado'); S.D.rev = -1; return S.cola.length ? manda() : refresca(); }
    (r.hechos || []).forEach(function (h) {
      // lo que siga en cola sobre lo mismo parte ya de la versión nueva
      S.cola.forEach(function (k) { (k.c || []).forEach(function (c) { if (c.x.id === h.x.id) c.x.v = h.x.v; }); });
      if (!S.cola.some(function (k) { return (k.c || []).some(function (c) { return c.x.id === h.x.id; }); })) aplica({ c: [{ t: h.t, x: h.x }] });
      if (h.choque) aviso(nom(otro()) + ' cambió «' + h.x.t + '» a la vez. Te enseño lo suyo.');
    });
    apuntaCola(); S.D.rev = r.rev; pinta(1); if (S.cola.length) manda(); else pide('avisarOtro').catch(function () { });
  }).catch(function (e) { S.mandando = false; if (e.cad) return; if (!e.red) return fallo(e); S.red = true; pinta(1); setTimeout(manda, 6000); });
}
var busca = function (t, id) { return S.D[t].find(function (x) { return x.id === id; }); };
/** Cambia un apunte y ofrece deshacerlo. */
function cambia(t, x, con, msg) { var antes = Object.assign({}, x); guarda([{ t: t, x: Object.assign({}, x, con) }], msg, msg && function () { var y = busca(t, x.id); guarda([{ t: t, x: Object.assign({}, antes, { v: y ? y.v : con.bor ? String(+antes.v + 1) : antes.v }) }]); }); }
function borra(t, x) { cambia(t, x, { bor: '1' }, 'Borrado'); }

/* ── Piezas ── */
var tT; function aviso(m, des) { var t = $('#tostada'); t.textContent = m; if (des) { var b = document.createElement('button'); b.textContent = 'Deshacer'; b.onclick = function () { t.className = ''; des(); }; t.appendChild(b); } t.className = 've'; clearTimeout(tT); tT = setTimeout(function () { t.className = ''; }, des ? 6000 : 3800); }
var qn = function (q) { return '<span class="qn" role="img" aria-label="' + esc(deQuien(q)) + '">' + (q || 'ab').split('').map(function (k) { return '<i class="' + k + '">' + esc(nom(k)[0].toUpperCase()) + '</i>'; }).join('') + '</span>'; };
function clara(c) { var n = parseInt(c.slice(1), 16); return (n >> 16) * .299 + (n >> 8 & 255) * .587 + (n & 255) * .114 > 128; }
var tn = function (t) { return t ? '<span class="tn' + (clara(t.c) ? '' : ' osc') + '" style="--c:' + t.c + '">' + esc(t.id) + '</span>' : '<span class="tn no"></span>'; };
function evs(de, a) { return eventosEntre(S.D.eventos, de, a); }
var vale = function (v) { return v.e.est !== 'no' && (!S.fil || (S.fil === 'a' || S.fil === 'b' ? v.e.q === 'ab' || v.e.q === S.fil : (v.e.c || 'otro') === S.fil)); };
function losDos(f, mapa) { var a = tipoTurno(S.D.tipos, mapa['a' + f]), b = tipoTurno(S.D.tipos, mapa['b' + f]); return !!(a && b && a.libre && b.libre); }
function cinta(f, mini) {
  var D = S.D, m = mapaTurnos(D.turnos), E = evs(masDias(f, -1), f), n = ahora(), pc = function (x) { return (x / 14.4).toFixed(2) + '%'; };
  var car = ['a', 'b'].map(function (q) {
    var t = tipoTurno(D.tipos, m[q + f]), y = tipoTurno(D.tipos, m[q + masDias(f, -1)]), o = '', bl = function (a, b, c, tx, cl) { return '<span class="tr ' + (cl || (clara(c) ? '' : 'osc')) + '" style="--c:' + c + ';left:' + pc(a) + ';width:' + pc(b - a) + '">' + (mini ? '' : esc(tx)) + '</span>'; };
    if (y && !y.libre && mins(y.a) <= mins(y.de) && mins(y.a) > 0) { o += bl(0, mins(y.a), y.c, y.n); if (mins(y.a) < DESCANSO_NOCHE) o += bl(mins(y.a), DESCANSO_NOCHE, y.c, 'descanso', 'des'); }
    if (t && !t.libre) { var a = mins(t.de), b = mins(t.a); o += bl(a, b <= a ? 1440 : b, t.c, t.n); }
    E.forEach(function (v) { var e = v.e; if (!e.h || e.est === 'no' || v.f !== f || (e.q !== 'ab' && e.q !== q) || e.c === 'cumple' || e.c === 'vence') return; var a = mins(e.h), b = e.hf && v.ff === f && mins(e.hf) > a ? mins(e.hf) : e.hf ? 1440 : Math.min(1440, a + 90); o += bl(a, b, CATS[e.c || 'otro'].c, CATS[e.c || 'otro'].i); });
    if (!o && !mini) o = t ? '<span class="lb">' + esc(t.n) + '</span>' : '<span class="nada">Sin turno apuntado</span>'; else if (t && t.libre && !mini && !/left:0/.test(o)) o = '<span class="lb">' + esc(t.n) + '</span>' + o;
    return '<div class="carril">' + (mini ? '' : '<b class="p' + q + '">' + esc(nom(q)) + '</b>') + '<div class="pista">' + o + '</div></div>';
  }).join('');
  var J = juntos(f, D, m, E, 480, 1440, 60);
  return '<div class="cinta' + (mini ? ' mini' : '') + '"><div class="jun">' + (J.sabe ? J.libres.map(function (x) { return '<i style="left:' + pc(x[0]) + ';width:' + pc(x[1] - x[0]) + '"></i>'; }).join('') : '') + (f === n.f ? '<u style="left:' + pc(mins(n.h)) + '"></u>' : '') + '</div>' + car + (mini ? '' : '<div class="ho num"><span>0</span><span>6</span><span>12</span><span>18</span><span>24</span></div>') + '</div>';
}
function fraseDia(f) {
  var D = S.D, m = mapaTurnos(D.turnos), J = juntos(f, D, m, evs(masDias(f, -1), f), f === hoy() ? Math.max(480, mins(ahora().h)) : 480, 1440, 60), L = J.libres;
  if (!J.sabe) return '<button class="frase pa" data-a="turnos|' + J.faltan[0] + '">Falta el turno de ' + J.faltan.split('').map(function (q) { return q === D.yo ? 'tu parte' : esc(nom(q)); }).join(' y ') + '. Apúntalo</button>';
  if (!L.length) return '<p class="frase">' + (f === hoy() ? 'Hoy ya no coincidís' : 'Este día no coincidís') + '</p>';
  if (losDos(f, m) && L.length === 1 && L[0][1] === 1440 && (L[0][0] <= 480 || f === hoy())) return '<p class="frase lib">' + (f === hoy() ? 'Hoy libráis los dos' : 'Libráis los dos') + '</p>';
  return '<p class="frase lib">Coincidís ' + L.map(function (x) { return x[1] === 1440 ? 'desde las ' + hhmm(x[0]) : 'de ' + hhmm(x[0]) + ' a ' + hhmm(x[1]); }).join(' y ') + '</p>';
}
function filaEv(v, conDia) {
  var e = v.e, c = CATS[e.c || 'otro'], n = difDias(v.f, v.ff), pend = e.est === 'p' + S.D.yo;
  return '<button class="fila" data-a="ev|' + e.id + '|' + v.f + '"><span class="ic" style="--c:' + c.c + '">' + (e.tapado ? '🔒' : c.i) + '</span><span class="tx"><b>' + esc(e.t) + '</b><small>' + [conDia ? fechaCorta(v.f, hoy()) : '', n > 0 ? 'hasta el ' + fechaCorta(v.ff, hoy()).toLowerCase() : '', esc(e.l), e.pv && !e.tapado ? 'Solo lo ves tú' : '', pend ? '<span class="avi">¿Puedes? Contesta</span>' : /^p/.test(e.est || '') ? 'Falta que conteste ' + esc(nom(e.est[1])) : ''].filter(Boolean).join(', ') + '</small></span><span class="hr num">' + (e.h || '') + (e.hf ? '<small>' + e.hf + '</small>' : '') + '</span>' + qn(e.q) + '</button>';
}
function filaTa(t) {
  var h = hoy(), tarde = !t.ok && t.f && t.f < h;
  return '<div class="fila' + (t.ok ? ' hecha' : '') + '"><button class="ck' + (t.ok ? ' si' : t.pr ? ' im' : '') + '" data-a="hecha|' + t.id + '" aria-label="' + (t.ok ? 'Volver a poner como pendiente' : 'Marcar como hecha') + ': ' + esc(t.t) + '"></button><button class="tx" style="text-align:left" data-a="ta|' + t.id + '"><b>' + esc(t.t) + '</b><small>' + [t.ok ? 'Hecha ' + fechaCorta(t.ok, h).toLowerCase() + (t.okq ? ' por ' + esc(t.okq === S.D.yo ? 'ti' : nom(t.okq)) : '') : t.f ? '<span class="' + (tarde ? 'mal' : '') + '">' + fechaCorta(t.f, h) + (t.h ? ' ' + t.h : '') + '</span>' : '', t.rep ? textoRep(t) : '', t.alt ? 'os turnáis' : '', t.pv ? 'solo tú' : ''].filter(Boolean).join(', ') + '</small></button>' + qn(t.q) + '</div>';
}
function textoRep(x) { var n = +x.cada || 1; return x.rep ? n > 1 ? 'cada ' + n + ' ' + { d: 'días', s: 'semanas', m: 'meses', a: 'años' }[x.rep] : { d: 'cada día', s: 'cada semana', m: 'cada mes', a: 'cada año' }[x.rep] : ''; }
var vacio = function (b, t) { return '<div class="vacio"><b>' + b + '</b>' + t + '</div>'; };
function tareasDe(que) { var h = hoy(); return S.D.tareas.filter(function (t) { return !t.ok && (S.tab !== 'tareas' || !S.quien || t.q === 'ab' || t.q === S.quien) && (que === 'tarde' ? t.f && t.f < h : que === 'hoy' ? t.f === h : que === 'sem' ? t.f > h && t.f <= masDias(h, 7) : que === 'luego' ? t.f > masDias(h, 7) : !t.f); }).sort(function (x, y) { return (y.pr ? 1 : 0) - (x.pr ? 1 : 0) || ((x.f || '') + (x.h || '~')).localeCompare((y.f || '') + (y.h || '~')); }); }
function globo() { if (!S.D) return; var n = misPend(); try { n ? navigator.setAppBadge && navigator.setAppBadge(n) : navigator.clearAppBadge && navigator.clearAppBadge(); } catch (e) { } }
function misPend() { var h = hoy(); return S.D.tareas.filter(function (t) { return !t.ok && t.f && t.f <= h && t.q !== otro(); }).length; }

/* ── Pantallas ── */
var TABS = [['hoy', 'Hoy'], ['cal', 'Calendario'], ['tareas', 'Tareas'], ['listas', 'Listas']];
function cab(t, peq, extra) { return '<header class="cab"><h1>' + (peq ? '<small>' + peq + '</small>' : '') + t + '</h1>' + (extra || '') + '<button class="red" data-a="buscar" aria-label="Buscar">' + ic('lupa') + '</button><button class="red" data-a="ajustes" aria-label="Ajustes">' + ic('aju') + '</button></header>' + (S.red && S.cola.length ? '<div class="linea">Sin conexión. ' + S.cola.length + (S.cola.length === 1 ? ' cambio espera' : ' cambios esperan') + ' para guardarse.</div>' : ''); }
function pinta(quieta) {
  if (!S.D) return; var y = scrollY, foco = document.activeElement && document.activeElement.id, ii = TABS.findIndex(function (t) { return t[0] === S.tab; }), n = misPend();
  if (quieta && foco && $('#' + foco, app)) { S.luego = 1; return; }                    // no repintes mientras escribe en la pantalla
  app.className = 'den'; app.innerHTML = '<main>' + { hoy: vHoy, cal: vCal, tareas: vTareas, listas: vListas }[S.tab]() + '</main><nav class="pie" aria-label="Secciones"><div class="barra"><div class="lat">' + LOGO.replace(/lg1/g, 'lt1').replace(/lg2/g, 'lt2') + 'Nido</div><span class="lente" style="transform:translateX(' + ii * 100 + '%)"></span>' + TABS.map(function (t) { return '<button data-a="tab|' + t[0] + '" class="' + (S.tab === t[0] ? 'on' : '') + '"' + (S.tab === t[0] ? ' aria-current="page"' : '') + '>' + ic(t[0]) + t[1] + (t[0] === 'tareas' && n ? '<span class="gl num">' + n + '</span>' : '') + '</button>'; }).join('') + '</div><button class="mas" data-a="apuntar" aria-label="Apuntar algo">' + ic('mas') + '</button></nav>';
  if (quieta) scrollTo(0, y); else scrollTo(0, 0);
  if (H && H.viva) pintaHoja(1);
}
function vHoy() {
  var h = hoy(), D = S.D, E = evs(h, h).filter(function (v) { return v.e.est !== 'no'; }), tar = tareasDe('tarde'), th = tareasDe('hoy'), prop = D.eventos.filter(function (e) { return e.est === 'p' + D.yo && (e.ff || e.f) >= h; });
  var prox = evs(masDias(h, 1), masDias(h, 14)).filter(function (v) { return v.e.est !== 'no' && v.e.est !== 'p' + D.yo && v.f > h; }), at = evs(masDias(h, 15), masDias(h, 120)).filter(function (v) { return v.e.c === 'viaje' || v.e.c === 'vence' || v.e.c === 'cumple'; }).slice(0, 4), fe = festivo(h), hr = +ahora().h.slice(0, 2);
  return cab((hr < 6 ? 'Buenas noches' : hr < 14 ? 'Buenos días' : hr < 21 ? 'Buenas tardes' : 'Buenas noches'), fechaLarga(h) + (fe ? ', ' + fe : '')) + '<div class="cols"><div>' +
    '<section class="v">' + cinta(h) + fraseDia(h) + '</section>' +
    (prop.length ? '<h2>Te proponen</h2><div class="v lis">' + prop.map(function (e) { return filaEv({ e: e, f: e.f, ff: e.ff || e.f }, 1); }).join('') + '</div>' : '') +
    (tar.length ? '<h2 class="mal">Sin hacer <span class="cu">' + tar.length + '</span></h2><div class="v lis">' + tar.map(filaTa).join('') + '</div>' : '') +
    '<h2>Hoy</h2><div class="v lis">' + (E.length || th.length ? E.map(function (v) { return filaEv(v); }).join('') + th.map(filaTa).join('') : vacio('Nada apuntado para hoy', 'Pulsa + y escribe o dicta lo que sea.')) + '</div></div><div>' +
    '<h2>Próximos días<button class="der" data-a="huecos">¿Cuándo podemos?</button></h2><div class="v lis">' + (prox.length ? prox.slice(0, 7).map(function (v) { return filaEv(v, 1); }).join('') : vacio('Dos semanas despejadas', 'Mira cuándo coincidís y organiza algo.')) + '</div>' +
    (at.length ? '<h2>Se acerca</h2><div class="v lis">' + at.map(function (v) { var c = CATS[v.e.c]; return '<button class="fila" data-a="ev|' + v.e.id + '|' + v.f + '"><span class="ic" style="--c:' + c.c + '">' + c.i + '</span><span class="tx"><b>' + esc(v.e.t) + '</b><small>' + fechaCorta(v.f, h) + '</small></span><span class="hr num">' + difDias(h, v.f) + ' días</span></button>'; }).join('') + '</div>' : '') + '</div></div>';
}
var BOTT = '<button class="red" data-a="turnos" aria-label="Poner turnos" title="Poner turnos"><b style="font-size:17px">MT</b></button>';
function vCal() {
  var cs = {}; S.D.eventos.forEach(function (e) { cs[e.c || 'otro'] = 1; });
  var fil = '<div class="chs una"><button class="ch' + (S.fil ? '' : ' on') + '" data-a="fil|">Todo</button>' + ['a', 'b'].map(function (q) { return '<button class="ch' + (S.fil === q ? ' on' : '') + '" style="--c:' + (q === 'a' ? '#0a6cff' : '#d6336c') + '" data-a="fil|' + q + '">' + esc(nom(q)) + '</button>'; }).join('') + Object.keys(CATS).filter(function (c) { return cs[c]; }).map(function (c) { return '<button class="ch' + (S.fil === c ? ' on' + (clara(CATS[c].c) ? ' cla' : '') : '') + '" style="--c:' + CATS[c].c + '" data-a="fil|' + c + '">' + CATS[c].i + ' ' + CATS[c].n + '</button>'; }).join('') + '</div>';
  var seg = '<div class="seg" style="margin-bottom:10px">' + [['sem', 'Semana'], ['mes', 'Mes'], ['anio', 'Año']].map(function (x) { return '<button data-a="modo|' + x[0] + '" class="' + (S.modo === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>';
  return cab('Calendario', '', BOTT) + seg + fil + { sem: vSem, mes: vMes, anio: vAnio }[S.modo]();
}
var navM = function (t, a) { return '<div class="nm"><h2>' + t + '</h2><button class="ch" data-a="irhoy">Hoy</button><button class="red" data-a="' + a + '|-1" aria-label="Anterior">' + ic('iz') + '</button><button class="red" data-a="' + a + '|1" aria-label="Siguiente">' + ic('de') + '</button></div>'; };
var LMX = ['L', 'M', 'X', 'J', 'V', 'S', 'D'].map(function (d) { return '<div class="ds">' + d + '</div>'; }).join('');
function vMes() {
  var a = +S.mes.slice(0, 4), m = +S.mes.slice(5), p = lunesDe(S.mes + '-01'), fin = masDias(S.mes + '-01', finMes(a, m) - 1), u = masDias(lunesDe(fin), 6), mt = mapaTurnos(S.D.turnos), por = {}, h = hoy();
  evs(p, u).filter(vale).forEach(function (v) { for (var f = v.f < p ? p : v.f; f <= v.ff && f <= u; f = masDias(f, 1)) (por[f] = por[f] || []).push(v); });
  var c = ''; for (var f = p; f <= u; f = masDias(f, 1)) {
    var L = por[f] || [], ta = tipoTurno(S.D.tipos, mt['a' + f]), tb = tipoTurno(S.D.tipos, mt['b' + f]), fe = festivo(f);
    c += '<button class="d' + (f.slice(0, 7) !== S.mes ? ' fu' : '') + (fe || diaSem(f) === 0 ? ' fe' : '') + (f === h ? ' ho' : '') + (losDos(f, mt) ? ' ju' : '') + (f === S.dia ? ' se' : '') + '" data-a="dia|' + f + '" aria-label="' + fechaLarga(f) + (fe ? ', ' + fe : '') + '. ' + (ta ? esc(nom('a')) + ' ' + esc(ta.n) + '. ' : '') + (tb ? esc(nom('b')) + ' ' + esc(tb.n) + '. ' : '') + L.length + ' eventos"><span class="n num">' + +f.slice(8) + '</span><span class="tt">' + (ta || tb ? tn(ta) + tn(tb) : '') + '</span><span class="pu">' + L.slice(0, 4).map(function (v) { return '<i style="--c:' + CATS[v.e.c || 'otro'].c + '"></i>'; }).join('') + '</span><span class="ev">' + L.slice(0, 3).map(function (v) { return '<div>' + CATS[v.e.c || 'otro'].i + ' ' + esc(v.e.t) + '</div>'; }).join('') + (L.length > 3 ? '<div class="sec">y ' + (L.length - 3) + ' más</div>' : '') + '</span></button>';
  }
  return '<div class="cols"><div id="mesd">' + navM(may_(MESES_[m - 1]) + ' ' + a, 'mes') + '<div class="mes">' + LMX + c + '</div><div class="ley"><span><i class="m"></i>Libráis los dos</span><span>En cada día, primero <b class="pa">' + esc(nom('a')) + '</b> y luego <b class="pb">' + esc(nom('b')) + '</b></span></div></div><div class="pega">' + panelDia(S.dia) + '</div></div>';
}
function panelDia(f) {
  var E = evs(f, f).filter(vale), T = S.D.tareas.filter(function (t) { return t.f === f && !t.ok; }), fe = festivo(f), mt = mapaTurnos(S.D.turnos);
  return '<h2>' + fechaLarga(f) + '<button class="der" data-a="apuntar|' + f + '">Añadir</button></h2><section class="v">' + (fe ? '<p class="mal" style="font-weight:600;margin-bottom:10px">' + fe + '</p>' : '') + cinta(f) + fraseDia(f) + '<div class="chs" style="margin-top:12px">' + ['a', 'b'].map(function (q) { var t = tipoTurno(S.D.tipos, mt[q + f]); return '<button class="ch" data-a="turno1|' + q + '|' + f + '">' + (t ? tn(t) : '') + '<span>' + (t ? 'Cambiar ' : 'Poner turno a ') + esc(nom(q)) + '</span></button>'; }).join('') + '</div></section>' + (E.length || T.length ? '<div class="v lis">' + E.map(function (v) { return filaEv(v); }).join('') + T.map(filaTa).join('') + '</div>' : '');
}
function vSem() {
  var l = lunesDe(S.dia), u = masDias(l, 6), h = hoy(), E = evs(l, u).filter(vale), o = '';
  for (var i = 0; i < 7; i++) { var f = masDias(l, i), L = E.filter(function (v) { return v.f <= f && v.ff >= f; }), T = S.D.tareas.filter(function (t) { return t.f === f && !t.ok; }), mt = mapaTurnos(S.D.turnos), fe = festivo(f);
    o += '<button class="dia7' + (f === h ? ' ho' : '') + '" data-a="verdia|' + f + '"><span class="fe">' + DIAS_[diaSem(f)].slice(0, 3) + '<b class="num">' + +f.slice(8) + '</b></span><span style="min-width:0">' + cinta(f, 1) + '<span class="es" style="display:block">' + (losDos(f, mt) ? '<div class="lib"><b>Libráis los dos</b></div>' : '') + (fe ? '<div class="mal">' + fe + '</div>' : '') + L.map(function (v) { return '<div>' + CATS[v.e.c || 'otro'].i + ' ' + (v.e.h ? '<b class="num">' + v.e.h + '</b> ' : '') + esc(v.e.t) + '</div>'; }).join('') + T.map(function (t) { return '<div>☑️ ' + esc(t.t) + '</div>'; }).join('') + '</span></span></button>'; }
  return navM(+l.slice(8) + (l.slice(5, 7) !== u.slice(5, 7) ? ' ' + MESES_[l.slice(5, 7) - 1].slice(0, 3) : '') + ' al ' + +u.slice(8) + ' ' + MESES_[u.slice(5, 7) - 1].slice(0, 3), 'sem') + '<div class="v lis">' + o + '</div><div class="ley"><span>Carril de arriba, <b class="pa">' + esc(nom('a')) + '</b>. Abajo, <b class="pb">' + esc(nom('b')) + '</b></span><span><i class="m"></i>Coincidís</span></div>';
}
function vAnio() {
  var a = +S.mes.slice(0, 4), mt = mapaTurnos(S.D.turnos), con = {}, h = hoy(), n = 0;
  evs(a + '-01-01', a + '-12-31').filter(vale).forEach(function (v) { for (var f = v.f; f <= v.ff; f = masDias(f, 1)) con[f] = 1; });
  var o = MESES_.map(function (x, i) { var p = a + '-' + p2(i + 1) + '-01', s = ''; for (var k = (diaSem(p) + 6) % 7; k; k--) s += '<i></i>'; for (var d = 1; d <= finMes(a, i + 1); d++) { var f = p.slice(0, 8) + p2(d), j = losDos(f, mt); n += j; s += '<i class="' + (j ? 'ju ' : '') + (con[f] ? 'ev ' : '') + (f === h ? 'ho' : '') + '">' + d + '</i>'; } return '<button class="am" data-a="vermes|' + a + '-' + p2(i + 1) + '" aria-label="Ver ' + x + '"><b>' + may_(x) + '</b><div>' + s + '</div></button>'; }).join('');
  return navM(String(a), 'anio') + '<div class="anio">' + o + '</div><div class="ley" style="margin-top:14px"><span><i class="m"></i>Libráis los dos (' + n + (n === 1 ? ' día' : ' días') + ')</span><span><b class="pa">12</b> Hay algo apuntado</span></div>';
}
function vTareas() {
  var g = [['tarde', 'Sin hacer', 'mal'], ['hoy', 'Hoy'], ['sem', 'Próximos 7 días'], ['luego', 'Más adelante'], ['no', 'Sin fecha']].map(function (x) { var L = tareasDe(x[0]); return L.length ? '<h2 class="' + (x[2] || '') + '">' + x[1] + ' <span class="cu">' + L.length + '</span></h2><div class="v lis">' + L.map(filaTa).join('') + '</div>' : ''; }).join('');
  var he = S.D.tareas.filter(function (t) { return t.ok; }).sort(function (x, y) { return y.ok.localeCompare(x.ok); }).slice(0, 40);
  return cab('Tareas') + '<div class="seg">' + [['', 'Todas'], ['a', nom('a')], ['b', nom('b')]].map(function (x) { return '<button data-a="quien|' + x[0] + '" class="' + (S.quien === x[0] ? 'on' : '') + '">' + esc(x[1]) + '</button>'; }).join('') + '</div>' + (g || '<div class="v" style="margin-top:16px">' + vacio('Todo hecho', 'Pulsa + y escribe «llamar al fontanero mañana».') + '</div>') + (he.length ? '<h2>Hechas<button class="der" data-a="hechas">' + (S.hechas ? 'Ocultar' : 'Ver ' + he.length) + '</button></h2>' + (S.hechas ? '<div class="v lis">' + he.map(filaTa).join('') + '</div>' : '') : '');
}
function vListas() {
  var seg = '<div class="seg">' + [['compra', 'Compra'], ['notas', 'Notas']].map(function (x) { return '<button data-a="sub|' + x[0] + '" class="' + (S.sub === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>';
  if (S.sub === 'notas') { var N = S.D.notas.slice().sort(function (x, y) { return (y.fij ? 1 : 0) - (x.fij ? 1 : 0) || (y.mod || '~').localeCompare(x.mod || '~'); });
    return cab('Listas') + seg + '<h2>Vuestra memoria<button class="der" data-a="nota">Nueva nota</button></h2>' + (N.length ? '<div class="v lis">' + N.map(function (n) { return '<button class="fila" data-a="nota|' + n.id + '"><span class="ic" style="--c:#ffcc00">' + (n.pv ? '🔒' : n.fij ? '📌' : '📝') + '</span><span class="tx"><b>' + esc(n.t) + '</b><small>' + esc((n.n || '').slice(0, 90)) + '</small></span></button>'; }).join('') + '</div>' : '<div class="v">' + vacio('Lo que no queréis olvidar', 'Dónde está algo, medidas, tallas, el teléfono del fontanero… No guardes aquí contraseñas ni datos del banco.') + '</div>'); }
  var ls = {}; ls.Compra = 0; S.D.compra.forEach(function (x) { ls[x.l] = (ls[x.l] || 0) + (x.ok ? 0 : 1); }); if (!(S.lista in ls)) ls[S.lista] = 0;
  var L = S.D.compra.filter(function (x) { return x.l === S.lista; }), pe = L.filter(function (x) { return !x.ok; }), co = L.filter(function (x) { return x.ok; }), fi = function (x) { return '<div class="fila' + (x.ok ? ' hecha' : '') + '"><button class="ck' + (x.ok ? ' si' : '') + '" data-a="coge|' + x.id + '" aria-label="' + (x.ok ? 'Devolver a la lista' : 'Cogido') + ': ' + esc(x.t) + '"></button><button class="tx" style="text-align:left" data-a="coge|' + x.id + '"><b>' + esc(x.t) + '</b></button><button class="ck" style="color:var(--tx2)" data-a="quita|' + x.id + '" aria-label="Quitar ' + esc(x.t) + '">' + ic('x') + '</button></div>'; };
  return cab('Listas') + seg + '<div class="chs una" style="margin-top:12px">' + Object.keys(ls).map(function (l) { return '<button class="ch' + (S.lista === l ? ' on' : '') + '" data-a="lista|' + esc(l) + '">' + esc(l) + (ls[l] ? ' <span class="num">' + ls[l] + '</span>' : '') + '</button>'; }).join('') + '<button class="ch" data-a="nuevalista">Otra lista</button></div><form data-f="anade" style="display:flex;gap:10px;margin:12px 0"><input id="c_t" placeholder="Leche, huevos, pan…" enterkeyhint="done" autocomplete="off" maxlength="300" aria-label="Añadir a la lista"><button class="red" style="width:50px;height:50px" aria-label="Añadir">' + ic('mas') + '</button></form>' +
    (pe.length ? '<div class="v lis">' + pe.map(fi).join('') + '</div>' : '<div class="v">' + vacio('Lista vacía', 'Lo que añadáis aquí lo veis los dos al momento.') + '</div>') + (co.length ? '<h2>Ya cogido <button class="der" data-a="vacia">Quitar los cogidos</button></h2><div class="v lis">' + co.map(fi).join('') + '</div>' : '');
}
document.head.insertAdjacentHTML('beforeend', '<style>.ck .i{display:none}.ck[data-a^=quita]::before{display:none}.ck[data-a^=quita] .i{display:block;width:19px;height:19px}</style>');

/* ── Hojas ── cada una es una función que devuelve [título, cuerpo, pie] */
function abre(n, d) { var act = document.activeElement; if (!H) document.documentElement.classList.add('fija'); H = { n: n, d: d || {}, vuelve: act && act.dataset ? act.dataset.a : '' }; pintaHoja(); }
function pintaHoja(q) {
  var r = HOJAS[H.n](H.d), sc = q && $('.hoja>div', capa) ? $('.hoja>div', capa).scrollTop : 0;
  capa.innerHTML = '<div class="hoja' + (q ? ' q' : '') + '"><div role="dialog" aria-modal="true" aria-label="' + esc(r[0]) + '"><div class="hc"><h2>' + esc(r[0]) + '</h2><button class="red" data-a="cierra" aria-label="Cerrar">' + ic('x') + '</button></div>' + r[1] + (r[2] ? '<div class="fin">' + r[2] + '</div>' : '') + '</div></div>';
  $('.hoja>div', capa).scrollTop = sc; H.viva = !!r[3]; if (!q) { var f = $('[data-foco]', capa); if (f) f.focus(); }
}
function cierraH() { if (!H) return; var v = H.vuelve; H = null; capa.innerHTML = ''; document.documentElement.classList.remove('fija'); if (S.luego) { S.luego = 0; pinta(1); } var b = v && Array.from(document.querySelectorAll('[data-a]')).find(function (x) { return x.dataset.a === v; }); if (b) b.focus({ preventScroll: true }); }
var inter = function (k, on, t, s) { return '<button class="int' + (on ? ' on' : '') + '" role="switch" aria-checked="' + !!on + '" data-a="int|' + k + '"><span>' + t + (s ? '<small>' + s + '</small>' : '') + '</span><i></i></button>'; };
var segq = function (v) { var y = S.D.yo; return '<div class="seg">' + [[y, 'Yo'], [otro(), nom(otro())], ['ab', 'Los dos']].map(function (x) { return '<button data-a="pon|q|' + x[0] + '" class="' + (v === x[0] ? 'on' : '') + '">' + esc(x[1]) + '</button>'; }).join('') + '</div>'; };
var campo = function (k, t, tipo, v, ex) { return '<label class="c"><span>' + t + '</span><input type="' + tipo + '" data-k="' + k + '" value="' + esc(v) + '" ' + (ex || '') + '></label>'; };
var selec = function (k, t, v, ops) { return '<label class="c"><span>' + t + '</span><select data-k="' + k + '">' + ops.map(function (o) { return '<option value="' + o[0] + '"' + (String(v || '') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label>'; };
var AV = [['0', 'A la hora'], ['15', '15 min'], ['60', '1 hora'], ['180', '3 horas'], ['1440', '1 día'], ['10080', '1 semana'], ['43200', '1 mes']];
var tipoDe = function (t) { return { eventos: 'Evento', tareas: 'Tarea', compra: 'Compra', notas: 'Nota' }[t]; };
/** ¿Puede cada uno a esa hora? Se ve mientras se rellena. */
function puede(x) {
  if (!x.f || !fechaOk(x.f) || x.c === 'cumple' || x.c === 'vence') return ''; var m = mapaTurnos(S.D.turnos), E = evs(masDias(x.f, -1), x.f).filter(function (v) { return v.e.id !== x.id; }), a = x.h ? mins(x.h) : 480, b = x.h ? (x.hf && mins(x.hf) > a ? mins(x.hf) : Math.min(1440, a + 90)) : 1380;
  return (x.q === 'ab' ? ['a', 'b'] : [x.q]).map(function (q) { var o = ocupado(q, x.f, S.D, m, E), c = o.r.filter(function (r) { return r[0] < b && r[1] > a; }), n = q === S.D.yo ? 'Tú' : esc(nom(q)); return c.length ? '<div class="avi">⚠️ ' + n + ': ' + esc(c.map(function (r) { return r[2] + (r[0] > 0 || r[1] < 1440 ? ' de ' + hhmm(r[0]) + ' a ' + hhmm(r[1]) : ''); }).join(', ')) + '</div>' : o.sabe ? '<div class="lib">✓ ' + n + ': libre</div>' : '<div class="sec">' + n + ': sin turno apuntado</div>'; }).join('');
}
var HOJAS = {
  apuntar: function (d) {
    var R = d.r || []; return ['Apuntar', '<textarea class="frz" id="frz" data-foco placeholder="Cena con mis padres el viernes a las 21:30" maxlength="600" aria-label="Escribe o dicta lo que quieras apuntar">' + esc(d.tx || '') + '</textarea><div id="previa">' + previa(d) + '</div>', '<div class="bts"><button class="bt" data-a="detalle"' + (R.length === 1 && R[0].tabla !== 'turnos' && R[0].tabla !== 'compra' ? '' : ' disabled') + '>Más detalles</button><button class="bt p" data-a="apuntaya"' + (R.length ? '' : ' disabled') + '>Guardar</button></div>'];
  },
  evento: function (x) {
    var av = String(x.av || '').split(',').filter(Boolean), nuevo = !x.v, y = S.D.yo;
    if (x.tapado) return ['Ocupado', '<p class="sec">' + esc(nom(x.q)) + ' tiene algo ' + fechaCorta(x.f0 || x.f, hoy()).toLowerCase() + (x.h ? ' a las ' + x.h : '') + ' y ha preferido no contar qué es. A lo mejor es una sorpresa.</p><button class="bt" style="margin-top:16px" data-a="cierra">Vale</button>'];
    return [nuevo ? 'Nuevo evento' : 'Evento', (x.est === 'p' + y && !nuevo ? '<div class="v"><b>' + esc(nom(otro())) + ' te lo propone. ¿Puedes?</b><div class="bts"><button class="bt" data-a="resp|no">No puedo</button><button class="bt p" data-a="resp|si">Sí, puedo</button></div></div>' : x.est === 'p' + otro() && !nuevo ? '<div class="linea">Falta que ' + esc(nom(otro())) + ' conteste.</div>' : x.est === 'no' ? '<div class="linea">Se propuso y no pudo ser.</div>' : '') +
      '<input data-k="t" value="' + esc(x.t) + '" placeholder="Qué es" maxlength="120" aria-label="Título"' + (nuevo && !x.t ? ' data-foco' : '') + '><div class="eti">De quién</div>' + segq(x.q) + '<div class="v lis" style="margin:14px 0 0">' + inter('dia', !x.h, 'Todo el día') + '</div>' +
      '<div class="dos">' + campo('f', 'Empieza', 'date', x.f) + (x.h ? campo('h', 'Hora', 'time', x.h) : campo('ff', 'Hasta el día', 'date', x.ff || x.f)) + '</div>' + (x.h ? '<div class="dos">' + campo('ff', 'Termina', 'date', x.ff || x.f) + campo('hf', 'Hora fin (opcional)', 'time', x.hf) + '</div>' : '') + '<div id="puede" style="font-size:15px;font-weight:550;margin:12px 4px 0">' + puede(x) + '</div>' +
      '<div class="eti">Categoría</div><div class="chs">' + Object.keys(CATS).map(function (c) { return '<button class="ch' + ((x.c || 'otro') === c ? ' on' + (clara(CATS[c].c) ? ' cla' : '') : '') + '" style="--c:' + CATS[c].c + '" data-a="pon|c|' + c + '">' + CATS[c].i + ' ' + CATS[c].n + '</button>'; }).join('') + '</div>' +
      '<div class="eti">Avisar antes</div><div class="chs">' + AV.map(function (a) { return '<button class="ch' + (av.indexOf(a[0]) >= 0 ? ' on' : '') + '" aria-pressed="' + (av.indexOf(a[0]) >= 0) + '" data-a="av|' + a[0] + '">' + a[1] + '</button>'; }).join('') + '</div>' + repite(x) +
      campo('l', 'Lugar', 'text', x.l, 'maxlength="160" autocomplete="off"') + '<label class="c"><span>Notas</span><textarea data-k="n" maxlength="2000">' + esc(x.n) + '</textarea></label>' +
      '<div class="v lis" style="margin-top:16px">' + (nuevo || x.por === y ? inter('pv', x.pv, 'Solo lo veo yo', esc(nom(otro())) + ' verá «Ocupado», sin saber qué es') : '') + (nuevo && !x.pv ? inter('prop', x.est, 'Preguntar a ' + esc(nom(otro())), 'Le llega como propuesta y contesta si puede') : '') + '</div>',
      '<div class="bts">' + (nuevo ? '' : '<button class="bt r" style="flex:0 0 58px;padding:0" data-a="borraev" aria-label="Borrar">' + ic('papel') + '</button>') + '<button class="bt p" data-a="guardaev">Guardar</button></div>'];
  },
  tarea: function (x) {
    var nuevo = !x.v; return [nuevo ? 'Nueva tarea' : 'Tarea', '<input data-k="t" value="' + esc(x.t) + '" placeholder="Qué hay que hacer" maxlength="160" aria-label="Tarea"' + (nuevo && !x.t ? ' data-foco' : '') + '><div class="eti">Quién la hace</div>' + segq(x.q) + '<div class="dos">' + campo('f', 'Día', 'date', x.f) + campo('h', 'Avisar a las', 'time', x.h) + '</div>' + (x.f ? '<button class="ch" style="margin-top:10px" data-a="pon|f|">Quitar la fecha</button>' : '') + repite(x) + '<label class="c"><span>Notas</span><textarea data-k="n" maxlength="2000">' + esc(x.n) + '</textarea></label><div class="v lis" style="margin-top:16px">' + inter('pr', x.pr, 'Importante', 'Sale la primera') + (x.rep ? inter('alt', x.alt, 'Os turnáis', 'Cada vez que se hace, le toca al otro') : '') + (nuevo || x.por === S.D.yo ? inter('pv', x.pv, 'Solo la veo yo') : '') + '</div>',
      '<div class="bts">' + (nuevo ? '' : '<button class="bt r" style="flex:0 0 58px;padding:0" data-a="borrata" aria-label="Borrar">' + ic('papel') + '</button>') + '<button class="bt p" data-a="guardata">Guardar</button></div>'];
  },
  nota: function (x) { var nuevo = !x.v; return [nuevo ? 'Nueva nota' : 'Nota', '<input data-k="t" value="' + esc(x.t) + '" placeholder="Título" maxlength="120" aria-label="Título"' + (nuevo ? ' data-foco' : '') + '><textarea data-k="n" style="min-height:200px;margin-top:12px" maxlength="8000" placeholder="Escribe aquí" aria-label="Texto">' + esc(x.n) + '</textarea><div class="v lis" style="margin-top:14px">' + inter('fij', x.fij, 'Fijar arriba') + (nuevo || x.por === S.D.yo ? inter('pv', x.pv, 'Solo la veo yo') : '') + '</div>', '<div class="bts">' + (nuevo ? '' : '<button class="bt r" style="flex:0 0 58px;padding:0" data-a="borrano" aria-label="Borrar">' + ic('papel') + '</button>') + '<button class="bt p" data-a="guardano">Guardar</button></div>']; },
  serie: function (d) { return [d.bor ? 'Borrar' : 'Guardar cambios', '<p class="sec">«' + esc(d.x.t) + '» se repite ' + textoRep(d.x0) + '.</p><div class="bts" style="flex-direction:column"><button class="bt" data-a="serie|uno">Solo el ' + fechaLarga(d.f0).toLowerCase() + '</button><button class="bt' + (d.bor ? ' r' : ' p') + '" data-a="serie|todos">' + (d.bor ? 'Borrar todas las veces' : 'Todas las veces') + '</button></div>']; },
  turno1: function (d) { return ['Turno de ' + nom(d.q), '<p class="sec">' + fechaLarga(d.f) + '</p><div class="palo">' + S.D.tipos.map(function (t) { return '<button class="ch on' + (clara(t.c) ? ' cla' : '') + '" style="--c:' + t.c + '" data-a="pt1|' + t.id + '">' + esc(t.n) + (t.libre ? '' : ' <span class="num">' + t.de + '–' + t.a + '</span>') + '</button>'; }).join('') + '<button class="ch" data-a="pt1|">Quitar</button></div><button class="bt" data-a="turnos|' + d.q + '">Poner varios días</button>']; },
  turnos: function (d) {
    var a = +d.mes.slice(0, 4), m = +d.mes.slice(5), mt = mapaTurnos(S.D.turnos), n = Object.keys(d.c).length, s = '', p = d.mes + '-01'; for (var k = (diaSem(p) + 6) % 7; k; k--) s += '<span></span>';
    for (var i = 1; i <= finMes(a, m); i++) { var f = p.slice(0, 8) + p2(i), t = f in d.c ? d.c[f] : mt[d.q + f]; s += '<button class="d' + (f in d.c ? ' cam' : '') + (festivo(f) || diaSem(f) === 0 ? ' fe' : '') + '" data-dia="' + f + '" aria-label="' + fechaLarga(f) + '"><span class="n num">' + i + '</span><span class="tt">' + tn(tipoTurno(S.D.tipos, t)) + '</span></button>'; }
    var chs = function (ac, on) { return S.D.tipos.map(function (t) { return '<button class="ch' + (on === t.id || ac === 'pat' ? ' on' + (clara(t.c) ? ' cla' : '') : '') + '" style="--c:' + t.c + '" data-a="' + ac + '|' + t.id + '"><b>' + esc(t.id) + '</b> ' + esc(t.n) + '</button>'; }).join(''); };
    return ['Turnos', '<div class="seg">' + ['a', 'b'].map(function (q) { return '<button data-a="tq|' + q + '" class="' + (d.q === q ? 'on' : '') + '">' + esc(nom(q)) + '</button>'; }).join('') + '</div><div class="palo">' + chs('tt', d.t) + '<button class="ch' + (d.t === '' ? ' on' : '') + '" data-a="tt|">Borrar</button></div><p class="sec" style="font-size:15px">Elige un turno y toca los días, o arrastra el dedo por encima.</p>' + '<div class="nm"><h2>' + may_(MESES_[m - 1]) + ' ' + a + '</h2><button class="red" data-a="tm|-1" aria-label="Mes anterior">' + ic('iz') + '</button><button class="red" data-a="tm|1" aria-label="Mes siguiente">' + ic('de') + '</button></div><div class="mes pin" id="pin">' + LMX + s + '</div>' +
      '<h2>Rellenar con un ciclo</h2><div class="v"><p class="sec" style="font-size:15px">Si tus turnos se repiten, toca el orden una vez y Nido lo pone hasta la fecha que digas.</p><div class="palo">' + chs('pat') + '</div>' + (d.pat.length ? '<div class="chs" style="margin-bottom:6px">' + d.pat.map(function (x) { return '<span style="width:26px">' + tn(tipoTurno(S.D.tipos, x)) + '</span>'; }).join('') + '<button class="ch" data-a="patx">Quitar el último</button></div>' : '') + '<div class="dos">' + campo('pde', 'Desde', 'date', d.pde) + campo('pa', 'Hasta', 'date', d.pa) + '</div><button class="bt" style="margin-top:12px" data-a="patp"' + (d.pat.length ? '' : ' disabled') + '>Poner el ciclo</button></div>',
      '<div class="bts"><button class="bt p" data-a="tg"' + (n ? '' : ' disabled') + '>' + (n ? 'Guardar ' + n + (n === 1 ? ' día' : ' días') : 'Toca los días') + '</button></div>'];
  },
  huecos: function (d) {
    var R = RATOS[d.r], h = hoy(), m = mapaTurnos(S.D.turnos), o = [], falta = {}, E = evs(masDias(h, -1), masDias(h, d.n));
    for (var i = 0; i < d.n; i++) { var f = masDias(h, i), ds = diaSem(f); if (d.fs && ds !== 0 && ds !== 6 && ds !== 5) continue; var J = juntos(f, S.D, m, E, i ? R[1] : Math.max(R[1], mins(ahora().h)), R[2], R[3]); if (!J.sabe) { J.faltan.split('').forEach(function (q) { falta[q] = falta[q] || f; }); continue; } if (J.libres.length) o.push([f, J.libres]); }
    return ['¿Cuándo podemos?', '<div class="chs">' + Object.keys(RATOS).map(function (k) { return '<button class="ch' + (d.r === k ? ' on' : '') + '" data-a="hr|' + k + '">' + RATOS[k][0] + '</button>'; }).join('') + '</div><div class="seg" style="margin-top:12px">' + [[14, '2 semanas'], [31, '1 mes'], [92, '3 meses']].map(function (x) { return '<button data-a="hn|' + x[0] + '" class="' + (d.n === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div><div class="v lis" style="margin-top:12px">' + inter('fs', d.fs, 'Solo de viernes a domingo') + '</div>' +
      Object.keys(falta).map(function (q) { return '<button class="linea" data-a="turnos|' + q + '|' + falta[q].slice(0, 7) + '"><span style="flex:1">Falta' + (q === S.D.yo ? 'n tus turnos' : 'n turnos de ' + esc(nom(q))) + ' desde el ' + fechaCorta(falta[q], h).toLowerCase() + '. Esos días no salen aquí.</span><b class="pa">Poner</b></button>'; }).join('') +
      (o.length ? '<div class="v lis">' + o.slice(0, 60).map(function (x) { return '<button class="fila" data-a="hueco|' + x[0] + '|' + hhmm(x[1][0][0]) + '"><span class="tx"><b>' + fechaCorta(x[0], h) + (festivo(x[0]) ? ' <span class="mal" style="font-weight:500">' + festivo(x[0]) + '</span>' : '') + '</b><small>' + x[1].map(function (y) { return y[1] === 1440 ? 'desde las ' + hhmm(y[0]) : 'de ' + hhmm(y[0]) + ' a ' + hhmm(y[1]); }).join(' y ') + '</small></span><b class="pa">Proponer</b></button>'; }).join('') + '</div>' : '<div class="v">' + vacio('No coincidís en ese rato', 'Prueba otro momento del día o mira más adelante.') + '</div>')];
  },
  buscar: function (d) { return ['Buscar', '<input id="bq" data-foco type="search" value="' + esc(d.q || '') + '" placeholder="Dentista, llaves, viaje…" autocomplete="off" aria-label="Buscar"><div id="bres" style="margin-top:14px">' + resultados(d.q || '') + '</div>']; },
  nuevalista: function () { return ['Otra lista', '<input data-k="l" data-foco placeholder="Farmacia, IKEA, maleta…" maxlength="40" aria-label="Nombre de la lista">', '<div class="bts"><button class="bt p" data-a="crealista">Crear</button></div>']; },
  ofreceFido: function () { return ['Entrar con Face ID', '<p class="sec">La próxima vez entras con la cara o la huella, sin escribir contraseña ni código. Es igual de seguro: la llave no sale de tu dispositivo.</p>', '<div class="bts"><button class="bt" data-a="nofido">Ahora no</button><button class="bt p" data-a="ponfido">Activar</button></div>']; },
  ajustes: function () {
    var p = S.D.prefs, tm = leeL('nido_tema'), av = S.push; return ['Ajustes', '<h2>Avisos</h2><div class="v lis">' + (pushVale() ? inter('push', av, 'Avisos en este dispositivo', av ? 'Activados' : 'Para enterarte aunque la app esté cerrada') : '<div class="int"><span>Avisos en este dispositivo<small>' + (/iPhone|iPad/.test(navigator.userAgent) ? 'Primero añade Nido a la pantalla de inicio: Compartir y «Añadir a pantalla de inicio». Ábrela desde ahí.' : 'Este navegador no los admite') + '</small></span></div>') + (av ? '<button class="int pa" data-a="prueba"><span>Mandarme uno de prueba</span></button>' : '') + '</div>' +
      '<div class="v" style="padding-top:4px"><div class="dos">' + campo('p_dia', 'Resumen del día', 'time', p.dia) + campo('p_noche', 'Qué hay mañana', 'time', p.noche) + '</div>' + campo('p_semana', 'La semana, los domingos', 'time', p.semana) + '<p class="sec" style="font-size:14px;margin:8px 4px 0">Deja la hora vacía para no recibirlo.</p>' + campo('p_correo', 'Correo por si falla el aviso (opcional)', 'email', p.correo, 'autocomplete="email" placeholder="nombre@correo.com"') + '</div><div class="v lis">' + inter('p_otro', p.otro, 'Lo que apunte ' + esc(nom(otro())), 'Eventos nuevos, cambios y propuestas') + inter('p_descanso', p.descanso, 'Dejarme dormir al salir de noche', 'El resumen llega a las 14:00') + '</div>' +
      '<h2>Aspecto</h2><div class="seg">' + [['', 'Automático'], ['claro', 'Claro'], ['noche', 'Noche']].map(function (x) { return '<button data-a="tema|' + x[0] + '" class="' + (tm === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div><h2>Más</h2><div class="v lis">' + [['tipos', 'Tipos de turno', 'Nombres, horas y colores'], ['seguridad', 'Seguridad', 'Face ID, contraseña y accesos'], ['guia', 'Cómo funciona', ''], ['exporta', 'Descargar una copia', 'Todo lo que ves, en un archivo']].map(function (x) { return '<button class="int" data-a="' + x[0] + '"><span>' + x[1] + (x[2] ? '<small>' + x[2] + '</small>' : '') + '</span>' + ic('de') + '</button>'; }).join('') + '</div><button class="bt r" data-a="salir">Salir</button><p class="sec num" style="text-align:center;font-size:13px;margin-top:14px">Nido ' + VER + '</p>'];
  },
  tipos: function (d) { return ['Tipos de turno', '<p class="sec" style="font-size:15px">Los usáis los dos. Pon las horas reales de cada turno: de ahí sale cuándo coincidís.</p>' + d.l.map(function (t, i) { return '<div class="v" style="margin-top:12px"><div style="display:flex;gap:10px"><input style="flex:0 0 74px;text-align:center" data-t="' + i + '|id" value="' + esc(t.id) + '" maxlength="3" aria-label="Letras"' + (t.fijo ? ' readonly' : '') + '><input data-t="' + i + '|n" value="' + esc(t.n) + '" maxlength="20" placeholder="Nombre" aria-label="Nombre"><input type="color" data-t="' + i + '|c" value="' + t.c + '" style="flex:0 0 54px;padding:6px" aria-label="Color"></div>' + '<button class="int' + (t.libre ? ' on' : '') + '" role="switch" aria-checked="' + !!t.libre + '" data-a="tl|' + i + '" style="margin-top:6px"><span>No se trabaja</span><i></i></button>' + (t.libre ? '' : '<div class="dos"><input type="time" data-t="' + i + '|de" value="' + esc(t.de) + '" aria-label="Entrada"><input type="time" data-t="' + i + '|a" value="' + esc(t.a) + '" aria-label="Salida"></div>') + (t.fijo ? '' : '<button class="ch mal" style="margin-top:10px" data-a="tb|' + i + '">Quitar</button>') + '</div>'; }).join('') + '<button class="bt" style="margin-top:12px" data-a="tmas">Añadir otro turno</button>', '<div class="bts"><button class="bt p" data-a="tsave">Guardar</button></div>']; },
  seguridad: function (d) {
    if (!d.r) return ['Seguridad', '<div class="vacio"><span class="gira" style="display:inline-block"></span></div>'];
    return ['Seguridad', '<h2 style="margin-top:6px">Face ID y huella</h2><div class="v lis">' + d.r.llaves.map(function (l) { return '<div class="fila"><span class="tx"><b>' + esc(l.n) + '</b><small>Desde el ' + fechaCorta(l.c, hoy()).toLowerCase() + '</small></span><button class="ch mal" data-a="qllave|' + esc(l.id) + '">Quitar</button></div>'; }).join('') + (fidoVale() ? '<button class="int pa" data-a="ponfido"><span>Activar en este dispositivo</span></button>' : '') + (d.r.llaves.length || fidoVale() ? '' : '<div class="int"><span>Este dispositivo no lo admite</span></div>') + '</div><h2>Contraseña</h2><button class="bt" data-a="cambioc">Cambiar la contraseña</button><button class="bt r" style="margin-top:10px" data-a="cierratodo">Cerrar sesión en todas partes y quitar Face ID</button><h2>Últimos accesos</h2><div class="v lis">' + (d.r.registro.map(function (r) { return '<div class="fila"><span class="tx"><b>' + esc(r.e) + '</b><small>' + esc(r.d) + '</small></span><span class="hr num" style="font-weight:500;font-size:14px">' + esc(fechaCorta(r.m.slice(0, 10), hoy())) + '<small>' + esc(r.m.slice(11)) + '</small></span></div>'; }).join('') || vacio('Sin accesos', '')) + '</div>'];
  },
  cambioc: function (d) { return ['Cambiar la contraseña', campo('v', 'Contraseña actual', 'password', '', 'autocomplete="current-password"') + campo('n', 'Contraseña nueva', 'password', '', 'autocomplete="new-password"') + campo('c', 'Código de 6 dígitos', 'text', '', 'inputmode="numeric" autocomplete="one-time-code" maxlength="6"') + '<p class="sec" style="font-size:14px;margin:8px 4px 0">10 caracteres o más, con letras y números.</p>', '<div class="bts"><button class="bt p" data-a="cambiac">Cambiar</button></div>']; },
  pideclave: function () { return ['Confirma que eres tú', campo('v', 'Tu contraseña', 'password', '', 'autocomplete="current-password" data-foco'), '<div class="bts"><button class="bt p" data-a="fidoclave">Seguir</button></div>']; },
  guia: function () { return ['Cómo funciona', '<div class="guia">' + [['Apuntar', 'Pulsa + y escribe o dicta con el micrófono del teclado: «dentista mañana a las 5», «comprar leche y pan», «turno de noche del 3 al 7», «cumple de mamá el 4 de mayo», «sacar la basura cada día a las 22». Nido te enseña lo que ha entendido antes de guardarlo.'], ['La cinta', 'Es vuestro día, de 0 a 24 h, con un carril para cada uno. Donde se ilumina en verde, coincidís.'], ['Turnos', 'En Calendario, botón MT. Elige el turno y arrastra por los días. Si se repiten, usa el ciclo.'], ['¿Cuándo podemos?', 'En Hoy. Busca ratos en los que estáis libres los dos y manda una propuesta. Al otro le llega un aviso y contesta si puede.'], ['Tareas', 'Pueden repetirse y turnarse: al marcarla, la próxima vez le toca al otro.'], ['Sorpresas', 'Con «Solo lo veo yo», la otra persona ve «Ocupado» en la app, sin detalles. Quien tenga acceso a la hoja de Google donde se guarda todo sí podría leerlo.'], ['Si os equivocáis', 'Justo después de borrar puedes pulsar Deshacer. Lo borrado sigue 30 días en la hoja de Google.']].map(function (x) { return '<h3>' + x[0] + '</h3><p>' + x[1] + '</p>'; }).join('') + '</div>']; }
};
var RATOS = { cafe: ['Un rato', 600, 1380, 60], comer: ['Comer', 780, 990, 90], tarde: ['La tarde', 1020, 1260, 120], cenar: ['Cenar', 1230, 1440, 120], dia: ['Todo el día', 600, 1320, 720] };
function repite(x) {
  return '<div class="dos">' + selec('rep', 'Repetir', x.rep, [['', 'No'], ['d', 'Días'], ['s', 'Semanas'], ['m', 'Meses'], ['a', 'Años']]) + (x.rep ? selec('cada', 'Cada', x.cada || '1', Array.from({ length: 12 }, function (_, i) { return [String(i + 1), (i + 1) + ' ' + { d: ['día', 'días'], s: ['semana', 'semanas'], m: ['mes', 'meses'], a: ['año', 'años'] }[x.rep][i ? 1 : 0]]; })) : '') + '</div>' + (x.rep ? campo('hasta', 'Repetir hasta (opcional)', 'date', x.hasta) : '');
}
function previa(d) {
  var R = d.r || [], h = hoy(); if (!R.length) return '<div style="margin-top:10px">' + ['Dentista el jueves a las 17:30', 'Comprar leche, huevos y pan', 'Turno de tarde del 28 al 30', 'Poner la lavadora cada 3 días'].map(function (e) { return '<button class="ej" data-a="ej|' + e + '">' + e + '</button>'; }).join('') + '</div>';
  if (R[0].tabla === 'turnos') { var qs = R.reduce(function (o, x) { o[x.q] = 1; return o; }, {}), t = tipoTurno(S.D.tipos, R[0].tipo); return '<div class="pre"><div class="gr">Turno: ' + esc(t.n) + '</div><div class="da">' + (R[0].f === R[R.length - 1].f ? fechaLarga(R[0].f) : 'Del ' + fechaLarga(R[0].f).toLowerCase() + ' al ' + fechaLarga(R[R.length - 1].f).toLowerCase()) + '</div><div style="margin-top:12px">' + segq(Object.keys(qs).length > 1 ? 'ab' : R[0].q) + '</div></div>'; }
  if (R[0].tabla === 'compra') return '<div class="pre"><div class="gr">Lista de la compra</div><div class="chs" style="margin-top:10px">' + R.map(function (x) { return '<span class="ch">' + esc(x.t) + '</span>'; }).join('') + '</div></div>' + cambioTipo('compra');
  var x = R[0]; if (x.tabla === 'notas') return '<div class="pre"><div class="gr">📝 ' + esc(x.t) + '</div>' + (x.n ? '<div class="da">' + esc(x.n) + '</div>' : '') + '</div>' + cambioTipo('notas');
  return '<div class="pre"><div class="gr">' + (x.tabla === 'tareas' ? '☑️' : CATS[x.c].i) + ' ' + esc(x.t) + '</div><div class="da">' + [x.f ? fechaCorta(x.f, h) + (x.ff && x.ff > x.f ? ' al ' + fechaCorta(x.ff, h).toLowerCase() : '') : 'Sin fecha', x.h ? 'a las ' + x.h + (x.hf ? ' hasta las ' + x.hf : '') : '', textoRep(x)].filter(Boolean).join(', ') + '</div>' + (x.tabla === 'eventos' ? '<div style="font-size:15px;font-weight:550;margin-top:8px">' + puede(x) + '</div>' : '') + '<div style="margin-top:12px">' + segq(x.q) + '</div></div>' + cambioTipo(x.tabla);
}
var cambioTipo = function (t) { return '<div class="chs" style="margin-top:12px">' + ['eventos', 'tareas', 'compra', 'notas'].map(function (k) { return '<button class="ch' + (k === t ? ' on' : '') + '" data-a="tipo|' + k + '">' + tipoDe(k) + '</button>'; }).join('') + '</div>'; };
function lee(d) { var n = ahora(); d.r = entender(d.tx, { hoy: n.f, ahora: n.h, yo: S.D.yo, nombres: S.D.nombres, tipos: S.D.tipos }); if (d.dia && d.r[0] && d.r[0].tabla === 'tareas' && !d.r[0].f && !d.r[0].tocado) { d.r[0].f = d.dia; } if (d.forz && d.r[0] && d.r[0].tabla !== 'turnos' && d.r[0].tabla !== d.forz) d.r = pasaA(d.forz, d.r, d.tx); if (d.q && d.r.length) d.r = conQ(d.r, d.q); }
function conQ(R, q) { if (R[0].tabla !== 'turnos') { R.forEach(function (x) { if ('q' in x) x.q = q; }); return R; } var v = {}, o = []; R.forEach(function (x) { if (v[x.f]) return; v[x.f] = 1; q.split('').forEach(function (k) { o.push({ tabla: 'turnos', f: x.f, q: k, tipo: x.tipo }); }); }); return o; }
function pasaA(t, R, tx) { var x = R[0], u = R.length > 1 || x.tabla === 'compra' ? may_(tx) : x.t; return t === 'compra' ? [{ tabla: t, t: u, l: 'Compra' }] : t === 'notas' ? [{ tabla: t, t: u.slice(0, 80), n: u.length > 80 ? u : '' }] : t === 'tareas' ? [{ tabla: t, t: u, f: x.f || '', h: x.h || '', q: x.q || S.D.yo, rep: x.rep || '', cada: x.cada || 1, c: x.c || 'otro' }] : [{ tabla: t, t: u, f: x.f || hoy(), ff: x.ff || '', h: x.h || '', hf: x.hf || '', q: x.q || 'ab', c: x.c || categoria(llano(u)), rep: x.rep || '', cada: x.cada || 1, av: x.av || avisoDe(x.c, x.h) }]; }
function aFila(r) { var x = Object.assign({ id: nid() }, r); delete x.tabla; if (x.ff === x.f) x.ff = ''; if (!x.rep) x.cada = ''; return x; }
function resultados(q) {
  q = llano(q.trim()); if (q.length < 2) return '<p class="sec" style="text-align:center">Busca en eventos, tareas, listas y notas.</p>'; var h = hoy(), ti = function () { return [].slice.call(arguments).some(function (s) { return s && llano(s).indexOf(q) >= 0; }); };
  var o = S.D.eventos.filter(function (e) { return ti(e.t, e.l, e.n); }).map(function (e) { var v = veces(e, h, masDias(h, 800))[0]; return v || { e: e, f: e.f, ff: e.ff || e.f }; }).sort(function (x, y) { return y.f.localeCompare(x.f); }).slice(0, 30).map(function (v) { return filaEv(v, 1); }).join('') + S.D.tareas.filter(function (t) { return ti(t.t, t.n); }).slice(0, 30).map(filaTa).join('') + S.D.notas.filter(function (n) { return ti(n.t, n.n); }).slice(0, 30).map(function (n) { return '<button class="fila" data-a="nota|' + n.id + '"><span class="ic" style="--c:#ffcc00">📝</span><span class="tx"><b>' + esc(n.t) + '</b><small>' + esc((n.n || '').slice(0, 80)) + '</small></span></button>'; }).join('') + S.D.compra.filter(function (c) { return ti(c.t); }).slice(0, 20).map(function (c) { return '<button class="fila" data-a="irlista|' + esc(c.l) + '"><span class="ic">🛒</span><span class="tx"><b>' + esc(c.t) + '</b><small>' + esc(c.l) + '</small></span></button>'; }).join('');
  return o ? '<div class="v lis">' + o + '</div>' : vacio('Sin resultados', 'Prueba con otra palabra.');
}

/* ── Acciones ── */
function nuevoEv(d) { return Object.assign({ id: nid(), t: '', f: S.dia || hoy(), q: 'ab', c: 'otro', av: '1440,60', h: '' }, d); }
function limpiaEv(x) { x = Object.assign({}, x); delete x.f0; delete x.x0; if (!x.ff || x.ff <= x.f && !(x.ff < x.f)) x.ff = ''; if (!x.h) x.hf = ''; if (!x.rep) x.cada = x.hasta = x.quitar = ''; if (x.pv) x.est = ''; return x; }
function revisa(x) { return !x.t || !x.t.trim() ? 'Ponle un título' : x.f && !fechaOk(x.f) ? 'La fecha no es válida' : x.ff && x.ff < x.f ? 'Termina antes de empezar' : x.h && x.hf && (!x.ff || x.ff === x.f) && x.hf === x.h ? 'La hora de fin es la misma que la de inicio' : x.hasta && x.hasta < x.f ? '«Repetir hasta» es anterior a la fecha' : ''; }
function guardaEv() {
  var d = H.d, x = limpiaEv(d); if (!x.f) return aviso('Pon la fecha'); var m = revisa(x); if (m) return aviso(m);
  if (d.x0 && d.x0.rep && d.f0) return abre('serie', { x: x, x0: d.x0, f0: d.f0 });
  if (d.x0) cambia('eventos', d.x0, x, 'Guardado'); else guarda([{ t: 'eventos', x: x }], x.est ? 'Propuesta enviada' : 'Guardado'); cierraH(); if (S.tab === 'cal') { S.dia = x.f; S.mes = x.f.slice(0, 7); pinta(1); }
}
function choca(t, x0) { var y = busca(t, x0.id); return y && String(y.v || '') !== String(x0.v || '') && !S.cola.length ? nom(otro()) + ' acaba de cambiarlo. Ábrelo otra vez para ver lo suyo.' : ''; }
function hecha(id) {
  var t = busca('tareas', id); if (!t) return; if (t.ok) return cambia('tareas', t, { ok: '', okq: '' });
  if (t.rep && t.f) { var s = siguiente(t, hoy()); if (s) return cambia('tareas', t, { f: s, q: t.alt && t.q !== 'ab' ? otro(t.q) : t.q }, 'Hecha. La próxima, ' + fechaCorta(s, hoy()).toLowerCase() + (t.alt && t.q !== 'ab' ? ' (' + deQuien(otro(t.q)).toLowerCase() + ')' : '')); }
  cambia('tareas', t, { ok: hoy(), okq: S.D.yo }, 'Hecha');
}
function ir(v) { v = String(v || ''); var p = v.split(':'); if (H) cierraH(); if (/^(hoy|cal|tareas|listas)$/.test(v)) { S.tab = v; pinta(); } else if (p[0] === 'd' && fechaOk(p[1] || '')) { S.tab = 'cal'; S.modo = 'mes'; S.dia = p[1]; S.mes = p[1].slice(0, 7); pinta(); } else if (p[0] === 'e' && busca('eventos', p[1])) { S.tab = 'hoy'; pinta(); abreEv(p[1], p[2]); } else if (v === 'seg') A.seguridad(); }
function abreEv(id, f) { var e = busca('eventos', id); if (e) abre('evento', Object.assign({}, e, { x0: Object.assign({}, e), f0: f || e.f, h: e.h || '', c: e.c || 'otro' })); }
var A = {
  tab: function (t) { if (S.tab === t) scrollTo({ top: 0, behavior: 'smooth' }); S.tab = t; if (t === 'cal' && !S.dia) S.dia = hoy(); pinta(); }, cierra: cierraH, buscar: function () { abre('buscar'); }, ajustes: function () { abre('ajustes'); estadoPush(); },
  apuntar: function (f) { abre('apuntar', { dia: f || '', tx: '' }); }, ej: function (t) { H.d.tx = t; lee(H.d); pintaHoja(1); },
  tipo: function (t) { H.d.forz = t; H.d.r = t === 'compra' && H.d.r[0].tabla !== 'compra' ? pasaA(t, H.d.r, H.d.tx) : pasaA(t, H.d.r, H.d.tx); if (H.d.dia && 'f' in H.d.r[0] && t === 'eventos') H.d.r[0].f = H.d.r[0].f || H.d.dia; pintaHoja(1); },
  apuntaya: function () {
    var R = H.d.r; if (!R || !R.length) return; if (R[0].tabla === 'turnos') { var cs = R.map(function (r) { return { f: r.f, q: r.q, t: r.tipo }; }); cierraH(); return ponTurnos(cs); }
    for (var i = 0; i < R.length; i++) { var m = revisa(R[i]); if (m) return aviso(m); }
    var cs2 = R.map(function (r) { return { t: r.tabla, x: aFila(r) }; }); cierraH(); guarda(cs2, R[0].tabla === 'compra' ? 'Añadido a la compra' : tipoDe(R[0].tabla) + ' guardad' + (R[0].tabla === 'eventos' ? 'o' : 'a'), function () { guarda(cs2.map(function (c) { var y = busca(c.t, c.x.id) || c.x; return { t: c.t, x: Object.assign({}, y, { bor: '1' }) }; })); });
  },
  detalle: function () { var r = H.d.r[0]; abre({ eventos: 'evento', tareas: 'tarea', notas: 'nota' }[r.tabla], aFila(r)); },
  ev: abreEv, ta: function (id) { var t = busca('tareas', id); if (t) abre('tarea', Object.assign({}, t, { x0: Object.assign({}, t) })); }, nota: function (id) { var n = id && busca('notas', id); abre('nota', n ? Object.assign({}, n, { x0: Object.assign({}, n) }) : { id: nid(), t: '' }); },
  hecha: hecha, pon: function (k, v) { if (H.n === 'apuntar') { H.d.q = v; H.d.r = conQ(H.d.r, v); } else H.d[k] = v; pintaHoja(1); }, av: function (m) { var L = String(H.d.av || '').split(',').filter(Boolean), i = L.indexOf(m); i >= 0 ? L.splice(i, 1) : L.push(m); H.d.av = L.sort(function (a, b) { return b - a; }).slice(0, 6).join(','); pintaHoja(1); },
  int: function (k) {
    var d = H.d; if (k === 'dia') { d.h = d.h ? '' : '18:00'; if (!d.h) d.hf = ''; } else if (k === 'prop') { d.est = d.est ? '' : 'p' + otro(); if (d.est) d.q = 'ab'; } else if (k === 'push') return S.push ? pushQuita() : pushPon();
    else if (/^p_/.test(k)) { k = k.slice(2); return prefs(k, !S.D.prefs[k]); } else { d[k] = d[k] ? '' : '1'; if (k === 'pv' && d.pv) { d.est = ''; if (d.q === 'ab') d.q = S.D.yo; } } pintaHoja(1);
  },
  guardaev: function () { var m = H.d.x0 && choca('eventos', H.d.x0); if (m) return aviso(m); guardaEv(); }, resp: function (r) { var x = H.d.x0; cierraH(); cambia('eventos', x, { est: r }, r === 'si' ? 'Confirmado' : 'Le digo que no puedes'); },
  borraev: function () { var d = H.d; if (d.x0.rep) return abre('serie', { x: d.x0, x0: d.x0, f0: d.f0, bor: 1 }); cierraH(); borra('eventos', d.x0); },
  serie: function (q) {
    var d = H.d; cierraH(); if (q === 'todos') { if (d.bor) return borra('eventos', d.x0); var x = Object.assign({}, d.x); return cambia('eventos', d.x0, x, 'Guardado'); }
    var ori = Object.assign({}, d.x0, { quitar: (d.x0.quitar ? d.x0.quitar + ',' : '') + d.f0 }); if (d.bor) return cambia('eventos', d.x0, ori, 'Borrado solo ese día');
    var n = Object.assign({}, d.x, { id: nid(), v: '', por: '', rep: '', cada: '', hasta: '', quitar: '' }), mv = difDias(d.x0.f, d.x.f), du = d.x.ff ? difDias(d.x.f, d.x.ff) : 0; n.f = masDias(d.f0, mv); n.ff = du > 0 ? masDias(n.f, du) : ''; guarda([{ t: 'eventos', x: ori }, { t: 'eventos', x: n }], 'Cambiado solo ese día');
  },
  guardata: function () { var d = H.d, x = Object.assign({}, d), m = revisa(x) || (d.x0 && choca('tareas', d.x0)); if (m) return aviso(m); delete x.x0; if (x.h && !x.f) x.f = hoy(); if (x.rep && !x.f) x.f = hoy(); if (!x.rep) x.cada = x.hasta = x.alt = ''; cierraH(); d.x0 ? cambia('tareas', d.x0, x, 'Guardado') : guarda([{ t: 'tareas', x: x }], 'Tarea guardada'); }, borrata: function () { var x = H.d.x0; cierraH(); borra('tareas', x); },
  guardano: function () { var d = H.d, x = Object.assign({}, d), m = d.x0 && choca('notas', d.x0); if (m) return aviso(m); delete x.x0; if (!x.t && x.n) x.t = x.n.split('\n')[0].slice(0, 80); if (!x.t) return aviso('Escribe algo'); cierraH(); d.x0 ? cambia('notas', d.x0, x, 'Guardado') : guarda([{ t: 'notas', x: x }], 'Nota guardada'); }, borrano: function () { var x = H.d.x0; cierraH(); borra('notas', x); },
  // calendario
  modo: function (m) { S.modo = m; pinta(1); }, fil: function (f) { S.fil = S.fil === f ? '' : f || ''; var c = $('.chs.una'), x = c ? c.scrollLeft : 0; pinta(1); if ($('.chs.una')) $('.chs.una').scrollLeft = x; }, dia: function (f) { S.dia = f; if (f.slice(0, 7) !== S.mes) S.mes = f.slice(0, 7); pinta(1); },
  mes: function (n) { S.mes = masMeses(S.mes + '-01', +n).slice(0, 7); S.dia = S.mes === hoy().slice(0, 7) ? hoy() : S.mes + '-01'; pinta(1); }, sem: function (n) { S.dia = masDias(S.dia, 7 * n); S.mes = S.dia.slice(0, 7); pinta(1); }, anio: function (n) { S.mes = masMeses(S.mes + '-01', 12 * n).slice(0, 7); S.dia = S.mes + '-01'; pinta(1); },
  irhoy: function () { S.dia = hoy(); S.mes = S.dia.slice(0, 7); pinta(1); }, verdia: function (f) { S.dia = f; S.mes = f.slice(0, 7); S.modo = 'mes'; pinta(); if (innerWidth < 900) $('.pega').scrollIntoView({ block: 'start' }); }, vermes: function (m) { S.mes = m; S.dia = m === hoy().slice(0, 7) ? hoy() : m + '-01'; S.modo = 'mes'; pinta(); },
  // turnos
  turno1: function (q, f) { abre('turno1', { q: q, f: f }); }, pt1: function (t) { var d = H.d; cierraH(); ponTurnos([{ f: d.f, q: d.q, t: t || '' }]); },
  turnos: function (q, mes) { var m = mes || (S.tab === 'cal' ? S.mes : hoy().slice(0, 7)); abre('turnos', { q: q === 'a' || q === 'b' ? q : S.D.yo, t: S.D.tipos[0].id, mes: m, c: {}, pat: [], pde: m === hoy().slice(0, 7) ? hoy() : m + '-01', pa: masMeses(m + '-01', 3) }); },
  tq: function (q) { if (Object.keys(H.d.c).length) return aviso('Guarda primero los turnos de ' + nom(H.d.q)); H.d.q = q; pintaHoja(1); }, tt: function (t) { H.d.t = t || ''; pintaHoja(1); }, tm: function (n) { H.d.mes = masMeses(H.d.mes + '-01', +n).slice(0, 7); pintaHoja(1); },
  pat: function (t) { if (H.d.pat.length < 60) H.d.pat.push(t); pintaHoja(1); }, patx: function () { H.d.pat.pop(); pintaHoja(1); },
  patp: function () { var d = H.d; if (!fechaOk(d.pde) || !fechaOk(d.pa) || d.pa < d.pde) return aviso('Revisa las fechas del ciclo'); if (difDias(d.pde, d.pa) > 730) return aviso('Como mucho, dos años'); for (var f = d.pde, i = 0; f <= d.pa; f = masDias(f, 1), i++) d.c[f] = d.pat[i % d.pat.length]; d.mes = d.pde.slice(0, 7); pintaHoja(1); aviso('Revisa el mes y pulsa Guardar'); },
  tg: function () { var d = H.d, cs = Object.keys(d.c).map(function (f) { return { f: f, q: d.q, t: d.c[f] }; }); if (!cs.length) return; cierraH(); ponTurnos(cs); },
  // huecos
  huecos: function () { abre('huecos', { r: 'cafe', n: 31, fs: '' }); }, hr: function (r) { H.d.r = r; pintaHoja(1); }, hn: function (n) { H.d.n = +n; pintaHoja(1); }, hueco: function (f, h) { var r = H.d.r, x = { cafe: ['', 'plan'], comer: ['Comer juntos', 'plan', '14:00'], tarde: ['', 'plan'], cenar: ['Cenar juntos', 'plan', '21:00'], dia: ['', 'plan', ''] }[r], hh = r === 'dia' ? '' : x[2] && x[2] > h ? x[2] : h; abre('evento', nuevoEv({ t: x[0], c: x[1], f: f, h: hh, est: 'p' + otro(), av: avisoDe('plan', hh) })); },
  // tareas y listas
  quien: function (q) { S.quien = q || ''; pinta(1); }, hechas: function () { S.hechas = !S.hechas; pinta(1); }, sub: function (s) { S.sub = s; pinta(1); }, lista: function (l) { S.lista = l; pinta(1); }, irlista: function (l) { cierraH(); S.tab = 'listas'; S.sub = 'compra'; S.lista = l; pinta(); }, nuevalista: function () { abre('nuevalista', {}); }, crealista: function () { var l = may_((H.d.l || '').trim()); if (!l) return aviso('Ponle un nombre'); S.lista = l; cierraH(); pinta(1); },
  coge: function (id) { var x = busca('compra', id); if (x) cambia('compra', x, { ok: x.ok ? '' : hoy() }); }, quita: function (id) { var x = busca('compra', id); if (x) borra('compra', x); }, vacia: function () { var L = S.D.compra.filter(function (x) { return x.l === S.lista && x.ok; }).slice(0, 60); guarda(L.map(function (x) { return { t: 'compra', x: Object.assign({}, x, { bor: '1' }) }; }), 'Quitados'); },
  // ajustes
  tema: function (t) { guardaL('nido_tema', t || null); ponTema(); pintaHoja(1); }, guia: function () { abre('guia'); }, prueba: function () { aviso('Enviando…'); pideOk('pushProbar').then(function () { aviso('Enviado. Debe llegar en unos segundos.'); }).catch(fallo); },
  tipos: function () { var u = {}; S.D.turnos.forEach(function (t) { u[t.t] = 1; }); abre('tipos', { l: S.D.tipos.map(function (t) { return Object.assign({}, t, { fijo: !!u[t.id] }); }) }); }, tl: function (i) { var t = H.d.l[i]; t.libre = !t.libre; if (!t.libre && !t.de) { t.de = '08:00'; t.a = '15:00'; } pintaHoja(1); }, tb: function (i) { H.d.l.splice(i, 1); pintaHoja(1); }, tmas: function () { if (H.d.l.length > 13) return aviso('Como mucho, 14 tipos'); H.d.l.push({ id: '', n: '', de: '08:00', a: '15:00', c: '#8E8E93' }); pintaHoja(1); },
  tsave: function (b) { espera(b, pideOk('ajustes', { tipos: H.d.l }).then(function (r) { S.D.tipos = r.tipos; S.D.rev = r.rev; cierraH(); pinta(1); aviso('Turnos guardados'); })); },
  seguridad: function () { abre('seguridad', {}); pideOk('seguridad').then(function (r) { if (H && H.n === 'seguridad') { H.d.r = r; pintaHoja(1); } }).catch(fallo); }, qllave: function (id, b) { espera(b, pideOk('llaveQuitar', id).then(function () { A.seguridad(); })); }, cambioc: function () { abre('cambioc', {}); },
  cambiac: function (b) { var d = H.d; espera(b, pideOk('cambiarClave', d.v, d.n, d.c).then(function (r) { S.token = r.token; try { sessionStorage.setItem('nido_t', r.token); } catch (e) { } cierraH(); aviso('Contraseña cambiada'); })); },
  cierratodo: function (b) { if (!b.dataset.si) { b.dataset.si = 1; b.textContent = 'Pulsa otra vez para confirmar'; return; } espera(b, pideOk('cerrarTodo').then(cierra)); },
  salir: function () { if (S.cola.length) return aviso('Espera: hay cambios por guardar'); pide('salir').catch(function () { }); cierra(); }, exporta: function () { var b = new Blob([JSON.stringify(S.D, null, 1)], { type: 'application/json' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'Nido copia ' + hoy() + '.json'; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000); },
  nofido: function () { guardaL('nido_nofido', '1'); cierraH(); }, ponfido: function (b) { espera(b, fidoAlta()); }, fidoclave: function (b) { espera(b, fidoAlta(H.d.v)); }
};
function ponTurnos(cs) { var m = mapaTurnos(S.D.turnos), antes = cs.map(function (c) { return { f: c.f, q: c.q, t: m[c.q + c.f] || '' }; }); mete({ tur: cs }); aviso(cs.length === 1 ? 'Turno guardado' : cs.length + ' turnos guardados', function () { mete({ tur: antes }); }); }
var tPref, cPref = {}; function prefs(k, v) { S.D.prefs[k] = v === true ? '1' : v || ''; cPref[k] = v; if (typeof v === 'boolean') pintaHoja(1); clearTimeout(tPref); tPref = setTimeout(function () { var c = cPref; cPref = {}; pideOk('prefs', c).then(function (r) { if (S.D) S.D.prefs = r.prefs; aviso('Guardado'); }).catch(fallo); }, 900); }
function espera(b, p) { if (b && b.disabled) return; var t = b && b.innerHTML; if (b) { b.disabled = true; b.innerHTML = '<span class="gira"></span>'; } return p.catch(fallo).then(function () { if (b && b.isConnected) { b.disabled = false; b.innerHTML = t; } }); }

var CONB = { tsave: 0, cambiac: 0, cierratodo: 0, ponfido: 0, fidoclave: 0, fido: 0, qllave: 1 };      // acciones que necesitan el botón, y en qué posición
document.addEventListener('click', function (e) {
  if (e.target.classList.contains('hoja')) return cierraH(); var b = e.target.closest('[data-a]'); if (!b || b.disabled) return; var p = b.dataset.a.split('|'), f = A[p[0]] || X[p[0]]; if (!f) return; e.preventDefault(); var n = p.slice(1); if (p[0] in CONB) n[CONB[p[0]]] = b; f.apply(null, n);
});
document.addEventListener('submit', function (e) {
  e.preventDefault(); var f = e.target.dataset.f; if (f === 'anade') { var i = $('#c_t'), L = i.value.split(/\s*,\s*|\s+y\s+/i).map(may_).filter(Boolean).slice(0, 40); if (!L.length) return; i.value = ''; i.blur(); guarda(L.map(function (t) { return { t: 'compra', x: { id: nid(), t: t.slice(0, 120), l: S.lista } }; })); $('#c_t').focus(); } else if (X[f]) X[f](e.submitter || $('button.p', e.target));
});
document.addEventListener('input', function (e) {
  var t = e.target; if (!H) return;
  if (t.id === 'frz') { H.d.tx = t.value; H.d.q = ''; lee(H.d); $('#previa').innerHTML = previa(H.d); var R = H.d.r, one = R.length === 1 && R[0].tabla !== 'turnos' && R[0].tabla !== 'compra'; $('[data-a=detalle]').disabled = !one; $('[data-a=apuntaya]').disabled = !R.length; return; }
  if (t.id === 'bq') { H.d.q = t.value; $('#bres').innerHTML = resultados(t.value); return; }
  if (t.dataset.t) { var p = t.dataset.t.split('|'); H.d.l[p[0]][p[1]] = t.value; return; }
  if (t.dataset.k && !/^p_/.test(t.dataset.k)) { var k = t.dataset.k, an = H.d.f; H.d[k] = t.value; if (H.n === 'evento' && k === 'f' && an && H.d.ff && fechaOk(t.value) && fechaOk(an)) { H.d.ff = masDias(t.value, Math.max(0, difDias(an, H.d.ff))); var z = $('[data-k=ff]'); if (z) z.value = H.d.ff; } if ($('#puede')) $('#puede').innerHTML = puede(H.d); }
});
document.addEventListener('change', function (e) { var t = e.target, k = t.dataset && t.dataset.k; if (!H || !k) return; if (/^p_/.test(k)) return prefs(k.slice(2), t.value.trim()); if (t.tagName === 'SELECT' || (H.n === 'tarea' && k === 'f')) pintaHoja(1); });
document.addEventListener('focusout', function () { setTimeout(function () { if (S.luego && !H && !(document.activeElement && document.activeElement.id && app.contains(document.activeElement))) { S.luego = 0; pinta(1); } }, 200); });
document.addEventListener('keydown', function (e) {
  if (H && e.key === 'Escape') return cierraH(); if (H && (e.metaKey || e.ctrlKey) && e.key === 'Enter') { var b = $('.fin .p', capa); if (b) b.click(); return; }
  if (H && e.key === 'Tab') { var L = Array.from(capa.querySelectorAll('button:not([disabled]),input,textarea,select')), a = document.activeElement; if (!L.length) return; if (e.shiftKey && a === L[0]) { e.preventDefault(); L[L.length - 1].focus(); } else if (!e.shiftKey && a === L[L.length - 1] || !capa.contains(a)) { e.preventDefault(); L[0].focus(); } return; }
  if (H || !S.D || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.metaKey || e.ctrlKey || e.altKey) return;
  var k = e.key.toLowerCase(); if (k === 'n') { e.preventDefault(); A.apuntar(); } else if (k === '/') { e.preventDefault(); A.buscar(); } else if (k === 't') A.irhoy(); else if (/^[1-4]$/.test(k)) A.tab(TABS[k - 1][0]); else if (S.tab === 'cal' && /^arrow(left|right)$/.test(k)) A[S.modo](k === 'arrowleft' ? -1 : 1);
});
// pintar turnos arrastrando
var pin = null; function pinta1(el) { var b = el && el.closest && el.closest('[data-dia]'); if (!b || !H || H.n !== 'turnos') return; var f = b.dataset.dia; if (pin.v[f]) return; pin.v[f] = 1; var m = mapaTurnos(S.D.turnos)[H.d.q + f] || ''; if (H.d.t === m) delete H.d.c[f]; else H.d.c[f] = H.d.t; b.classList.toggle('cam', f in H.d.c); $('.tt', b).innerHTML = tn(tipoTurno(S.D.tipos, H.d.t)); }
document.addEventListener('pointerdown', function (e) { if (e.target.closest('#pin [data-dia]')) { pin = { v: {} }; pinta1(e.target); } });
document.addEventListener('pointermove', function (e) { if (pin) pinta1(document.elementFromPoint(e.clientX, e.clientY)); }); ['pointerup', 'pointercancel'].forEach(function (n) { document.addEventListener(n, function () { if (pin) { pin = null; if (H) pintaHoja(1); } }); });
document.addEventListener('click', function (e) { var b = e.target.closest('#pin [data-dia]'); if (b && e.detail === 0) { pin = { v: {} }; pinta1(b); pin = null; pintaHoja(1); } });   // con el teclado
// deslizar para cambiar de mes o de semana
var des = null; document.addEventListener('touchstart', function (e) { var z = e.touches.length === 1 && !H && S.tab === 'cal' && e.target.closest('.mes,.dia7'); des = z ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
document.addEventListener('touchend', function (e) { if (!des) return; var x = e.changedTouches[0].clientX - des[0], y = e.changedTouches[0].clientY - des[1]; des = null; if (Math.abs(x) > 60 && Math.abs(y) < 40) A[S.modo](x < 0 ? 1 : -1); }, { passive: true });
if (window.visualViewport) { var aj = function () { var v = visualViewport, r = document.documentElement; r.style.setProperty('--vh', v.height + 'px'); r.style.setProperty('--vt', v.offsetTop + 'px'); r.classList.toggle('teclado', innerHeight - v.height > 120); }; visualViewport.addEventListener('resize', aj); visualViewport.addEventListener('scroll', aj); aj(); }

/* ── Acceso ── */
var X = { u: '', p: '', paso: '', alta: null }, dispo = function () { var u = navigator.userAgent, n = /iPhone/.test(u) ? 'iPhone' : /iPad/.test(u) ? 'iPad' : /Mac/.test(u) ? 'Mac' : /Android/.test(u) ? 'Android' : 'Ordenador'; return n + (matchMedia('(display-mode:standalone)').matches ? ', app instalada' : ', navegador'); };
function acceso(err) {
  app.className = ''; var al = X.alta, c, fido = leeL('nido_fido') && fidoVale();
  var clave = function (ac, ph) { return '<label class="c"><span>' + ph + '</span><div class="ojo"><input id="x_p" type="password" autocomplete="' + ac + '" maxlength="128"><button type="button" data-a="ojo" aria-label="Ver la contraseña">' + ic('ojo') + '</button></div></label>'; }, cod = '<label class="c"><span>Código de 6 dígitos</span><input id="x_c" class="cod" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]*"></label>';
  if (al && !al.nombre && !al.mal) c = '<div class="v"><div class="vacio"><span class="gira" style="display:inline-block"></span></div></div>';
  else if (al && al.mal) c = '<div class="v"><p>' + esc(al.mal) + '</p><button class="bt" data-a="noalta">Ir a la entrada</button></div>';
  else if (al && !al.uri) c = '<form class="v" data-f="alta1"><b>Hola, ' + esc(al.nombre) + '. Crea tu contraseña</b><p class="sec" style="font-size:15px;margin-top:4px">10 caracteres o más, con letras y números. Solo la sabes tú.</p><input type="text" autocomplete="username" value="' + esc(al.nombre) + '" hidden>' + clave('new-password', 'Contraseña') + '<div class="err" role="alert"></div><button class="bt p">Seguir</button></form>';
  else if (al) c = '<form class="v" data-f="alta2"><b>Tu código de 6 dígitos</b><p class="sec" style="font-size:15px;margin-top:4px">Es la segunda llave de tu cuenta. El iPhone la guarda en Contraseñas y te da un código nuevo cada 30 segundos.</p><a class="bt" href="' + esc(al.uri) + '" style="text-decoration:none;color:inherit">Guardar en Contraseñas</a><details style="margin-top:12px"><summary class="sec" style="font-size:15px;padding:6px 0">Ponerla a mano en otra app</summary><div class="secr">' + esc(al.secreto) + '</div></details>' + cod + '<div class="err" role="alert"></div><button class="bt p">Crear mi cuenta</button></form>';
  else if (X.paso === 'codigo') c = '<form class="v" data-f="entra2"><b>Escribe tu código</b><p class="sec" style="font-size:15px;margin-top:4px">Está en la app Contraseñas del iPhone, en Nido.</p>' + cod + '<div class="err" role="alert"></div><button class="bt p">Entrar</button><button class="bt" type="button" data-a="atras">Atrás</button></form>';
  else c = (fido ? '<button class="bt p" style="margin:0 0 14px;min-height:58px" data-a="fido">' + ic('cara') + 'Entrar con Face ID</button>' : '') + (fido && !X.conclave ? '<button class="bt" data-a="conclave">Usar la contraseña</button><div class="err" role="alert" style="text-align:center"></div>' : '<form class="v" data-f="entra1"><label class="c" style="margin-top:0"><span>Tu nombre</span><input id="x_u" autocomplete="username" autocapitalize="words" maxlength="40" value="' + esc(leeL('nido_u')) + '"></label>' + clave('current-password', 'Contraseña') + '<div class="err" role="alert"></div><button class="bt' + (fido ? '' : ' p') + '">Entrar</button>' + (!fido && fidoVale() ? '<button type="button" class="bt" data-a="fido">' + ic('cara') + 'Face ID</button>' : '') + '</form>');
  app.innerHTML = '<div class="acc"><div>' + LOGO + '<h1>Nido</h1><p class="sub">Vuestra vida, organizada</p>' + c + '</div></div>'; if (err) errAcc(err); if (fidoVale()) prepReto(); var i = $('#x_c'); if (i && !al) i.focus();
}
function errAcc(m) { var e = $('.err', app); if (!e) return aviso(m); e.textContent = m; var v = $('.acc .v', app); if (v) { v.classList.remove('tiembla'); void v.offsetWidth; v.classList.add('tiembla'); } }
function acc(b, p) { var t = b.innerHTML; b.disabled = true; b.innerHTML = '<span class="gira"></span>'; return p.catch(function (e) { if (e.name === 'NotAllowedError' || e.name === 'AbortError') { prepReto(); return; } errAcc(e.msg || (e.red ? MAL_RED : 'No se ha podido entrar')); if (!e.msg && !e.red) console.error(e); prepReto(); }).then(function () { if (b.isConnected) { b.disabled = false; b.innerHTML = t; } }); }
Object.assign(X, {
  ojo: function () { var i = $('#x_p'); i.type = i.type === 'password' ? 'text' : 'password'; }, conclave: function () { X.conclave = 1; acceso(); }, atras: function () { X.paso = ''; X.p = ''; acceso(); }, noalta: function () { X.alta = null; history.replaceState(null, '', './'); acceso(); },
  entra1: function (b) { X.u = $('#x_u').value.trim(); X.p = $('#x_p').value; if (!X.u || !X.p) return errAcc('Escribe tu nombre y tu contraseña'); acc(b, pide('entrar', X.u, X.p, '', dispo()).then(function (r) { if (r.pedirCodigo) { X.paso = 'codigo'; acceso(); } else { $('#x_p').value = ''; throw { msg: r.error }; } })); },
  entra2: function (b) { var c = $('#x_c').value.replace(/\D/g, ''); if (c.length !== 6) return errAcc('Son 6 cifras'); acc(b, pide('entrar', X.u, X.p, c, dispo()).then(function (r) { if (!r.ok) { $('#x_c').value = ''; throw { msg: r.error }; } X.p = ''; X.paso = ''; entra(r); })); },
  alta1: function (b) { acc(b, pideOk('altaClave', X.alta.c, $('#x_p').value).then(function (r) { X.alta.uri = r.uri; X.alta.secreto = r.secreto; acceso(); })); },
  alta2: function (b) { var c = $('#x_c').value.replace(/\D/g, ''); if (c.length !== 6) return errAcc('Son 6 cifras'); acc(b, pideOk('altaFin', X.alta.c, c, dispo()).then(function (r) { X.alta = null; history.replaceState(null, '', './'); entra(r); })); },
  fido: function (b) { acc(b, fidoEntra()); }
});
document.addEventListener('input', function (e) { if (e.target.id === 'x_c' && e.target.value.replace(/\D/g, '').length === 6) { var b = $('form button.p', app); if (b && !b.disabled) b.click(); } });

/* ── Face ID ── llave de acceso guardada en el dispositivo; el servidor comprueba la firma */
var b64 = function (b) { return btoa(String.fromCharCode.apply(null, new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }, db64 = function (s) { return Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), function (c) { return c.charCodeAt(0); }); };
function fidoVale() { return !!(window.PublicKeyCredential && navigator.credentials && isSecureContext); }
var reto = null; function prepReto() { reto = { t: Date.now(), p: pide('reto') }; reto.p.catch(function () { }); }      // pedido antes de tocar el botón: el iPhone exige que Face ID salte al momento
function dameReto() { if (!reto || Date.now() - reto.t > 24e4) prepReto(); var r = reto; reto = null; return r.p; }
function fidoEntra() { return dameReto().then(function (r) { return navigator.credentials.get({ publicKey: { challenge: db64(r.reto), rpId: r.rp, userVerification: 'required', timeout: 60000 } }); }).then(function (c) { return pideOk('entrarLlave', { id: c.id, cd: b64(c.response.clientDataJSON), ad: b64(c.response.authenticatorData), firma: b64(c.response.signature) }, dispo()); }).then(function (r) { guardaL('nido_fido', '1'); entra(r); }); }
function fidoAlta(clave) {
  var yo = S.D.yo, n = nom(yo); return pideOk('reto').then(function (r) { return navigator.credentials.create({ publicKey: { challenge: db64(r.reto), rp: { id: r.rp, name: 'Nido' }, user: { id: new TextEncoder().encode('nido-' + yo), name: n, displayName: n }, pubKeyCredParams: [{ type: 'public-key', alg: -7 }], authenticatorSelection: { residentKey: 'required', requireResidentKey: true, userVerification: 'required' }, attestation: 'none', timeout: 60000 } }); })
    .then(function (c) { return pide('llaveAlta', { id: c.id, pk: b64(c.response.getPublicKey()), cd: b64(c.response.clientDataJSON), nombre: dispo().split(',')[0] }, clave || ''); }).then(function (r) { if (r.pedirClave) return abre('pideclave', {}); if (!r.ok) throw { msg: r.error }; guardaL('nido_fido', '1'); guardaL('nido_nofido', null); cierraH(); aviso('Face ID activado'); }).catch(function (e) { if (e.name === 'NotAllowedError' || e.name === 'AbortError') return aviso('No se ha activado'); throw e; });
}

/* ── Avisos ── */
var SW = null; function pushVale() { return !!(SW && 'PushManager' in window && 'Notification' in window); }
function estadoPush() { if (!pushVale()) return; SW.pushManager.getSubscription().then(function (s) { var v = !!s && Notification.permission === 'granted'; if (v !== S.push) { S.push = v; if (H && H.n === 'ajustes') pintaHoja(1); } }); }
function pushPon() {
  Notification.requestPermission().then(function (p) { if (p !== 'granted') throw { msg: 'El teléfono tiene bloqueados los avisos de Nido. Actívalos en Ajustes › Notificaciones › Nido.' }; aviso('Activando…'); return pideOk('pushClave'); }).then(function (r) { return SW.pushManager.getSubscription().then(function (s) { return s ? s.unsubscribe() : 0; }).then(function () { return SW.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: db64(r.clave) }); }); })
    .then(function (s) { return pideOk('pushAlta', s.toJSON()); }).then(function () { S.push = true; if (H && H.n === 'ajustes') pintaHoja(1); aviso('Avisos activados'); }).catch(function (e) { fallo(e && (e.msg || e.red || e.cad) ? e : { msg: 'No se han podido activar los avisos' }); });
}
function pushQuita() { SW.pushManager.getSubscription().then(function (s) { if (!s) return; pide('pushQuitar', s.endpoint).catch(function () { }); return s.unsubscribe(); }).then(function () { S.push = false; pintaHoja(1); }); }
if ('serviceWorker' in navigator) {
  var habia = !!navigator.serviceWorker.controller; navigator.serviceWorker.register('sw.js').then(function (r) { return navigator.serviceWorker.ready; }).then(function (r) { SW = r; }).catch(function () { });
  navigator.serviceWorker.addEventListener('controllerchange', function () { if (habia && !H && !S.cola.length && !(document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName))) location.reload(); habia = true; });
  navigator.serviceWorker.addEventListener('message', function (e) { if (e.data && e.data.ir) { if (S.D) { refresca(); ir(e.data.ir); } else S.ir = e.data.ir; } });
}

/* ── Arranque ── */
(function () {
  var q = new URLSearchParams(location.search), m = location.hash.match(/^#alta=([\w-]{30,80})$/); if (q.get('ir')) { S.ir = q.get('ir'); history.replaceState(null, '', './'); }
  if (m) { X.alta = { c: m[1] }; S.token = ''; acceso(); pide('altaVer', m[1]).then(function (r) { if (r.ok) X.alta.nombre = r.nombre; else X.alta.mal = r.error; acceso(); }).catch(function () { X.alta.mal = MAL_RED; acceso(); }); return; }
  if (!S.token) return acceso();
  app.innerHTML = '<div class="acc"><div>' + LOGO + '<div class="vacio"><span class="gira" style="display:inline-block"></span></div></div></div>';
  pide('datos').then(function (r) { if (!r.ok) throw { msg: r.error }; entra({ token: S.token, d: r.d }); }).catch(function (e) { if (!e.cad) acceso(e.msg || MAL_RED); });
})();
