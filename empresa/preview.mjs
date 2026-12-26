import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { site } from './config.mjs';

// Prévia somente da rota MAR; não substitui o servidor do restante do site.
const root = fileURLToPath(new URL('./', import.meta.url));
const route = site.basePath.replace(/\/?$/, '/') + site.route;
const port = Number(process.env.MAR_PORT || 5501);
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.ttf': 'font/ttf' };
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === route.slice(0, -1)) {
      res.writeHead(308, { Location: route + url.search }); return res.end();
    }
    if (!url.pathname.startsWith(route)) { res.writeHead(404); return res.end('Rota não encontrada'); }
    const relative = decodeURIComponent(url.pathname.slice(route.length)) || 'index.html';
    const file = path.resolve(root, relative);
    const publicFile = relative === 'index.html' || relative === 'app.mjs' || relative === 'config.mjs' || relative === 'styles.css' || relative === 'favicon.svg' || relative === 'footer-drawing.svg' || relative.startsWith('assets/') || relative.startsWith('fonts/');
    if (!publicFile || !file.startsWith(root) || !(await stat(file)).isFile()) { res.writeHead(404); return res.end('Arquivo não encontrado'); }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(await readFile(file));
  } catch { res.writeHead(404); res.end('Arquivo não encontrado'); }
});
server.listen(port, '127.0.0.1', () => console.log(`Prévia MAR: http://127.0.0.1:${port}${route}`));
