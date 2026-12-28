import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { site } from './config.mjs';
import { seoPages } from './seo-render.mjs';
import { storePages } from './store-render.mjs';

// Prévia somente da rota MAR; não substitui o servidor do restante do site.
const root = fileURLToPath(new URL('./', import.meta.url));
const publicRoot = fileURLToPath(new URL('../', import.meta.url));
const route = site.basePath.replace(/\/?$/, '/') + site.route;
const port = Number(process.env.MAR_PORT || 5501);
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.xml': 'application/xml; charset=utf-8', '.txt': 'text/plain; charset=utf-8' };
const generatedPages = new Set(seoPages.map(page => page.path));
const generatedDirectories = new Set(seoPages.map(page => page.path.replace(/index\.html$/, '')));
const storeRoutes = new Map(storePages.map(page => [new URL(page.url).pathname, path.relative(publicRoot, path.resolve(root, page.path))]));
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    const standalone = new Map([
      ['/', 'index.html'], ['/index.html', 'index.html'], ['/sistemas.html', 'sistemas.html'],
      ['/robots.txt', 'robots.txt'], ['/sitemap.xml', 'sitemap.xml'],
      ['/assets/site-access-gate.js', 'assets/site-access-gate.js'],
      ['/assets/site-access-gate.css', 'assets/site-access-gate.css'],
    ]);
    for (const [pathname, filename] of storeRoutes) {
      if (url.pathname === pathname.replace(/\/$/, '')) {
        res.writeHead(308, { Location: pathname + url.search }); return res.end();
      }
      standalone.set(pathname, filename);
      standalone.set(pathname + 'index.html', filename);
    }
    if (standalone.has(url.pathname)) {
      const file = path.join(publicRoot, standalone.get(url.pathname));
      res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
      return res.end(await readFile(file));
    }
    if (url.pathname === route.slice(0, -1)) {
      res.writeHead(308, { Location: route + url.search }); return res.end();
    }
    if (!url.pathname.startsWith(route)) { res.writeHead(404); return res.end('Rota não encontrada'); }
    let relative = decodeURIComponent(url.pathname.slice(route.length)) || 'index.html';
    if (generatedDirectories.has(relative + '/')) {
      res.writeHead(308, { Location: url.pathname + '/' + url.search }); return res.end();
    }
    if (generatedDirectories.has(relative)) relative += 'index.html';
    const file = path.resolve(root, relative);
    const publicFile = ['index.html', 'app.mjs', 'config.mjs', 'styles.css', 'business-card.css', 'portfolio.css', 'elo-widget.mjs', 'elo-widget.css', 'elo-conversa-contrato.mjs', 'elo-respostas-rapidas.mjs', 'elo-lisa-loja.mjs', 'lisa-core.mjs', 'lisa-social.mjs', 'lisa-loja-fatos.mjs', 'elo-visitante-motor.mjs', 'store-catalog.mjs', 'email-contact.mjs', 'email-contact.css', 'seo.css', 'store.css', 'store.mjs', 'favicon.svg'].includes(relative) || generatedPages.has(relative) || relative.startsWith('assets/') || relative.startsWith('fonts/');
    if (!publicFile || !file.startsWith(root) || !(await stat(file)).isFile()) { res.writeHead(404); return res.end('Arquivo não encontrado'); }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(await readFile(file));
  } catch { res.writeHead(404); res.end('Arquivo não encontrado'); }
});
server.listen(port, '127.0.0.1', () => console.log(`Prévia MAR: http://127.0.0.1:${port}/ e http://127.0.0.1:${port}${route}`));
