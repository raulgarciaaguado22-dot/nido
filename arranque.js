/* Nido · arranque. Va el último: cuando todo lo demás ya está cargado. */
'use strict';
(function () {
  var q = new URLSearchParams(location.search), m = location.hash.match(/^#alta=([\w-]{30,80})$/); if (q.get('ir')) { S.ir = q.get('ir'); history.replaceState(null, '', './'); }
  if (m) { X.alta = { c: m[1] }; S.token = ''; acceso(); pide('altaVer', m[1]).then(function (r) { if (r.ok) X.alta.nombre = r.nombre; else X.alta.mal = r.error; acceso(); }).catch(function () { X.alta.mal = MAL_RED; acceso(); }); return; }
  if (!S.token) S.token = leeL('nido_panel'); if (!S.token) return acceso();
  app.innerHTML = '<div class="acc"><div>' + LOGO + '<div class="vacio"><span class="gira" style="display:inline-block"></span></div></div></div>';
  pide('datos').then(function (r) { if (!r.ok) throw { msg: r.error }; entra({ token: S.token, d: r.d }); }).catch(function (e) { if (!e.cad) acceso(e.msg || MAL_RED); });
})();
