/* Nido · reglas comunes. El MISMO archivo lo usan la app (logica.js) y el servidor (Logica.gs).
   Fechas siempre «AAAA-MM-DD» y horas «HH:MM», en texto: así ningún huso horario las mueve de día. */
var MESES_ = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
var DIAS_ = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
var CATS = {
  plan: { n: 'Planes', i: '🍻', c: '#FF9F0A' }, familia: { n: 'Familia', i: '🏡', c: '#FF375F' },
  salud: { n: 'Salud', i: '🩺', c: '#30B0C7' }, trabajo: { n: 'Trabajo y estudio', i: '📚', c: '#5E5CE6' },
  deporte: { n: 'Deporte', i: '🏃', c: '#34C759' }, casa: { n: 'Casa', i: '🔧', c: '#A2845E' },
  gestion: { n: 'Gestiones', i: '📄', c: '#0A84FF' }, viaje: { n: 'Viajes', i: '✈️', c: '#64D2FF' },
  cumple: { n: 'Cumpleaños', i: '🎂', c: '#BF5AF2' }, vence: { n: 'Vencimientos', i: '⏳', c: '#FF453A' },
  otro: { n: 'Otros', i: '📌', c: '#8E8E93' }
};
// Turnos de partida. Se cambian en Ajustes › Turnos. libre: no se trabaja ese día. fuera: libre, pero no está en casa (no coincidís).
var TURNOS_INI = [
  { id: 'M', n: 'Mañana', de: '07:00', a: '15:00', c: '#FFB340' }, { id: 'T', n: 'Tarde', de: '15:00', a: '23:00', c: '#FF7A45' },
  { id: 'N', n: 'Noche', de: '22:00', a: '08:00', c: '#5E5CE6' }, { id: 'D', n: 'Día 12 h', de: '08:00', a: '20:00', c: '#E0A100' },
  { id: 'L', n: 'Libre', libre: true, c: '#34C759' }, { id: 'V', n: 'Vacaciones', libre: true, c: '#00C7BE' },
  { id: 'P', n: 'Permiso', libre: true, c: '#64D2FF' }, { id: 'F', n: 'No estaré en casa', libre: true, fuera: true, c: '#FF3B30' }
];

function p2(n) { return (n < 10 ? '0' : '') + n; }
function aDate(f) { var p = f.split('-'); return new Date(Date.UTC(+p[0], p[1] - 1, +p[2], 12)); }
function deDate(d) { return d.getUTCFullYear() + '-' + p2(d.getUTCMonth() + 1) + '-' + p2(d.getUTCDate()); }
function masDias(f, n) { var d = aDate(f); d.setUTCDate(d.getUTCDate() + n); return deDate(d); }
function difDias(a, b) { return Math.round((aDate(b) - aDate(a)) / 864e5); }
function diaSem(f) { return aDate(f).getUTCDay(); }
function lunesDe(f) { return masDias(f, -((diaSem(f) + 6) % 7)); }
function finMes(a, m) { return new Date(Date.UTC(a, m, 0, 12)).getUTCDate(); }      // m: 1-12
function masMeses(f, n) {                                                              // el 31 pasa al último día del mes corto
  var p = f.split('-').map(Number), t = p[0] * 12 + p[1] - 1 + n, a = Math.floor(t / 12), m = t % 12 + 1;
  return a + '-' + p2(m) + '-' + p2(Math.min(p[2], finMes(a, m)));
}
function fechaOk(f) { return /^\d{4}-\d{2}-\d{2}$/.test(f) && +f.slice(0, 4) > 1899 && +f.slice(0, 4) < 2201 && deDate(aDate(f)) === f; }
function horaOk(h) { return /^([01]\d|2[0-3]):[0-5]\d$/.test(h); }
function mins(h) { return +h.slice(0, 2) * 60 + +h.slice(3); }
function hhmm(m) { m = ((m % 1440) + 1440) % 1440; return p2(Math.floor(m / 60)) + ':' + p2(m % 60); }

/* ── Repeticiones ── rep: '' | d | s | m | a · cada: cada cuántos · hasta: último día incluido · quitar: días sueltos anulados */
function vez(e, k) {
  var n = k * (+e.cada || 1);
  return e.rep === 'd' ? masDias(e.f, n) : e.rep === 's' ? masDias(e.f, 7 * n) : e.rep === 'm' ? masMeses(e.f, n) : masMeses(e.f, 12 * n);
}
/** Todas las veces que un evento toca el tramo [de, a]. Devuelve {e, f, ff}: evento, día en que empieza y día en que acaba. */
function veces(e, de, a) {
  var dura = e.ff && e.ff > e.f ? difDias(e.f, e.ff) : 0, out = [];
  if (!e.rep) { if (e.f <= a && masDias(e.f, dura) >= de) out.push({ e: e, f: e.f, ff: masDias(e.f, dura) }); return out; }
  var paso = { d: 1, s: 7, m: 28, a: 365 }[e.rep] * (+e.cada || 1), quitar = String(e.quitar || '').split(',');
  // salta cerca del tramo (con margen) en vez de recorrer años enteros
  var k = Math.max(0, Math.floor((difDias(e.f, de) - dura) / (paso * (e.rep === 'm' ? 31 / 28 : e.rep === 'a' ? 366 / 365 : 1))) - 1);
  for (var i = 0; i < 800; i++, k++) {
    var f = vez(e, k);
    if (f > a || (e.hasta && f > e.hasta)) break;
    if (masDias(f, dura) >= de && quitar.indexOf(f) < 0) out.push({ e: e, f: f, ff: masDias(f, dura) });
  }
  return out;
}
function eventosEntre(evs, de, a) {
  var o = []; evs.forEach(function (e) { veces(e, de, a).forEach(function (v) { o.push(v); }); });
  return o.sort(function (x, y) { return (x.f + (x.e.h || '')).localeCompare(y.f + (y.e.h || '')) || String(x.e.t).localeCompare(y.e.t); });
}
/** Al completar una tarea que se repite: la siguiente fecha después de hoy. '' si ya no hay más. */
function siguiente(t, hoy) {
  var tope = t.f > hoy ? t.f : hoy;
  for (var k = 1; k < 4000; k++) { var f = vez(t, k); if (f > tope) return t.hasta && f > t.hasta ? '' : f; }
  return '';
}

