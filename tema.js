/* Pone el tema antes de pintar, para que no parpadee. */
function ponTema() {
  var t = '', a = '', m = ''; try { t = localStorage.getItem('nido_tema') || ''; a = localStorage.getItem('nido_amb') || ''; m = localStorage.getItem('nido_tam') || ''; } catch (e) { }
  document.documentElement.dataset.amb = a; document.documentElement.dataset.tam = m;
  var osc = t === 'noche' || (t !== 'claro' && matchMedia('(prefers-color-scheme:dark)').matches);
  document.documentElement.dataset.tema = osc ? 'noche' : 'claro';
  document.querySelector('meta[name=theme-color]').content = osc ? '#0b0f1f' : '#e9eefb';
}
ponTema(); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', ponTema);
