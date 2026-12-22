// Reglas comunes: repeticiones, huecos libres, avisos y frases. node test/logica_test.js
const L = require('../logica.js'); let ok = 0, mal = 0;
const es = (n, a, b) => { const x = JSON.stringify(a), y = JSON.stringify(b); if (x === y) ok++; else { mal++; console.log('FALLA', n, '\n   sale  ', x, '\n   espera', y); } };
const C = { hoy: '2026-12-22', ahora: '15:00', yo: 'a', nombres: { a: 'Ana', b: 'Berto' }, tipos: L.TURNOS_INI };   // martes
const F = (t, k) => { const r = L.entender(t, C); return r.map(x => [x.tabla].concat(k.split(' ').map(c => x[c] === undefined ? '' : x[c])).join('|')); };
const f1 = (t, k, e) => es(t, F(t, k), [].concat(e));
// repeticiones
const V = (e, a, b) => L.veces(e, a, b).map(x => x.f);
es('mensual 31', V({ f: '2026-01-31', rep: 'm' }, '2026-02-01', '2026-04-30'), ['2026-02-28', '2026-03-31', '2026-04-30']);
es('anual 29 feb', V({ f: '2024-02-29', rep: 'a' }, '2027-01-01', '2028-12-31'), ['2027-02-28', '2028-02-29']);
es('semanal lejos', V({ f: '2020-01-06', rep: 's' }, '2026-12-21', '2026-12-27'), ['2026-12-21']);
es('cada 2 semanas y quitar', V({ f: '2026-12-01', rep: 's', cada: 2, quitar: '2026-12-15' }, '2026-12-01', '2026-12-31'), ['2026-12-01', '2026-12-29']);
es('hasta', V({ f: '2026-12-01', rep: 'd', hasta: '2026-12-03' }, '2026-12-01', '2026-12-31'), ['2026-12-01', '2026-12-02', '2026-12-03']);
es('varios días', V({ f: '2026-12-20', ff: '2026-12-24' }, '2026-12-23', '2026-12-23'), ['2026-12-20']);
es('mensual en 40 años', V({ f: '1990-05-15', rep: 'm' }, '2030-05-01', '2030-05-31'), ['2030-05-15']);
es('anual en 90 años', V({ f: '1950-03-04', rep: 'a' }, '2040-03-01', '2040-03-31'), ['2040-03-04']);
es('siguiente semanal atrasada', L.siguiente({ f: '2026-12-01', rep: 's' }, '2026-12-22'), '2026-12-29');
// comparación con fuerza bruta: el salto rápido no pierde ninguna vez
let dif = 0; for (const rep of 'dsma') for (const cada of [1, 2, 3, 5]) for (const f of ['2019-01-31', '2024-02-29', '2025-12-30']) for (let k = 0; k < 14; k++) {
  const de = L.masDias('2026-01-01', k * 97), a = L.masDias(de, 45), e = { f, rep, cada, ff: L.masDias(f, k % 4) }, lento = [];
  for (let n = 0; n < 6000; n++) { const x = rep === 'd' ? L.masDias(f, n * cada) : rep === 's' ? L.masDias(f, 7 * n * cada) : L.masMeses(f, n * cada * (rep === 'a' ? 12 : 1)); if (x > a) break; if (L.masDias(x, k % 4) >= de) lento.push(x); }
  if (JSON.stringify(lento) !== JSON.stringify(V(e, de, a))) dif++; }