/* ── Turnos y huecos libres ── turnos: {f, q, t}; q = 'a' o 'b' */
function mapaTurnos(ts) { var m = {}; ts.forEach(function (x) { m[x.q + x.f] = x.t; }); return m; }
function tipoTurno(tipos, id) { for (var i = 0; i < tipos.length; i++) if (tipos[i].id === id) return tipos[i]; return null; }
var DESCANSO_NOCHE = 14 * 60;    // saliente de noche: se cuenta descansando hasta las 14:00
/** Ratos ocupados de una persona ese día, en minutos [de, a, motivo]. sabe = false si no hay turno apuntado. */
function ocupado(q, f, D, mapa, evs) {
  var o = [], hoy = tipoTurno(D.tipos, mapa[q + f]), ayer = tipoTurno(D.tipos, mapa[q + masDias(f, -1)]);
  if (hoy && hoy.fuera) o.push([0, 1440, 'no estará en casa']);
  if (hoy && !hoy.libre && hoy.de) { var x = mins(hoy.de), y = mins(hoy.a); o.push([x, y <= x ? 1440 : y, 'Turno de ' + hoy.n.toLowerCase()]); }
  if (ayer && !ayer.libre && ayer.de && mins(ayer.a) <= mins(ayer.de) && mins(ayer.a) > 0) o.push([0, Math.max(mins(ayer.a), DESCANSO_NOCHE), 'Sale de noche']);
  evs.forEach(function (v) {
    var e = v.e; if (e.q !== 'ab' && e.q !== q || e.est === 'no') return;
    if (e.c === 'cumple' || e.c === 'vence') return;                                   // recordatorios, no ocupan
    if (v.f > f || v.ff < f) return;
    if (!e.h) { o.push([0, 1440, e.t]); return; }
    var de = v.f === f ? mins(e.h) : 0, fin = e.hf ? mins(e.hf) : Math.min(mins(e.h) + 120, 1440);
    if (e.hf && v.f === v.ff && fin <= mins(e.h)) fin = 1440;                           // acaba pasada la medianoche
    o.push([de, v.ff === f ? fin : 1440, e.t]);
  });
  return { r: o, sabe: !!hoy, fuera: !!(hoy && hoy.fuera) };
}
/** Tramos en los que los dos están libres dentro de [de, a] minutos, de al menos `min`. */
function juntos(f, D, mapa, evs, de, a, min) {
  var A = ocupado('a', f, D, mapa, evs), B = ocupado('b', f, D, mapa, evs), r = A.r.concat(B.r).sort(function (x, y) { return x[0] - y[0]; }), o = [], p = de;
  r.concat([[a, a]]).forEach(function (x) { if (Math.min(x[0], a) - p >= min) o.push([p, Math.min(x[0], a)]); p = Math.max(p, x[1]); });
  return { libres: o, sabe: A.sabe && B.sabe || A.fuera || B.fuera, fuera: (A.fuera ? 'a' : '') + (B.fuera ? 'b' : ''), faltan: (A.sabe ? '' : 'a') + (B.sabe ? '' : 'b') };
}

/* ── Tareas de casa ── cada una guarda cuándo toca (f), a quién (q) y cada cuánto (rep, cada).
   fijo: siempre el mismo día de la semana o del mes. Si no, se cuenta desde el día en que se hace. */
