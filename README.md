# Nido
Agenda compartida para dos: turnos, calendario, tareas, listas, notas y avisos. Aquí solo está el código. Los datos viven en una hoja de Google privada y ni las claves ni los nombres están en este repositorio.

- `index.html`, `estilo.css`, `tema.js`, `app.js`, `sw.js`: la app instalable (GitHub Pages).
- `vidrio.js` y `vidrio.css`: navegación para cada pantalla, transiciones, documentos personales, fotos y estilo de cada uno.
- `planner.js` (agenda), `cerebro.js` (notas y asistente), `rincon.js` (biblioteca, jardín, concentración), `panel.js` (panel de casa), `arranque.js` (siempre el último).
- `logica.js`: reglas comunes (repeticiones, turnos, huecos libres, entender frases). El servidor usa el mismo archivo.
- `servidor/*.gs`: Apps Script. Se publica como un solo archivo: `logica.js` + `Codigo.gs` + `Seguridad.gs` + `Avisos.gs` + `Prueba.gs`.
- `test/`: `node test/logica_test.js`, `node test/servidor_test.js`, y `node test/servidor_prueba.js` con `python3 test/ui_test.py`. Datos inventados.
- `node tools/version.js` antes de cada publicación, para que los teléfonos cojan la versión nueva.
