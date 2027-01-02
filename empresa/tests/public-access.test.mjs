import assert from 'node:assert/strict';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { request } from 'node:http';
import { after, before, test } from 'node:test';
import { createPreviewServer } from '../preview-server.mjs';
import { commercialPages, commercialAssetPaths } from '../public-routes.mjs';

// Lista de negócio independente da implementação do servidor: nenhuma pasta é pública por prefixo.
const approvedRoutes = [
  '/', '/empresa/', '/empresa/apresentacao/',
  '/empresa/fiscalizacao-de-obras/', '/empresa/laudos-tecnicos-e-pericias/',
  '/empresa/recuperacao-de-estruturas/', '/empresa/projetos-arquitetonicos/',
  '/empresa/projetos-estruturais/', '/empresa/execucao-de-obras-e-construcao/',
  '/empresa/reformas-e-retrofit/', '/empresa/artigos/',
  '/empresa/artigos/fissura-trinca-ou-rachadura-quando-chamar-um-engenheiro/',
  '/empresa/artigos/laudo-tecnico-de-entrega-de-apartamento/',
  '/empresa/artigos/diferenca-entre-perito-judicial-e-assistente-tecnico/',
  '/projetos-prontos/', '/projetos-prontos/residencia-esquina/',
  '/projetos-prontos/residencia-jardim/', '/projetos-prontos/casa-compacta/',
  '/projetos-prontos/edificio-brises/', '/projetos-prontos/loja-triangular/',
  '/projetos-prontos/fachada-tematica/', '/projetos-prontos/complexo-comercial/',
  '/projetos-prontos/edificio-linear/', '/projetos-prontos/praca-jardins/',
  '/projetos-prontos/praca-cobertura/', '/projetos-prontos/distrito-urbano/',
];
const unavailablePaths = [
  '/sistemas.html', '/elo.html', '/elo-telemetry-dashboard.html', '/cadista/',
  '/municipal-admin.html', '/stockfull.html', '/stock-full-app.html',
  '/relatorio-qualidade-obras/', '/relatorio-stelecom/', '/obras/',
  '/vistoria-entrega-apartamento/', '/vistoria-entrega-apartamento-trial/',
  '/api/health', '/api/elo/me', '/api/obrareport/documents', '/api/stock-full/items',
  '/backend/src/app.js', '/docs/inventario-acesso.md', '/.git/config', '/.env',
  '/empresa/build.mjs', '/empresa/public-routes.mjs', '/empresa/preview-server.mjs',
  '/empresa/tests/public-access.test.mjs', '/empresa/materiais/apresentacao-a91.pdf',
  '/empresa/materiais/contato-a91.vcf', '/assets/site-access-gate.js',
  '/assets/site-access-gate.css', '/noticias/', '/novidades/', '/agentesol/',
  '/solucoes/', '/filhos-fortes/',
];
let server;
let origin;

before(async () => {
  server = createPreviewServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  assert.equal(address.address, '127.0.0.1');
  origin = `http://127.0.0.1:${address.port}`;
});
after(async () => {
  if (!server?.listening) return;
  server.closeAllConnections();
  await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
});

function preview(pathname, options = {}) {
  // As URLs são sempre construídas neste loopback; não há redirecionamento externo nem credenciais.
  return fetch(origin + pathname, { redirect: 'manual', ...options });
}
function assertReviewHeaders(response, context) {
  assert.match(response.headers.get('x-robots-tag') || '', /noindex.*nofollow.*noarchive/, context);
  assert.equal(response.headers.get('cache-control'), 'no-store', context);
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff', context);
}
function rawPreview(pathname) {
  return new Promise((resolve, reject) => {
    const req = request(origin, { path: pathname, method: 'GET' }, res => {
      res.resume();
      res.on('end', () => resolve(res.statusCode));
    });
    req.on('error', reject);
    req.end();
  });
}

test('a política contém exatamente as 26 páginas comerciais aprovadas', () => {
  assert.equal(approvedRoutes.length, 26);
  assert.deepEqual(commercialPages.map(page => page.route).sort(), [...approvedRoutes].sort());
  assert.equal(new Set(commercialAssetPaths).size, commercialAssetPaths.length);
});