es('salto = fuerza bruta', dif, 0);
// huecos
const D = { tipos: L.TURNOS_INI }, hue = (ts, evs, f, de = 600, a = 1440, min = 90) => L.juntos(f, D, L.mapaTurnos(ts), L.eventosEntre(evs, L.masDias(f, -1), f), de, a, min);
es('mañana y tarde: nada antes de las 23', hue([{ f: '2026-12-24', q: 'a', t: 'M' }, { f: '2026-12-24', q: 'b', t: 'T' }], [], '2026-12-24').libres, []);
es('los dos de mañana', hue([{ f: '2026-12-24', q: 'a', t: 'M' }, { f: '2026-12-24', q: 'b', t: 'M' }], [], '2026-12-24').libres, [[900, 1440]]);
es('sale de noche descansa hasta las 14', hue([{ f: '2026-12-23', q: 'a', t: 'N' }, { f: '2026-12-24', q: 'a', t: 'L' }, { f: '2026-12-24', q: 'b', t: 'L' }], [], '2026-12-24').libres, [[840, 1440]]);
es('evento en medio', hue([{ f: '2026-12-24', q: 'a', t: 'L' }, { f: '2026-12-24', q: 'b', t: 'L' }], [{ t: 'x', f: '2026-12-24', h: '17:00', hf: '18:00', q: 'b' }], '2026-12-24').libres, [[600, 1020], [1080, 1440]]);
es('sin turno: no lo sabe', hue([{ f: '2026-12-24', q: 'a', t: 'L' }], [], '2026-12-24').faltan, 'b');
es('un cumpleaños no ocupa', hue([{ f: '2026-12-24', q: 'a', t: 'L' }, { f: '2026-12-24', q: 'b', t: 'L' }], [{ t: 'c', f: '2026-12-24', q: 'ab', c: 'cumple' }], '2026-12-24').libres, [[600, 1440]]);
// festivos
es('pascua', [L.pascua(2026), L.pascua(2027), L.pascua(2030)], ['2026-04-05', '2027-03-28', '2030-04-21']);
es('viernes santo', L.festivo('2027-03-26'), 'Viernes Santo');
// avisos
const av = L.avisosEntre({ eventos: [{ id: 'e', f: '2026-12-24', h: '21:00', q: 'ab', av: '1440,60', t: 'x' }], tareas: [{ id: 't', f: '2026-12-24', h: '10:00', q: 'b' }] }, L.momento('2026-12-23', '00:00'), L.momento('2026-12-25', '00:00'));
es('avisos', av.map(x => x.id + x.q + (x.m - L.momento('2026-12-23', '00:00'))), ['ea1260', 'eb1260', 'tb2040', 'ea2640', 'eb2640']);
// frases
f1('Cena con mis padres el viernes a las 21:30', 't f h q c', 'eventos|Cena con mis padres|2026-12-25|21:30|ab|familia');
f1('Dentista mañana a las 5', 't f h q c', 'eventos|Dentista|2026-12-23|17:00|a|salud');
f1('dentista de Berto el 3 de marzo a las 10 y media', 't f h q', 'eventos|Dentista|2027-03-03|10:30|b');
f1('Llamar al fontanero mañana', 't f h q', 'tareas|Llamar al fontanero|2026-12-23||a');
f1('Hay que pagar el recibo del agua el 5', 't f', 'tareas|Pagar el recibo del agua|2027-01-05');
f1('sacar la basura todos los días a las 22:00', 't f h rep', 'tareas|Sacar la basura|2026-12-22|22:00|d');
f1('comprar leche, huevos y pan', 't l', ['compra|Leche|Compra', 'compra|Huevos|Compra', 'compra|Pan|Compra']);
f1('falta papel higiénico', 't', 'compra|Papel higiénico');
f1('comprar entradas del cine el sábado', 't f', 'tareas|Comprar entradas del cine|2026-12-26');
f1('Cumple de mamá el 4 de mayo', 't f rep c', 'eventos|Cumple de mamá|2027-05-04|a|cumple');
f1('ITV del coche el 12/03/2027', 't f c av', 'eventos|ITV del coche|2027-03-12|vence|43200,10080,1440');
f1('turno de noche mañana', 'f q tipo', 'turnos|2026-12-23|a|N');
f1('Berto trabaja de tarde el jueves', 'f q tipo', 'turnos|2026-12-24|b|T');
f1('turno de mañana de lunes a miércoles', 'f q tipo', ['turnos|2026-12-28|a|M', 'turnos|2026-12-29|a|M', 'turnos|2026-12-30|a|M']);
f1('vacaciones del 1 al 3 de agosto', 'f tipo', ['turnos|2027-08-01|V', 'turnos|2027-08-02|V', 'turnos|2027-08-03|V']);
f1('libro el viernes', 'f tipo', 'turnos|2026-12-25|L');
f1('leer el libro de historia', 't', 'tareas|Leer el libro de historia');
f1('pádel los martes de 7 a 9 de la tarde', 't f h hf rep', 'eventos|Pádel|2026-12-22|19:00|21:00|s');
f1('Cita en el banco pasado mañana por la mañana', 't f h', 'eventos|Cita en el banco|2026-12-24|10:00');
f1('mañana por la mañana reunión', 't f h', 'eventos|Reunión|2026-12-23|10:00');
f1('Viaje a Lisboa del 5 al 9 de febrero', 't f ff q c', 'eventos|Viaje a Lisboa|2027-02-05|2027-02-09|ab|viaje');
f1('cena de Navidad el 24 a las 9 de la noche avísame 3 horas antes', 't f h av', 'eventos|Cena de Navidad|2026-12-24|21:00|180');
f1('quedar con Luis este finde', 't f ff', 'eventos|Quedar con Luis|2026-12-26|2026-12-27');
f1('recuérdame pedir cita en el médico', 't f', 'tareas|Pedir cita en el médico|');
f1('llamar a mi hermana dentro de 2 horas', 't f h', 'tareas|Llamar a mi hermana|2026-12-22|17:00');
f1('nota: la llave del trastero está en el cajón', 't', 'notas|La llave del trastero está en el cajón');
f1('cenar con Berto el sábado a las 9 de la noche', 'q h t', 'eventos|ab|21:00|Cenar con Berto');
f1('cambiar las sábanas cada 2 semanas', 't rep cada f', 'tareas|Cambiar las sábanas|s|2|2026-12-22');
f1('reunión el martes', 'f', 'eventos|2026-12-29');
f1('examen el lunes de la semana que viene a las 09:00', 'f h', 'eventos|2026-12-28|09:00');
f1('para Berto: recoger el paquete hoy', 't q f', 'tareas|Recoger el paquete|b|2026-12-22');
f1('cine a las 10 menos cuarto de la noche el jueves', 't h', 'eventos|Cine|21:45');
f1('regar las plantas', 't f', 'tareas|Regar las plantas|');
f1('comida con los suegros el 31 de diciembre a las 14:00', 't f h', 'eventos|Comida con los suegros|2026-12-31|14:00');
f1('tengo turno de tarde del 28 al 30', 'f tipo', ['turnos|2026-12-28|T', 'turnos|2026-12-29|T', 'turnos|2026-12-30|T']);
es('raras no rompen', ['', ' ', '???', '99/99', 'el 45', 'a las 99', '(((', 'el 31 de febrero'].map(x => Array.isArray(L.entender(x, C))).every(Boolean), true);
console.log(`lógica: ${ok} superadas, ${mal} fallidas`); process.exit(mal ? 1 : 0);