var CASA_INI = [   // [icono, tarea, zona, rep, cada, minutos, marcada de salida]
  ['🛏️', 'Hacer la cama', 'Dormitorio', 'd', 1, 5, 1], ['🍽️', 'Fregar y recoger la cocina', 'Cocina', 'd', 1, 15, 1], ['🧽', 'Fregar el suelo', 'Toda la casa', 's', 1, 30, 1], ['🛁', 'Limpiar los baños', 'Baños', 's', 1, 40, 1],
  ['🧹', 'Limpiar las habitaciones', 'Dormitorio', 's', 1, 40, 1], ['🛒', 'Ir a la compra', 'Fuera', 's', 1, 60, 1], ['🗑️', 'Bajar la basura', 'Cocina', 'd', 2, 5, 0], ['🧺', 'Poner la lavadora', 'Ropa', 'd', 3, 10, 0], ['👕', 'Doblar y guardar la ropa', 'Ropa', 'd', 3, 15, 0],
  ['🌀', 'Pasar la aspiradora', 'Toda la casa', 'd', 3, 20, 0], ['✨', 'Quitar el polvo', 'Salón', 's', 1, 20, 0], ['👔', 'Planchar', 'Ropa', 's', 1, 40, 0], ['🛌', 'Cambiar las sábanas', 'Dormitorio', 's', 2, 15, 0], ['🧊', 'Limpiar la nevera', 'Cocina', 'm', 1, 30, 0], ['🪟', 'Limpiar los cristales', 'Toda la casa', 'm', 1, 45, 0], ['🔥', 'Limpiar el horno', 'Cocina', 'm', 2, 30, 0]
];
function otraP(q) { return q === 'a' ? 'b' : q === 'b' ? 'a' : 'ab'; }
/** Cuándo vuelve a tocar si se hace el día `hoy`. '' si no se repite. */
function tocaCasa(c, hoy) { return !c.rep ? '' : c.fijo ? siguiente(c, hoy) : vez({ f: hoy, rep: c.rep, cada: c.cada }, 1); }
/** Lo que toca en casa entre dos días: [{c, f, q, tarde}]. Lo atrasado sale hoy. Las veces futuras se calculan desde la próxima. */
function casaEntre(casa, de, a, hoy) {
  var o = []; casa.forEach(function (c) {
    if (!c.f) return; var base = c.f < hoy ? hoy : c.f, q = c.q || 'ab', f = base, k = 0;
    while (f && f <= a && k < 400) {
      if (f >= de) o.push({ c: c, f: f, q: q, tarde: k === 0 && c.f < hoy ? difDias(c.f, hoy) : 0 });
      if (!c.rep) break; f = c.fijo ? siguiente({ f: c.f, rep: c.rep, cada: c.cada }, f) : vez({ f: base, rep: c.rep, cada: c.cada }, ++k); if (c.fijo) k++; if (c.alt) q = otraP(q);
    }
  });
  return o.sort(function (x, y) { return x.f.localeCompare(y.f) || y.tarde - x.tarde || String(x.c.t).localeCompare(y.c.t); });
}
/** Minutos que cada uno tiene de verdad para la casa ese día, según su turno. Sin turno apuntado, un término medio. */
function ratoCasa(q, f, D, mapa) {
  var t = tipoTurno(D.tipos, mapa[q + f]), y = tipoTurno(D.tipos, mapa[q + masDias(f, -1)]); if (t && t.fuera) return 0; if (t && (t.id === 'V')) return 60;
  var r = !t ? 60 : t.libre ? 120 : 35; if (y && !y.libre && y.de && mins(y.a) <= mins(y.de) && mins(y.a) > 0) r = Math.min(r, 25); return r;
}
/** Reparto de los próximos 7 días: mueve cada tarea no diaria al día en que mejor viene y se la da a quien va más descargado.
    Devuelve [{id, f, q}] solo con lo que cambia. */
function reparte(casa, D, hoy) {
  var m = mapaTurnos(D.turnos), fin = masDias(hoy, 6), carga = { a: 0, b: 0 }, dia = {}, o = [], mete = function (q, f, min) { q.split('').forEach(function (k) { var x = min / q.length; carga[k] += x; dia[k + f] = (dia[k + f] || 0) + x; }); };
  var mueve = casa.filter(function (c) { return c.f && c.f <= fin && !(c.rep === 'd' && (+c.cada || 1) < 3); }), quietas = casa.filter(function (c) { return mueve.indexOf(c) < 0; });
  casaEntre(quietas, hoy, fin, hoy).forEach(function (v) { mete(v.q, v.f, +v.c.min || 15); });
  mueve.sort(function (x, y) { return (+y.min || 15) - (+x.min || 15) || String(x.id).localeCompare(y.id); }).forEach(function (c) {
    var min = +c.min || 15, mejor = null, base = c.f < hoy ? hoy : c.f, tope = c.f < hoy ? masDias(hoy, 2) : masDias(base, 2);
    for (var f = c.fijo || base === hoy ? base : masDias(base, -2); f <= tope && f <= fin; f = masDias(f, 1)) {
      if (f < hoy) continue; if (c.fijo && f !== base) break;
      ['a', 'b'].forEach(function (q) { var libre = ratoCasa(q, f, D, m) - (dia[q + f] || 0), p = Math.max(0, min - libre) * 3 + (carga[q] - Math.min(carga.a, carga.b)) + (dia[q + f] || 0) * 0.4 + Math.abs(difDias(base, f)) * 6; if (!mejor || p < mejor.p - 0.001) mejor = { p: p, f: f, q: q }; });
    }
    if (!mejor) return; mete(mejor.q, mejor.f, min); if (mejor.f !== c.f || mejor.q !== c.q) o.push({ id: c.id, f: mejor.f, q: mejor.q });
  });
  return { cambios: o, carga: { a: Math.round(carga.a), b: Math.round(carga.b) } };
}
/* Puntos: un minuto, un punto. Lo hecho entre los dos se reparte a medias. */
var NIVELES = [[0, 'Unas ramitas', '🪹'], [250, 'Nido de paja', '🌾'], [700, 'Cabaña', '🛖'], [1500, 'Casita', '🏠'], [3000, 'Hogar dulce hogar', '🏡'], [6000, 'Villa', '🏘️'], [12000, 'Palacio', '🏰']];
function nivel(p) { var i = 0; while (NIVELES[i + 1] && p >= NIVELES[i + 1][0]) i++; return { n: i + 1, t: NIVELES[i][1], i: NIVELES[i][2], de: NIVELES[i][0], a: NIVELES[i + 1] ? NIVELES[i + 1][0] : 0 }; }
/** Suma de lo hecho: {n: {a, b}, p: {a, b}} */
function sumaHecho(L) { var r = { n: { a: 0, b: 0 }, p: { a: 0, b: 0 } }; L.forEach(function (x) { x.q.split('').forEach(function (k) { r.n[k] += 1 / x.q.length; r.p[k] += (+x.min || 10) / x.q.length; }); }); return r; }
/** Días seguidos, hasta hoy, en los que habéis hecho algo. Hoy aún no cuenta en contra. */
function racha(L, hoy) { var d = {}, n = 0, f = hoy; L.forEach(function (x) { d[x.f] = 1; }); if (!d[f]) f = masDias(f, -1); while (d[f]) { n++; f = masDias(f, -1); } return n; }

