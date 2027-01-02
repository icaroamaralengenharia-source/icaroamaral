import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { accessTransformedBytes, restrictedHtml, GATE_VERSION, VERIFICATION_FILE, isRestrictedHtml, BUSINESS_CACHE_VERSION } from './access-policy.mjs';
const source = '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Teste</title></head><body><main>Conteúdo</main></body></html>';

test('a publicação restrita aplica bloqueio inicial, noindex e as importações antes dos módulos', () => {
  const html = restrictedHtml(source);
  assert.match(html, /<html[^>]+class="site-access-locked"/);
  assert.match(html, /name="robots" content="noindex, nofollow, noarchive"/);
  assert.ok(html.includes('/assets/site-access-gate.js?v=' + GATE_VERSION));
  assert.ok(html.includes('data-site-access-critical'));
  assert.ok(html.includes('<main>Conteúdo</main>'));
});

test('normalização é idempotente e preserva classes existentes', () => {
  const html = restrictedHtml(source.replace('<html lang="pt-BR">', '<html lang="pt-BR" class="tema">'));
  assert.match(html, /class="tema site-access-locked"/);
  assert.equal(restrictedHtml(html), html);
  assert.equal((html.match(/site-access-gate\.js/g) || []).length, 1);
});

test('a verificação do buscador permanece byte a byte e recursos binários não são transformados', () => {
  const verification = Buffer.from('google-site-verification: exemplo');
  assert.equal(accessTransformedBytes(VERIFICATION_FILE, verification), verification);
  const binary = Buffer.from([0, 255, 1]);
  assert.equal(accessTransformedBytes('empresa/assets/exemplo.webp', binary), binary);
});

test('todas as entradas HTML do manifesto ficam restritas exceto a verificação', async () => {
  const manifest = JSON.parse(await readFile(new URL('../pages-public-files.json', import.meta.url), 'utf8'));
  const htmls = manifest.files.filter(file => file.endsWith('.html'));
  assert.equal(htmls.filter(isRestrictedHtml).length, htmls.length - 1);
  assert.deepEqual(htmls.filter(file => !isRestrictedHtml(file)), [VERIFICATION_FILE]);
});

test('sitemaps ficam temporariamente sem URLs durante o acesso restrito', () => {
  for (const file of ['sitemap.xml', 'empresa/sitemap.xml']) {
    assert.doesNotMatch(accessTransformedBytes(file, Buffer.from('<urlset><url><loc>https://exemplo/</loc></url></urlset>')).toString(), /<loc>/);
  }
});

test('HTML sem estrutura é rejeitado em vez de ser publicado sem gate', () => {
  assert.throws(() => restrictedHtml('<main>isolado</main>'));
});

test('a nova configuração comercial recebe versão em toda a cadeia de módulos', () => {
  const module = 'import { site } from "./config.mjs";\nconst facts = () => import("./lisa-loja-fatos.mjs");';
  const updated = accessTransformedBytes('empresa/app.mjs', Buffer.from(module)).toString();
  assert.ok(updated.includes(`./config.mjs?v=${BUSINESS_CACHE_VERSION}`));
  assert.ok(updated.includes(`./lisa-loja-fatos.mjs?v=${BUSINESS_CACHE_VERSION}`));
  assert.equal(accessTransformedBytes('empresa/app.mjs', Buffer.from(updated)).toString(), updated);
  const official = Buffer.from('import "./elo-voice-client.js";');
  assert.equal(accessTransformedBytes('elo.html.js', official), official);
});
