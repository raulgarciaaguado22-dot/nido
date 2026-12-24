# Nido · estado (24/12/2026)

- Servidor: versión 6 (24/12/2026).
- Versión 3.0: planner, cerebro con asistente, biblioteca, jardín, concentración, estilo de cada uno y panel de casa.
- 3.3: tipos de turno con `fuera` (libre, pero no está en casa: no coinciden). `ponFuera` convierte el que ya usaban o añade uno.
- 3.2: en el iPhone se cambia de pestaña deslizando (`pagAl`, `pagMueve`, `pagSuelta` en `vidrio.js`). La página de al lado es `.vec`; los estilos de `#app` se escriben con `:is(#app,.vec)`. Se quitó deslizar una fila para marcarla: chocaba.
- 3.1: Hoy empieza con las fichas (documento `panel-a|b`; el panel de casa es `panel-ab`), entrada nueva y nido con dos pájaros (`dibujo.js`, iconos con `python3 tools/iconos.py`).
- **Tamaños:** todo sale de `--u` (1px en móvil y tableta; menos en ordenador, según el ancho). Medidas nuevas: `calc(var(--u)*N)`. Nada de `zoom`: descoloca el arrastre.
- Dirección publicada desde `nido-casa/nido` (copia de este repositorio). `SITIOS` en `servidor/Codigo.gs` acepta la nueva y la antigua para Face ID.
- Al publicar: servidor primero si cambió, push aquí y después «Sync fork» en `nido-casa/nido`.
- **Pendiente:** cuando `b` también use la dirección nueva, quitar la antigua de `SITIOS`, usar la nueva en `reto_` y retirar la web antigua.

## Cómo está hecha la 3.0
- Documentos personales (`doc`, `docCambia` en `vidrio.js`): estilo, estante, jardín, panel, menú y dormir, con final `-a`, `-b` o `-ab`. Si dos aparatos cambian lo mismo, el cambio se repite sobre lo último. Las funciones que se pasan a `docCambia` pueden ejecutarse más de una vez: nada al azar dentro.
- Lo que se arrastra se registra en `ARR`.
- Panel fijo: clave `p_…` propia, 180 días, solo ve y cambia lo común. Se quita en Ajustes › Seguridad.
- El asistente contesta en el teléfono. Con Claude conectado (clave en el servidor), solo le llega lo que no sabe contestar.