/* ── Festivos: nacionales y de la Comunidad de Madrid. No incluye los locales ni los que cada año se trasladan al lunes ── */
function pascua(a) {
  var g = a % 19, c = Math.floor(a / 100), h = (c - Math.floor(c / 4) - Math.floor((8 * c + 13) / 25) + 19 * g + 15) % 30,
    i = h - Math.floor(h / 28) * (1 - Math.floor(29 / (h + 1)) * Math.floor((21 - g) / 11)), j = (a + Math.floor(a / 4) + i + 2 - c + Math.floor(c / 4)) % 7,
    l = i - j, m = 3 + Math.floor((l + 40) / 44);
  return a + '-' + p2(m) + '-' + p2(l + 28 - 31 * Math.floor(m / 4));
}
var FEST_ = { '01-01': 'Año Nuevo', '01-06': 'Reyes', '05-01': 'Día del Trabajo', '05-02': 'Comunidad de Madrid', '08-15': 'La Asunción', '10-12': 'Fiesta Nacional', '11-01': 'Todos los Santos', '12-06': 'La Constitución', '12-08': 'La Inmaculada', '12-25': 'Navidad' };
function festivo(f) {
  var x = FEST_[f.slice(5)]; if (x) return x;
  if (f.slice(5, 7) !== '03' && f.slice(5, 7) !== '04') return '';
  var d = difDias(f, pascua(+f.slice(0, 4))); return d === 3 ? 'Jueves Santo' : d === 2 ? 'Viernes Santo' : '';
}

/* ── Texto de fechas ── */
function fechaCorta(f, hoy) {
  var d = difDias(hoy, f); if (d === 0) return 'Hoy'; if (d === 1) return 'Mañana'; if (d === -1) return 'Ayer';
  var s = DIAS_[diaSem(f)].slice(0, 3) + ' ' + (+f.slice(8)) + ' ' + MESES_[f.slice(5, 7) - 1].slice(0, 3);
  return s.charAt(0).toUpperCase() + s.slice(1) + (f.slice(0, 4) !== hoy.slice(0, 4) ? ' ' + f.slice(0, 4) : '');
}
function fechaLarga(f) { var s = DIAS_[diaSem(f)] + ', ' + (+f.slice(8)) + ' de ' + MESES_[f.slice(5, 7) - 1]; return s.charAt(0).toUpperCase() + s.slice(1); }

/* ── Avisos que tocan ── minutos UTC no: todo en «hora de Madrid» como número de minutos desde 1970 para poder comparar */
function momento(f, h) { return difDias('1970-01-01', f) * 1440 + mins(h || '09:00'); }
/** [{m, q, id, f}] de los eventos y tareas entre dos momentos. m = cuándo avisar. */
function avisosEntre(D, de, a) {
  var o = [], F = function (m) { return masDias('1970-01-01', Math.floor(m / 1440)); };
  eventosEntre(D.eventos, F(de), masDias(F(a), 31)).forEach(function (v) {
    var e = v.e; if (e.est === 'no') return;
    String(e.av || '').split(',').forEach(function (x) {
      if (x === '') return; var m = momento(v.f, e.h) - x;
      if (m >= de && m < a) (e.pv ? [e.por] : e.q === 'ab' ? ['a', 'b'] : [e.q]).forEach(function (q) { o.push({ m: m, q: q, id: e.id, f: v.f }); });
    });
  });
  D.tareas.forEach(function (t) {
    if (t.ok || !t.f || !t.h) return; var m = momento(t.f, t.h);
    if (m >= de && m < a) (t.pv ? [t.por] : t.q === 'ab' ? ['a', 'b'] : [t.q]).forEach(function (q) { o.push({ m: m, q: q, id: t.id, f: t.f }); });
  });
  return o.sort(function (x, y) { return x.m - y.m; });
}

