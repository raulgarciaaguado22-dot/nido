// Pone en sw.js y en index.html una versión que cambia sola cuando cambia cualquier archivo de la app. node tools/version.js
const fs = require('fs'), c = require('crypto').createHash('sha256'), D = __dirname + '/../'; let s = fs.readFileSync(D + 'sw.js', 'utf8').replace(/'nido-\w+'/, "'nido-__VERSION__'"), h = fs.readFileSync(D + 'index.html', 'utf8').replace(/(\.(?:js|css))(\?v=\w+)?"/g, '$1"');
['estilo.css', 'tema.js', 'logica.js', 'app.js', 'manifest.webmanifest'].forEach(f => c.update(fs.readFileSync(D + f))); c.update(s + h); const v = c.digest('hex').slice(0, 10);
fs.writeFileSync(D + 'sw.js', s.replace('__VERSION__', v)); fs.writeFileSync(D + 'index.html', h.replace(/(\.(?:js|css))"/g, '$1?v=' + v + '"')); console.log('versión', v);
