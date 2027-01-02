import http from 'node:http';
import { readFile, lstat, realpath } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { commercialPages, commercialAssetPaths, reviewMarkup, commercialSitemap } from './public-routes.mjs';

const root = fileURLToPath(new URL('../',import.meta.url));
const pages = new Map(commercialPages.map(page=>[page.route,page.file]));
const assets = new Set(commercialAssetPaths);
const types = { '.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.ttf':'font/ttf','.woff2':'font/woff2','.xml':'application/xml; charset=utf-8','.txt':'text/plain; charset=utf-8' };
export function createPreviewServer({ baseline=false, baselineRevision='121a51e68438a442f151a7c7a8514230a7029a12' }={}) {
  if (!/^[a-f0-9]{40}$/.test(baselineRevision)) throw new Error('Referência de comparação inválida.');
  return http.createServer(async(req,res)=>{
    res.setHeader('Cache-Control','no-store');
    res.setHeader('X-Robots-Tag','noindex, nofollow, noarchive');
    res.setHeader('X-Content-Type-Options','nosniff');
    try {
      if (!['GET','HEAD'].includes(req.method)) { res.writeHead(405,{Allow:'GET, HEAD'}); return res.end(); }
      const url = new URL(req.url,'http://127.0.0.1');
      const route = url.pathname;
      if (route === '/robots.txt') { res.writeHead(200,{'Content-Type':'text/plain; charset=utf-8'}); return res.end(req.method==='HEAD'?'':'User-agent: *\nDisallow: /\n'); }
      if (['/sitemap.xml','/empresa/sitemap.xml'].includes(route)) { res.writeHead(200,{'Content-Type':types['.xml']}); return res.end(req.method==='HEAD'?'':commercialSitemap()); }
      for (const [canonical] of pages) {
        if (route === (canonical==='/'?'/index.html':canonical+'index.html') || canonical!=='/' && route===canonical.slice(0,-1)) {
          res.writeHead(308,{Location:canonical+url.search}); return res.end();
        }
      }
      const filename = pages.get(route) || (assets.has(route)?route.slice(1):null);
      if (!filename) { res.writeHead(404); return res.end('Rota não disponível nesta prévia comercial.'); }
      const file = path.resolve(root,filename);
      const actualRoot = await realpath(root);
      const actualFile = await realpath(file);
      if (!actualFile.startsWith(actualRoot+path.sep) || (await lstat(file)).isSymbolicLink() || !(await lstat(file)).isFile()) throw new Error('Arquivo fora da política.');
      let bytes;
      if (baseline && /\.(?:html|mjs|css)$/.test(filename)) {
        bytes=execFileSync('git',['show',baselineRevision+':'+filename.replaceAll('\\','/')],{cwd:root,maxBuffer:4*1024*1024,stdio:['ignore','pipe','ignore']});
      } else bytes=await readFile(file);
      if (pages.has(route)) bytes=reviewMarkup(bytes.toString('utf8'),route);
      res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});
      res.end(req.method==='HEAD'?'':bytes);
    } catch { res.writeHead(404); res.end('Arquivo não disponível nesta prévia comercial.'); }
  });
}
export function runPreview() {
  const selected=process.argv.find(arg=>arg.startsWith('--port='))?.slice(7);
  const port=Number(selected||process.env.MAR_PORT||5527);
  if(!Number.isInteger(port)||port<1024||port>65535) throw new Error('Porta local inválida.');
  const server=createPreviewServer({baseline:process.argv.includes('--before')});
  server.listen(port,'127.0.0.1',()=>console.log(`Prévia comercial ${process.argv.includes('--before')?'anterior':'revisada'}: http://127.0.0.1:${port}/`));
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) runPreview();