test('as 26 páginas abrem anonimamente com conteúdo e bloqueio de indexação', async t => {
  for (const route of approvedRoutes) await t.test(route, async () => {
    const response = await preview(route);
    assert.equal(response.status, 200, route);
    assertReviewHeaders(response, route);
    assert.match(response.headers.get('content-type'), /^text\/html/, route);
    const html = await response.text();
    assert.match(html, /<main\b/, route);
    assert.match(html, /<meta\s+name="robots"\s+content="noindex, nofollow, noarchive">/, route);
    assert.doesNotMatch(html, /(?:src|href)=["']\/assets\/site-access-gate\./, route);
  });
});

test('aliases index.html e sem barra redirecionam para sua página comercial', async t => {
  for (const route of approvedRoutes) await t.test(route, async () => {
    const aliases = [route === '/' ? '/index.html' : route + 'index.html'];
    if (route !== '/') aliases.push(route.slice(0, -1));
    for (const alias of aliases) {
      const response = await preview(alias + '?revisao=local');
      assert.equal(response.status, 308, alias);
      assert.equal(response.headers.get('location'), route + '?revisao=local', alias);
      assertReviewHeaders(response, alias);
      await response.arrayBuffer();
    }
  });
});

test('ferramentas, APIs, documentos e código administrativo ficam indisponíveis', async () => {
  for (const route of unavailablePaths) {
    const response = await preview(route);
    assert.equal(response.status, 404, route);
    assertReviewHeaders(response, route);
    assert.doesNotMatch(await response.text(), /<!doctype|<html|export\s|import\s|%PDF-/i, route);
  }
});

test('a autorização de um recurso não libera seu prefixo, sufixos ou caminhos codificados', async () => {
  const denied = [
    '/empresa/config.mjs/', '/empresa/config.mjs.bak', '/empresa/config.mjs/extra',
    '/empresa/assets/', '/empresa/assets/nao-aprovado.webp',
    '/empresa/assets/edificacao-em-construcao.webp.bak',
    '/empresa/fonts/', '/empresa/fonts/inter-300.woff2/extra',
    '/empresa/assets/%2e%2e%2fbuild.mjs', '/empresa/assets/%2e%2e%2f%2e%2e%2fdocs/inventario-acesso.md',
    '/%65mpresa/', '/empresa%2f', '/empresa%5cindex.html',
  ];
  for (const route of denied) assert.equal(await rawPreview(route), 404, route);
});

test('métodos de alteração são negados sem encaminhar pedidos para integrações', async () => {
  for (const method of ['POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']) {
    for (const route of ['/', '/empresa/', '/api/obrareport/reports']) {
      const response = await preview(route, { method });
      assert.equal(response.status, 405, `${method} ${route}`);
      assert.equal(response.headers.get('allow'), 'GET, HEAD');
      assertReviewHeaders(response, `${method} ${route}`);
      assert.equal(await response.text(), '');
    }
  }
});

test('HEAD mantém os cabeçalhos e não transmite o conteúdo das páginas', async () => {
  for (const route of approvedRoutes) {
    const response = await preview(route, { method: 'HEAD' });
    assert.equal(response.status, 200, route);
    assertReviewHeaders(response, route);
    assert.equal(await response.text(), '', route);
  }
});

function dependencies(text, pathname) {
  const values = [];
  if (pathname.endsWith('.css')) {
    for (const match of text.matchAll(/url\(\s*["']?([^"')\s]+)["']?\s*\)/g)) values.push(match[1]);
  } else if (pathname.endsWith('.mjs')) {
    for (const match of text.matchAll(/\b(?:import|export)\s+(?:[^'";]*?\s+from\s+)?["']([^"']+)["']/g)) values.push(match[1]);
  } else {
    for (const tag of text.matchAll(/<(?:script|link|img|source)\b[^>]*>/gi)) {
      for (const match of tag[0].matchAll(/\b(?:src|href)\s*=\s*["']([^"']+)["']/gi)) values.push(match[1]);
      for (const match of tag[0].matchAll(/\bsrcset\s*=\s*["']([^"']+)["']/gi)) {
        values.push(...match[1].split(',').map(candidate => candidate.trim().split(/\s+/)[0]));
      }
    }
  }
  return values.filter(value => /^\.?\.?\//.test(value)).map(value => new URL(value, origin + pathname).pathname);
}

test('todos os recursos e dependências locais pertencem à lista exata e respondem', async () => {
  const allowed = new Set(commercialAssetPaths);
  for (const pathname of [...approvedRoutes, ...commercialAssetPaths]) {
    const response = await preview(pathname);
    assert.equal(response.status, 200, pathname);
    assertReviewHeaders(response, pathname);
    const contentType = response.headers.get('content-type') || '';
    if (!/text\/html|text\/css|javascript/.test(contentType)) { await response.arrayBuffer(); continue; }
    const text = await response.text();
    for (const dependency of dependencies(text, pathname)) {
      assert.ok(allowed.has(dependency), `Dependência fora da lista: ${pathname} -> ${dependency}`);
    }
  }
});

test('robots e sitemaps da prévia não acrescentam áreas privadas', async () => {
  const robots = await preview('/robots.txt');
  assert.equal(robots.status, 200);
  assertReviewHeaders(robots, '/robots.txt');
  assert.match(await robots.text(), /Disallow: \/\s/);
  for (const route of ['/sitemap.xml', '/empresa/sitemap.xml']) {
    const response = await preview(route);
    assert.equal(response.status, 200, route);
    assertReviewHeaders(response, route);
    const xml = await response.text();
    const routes = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => new URL(match[1]).pathname);
    assert.deepEqual(routes.sort(), [...approvedRoutes].sort(), route);
  }
});

test('o build padrão conserva o gate nos HTMLs base de início, empresa e sistemas', async () => {
  for (const filename of ['../../index.html', '../index.html']) {
    const html = await readFile(new URL(filename, import.meta.url), 'utf8');
    assert.match(html, /<script\b[^>]*src="\/assets\/site-access-gate\.js\?v=20260710-access-v2"[^>]*defer/);
    assert.match(html, /<link\b[^>]*href="\/assets\/site-access-gate\.css\?v=20260710-access-v2"/);
  }
  const systems = await readFile(new URL('../../sistemas.html', import.meta.url), 'utf8');
  assert.match(systems, /<script\b[^>]*src="\/assets\/site-access-gate\.js\?v=20260710-access-v2"[^>]*defer/);
});
