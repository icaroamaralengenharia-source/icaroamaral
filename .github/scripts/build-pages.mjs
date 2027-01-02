import { readFile, writeFile, mkdir, readdir, lstat, realpath, copyFile } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ACCESS_MODE, requiresAccessTransform, accessTransformedBytes, isRestrictedHtml } from './access-policy.mjs';

export const root = fileURLToPath(new URL('../../', import.meta.url));
const policyFile = path.join(root, '.github/pages-public-files.json');
const privatePrefixes = ['.git', '.github', 'backend', 'docs', 'qa', 'qa-artifacts', 'tests', 'scripts', 'tools', 'android-elo', 'apps-script-versionado', 'config', 'empresa/materiais', 'empresa/tests', 'relatorio-stelecom/output'];
const legalText = new Set(['empresa/FONT-CREDITS.md', 'empresa/fonts/LICENSE-inter.txt', 'empresa/fonts/LICENSE-montserrat.txt', 'relatorio-qualidade-obras/xlsx.LICENSE.txt', 'relatorio-qualidade-obras/offline-media/classical/ATTRIBUTION.md', 'relatorio-qualidade-obras/offline-media/classical/SHA256SUMS.txt']);
const specialFiles = new Set(['CNAME', '.nojekyll', 'robots.txt']);
const runtimeExtensions = new Set(['.html', '.js', '.mjs', '.css', '.json', '.webmanifest', '.xml', '.svg', '.png', '.jpg', '.jpeg', '.webp', '.gif', '.ico', '.ttf', '.woff', '.woff2', '.mp3', '.ogg', '.oga', '.opus', '.wav', '.mp4', '.webm']);
const buildSources = new Set(['empresa/build.mjs', 'empresa/preview.mjs', 'empresa/preview-server.mjs', 'empresa/export-review.mjs', 'empresa/public-routes.mjs', 'empresa/seo-content.mjs', 'empresa/seo-render.mjs', 'empresa/store-render.mjs', 'empresa/commercial-render.mjs', 'empresa/cases.mjs', 'empresa/email-markup.mjs']);
const requiredEntries = ['index.html', 'empresa/index.html', 'empresa/apresentacao/index.html', 'empresa/sitemap.xml', 'empresa/commercial.css', 'empresa/commercial-events.mjs', 'empresa/lead-request.mjs', 'projetos-prontos/index.html', 'elo.html', 'sistemas.html', 'CNAME', '.nojekyll', 'robots.txt', 'sitemap.xml'];
const isWithin = (parent, child) => child.startsWith(parent + path.sep);

