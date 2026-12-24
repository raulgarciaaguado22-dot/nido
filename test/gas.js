// Imitación mínima de Apps Script para probar el servidor en Node. Sin datos reales.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto');
const S = b => Array.from(b).map(x => x > 127 ? x - 256 : x), B = x => Array.isArray(x) ? Buffer.from(x.map(v => v & 255)) : Buffer.from(String(x));
module.exports = function (o) {
  o = o || {}; const hojas = {}, props = Object.assign({}, o.props), cache = new Map(), R = { correos: [], push: [], hojas, props, cache, reloj: 0, activadores: [], log: [] };
  class Reloj extends Date { constructor(...a) { a.length ? super(...a) : super(Date.now() + R.reloj); } static now() { return Date.now() + R.reloj; } }
  const Hoja = n => {
    const F = hojas[n], uf = () => { for (let i = F.length; i; i--) if ((F[i - 1] || []).some(x => x !== '' && x != null)) return i; return 0; };
    return { getName: () => n, getLastRow: uf, getLastColumn: () => Math.max(0, ...F.map(f => { let c = f.length; while (c && (f[c - 1] === '' || f[c - 1] == null)) c--; return c; })), getMaxColumns: () => 30, insertColumnsAfter() { }, getMaxRows: () => 1000, getDataRange: () => ({ getFormulas: () => [['']] }), setFrozenRows() { }, insertRowBefore: r => F.splice(r - 1, 0, []), deleteRow: r => F.splice(r - 1, 1), deleteRows: (r, k) => F.splice(r - 1, k),
      getRange: (r, c, nr = 1, nc = 1) => { const G = { setNumberFormat: () => G, setFontWeight: () => G, setBackground: () => G,
        getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => { const v = (F[r - 1 + i] || [])[c - 1 + j]; return v === undefined ? '' : v; })),
        setValues: v => { if (v.length !== nr || v.some(f => f.length !== nc)) throw new Error('tamaño'); v.forEach((f, i) => { while (F.length < r + i) F.push([]); f.forEach((x, j) => { if (/^[=+@-]/.test(x)) throw new Error('FÓRMULA en la hoja: ' + x); F[r - 1 + i][c - 1 + j] = x; }); }); return G; },
        clearContent: () => { for (let i = 0; i < nr; i++) if (F[r - 1 + i]) for (let j = 0; j < nc; j++) F[r - 1 + i][c - 1 + j] = ''; return G; } }; return G; } };
  };
  const libro = { getSheetByName: n => hojas[n] ? Hoja(n) : null, insertSheet: n => { hojas[n] = []; return Hoja(n); }, getSheets: () => Object.keys(hojas).map(Hoja), setSpreadsheetTimeZone() { }, getId: () => 'HOJA' };
  const fmt = (d, tz, f) => { const p = {}; new Intl.DateTimeFormat('en-GB', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d).forEach(x => p[x.type] = x.value); return f.replace('yyyy', p.year).replace('MM', p.month).replace('dd', p.day).replace('HH', p.hour).replace('mm', p.minute); };
  let candado = false;
  const ctx = { console: { error: m => R.log.push(m), log: m => R.log.push(m) }, Date: Reloj, Logger: { log: m => R.log.push(m) },
    SpreadsheetApp: { openById: () => libro, create: () => libro, flush() { } },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => k in props ? props[k] : null, setProperty: (k, v) => { if (String(v).length > 9000) throw new Error('propiedad demasiado grande: ' + k); props[k] = String(v); }, setProperties: x => { for (const k in x) props[k] = String(x[k]); }, deleteProperty: k => { delete props[k]; }, getProperties: () => Object.assign({}, props) }) },
    CacheService: { getScriptCache: () => ({ get: k => { const x = cache.get(k); return x && x.x > Reloj.now() ? x.v : null; }, put: (k, v, s) => { if (k.length > 250) throw new Error('clave larga'); cache.set(k, { v: String(v), x: Reloj.now() + s * 1000 }); }, remove: k => cache.delete(k) }) },
    LockService: { getScriptLock: () => ({ tryLock: () => { if (candado) throw new Error('candado anidado'); return candado = true; }, releaseLock: () => { candado = false; } }) },
    Utilities: { formatDate: fmt, getUuid: () => crypto.randomUUID(), sleep() { }, DigestAlgorithm: { SHA_256: 1 }, MacAlgorithm: { HMAC_SHA_1: 1 },
      computeDigest: (a, x) => S(crypto.createHash('sha256').update(B(x)).digest()), computeHmacSha256Signature: (v, k) => S(crypto.createHmac('sha256', B(k)).update(B(v)).digest()), computeHmacSignature: (a, v, k) => S(crypto.createHmac('sha1', B(k)).update(B(v)).digest()),
      base64Encode: b => B(b).toString('base64'), base64Decode: s => S(Buffer.from(s, 'base64')), newBlob: x => ({ getBytes: () => S(B(x)), getDataAsString: () => B(x).toString('utf8') }) },
    MailApp: { sendEmail: m => R.correos.push(m) }, Session: {}, ContentService: { MimeType: { JSON: 1 }, createTextOutput: t => ({ t, setMimeType() { return this; } }) },
    UrlFetchApp: { fetch: (u, x) => { if (R.web && R.web(u, x)) { const w = R.web(u, x); return { getResponseCode: () => w.c || 200, getContentText: () => JSON.stringify(w.b) }; } R.push.push({ u, x }); return { getResponseCode: () => o.push ? o.push(u) : 201 }; } },
    ScriptApp: { getProjectTriggers: () => R.activadores.slice(), deleteTrigger: t => R.activadores.splice(R.activadores.indexOf(t), 1), newTrigger: n => { const t = { n }, a = { timeBased: () => a, everyMinutes: () => a, forSpreadsheet: () => a, onEdit: () => a, create: () => R.activadores.push(t) }; return a; } } };
  vm.createContext(ctx);
  const D = path.join(__dirname, '..'); [path.join(D, 'logica.js')].concat(['Codigo', 'Seguridad', 'Avisos', 'Prueba'].map(n => path.join(D, 'servidor', n + '.gs'))).forEach(f => vm.runInContext(fs.readFileSync(f, 'utf8'), ctx, { filename: f }));
  R.api = (fn, token, ...args) => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify({ fn, token, args }) } }).t);
  R.g = ctx; R.crudo = t => JSON.parse(ctx.doPost({ postData: { contents: t } }).t);
  R.totp = sec => { let bits = ''; for (const c of sec) bits += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(c).toString(2).padStart(5, '0'); const k = Buffer.from(bits.match(/.{8}/g).map(x => parseInt(x, 2))), m = Buffer.alloc(8); m.writeBigUInt64BE(BigInt(Math.floor(Reloj.now() / 30000))); const h = crypto.createHmac('sha1', k).update(m).digest(), i = h[19] & 15; return String((h.readUInt32BE(i) & 0x7fffffff) % 1e6).padStart(6, '0'); };
  R.poner = (f, h) => { for (let i = -2; i < 3; i++) { const t = Date.parse(f + 'T' + h + ':00Z') + i * 36e5; if (fmt(new Date(t), 'Europe/Madrid', 'yyyy-MM-dd HH:mm') === f + ' ' + h) R.reloj = t - Date.now(); } };
  // da de alta a los dos y devuelve sus sesiones
  R.alta = (claves) => { props.NOMBRES = JSON.stringify({ a: 'Ana', b: 'Berto' }); props.correo_dueno = 'duena@example.com'; ctx.instalar(); ctx.invitar(); const L = R.correos.pop().body.match(/#alta=\S+/g).map(x => x.slice(6)), r = {};
    ['a', 'b'].forEach((q, i) => { const s = R.api('altaClave', '', L[i], claves[i]).secreto; r[q] = { sec: s, t: R.api('altaFin', '', L[i], R.totp(s), 'prueba').token, inv: L[i] }; }); R.push.length = R.correos.length = 0; return r; };
  return R;
};