/* ── Entender una frase normal ───────────────────────────────
   entender('Cena con mis padres el viernes a las 21:30', {hoy, ahora, yo, nombres, tipos}) → [{tabla, …}] */
function llano(s) { return String(s).toLowerCase().replace(/ñ/g, '\u0001').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\u0001/g, 'ñ'); }
var NUM_ = { un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, quince: 15, veinte: 20, treinta: 30, media: 0.5 };
var nLetra_ = '(\\d+|' + Object.keys(NUM_).join('|') + ')';
function num1_(s) { return NUM_[s] !== undefined ? NUM_[s] : +s; }

function entender(frase, C) {
  var orig = String(frase || '').replace(/\s+/g, ' ').trim(), s = llano(orig), r = { f: '', ff: '', h: '', hf: '', rep: '', cada: 1, av: null, q: '' }, m;
  if (!orig) return [];
  // s y orig tienen la misma longitud (llano quita solo tildes): lo entendido se borra en las dos a la vez.
  if (s.length !== orig.length) orig = orig.normalize('NFC');
  function quitar(re, fn) {
    var x = s.match(re); if (!x) return null;
    if (fn && fn(x) === false) return null;
    s = s.slice(0, x.index) + ' ' + s.slice(x.index + x[0].length); orig = orig.slice(0, x.index) + ' ' + orig.slice(x.index + x[0].length);
    return x;
  }
  var B = '(?:^|[\\s,;.])', Z = '(?=$|[\\s,;.!?])', re = function (t) { return new RegExp(B + t + Z); };

  // notas y compra: el resto del texto es literal
  if (m = s.match(/^(?:nota|apunta|recuerda que|que no se me olvide que|guarda que)\s*:?\s+/)) {
    if (/^(nota|recuerda que|que no|guarda que)/.test(s)) { var tx = orig.slice(m[0].length); return [{ tabla: 'notas', t: may_(tx.split(/[.\n:]/)[0].slice(0, 80)), n: tx.length > 60 || /[.:\n]/.test(tx) ? tx : '' }]; }
    s = s.slice(m[0].length); orig = orig.slice(m[0].length);
  }
  if (m = s.match(/^(?:(?:hay que |tenemos que |tengo que )?compr(?:ar|a|amos)\s+(?!entradas|billetes|vuelos|regalo|el regalo|un regalo)|(?:falta|faltan|anade|añade|mete|pon)\s+(?!el turno|un turno|turno)|lista(?: de la compra)?\s*:?\s+|compra\s*:\s*)/)) {
    var c = orig.slice(m[0].length).replace(/\s+(?:a|en) la (?:lista|compra|lista de la compra)\s*$/i, '');
    if (!/(hoy|mañana|lunes|martes|miercoles|jueves|viernes|sabado|domingo| a las )/.test(llano(c)))
      return c.split(/\s*,\s*|\s+y\s+/i).filter(Boolean).slice(0, 40).map(function (x) { return { tabla: 'compra', t: may_(x.replace(/^(?:el|la|los|las|un|una|unos|unas)\s+/i, '')), l: 'Compra' }; });
  }

  // avisos: «avísame 2 horas antes»
  quitar(re('(?:avisa(?:me|nos)?|recuerda(?:me|noslo|melo)?|con aviso)\\s+(?:con\\s+)?' + nLetra_ + '\\s+(minuto|hora|dia|semana)s?\\s+antes'), function (x) { r.av = String(Math.round(num1_(x[1]) * { minuto: 1, hora: 60, dia: 1440, semana: 10080 }[x[2]])); });
  quitar(re('(?:avisa(?:me|nos)?|recuerda(?:me|noslo|melo)?)\\s+(?:el|un) dia antes'), function () { r.av = '1440'; });
  quitar(/^(?:recuerda(?:me|nos)|avisa(?:me|nos))(?: que)?\s+/, function () { r.tarea = 1; });

  // ¿turno?  «turno de noche del 3 al 7», «libro el viernes», «vacaciones del 1 al 15 de agosto»
  var tur = null, tipos = C.tipos || TURNOS_INI;
  m = s.match(/(?:^|\s)(?:turno|trabajo|trabaja|curro|curra|voy|va)\s+(?:de\s+|por\s+la\s+)?([a-zñ]+)/);
  if (m) tipos.forEach(function (t) { var a = llano(t.n).split(' ')[0]; if (a === m[1] || a + 's' === m[1]) tur = t; });
  if (tur) quitar(/(?:^|\s)(?:tengo |tiene |de )?(?:turno|trabajo|trabaja|curro|curra|voy|va)\s+(?:de\s+|por\s+la\s+)?[a-zñ]+/);
  else if (m = s.match(/(?:^|\s)(libro|libra|libre|vacaciones|permiso)(?=\s|$)/)) {
    var cl = { libro: 'libre', libra: 'libre' }[m[1]] || m[1];
    if (!/libro de|un libro|el libro|leer/.test(s)) tipos.forEach(function (t) { if (llano(t.n) === cl) tur = t; });
    if (tur) quitar(/(?:^|\s)(?:tengo |tiene |esta |estoy |cojo |coge )?(?:de )?(?:dia )?(?:libro|libra|libre|vacaciones|permiso)(?=\s|$)/);
  }

  if (!tur && (m = tipos.filter(function (t) { return t.fuera; })[0]) && quitar(/(?:^|\s)(?:no\s+(?:(?:voy|va|vamos)\s+a\s+)?(?:estar|estare|estara|estaremos|estoy|esta|estamos|duermo|duerme|dormire|dormira)\s+(?:en\s+)?casa|(?:estoy|estare|esta|estara)\s+fuera(?:\s+de\s+casa)?|^fuera\s+de\s+casa)(?=\s|$)/)) tur = m;

  // repetición
  quitar(re('(?:todos los dias|cada dia|a diario|diariamente)'), function () { r.rep = 'd'; });
  if (!r.rep) quitar(re('cada ' + nLetra_ + ' (dia|semana|mes|año)(?:e?s)?'), function (x) { r.rep = { dia: 'd', semana: 's', mes: 'm', 'año': 'a' }[x[2]]; r.cada = Math.max(1, Math.round(num1_(x[1]))); });
  if (!r.rep) quitar(re('(?:cada (semana|mes|año)|(?:todas las|todos los) (semana|mese|año)s|(?:una vez )?al (mes|año))'), function (x) { r.rep = { s: 's', m: 'm', a: 'a' }[(x[1] || x[2] || x[3])[0]]; });
  var nomDia = '(lunes|martes|miercoles|jueves|viernes|sabado|domingo)';
  if (!r.rep) quitar(re('(?:todos los|cada|los) ' + nomDia + 's?'), function (x) { r.rep = 's'; r.f = prox_(x[1], C.hoy, true); });

  // fechas
  var mes = '(' + MESES_.join('|') + '|setiembre)', nMes = function (x) { return x === 'setiembre' ? 9 : MESES_.indexOf(x) + 1; };
  var dia = function (d, mm, a) {
    var h = C.hoy, y = a ? +(a.length === 2 ? '20' + a : a) : +h.slice(0, 4), f;
    if (!mm) { mm = +h.slice(5, 7); if (d < +h.slice(8)) mm++; while (d > finMes(y, (mm - 1) % 12 + 1) && mm < 15) mm++; if (mm > 12) { mm -= 12; y++; } }
    f = y + '-' + p2(mm) + '-' + p2(d); if (!fechaOk(f)) return ''; if (!a && f < h) f = (y + 1) + f.slice(4);
    return fechaOk(f) ? f : '';
  };
  quitar(re('del? (?:dia )?(\\d{1,2})(?: de ' + mes + ')? al? (?:dia )?(\\d{1,2})(?: de ' + mes + ')?(?: de(?:l)? (\\d{4}))?'), function (x) {
    if (/ a las? /.test(x[0])) return false;
    if (!x[2] && !x[4] && !/^.?del /.test(x[0])) return false;                         // «de 5 a 7» son horas
    var b = dia(+x[3], x[4] ? nMes(x[4]) : x[2] ? nMes(x[2]) : 0, x[5]); if (!b) return false;
    var a = x[2] || x[4] ? b.slice(0, 5) + p2(nMes(x[2] || x[4])) + '-' + p2(+x[1]) : dia(+x[1]); if (!fechaOk(a)) return false;
    if (a > b) { if (x[2] || x[4]) a = (+a.slice(0, 4) - 1) + a.slice(4); else b = masMeses(b, 1); }
    r.f = a; r.ff = b;
  });
  if (!r.f) quitar(re('(?:de |del |desde el )?(?:el )?' + nomDia + ' (?:a|al|hasta el) ' + nomDia), function (x) { r.f = prox_(x[1], C.hoy, true); r.ff = prox_(x[2], r.f, true); });
  if (!r.f) quitar(re('(?:el |para el |del )?(?:dia )?(?:' + nomDia + ' )?(?:dia )?(\\d{1,2}) de ' + mes + '(?: del? (\\d{4}))?'), function (x) { r.f = dia(+x[2], nMes(x[3]), x[4]); return !!r.f; });
  if (!r.f) quitar(re('(?:el |para el )?(\\d{1,2})[/-](\\d{1,2})(?:[/-](\\d{4}|\\d{2}))?'), function (x) { r.f = dia(+x[1], +x[2], x[3]); return !!r.f; });
  if (!r.f) quitar(re('pasado mañana'), function () { r.f = masDias(C.hoy, 2); });
  if (!r.f) quitar(re('(?:para )?(?:hoy|esta (?:mañana|tarde|noche))'), function (x) { r.f = C.hoy; if (/noche/.test(x[0])) r.parte = 'noche'; if (/tarde/.test(x[0])) r.parte = 'tarde'; if (/mañana/.test(x[0])) r.parte = 'mañana'; });
  if (!r.f) quitar(new RegExp('(?:^|\\s)(?:para )?mañana' + Z), function (x) {
    var antes = s.slice(0, x.index); if (/(?:de|por|a) la$|turno de$/.test(antes.trim())) { var x2 = s.slice(x.index + 8).search(/\smañana(?=\s|$)/); if (x2 < 0) return false; }
    r.f = masDias(C.hoy, 1);
  });
  if (!r.f) quitar(re('(?:dentro de|en|de aqui a) ' + nLetra_ + ' (dia|semana|mes)(?:e?s)?'), function (x) { var n = num1_(x[1]); r.f = x[2] === 'mes' ? masMeses(C.hoy, n) : masDias(C.hoy, n * (x[2] === 'semana' ? 7 : 1)); });
  if (!r.f) quitar(re('(?:dentro de|en) ' + nLetra_ + ' (minuto|hora)s?'), function (x) { var t = mins(C.ahora) + Math.round(num1_(x[1]) * (x[2] === 'hora' ? 60 : 1)); r.f = masDias(C.hoy, Math.floor(t / 1440)); r.h = hhmm(t); });
  if (!r.f) quitar(re('(?:este |el |para el )?(?:finde|fin de semana)(?: que viene)?'), function () { r.f = prox_('sabado', C.hoy, false); r.ff = masDias(r.f, 1); });
  if (!r.f) quitar(re('(?:(?:el|este|para el|del|el proximo|proximo) )?' + nomDia + '( que viene| proximo| de la semana que viene| de la proxima semana)?'), function (x) {
    r.f = prox_(x[1], C.hoy, false);
    if (/semana/.test(x[2] || '')) { r.f = masDias(lunesDe(C.hoy), 7 + (['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'].indexOf(x[1]))); }
  });
  if (!r.f) quitar(re('(?:la )?(?:semana que viene|proxima semana)'), function () { r.f = masDias(lunesDe(C.hoy), 7); });
  if (!r.f) quitar(re('(?:el )?(?:mes que viene|proximo mes)'), function () { r.f = masMeses(C.hoy.slice(0, 8) + '01', 1); });
  if (!r.f) quitar(re('(?:el |para el )(?:dia )?(\\d{1,2})'), function (x) { if (+x[1] < 1 || +x[1] > 31) return false; r.f = dia(+x[1]); return !!r.f; });

  // horas
  if (!tur || /\d/.test(s)) {
    var H = '(\\d{1,2})(?::(\\d{2})|\\.(\\d{2})| y (media|cuarto)| menos (cuarto))?(?: ?h| horas)?', par = '(?: de la (mañana|tarde|noche|madrugada)| ?(am|pm))?';
    var hora = function (g, i, ref) {
      var h = +g[i], mn = g[i + 1] || g[i + 2] ? +(g[i + 1] || g[i + 2]) : g[i + 3] === 'media' ? 30 : g[i + 3] === 'cuarto' ? 15 : 0, p = g[i + 5] || g[i + 6] || r.parte || '';
      if (h > 23 || mn > 59) return '';
      var dado = !!(g[i + 1] && g[i].length === 2 && +g[i] < 12);                        // «09:30» ya es exacta
      if (h < 12 && (p === 'tarde' || p === 'pm' || (p === 'noche' && h >= 6))) h += 12;
      else if (!p && !dado && h >= 1 && h <= 7) h += 12;                                // «a las 5» → 17:00
      else if (!p && !dado && ref && h < 12 && mins(p2(h) + ':' + p2(mn)) <= mins(ref)) h += 12;
      if (g[i + 4]) return hhmm(h * 60 - 15);
      return p2(h) + ':' + p2(mn);
    };
    quitar(re('de ' + H + par + ' a ' + H + par), function (x) { var b0 = hora(x, 8), a = hora(x, 1); if (!a || !b0) return false; if (x[13] && !x[6]) { r.parte = x[13]; a = hora(x, 1); } r.h = a; r.hf = hora(x, 8, a); });
    if (!r.h) quitar(re('(?:sobre |para |desde )?(?:a )?las? ' + H + par + '(?: (?:a|hasta) las? ' + H + par + ')?'), function (x) { var a = hora(x, 1); if (!a) return false; r.h = a; if (x[8]) r.hf = hora(x, 8, a); });
    if (!r.h) quitar(re('(\\d{1,2}):(\\d{2})(?: ?h)?'), function (x) { var a = p2(+x[1]) + ':' + x[2]; if (!horaOk(a)) return false; r.h = a; });
    if (!r.h) quitar(re('(?:a |al )?mediodia'), function () { r.h = '14:00'; });
    quitar(re('(?:por|a|de) la (mañana|tarde|noche)'), function (x) { r.parte = x[1]; });
    if (!r.h && r.parte && !tur) r.h = { 'mañana': '10:00', tarde: '18:00', noche: '21:00' }[r.parte];
  }

  // de quién
  var A = llano(C.nombres.a), Bn = llano(C.nombres.b), otro = C.yo === 'a' ? 'b' : 'a';
  if (quitar(re('(?:(?:para|vamos|de) )?(?:los dos|nosotros|ambos|juntos)'))) r.q = 'ab';
  var esc = function (x) { return x.replace(/[^a-zñ0-9]/g, '.'); };
  [['a', A], ['b', Bn]].forEach(function (x) { if (!r.q && (quitar(new RegExp('^' + esc(x[1]) + '\\s*:?\\s+')) || quitar(new RegExp('^para ' + esc(x[1]) + '\\s*:?\\s+')) || quitar(re('(?:para|de) ' + esc(x[1]))))) r.q = x[0]; });
  if (!r.q && new RegExp('(?:^|\\s)con ' + esc(otro === 'a' ? A : Bn) + '(?=\\s|$)').test(s)) r.q = 'ab';

  if (tur) {
    var ds = r.f || C.hoy, fin = r.ff || ds, o = [];
    if (difDias(ds, fin) > 92) fin = masDias(ds, 92);
    for (var d = ds; d <= fin; d = masDias(d, 1)) (r.q === 'ab' ? ['a', 'b'] : [r.q || (/(?:^|\s)(?:trabaja|curra|va|libra|tiene|esta|estara|duerme|dormira|coge)(?=\s)/.test(llano(frase)) ? otro : C.yo)]).forEach(function (q) { o.push({ tabla: 'turnos', f: d, q: q, tipo: tur.id }); });
    return o;
  }

  var t = may_(orig.replace(/\s+/g, ' ').replace(/^[\s,;.:-]+|[\s,;:-]+$/g, '').replace(/\s+(?:el|la|a|de|del|para|en|y|que|desde)$/i, '').trim()) || 'Sin título', lt = llano(t);
  var cat = categoria(lt);
  if (cat === 'cumple') { r.rep = 'a'; r.h = r.h && !r.f ? '' : r.h; }
  // tarea o evento: con verbo de encargo o sin fecha es tarea; el resto, evento
  var infin = /^(?:hay que |tengo que |tenemos que |acordarme de |acordarnos de )/.exec(lt), t2 = infin ? may_(t.slice(infin[0].length)) : t;
  var verbo = llano(t2).split(' ')[0], social = /^(cenar|comer|quedar|salir|desayunar|merendar|ir|ver|celebrar|viajar|visitar|entrenar|correr|nadar)$/.test(verbo);
  var tarea = r.tarea || infin || !r.f || (/[aei]r(?:me|nos|lo|la|los|las|le|les)?$/.test(verbo) && verbo.length > 3 && !social);
  if (cat === 'cumple' && r.f) tarea = false;
  if (tarea) return [{ tabla: 'tareas', t: t2, f: r.f, h: r.h, q: r.q || C.yo, rep: r.f ? r.rep : r.rep, cada: r.cada, c: cat }].map(function (x) { if (x.rep && !x.f) x.f = C.hoy; return x; });
  var q = r.q || (cat === 'plan' || cat === 'familia' || cat === 'viaje' || cat === 'cumple' ? 'ab' : C.yo);
  return [{ tabla: 'eventos', t: t2, f: r.f, ff: r.ff, h: r.h, hf: r.hf, q: q, c: cat, rep: r.rep, cada: r.cada, av: r.av !== null ? r.av : avisoDe(cat, r.h) }];
}
function avisoDe(cat, h) { return cat === 'vence' ? '43200,10080,1440' : cat === 'cumple' ? '10080,0' : h ? '1440,60' : '1440'; }
function may_(s) { s = String(s).trim(); return s.charAt(0).toUpperCase() + s.slice(1); }
function prox_(d, desde, incluye) { var n = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'].indexOf(d), k = (n - diaSem(desde) + 7) % 7; return masDias(desde, k || (incluye ? 0 : 7)); }
function categoria(s) {
  var R = [['cumple', /cumple|aniversario|santo de/], ['vence', /\bitv\b|caduca|vence|renovar|seguro del|garantia/], ['salud', /medic|dentista|doctor|analisis|hospital|vacuna|fisio|revision medica|psicolog|farmacia|oculista|pediatra|ginecolog/],
    ['viaje', /viaje|vuelo|hotel|avion|\btren\b|escapada|maleta/], ['deporte', /gimnasio|\bgym\b|correr|entren|padel|futbol|piscina|natacion|pista|rodaje|yoga|partido/],
    ['familia', /padres|madre|padre|\bmama\b|\bpapa\b|herman|suegr|abuel|sobrin|\bprim[oa]s?\b|\bti[oa]s?\b|familia|navidad|nochebuena|nochevieja|reyes/], ['plan', /cena|comida con|cenar|comer con|cañas|tomar|quedar|cine|concierto|fiesta|boda|\bplan\b|teatro|copas|amigos|quedada/],
    ['trabajo', /reunion|curso|examen|clase|academia|estudi|simulacro|oposicion|formacion|entrevista/], ['casa', /limpi|lavadora|fontanero|electricista|obra|mueble|basura|arregl|instal|planchar|revision de la caldera|caldera/],
    ['gestion', /banco|cita|\bdni\b|hacienda|ayuntamiento|papeles|factura|recibo|pagar|pasaporte|notari|taller|correos|paquete/]];
  for (var i = 0; i < R.length; i++) if (R[i][1].test(s)) return R[i][0];
  return 'otro';
}
if (typeof module !== 'undefined') module.exports = { entender: entender, veces: veces, eventosEntre: eventosEntre, siguiente: siguiente, juntos: juntos, ocupado: ocupado, mapaTurnos: mapaTurnos, avisosEntre: avisosEntre, momento: momento, festivo: festivo, masMeses: masMeses, masDias: masDias, diaSem: diaSem, TURNOS_INI: TURNOS_INI, fechaOk: fechaOk, pascua: pascua, casaEntre: casaEntre, tocaCasa: tocaCasa, reparte: reparte, racha: racha, nivel: nivel, sumaHecho: sumaHecho };
