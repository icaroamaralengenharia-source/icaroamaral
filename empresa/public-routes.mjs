import { site, images, portfolio } from './config.mjs';
import { projects } from './store-catalog.mjs';

// Política explícita da revisão comercial. Acrescentar uma rota exige revisão.
export const commercialPages = Object.freeze([
  ['/', 'index.html', 'institucional'],
  ['/empresa/', 'empresa/index.html', 'institucional'],
  ['/empresa/fiscalizacao-de-obras/', 'empresa/fiscalizacao-de-obras/index.html', 'servico'],
  ['/empresa/laudos-tecnicos-e-pericias/', 'empresa/laudos-tecnicos-e-pericias/index.html', 'servico'],
  ['/empresa/recuperacao-de-estruturas/', 'empresa/recuperacao-de-estruturas/index.html', 'servico'],
  ['/empresa/projetos-arquitetonicos/', 'empresa/projetos-arquitetonicos/index.html', 'servico'],
  ['/empresa/projetos-estruturais/', 'empresa/projetos-estruturais/index.html', 'servico'],
  ['/empresa/execucao-de-obras-e-construcao/', 'empresa/execucao-de-obras-e-construcao/index.html', 'servico'],
  ['/empresa/reformas-e-retrofit/', 'empresa/reformas-e-retrofit/index.html', 'servico'],
  ['/empresa/apresentacao/', 'empresa/apresentacao/index.html', 'institucional'],
  ['/empresa/artigos/', 'empresa/artigos/index.html', 'editorial-comercial'],
  ['/empresa/artigos/fissura-trinca-ou-rachadura-quando-chamar-um-engenheiro/', 'empresa/artigos/fissura-trinca-ou-rachadura-quando-chamar-um-engenheiro/index.html', 'editorial-comercial'],
  ['/empresa/artigos/laudo-tecnico-de-entrega-de-apartamento/', 'empresa/artigos/laudo-tecnico-de-entrega-de-apartamento/index.html', 'editorial-comercial'],
  ['/empresa/artigos/diferenca-entre-perito-judicial-e-assistente-tecnico/', 'empresa/artigos/diferenca-entre-perito-judicial-e-assistente-tecnico/index.html', 'editorial-comercial'],
  ['/projetos-prontos/', 'projetos-prontos/index.html', 'catalogo'],
  ...['residencia-esquina','residencia-jardim','casa-compacta','edificio-brises','loja-triangular','fachada-tematica','complexo-comercial','edificio-linear','praca-jardins','praca-cobertura','distrito-urbano'].map(slug => [`/projetos-prontos/${slug}/`, `projetos-prontos/${slug}/index.html`, 'modelo']),
].map(([route,file,kind])=>Object.freeze({route,file,kind})));

export const guardedCommercialRoutes = new Set(['/', '/empresa/']);
export function preservedGateMarkup(route) {
  return guardedCommercialRoutes.has(route) ? '\n  <link rel="stylesheet" href="/assets/site-access-gate.css?v=20260710-access-v2">\n  <script src="/assets/site-access-gate.js?v=20260710-access-v2" defer></script>' : '';
}

const modules = ['app.mjs','config.mjs','lead-request.mjs','commercial-events.mjs','elo-widget.mjs','elo-conversa-contrato.mjs','elo-respostas-rapidas.mjs','elo-lisa-loja.mjs','lisa-core.mjs','lisa-social.mjs','lisa-loja-fatos.mjs','elo-visitante-motor.mjs','store-catalog.mjs','email-contact.mjs','store.mjs'];
const styles = ['styles.css','business-card.css','portfolio.css','commercial.css','elo-widget.css','email-contact.css','seo.css','store.css'];
const publicAssets = new Set([...modules,...styles,'favicon.svg','fonts/fonts.css','fonts/optimized.css','fonts/LICENSE-inter.txt','fonts/LICENSE-montserrat.txt'].map(file=>'/empresa/'+file));
for (const family of ['inter','montserrat']) for (const weight of family === 'inter' ? [300,400,500] : [200,300,400,500]) {
  for (const extension of ['ttf','woff2']) publicAssets.add(`/empresa/fonts/${family}-${weight}.${extension}`);
}
function allowImage(value) {
  if (!value) return;
  const url = new URL(value, site.origin+'/empresa/');
  if (url.origin !== site.origin || !/^\/empresa\/assets\/[a-z0-9/_-]+\.(?:webp|png|jpe?g)$/i.test(url.pathname)) throw new Error('Ativo comercial fora da política pública: '+url.pathname);
  publicAssets.add(url.pathname);
}
for (const item of Object.values(images)) {
  allowImage(item.src);
  for (const candidate of item.srcset?.split(',') || []) allowImage(candidate.trim().split(/\s+/)[0]);
}
for (const item of portfolio) allowImage(item.src);
for (const item of projects) for (const image of item.previewImages || []) { allowImage(image.src); allowImage(image.thumbnail?.src); }
for (const name of ['panorama-arquitetonico-768.webp','panorama-arquitetonico-1536.webp']) allowImage('./assets/'+name);
export const commercialAssetPaths = Object.freeze([...publicAssets].sort());

export function reviewMarkup(html, route) {
  if (!commercialPages.some(page=>page.route===route)) throw new Error('Rota de revisão não aprovada.');
  // Exceção apenas na resposta das rotas enumeradas. Os arquivos de produção preservam o gate.
  html = html.replace(/\s*<link\b[^>]*href=["']\/assets\/site-access-gate\.css[^"']*["'][^>]*>/gi,'')
    .replace(/\s*<script\b[^>]*src=["']\/assets\/site-access-gate\.js[^"']*["'][^>]*>\s*<\/script>/gi,'');
  html = html.replace(/\s*<meta\b[^>]*name=["']robots["'][^>]*>/gi,'');
  return html.replace('</head>','  <meta name="robots" content="noindex, nofollow, noarchive">\n</head>');
}
export function commercialSitemap() {
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+commercialPages.map(page=>`  <url><loc>${site.origin+page.route}</loc></url>`).join('\n')+'\n</urlset>\n';
}
