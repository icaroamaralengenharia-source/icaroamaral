// Temporary visitor gate. The static host still serves public files; this is not server authentication.
export const ACCESS_MODE = 'restricted';
export const GATE_VERSION = '20270102-private-v3';
export const BUSINESS_CACHE_VERSION = 'a91-private-ui-20270102-2';
export const VERIFICATION_FILE = 'google81eb777d1ef2602d.html';
const emptySitemap = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>\n';
const lockStyle = '<style data-site-access-critical>html.site-access-locked,html.site-access-locked body{overflow:hidden!important}html.site-access-locked body>*:not(.site-access-gate){visibility:hidden!important;pointer-events:none!important}</style>';
const gateMarkup = `${lockStyle}\n  <meta name="robots" content="noindex, nofollow, noarchive">\n  <link rel="stylesheet" href="/assets/site-access-gate.css?v=${GATE_VERSION}">\n  <script src="/assets/site-access-gate.js?v=${GATE_VERSION}" defer></script>\n`;

export function isRestrictedHtml(file) {
  return ACCESS_MODE === 'restricted' && /\.html$/i.test(file) && file !== VERIFICATION_FILE;
}

export function requiresAccessTransform(file) {
  return isRestrictedHtml(file) || isBusinessModule(file) || (ACCESS_MODE === 'restricted' && ['sitemap.xml', 'empresa/sitemap.xml'].includes(file));
}

const isBusinessModule = file => file.startsWith('empresa/') && file.endsWith('.mjs');
const isBusinessPage = file => file === 'index.html' || file.startsWith('empresa/') || file.startsWith('projetos-prontos/');

export function versionBusinessImports(source) {
  return source.replace(/(\bfrom\s+|\bimport\s*\(\s*|\bimport\s+)(['"])(\.[^'"\r\n]+\.mjs)(?:\?[^'"\r\n]*)?\2/g,
    (whole, prefix, quote, module) => `${prefix}${quote}${module}?v=${BUSINESS_CACHE_VERSION}${quote}`);
}

function versionBusinessAssets(html) {
  return html.replace(/((?:src|href)=["'])([^"']+\.(?:mjs|css))(?:\?[^"']*)?(["'])/gi,
    (whole, prefix, url, quote) => `${prefix}${url}?v=${BUSINESS_CACHE_VERSION}${quote}`);
}

export function restrictedHtml(html) {
  if (!/<html\b/i.test(html) || !/<head\b/i.test(html) || !/<\/head\s*>/i.test(html)) throw new Error('HTML sem estrutura para aplicar a política de acesso.');
  html = html.replace(/\s*<link\b[^>]*href=["']\/?assets\/site-access-gate\.css[^"']*["'][^>]*>/gi, '')
    .replace(/\s*<script\b[^>]*src=["']\/?assets\/site-access-gate\.js[^"']*["'][^>]*>\s*<\/script>/gi, '')
    .replace(/\s*<meta\b(?=[^>]*\bname\s*=\s*["']robots["'])[^>]*>/gi, '')
    .replace(/\s*<style\b[^>]*data-site-access-critical[^>]*>[\s\S]*?<\/style>/gi, '');
  html = html.replace(/<html\b([^>]*)>/i, (whole, attributes) => {
    const classAttribute = /\bclass\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i;
    if (!classAttribute.test(attributes)) return `<html${attributes} class="site-access-locked">`;
    attributes = attributes.replace(classAttribute, (match, double, single, unquoted) => {
      const classes = new Set((double ?? single ?? unquoted).split(/\s+/).filter(Boolean));
      classes.add('site-access-locked');
      return `class="${[...classes].join(' ')}"`;
    });
    return `<html${attributes}>`;
  });
  // Put the critical lock first so the body is hidden before application scripts run.
  html = html.replace(/(<head\b[^>]*>)\s*/i, '$1');
  html = html.replace(/(<head\b[^>]*>)/i, `$1\n  ${gateMarkup}`);
  return html;
}

export function accessTransformedBytes(file, bytes) {
  if (isRestrictedHtml(file)) {
    let html = bytes.toString('utf8');
    if (isBusinessPage(file)) html = versionBusinessAssets(html);
    return Buffer.from(restrictedHtml(html));
  }
  if (isBusinessModule(file)) return Buffer.from(versionBusinessImports(bytes.toString('utf8')));
  if (ACCESS_MODE === 'restricted' && ['sitemap.xml', 'empresa/sitemap.xml'].includes(file)) return Buffer.from(emptySitemap);
  return bytes;
}
