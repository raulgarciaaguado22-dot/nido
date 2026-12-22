/* Pone el tema antes de pintar, para que no parpadee. */
function ponTema() {
  var t = ''; try { t = localStorage.getItem('nido_tema') || ''; } catch (e) { }
  var osc = t === 'noche' || (t !== 'claro' && matchMedia('(prefers-color-scheme:dark)').matches);
  document.documentElement.dataset.tema = osc ? 'noche' : 'claro';
  document.querySelector('meta[name=theme-color]').content = osc ? '#0b0f1f' : '#e9eefb';
}
ponTema(); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', ponTema);
