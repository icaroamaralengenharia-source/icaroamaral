// Fonte de build, excluída da distribuição pública. Somente casos aprovados.
// Campos e procedimento de autorização: docs/manutencao-comercial.md.
export const cases = [];

const escape = value => String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
export function renderAuthorizedCases(asset) {
  const approved = cases.filter(item => item?.approvedForPublication === true);
  if (!approved.length) return '';
  const required = ['title', 'problem', 'context', 'participation', 'procedure', 'delivery', 'kind'];
  for (const item of approved) {
    if (required.some(field => typeof item[field] !== 'string' || !item[field].trim()) || !item.authorizationReference) {
      throw new Error('Caso aprovado sem informação verificável suficiente.');
    }
    for (const image of item.images || []) {
      if (!/^\.\/assets\/[a-z0-9/_-]+\.(?:webp|png|jpe?g)$/.test(image.src) || !image.alt || !image.caption) throw new Error('Imagem de caso precisa de ativo autorizado e legenda.');
    }
  }
  return `<section class="commercial-section" id="atuacao" aria-labelledby="casesTitle"><p class="eyebrow">Atuação documentada</p><h2 id="casesTitle">Casos e participação técnica</h2><div class="commercial-cases">${approved.map(item => `<article class="commercial-case"><p class="eyebrow">${escape(item.kind)}</p><h3>${escape(item.title)}</h3><dl>${[['Situação', item.problem], ['Contexto', item.context], ['Participação', item.participation], ['Procedimento', item.procedure], ['Entrega', item.delivery]].map(([label,value])=>`<dt>${label}</dt><dd>${escape(value)}</dd>`).join('')}</dl>${(item.images || []).map(image=>`<figure><img src="${escape(asset(image.src))}" alt="${escape(image.alt)}" loading="lazy" decoding="async"><figcaption>${escape(image.caption)}</figcaption></figure>`).join('')}</article>`).join('')}</div></section>`;
}
