// Pone en sw.js una versión que cambia sola cuando cambia cualquier archivo de la app. node tools/version.js
const fs = require('fs'), c = require('crypto').createHash('sha256'), D = __dirname + '/../'; let s = fs.readFileSync(D + 'sw.js', 'utf8').replace(/'nido-\w+'/, "'nido-__VERSION__'");
['index.html', 'estilo.css', 'tema.js', 'logica.js', 'app.js', 'manifest.webmanifest'].forEach(f => c.update(fs.readFileSync(D + f))); c.update(s); const v = c.digest('hex').slice(0, 10); fs.writeFileSync(D + 'sw.js', s.replace('__VERSION__', v)); console.log('versión', v);
