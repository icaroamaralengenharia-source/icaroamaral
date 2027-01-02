import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { site, contact, responsible, serviceArea } from '../config.mjs';
import { commercialPages, commercialAssetPaths } from '../public-routes.mjs';
import * as catalogue from '../store-catalog.mjs';
import { renderPage } from '../build.mjs';
import { seoPages } from '../seo-render.mjs';
import { storePages } from '../store-render.mjs';

test('acesso comercial público exige opção explícita; geração padrão conserva bloqueio atual',()=>{
  for(const home of [true,false]) {
    assert.match(renderPage(home),/\/assets\/site-access-gate\.js/);
    assert.doesNotMatch(renderPage(home,null,{commercialPublic:true}),/\/assets\/site-access-gate\.(?:js|css)/);
  }
});

const baselineRevision = '121a51e68438a442f151a7c7a8514230a7029a12';
const root = new URL('../../', import.meta.url);
const rootPath = fileURLToPath(root);
const documents = new Map(await Promise.all(commercialPages.map(async page => [page.route, await readFile(new URL(page.file, root), 'utf8')])));
const permittedTypes = new Set([
  'Organization', 'Person', 'WebPage', 'AboutPage', 'CollectionPage', 'Article',
  'City', 'State', 'ContactPoint', 'OfferCatalog', 'Offer', 'Service',
  'PropertyValue', 'BreadcrumbList', 'ListItem', 'ItemList', 'Product', 'Brand',
]);
function decode(value) {
  return value.replace(/&(?:amp|lt|gt|quot|#39|#\d+|#x[\da-f]+);/gi, entity => {
    const known = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" };
    if (known[entity.toLowerCase()]) return known[entity.toLowerCase()];
    return String.fromCodePoint(parseInt(entity.slice(entity[2].toLowerCase() === 'x' ? 3 : 2, -1), entity[2].toLowerCase() === 'x' ? 16 : 10));
  });
}
function attributes(tag) {
  return Object.fromEntries([...tag.matchAll(/\b([a-z][\w:-]*)\s*=\s*(["'])([\s\S]*?)\2/gi)].map(match => [match[1].toLowerCase(), decode(match[3])]));
}
function tags(html, name) { return [...html.matchAll(new RegExp('<' + name + '\\b[^>]*>', 'gi'))].map(match => attributes(match[0])); }
function one(items, context) { assert.equal(items.length, 1, context); return items[0]; }
function ids(html) { return [...html.matchAll(/\bid\s*=\s*(["'])(.*?)\1/gi)].map(match => decode(match[2])); }
function baselineSource(filename) { return execFileSync('git', ['show', baselineRevision + ':' + filename], { cwd: rootPath, maxBuffer: 4 * 1024 * 1024 }).toString('utf8'); }
function sitemapLocations(xml) { return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => decode(match[1])); }
function canonicalRoute(pathname) { return pathname === '/index.html' ? '/' : pathname.replace(/\/index\.html$/, '/'); }

function verifyJsonLd(value, route) {
  assert.notEqual(value, null, `${route}: nó JSON-LD nulo`);
  if (typeof value !== 'object') return;
  if (Array.isArray(value)) { for (const item of value) verifyJsonLd(item, route); return; }
  if ('@type' in value) {
    const types = Array.isArray(value['@type']) ? value['@type'] : [value['@type']];
    assert.ok(types.length, `${route}: @type vazio`);
    for (const type of types) assert.ok(typeof type === 'string' && permittedTypes.has(type), `${route}: tipo JSON-LD desconhecido ${type}`);
  }
  for (const item of Object.values(value)) verifyJsonLd(item, route);
}

test('as 26 páginas geradas têm estrutura e metadados únicos e JSON-LD legível', async t => {
  assert.equal(documents.size, 26);
  const titles = new Set();
  const descriptions = new Set();
  for (const [route, html] of documents) await t.test(route, () => {
    one([...html.matchAll(/<h1\b[^>]*>[\s\S]*?<\/h1>/gi)], `${route}: um H1`);
    const title = decode(one([...html.matchAll(/<title>([\s\S]*?)<\/title>/gi)], `${route}: um title`)[1]).trim();
    assert.ok(title && !titles.has(title), `${route}: title ausente ou duplicado`);
    titles.add(title);
    const metadata = tags(html, 'meta');
    const description = one(metadata.filter(meta => meta.name === 'description'), `${route}: uma description`).content;
    assert.ok(description?.trim() && !descriptions.has(description), `${route}: description ausente ou duplicada`);
    descriptions.add(description);
    const canonical = one(tags(html, 'link').filter(link => link.rel === 'canonical'), `${route}: uma canônica`).href;
    assert.equal(canonical, site.origin + route);
    for (const property of ['og:type', 'og:locale', 'og:site_name', 'og:title', 'og:description', 'og:url', 'og:image', 'og:image:alt']) {
      assert.ok(one(metadata.filter(meta => meta.property === property), `${route}: um ${property}`).content?.trim());
    }
    assert.equal(metadata.find(meta => meta.property === 'og:url').content, canonical);
    assert.equal(metadata.find(meta => meta.property === 'og:title').content, title);
    assert.equal(metadata.find(meta => meta.property === 'og:description').content, description);
    const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].filter(match => attributes(match[1]).type === 'application/ld+json');
    for (const script of scripts) {
      const data = JSON.parse(script[2]);
      assert.equal(data['@context'], 'https://schema.org');
      verifyJsonLd(data, route);
    }
    const identifiers = ids(html);
    assert.equal(new Set(identifiers).size, identifiers.length, `${route}: IDs duplicados`);
  });
});

test('links internos e âncoras apontam para páginas e recursos comerciais existentes', () => {
  const resources = new Set(commercialAssetPaths);
  for (const [route, html] of documents) {
    for (const anchor of tags(html, 'a').filter(item => item.href)) {
      const target = new URL(anchor.href, site.origin + route);
      if (target.origin !== site.origin) continue;
      const targetRoute = canonicalRoute(target.pathname);
      assert.ok(documents.has(targetRoute) || resources.has(target.pathname), `${route}: destino interno fora da publicação ${target.pathname}`);
      if (!target.hash || !documents.has(targetRoute)) continue;
      const identifier = decodeURIComponent(target.hash.slice(1));
      assert.ok(ids(documents.get(targetRoute)).includes(identifier), `${route}: âncora ausente ${targetRoute}#${identifier}`);
    }
  }
});

test('os 11 modelos, preços, condições e referências do catálogo permanecem iguais ao baseline', async () => {
  const source = baselineSource('empresa/store-catalog.mjs').replace("import { site } from './config.mjs';", "const site = { basePath: '/' };");
  const previous = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
  assert.equal(catalogue.projects.length, 11);
  assert.deepEqual(catalogue.storeCatalog, previous.storeCatalog);
  assert.deepEqual(catalogue.exchangeReference, previous.exchangeReference);
  assert.deepEqual(catalogue.packageDisciplines, previous.packageDisciplines);
  assert.deepEqual(catalogue.storeFaq, previous.storeFaq);
  for (const project of catalogue.projects) {
    const html = documents.get(`/projetos-prontos/${project.slug}/`);
    assert.ok(html, project.slug);
    const expectedPrice = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(project.price.amount).replace(/\s/g, ' ');
    assert.ok(decode(html).replace(/\s/g, ' ').includes(expectedPrice), `${project.slug}: preço renderizado`);
  }
});

test('os contatos, privacidade do responsável e região correspondem às referências confirmadas', () => {
  assert.equal(site.origin, 'https://www.icaroamaral.com.br');
  assert.equal(contact.whatsappNumber, '5577981214968');
  assert.equal(contact.email, '');
  assert.equal(responsible.name, '');
  assert.equal(responsible.title, 'Engenheiro civil');
  assert.equal(responsible.registrationCouncil, 'CREA-BA');
  assert.equal(responsible.registration, '300016964BA');
  assert.equal(serviceArea.primary, 'Vitória da Conquista, Jequié e região');
});

test('a geração preserva a identidade A91 e o CREA sem nome, Person ou e-mail público', () => {
  const pages = [renderPage(true), renderPage(false), ...seoPages.map(page => renderPage(false, page)), ...storePages.map(page => renderPage(false, page))];
  assert.equal(pages.length, 26);
  for (const html of pages) {
    assert.match(html, /A91/);
    assert.match(html, /wa\.me\/5577981214968/);
    assert.doesNotMatch(html, /Ícaro Amaral|icaroamaralengenharia@gmail\.com|mailto:|id="emailContact"|id="emailModal"|name="author"/i);
    assert.doesNotMatch(html, /"@type"\s*:\s*"Person"|"email"\s*:/);
  }
  assert.match(pages[0], /CREA-BA 300016964BA/);
  assert.match(pages[1], /Responsável técnico: engenheiro civil/);
});

test('os preços em BTC ficam visíveis na home, catálogo e modelos com a referência existente', () => {
  const home = renderPage(true);
  const homePrices = [...home.matchAll(/<p class="commercial-project-btc">([\s\S]*?)<\/p>/g)];
  assert.equal(homePrices.length, 3);
  for (const match of homePrices) {
    assert.match(match[1], /≈ [\d.,]+ BTC/);
    assert.match(match[1], /<time datetime="2026-12-27">27\/12\/2026<\/time>/);
    assert.match(match[1], /href="\/projetos-prontos\/#cotacoes"/);
    assert.doesNotMatch(match[1], /<details/);
  }
  for (const page of storePages) {
    const priceCount = [...page.body.matchAll(/<p class="shop-price-btc">/g)].length;
    assert.equal(priceCount, page.url === new URL(catalogue.storePath, site.origin).href ? 11 : 1, page.path);
    for (const details of page.body.matchAll(/<details\b[^>]*>[\s\S]*?<\/details>/g)) assert.doesNotMatch(details[0], /shop-price-btc/);
  }
});

test('o sitemap comercial tem só as 26 rotas e o sitemap raiz preserva as publicações anteriores', async () => {
  const commercialXml = await readFile(new URL('empresa/sitemap.xml', root), 'utf8');
  const expected = commercialPages.map(page => site.origin + page.route).sort();
  assert.deepEqual(sitemapLocations(commercialXml).sort(), expected);
  const currentLocations = sitemapLocations(await readFile(new URL('sitemap.xml', root), 'utf8'));
  const previousLocations = sitemapLocations(baselineSource('sitemap.xml'));
  const outsideCommercial = url => {
    const pathname = new URL(url).pathname;
    return pathname !== '/' && !pathname.startsWith('/empresa/') && !pathname.startsWith('/projetos-prontos/');
  };
  assert.deepEqual(currentLocations.filter(outsideCommercial).sort(), previousLocations.filter(outsideCommercial).sort());
  for (const location of currentLocations) assert.doesNotMatch(new URL(location).pathname, /^\/(?:api|backend|docs|tests|sistemas\.html|elo\.html|municipal-admin\.html)(?:\/|$)/);
  for (const location of expected) assert.ok(currentLocations.includes(location), location);
});

test('HTML base de início e empresa conserva gate; a apresentação não publica instruções privadas', () => {
  for (const route of ['/', '/empresa/']) {
    const html = documents.get(route);
    one(tags(html, 'script').filter(script => /\/assets\/site-access-gate\.js\?v=/.test(script.src || '')), `${route}: um script do gate`);
    one(tags(html, 'link').filter(link => link.rel === 'stylesheet' && /\/assets\/site-access-gate\.css\?v=/.test(link.href || '')), `${route}: um CSS do gate`);
  }
  for (const [route, html] of documents) {
    assert.doesNotMatch(html, /(?:href|src)=["']\/(?:docs|backend|tests|\.git|api)\//, route);
    assert.doesNotMatch(html, /authorizationReference|approvedForPublication|inserir CNPJ/, route);
  }
});