export function validateManifest(manifest) {
  if (manifest?.schemaVersion !== 1 || !Array.isArray(manifest.files) || !manifest.files.length) throw new Error('Manifesto público inválido.');
  const seen = new Set();
  for (const file of manifest.files) {
    if (typeof file !== 'string' || !file || file.includes('\\') || /[%?#\u0000-\u001f]/.test(file) || path.posix.isAbsolute(file) || /^[a-z]:/i.test(file) || file.split('/').some(part => !part || part === '.' || part === '..')) throw new Error('Caminho público inválido: ' + String(file));
    const key = file.toLowerCase();
    if (seen.has(key)) throw new Error('Entrada duplicada no manifesto: ' + file);
    seen.add(key);
    if (privatePrefixes.some(prefix => key === prefix || key.startsWith(prefix + '/'))) throw new Error('Prefixo privado no manifesto: ' + file);
    if (/(?:^|\/)\.env(?:\.|$)/i.test(file) || /(?:^|\/)(?:package(?:-lock)?\.json|(?:vite|playwright)\.config\.[^/]+)$/i.test(file) || /\.(?:test|spec)\.[^/]+$/i.test(file) || buildSources.has(key)) throw new Error('Fonte interna no manifesto: ' + file);
    if (legalText.has(file) || specialFiles.has(file) || file === 'filhos-fortes/filhos-fortes.pdf') continue;
    if (!runtimeExtensions.has(path.posix.extname(file).toLowerCase())) throw new Error('Tipo não autorizado no manifesto: ' + file);
  }
  for (const required of requiredEntries) if (!manifest.files.includes(required)) throw new Error('Entrada obrigatória ausente: ' + required);
  return manifest.files;
}

async function assertRegularSource(file, actualRoot) {
  let current = root;
  for (const segment of file.split('/')) {
    current = path.join(current, segment);
    const info = await lstat(current);
    if (info.isSymbolicLink()) throw new Error('Link simbólico não autorizado: ' + file);
  }
  if (!(await lstat(current)).isFile() || !isWithin(actualRoot, await realpath(current))) throw new Error('Arquivo fora da raiz ou não regular: ' + file);
  return current;
}

async function sha256(file) {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  return hash.digest('hex');
}

async function listFiles(folder, prefix = '') {
  const result = [];
  for (const entry of await readdir(folder, { withFileTypes: true })) {
    if (entry.isSymbolicLink()) throw new Error('Link simbólico no artefato.');
    const relative = prefix + entry.name;
    if (entry.isDirectory()) result.push(...await listFiles(path.join(folder, entry.name), relative + '/'));
    else if (entry.isFile()) result.push(relative);
    else throw new Error('Objeto não regular no artefato.');
  }
  return result.sort();
}

export async function buildPages({ output = '_site', receipt, validateOnly = false } = {}) {
  const manifest = JSON.parse(await readFile(policyFile, 'utf8'));
  const files = validateManifest(manifest);
  if (validateOnly) return { status: 'manifest-valid', files: files.length, sourceRevision: manifest.sourceRevision };
  const target = path.resolve(root, output);
  if (target === root || isWithin(target, root) || privatePrefixes.some(prefix => target === path.resolve(root, prefix) || isWithin(path.resolve(root, prefix), target)) || files.some(file => target === path.resolve(root, file) || isWithin(target, path.resolve(root, file)))) throw new Error('Destino de publicação inválido.');
  const receiptPath = path.resolve(root, receipt || target + '.receipt.json');
  if (receiptPath === target || isWithin(target, receiptPath)) throw new Error('Recibo não pode entrar no artefato público.');
  const actualRoot = await realpath(root);
  const sources = [];
  for (const file of files) sources.push(await assertRegularSource(file, actualRoot));
  try {
    const info = await lstat(target);
    if (info.isSymbolicLink() || !info.isDirectory() || (await readdir(target)).length) throw new Error('O destino deve ser novo ou um diretório vazio, sem links simbólicos.');
  } catch (error) { if (error.code !== 'ENOENT') throw error; }
  await mkdir(target, { recursive: true });
  const targetParent = await realpath(path.dirname(target));
  if ((await realpath(target)) !== path.join(targetParent, path.basename(target))) throw new Error('Destino resolvido por link simbólico.');
  const evidence = [];
  for (let index = 0; index < files.length; index++) {
    const file = files[index];
    const destination = path.join(target, file);
    await mkdir(path.dirname(destination), { recursive: true });
    const before = await sha256(sources[index]);
    let expected = before;
    if (requiresAccessTransform(file)) {
      const bytes = accessTransformedBytes(file, await readFile(sources[index]));
      await writeFile(destination, bytes);
      expected = createHash('sha256').update(bytes).digest('hex');
    } else {
      await copyFile(sources[index], destination);
    }
    const after = await sha256(destination);
    if (expected !== after) throw new Error('Conteúdo não corresponde à política de publicação: ' + file);
    evidence.push({ file, bytes: (await lstat(destination)).size, sha256: after, sourceSha256: before, transformed: before !== after });
  }
  const actualFiles = await listFiles(target);
  if (JSON.stringify(actualFiles) !== JSON.stringify([...files].sort())) throw new Error('O artefato difere da lista explícita.');
  const result = { status: 'passed', generatedAt: new Date().toISOString(), sourceRevision: process.env.GITHUB_SHA || manifest.sourceRevision, policyBaseline: manifest.sourceRevision, accessMode: ACCESS_MODE, restrictedPages: files.filter(isRestrictedHtml).length, output: target, files: evidence.length, bytes: evidence.reduce((sum, file) => sum + file.bytes, 0), contents: evidence };
  await mkdir(path.dirname(receiptPath), { recursive: true });
  await writeFile(receiptPath, JSON.stringify(result, null, 2) + '\n', { flag: 'wx' });
  return { status: result.status, files: result.files, restrictedPages: result.restrictedPages, accessMode: result.accessMode, bytes: result.bytes, output: target, receipt: receiptPath };
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  const args = process.argv.slice(2);
  const unknown = args.filter(arg => arg !== '--validate-manifest' && !arg.startsWith('--output=') && !arg.startsWith('--receipt='));
  if (unknown.length) throw new Error('Argumento desconhecido: ' + unknown[0]);
  const value = prefix => args.find(arg => arg.startsWith(prefix))?.slice(prefix.length);
  const result = await buildPages({ output: value('--output=') || '_site', receipt: value('--receipt='), validateOnly: args.includes('--validate-manifest') });
  console.log(JSON.stringify(result));
}
