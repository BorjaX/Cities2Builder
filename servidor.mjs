// Servidor estático mínimo. Uso: npm start  (o: node servidor.mjs [puerto])
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const raiz = path.dirname(fileURLToPath(import.meta.url));
const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.md': 'text/plain; charset=utf-8' };
let puerto = Number(process.argv[2] || process.env.PORT || 5180);
const srv = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p === '/') p = '/index.html';
  const f = path.join(raiz, p);
  if (!f.startsWith(raiz + path.sep)) { res.writeHead(403).end(); return; }
  fs.readFile(f, (e, d) => {
    if (e) { res.writeHead(404, { 'content-type': 'text/plain' }).end('No encontrado'); return; }
    res.writeHead(200, { 'content-type': tipos[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-cache' }).end(d);
  });
});
srv.on('error', e => { if (e.code === 'EADDRINUSE' && puerto < 5200) { puerto++; srv.listen(puerto, '127.0.0.1'); } else throw e; });
srv.on('listening', () => console.log(`Planificador listo: http://localhost:${puerto}`));
srv.listen(puerto, '127.0.0.1');
