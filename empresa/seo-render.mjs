import { site, contact, whatsappUrl } from './config.mjs';
import { servicePages, articlePages } from './seo-content.mjs';

const escape = value => String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
const basePath = site.basePath.replace(/\/?$/, '/');
const companyPath = basePath + site.route.replace(/^\/+|\/+$/g, '') + '/';
const absolute = path => new URL(path, site.origin).href;
const companyUrl = absolute(companyPath);
const articlesPath = companyPath + 'artigos/';
const organizationId = companyUrl + '#organizacao';
const responsibleId = companyUrl + '#responsavel-tecnico';
const registration = '300016964BA';
const serviceLabels = {
  'recuperacao-de-estruturas': 'Recuperação de estruturas',
  'laudos-tecnicos-e-pericias': 'Laudos técnicos e perícias',
  'projetos-arquitetonicos': 'Projetos arquitetônicos',
  'fiscalizacao-de-obras': 'Fiscalização de obras',
  'execucao-de-obras-e-construcao': 'Execução de obras e construção',
  'reformas-e-retrofit': 'Reformas e retrofit',
  'projetos-estruturais': 'Projetos estruturais',
};
const serviceUrl = slug => absolute(companyPath + slug + '/');
const articleUrl = slug => absolute(articlesPath + slug + '/');
const titleFor = page => page.h1 || page.title;
const labelFor = page => serviceLabels[page.slug] || titleFor(page);
const areaServed = [
  { '@type': 'Country', name: 'Brasil' },
  { '@type': 'City', name: 'Vitória da Conquista', containedInPlace: { '@type': 'State', name: 'Bahia' } },
  { '@type': 'City', name: 'Jequié', containedInPlace: { '@type': 'State', name: 'Bahia' } },
];

const servicesBySlug = new Map(servicePages.map(page => [page.slug, page]));
for (const page of [...servicePages, ...articlePages]) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(page.slug)) throw new Error('Slug de SEO inválido: ' + page.slug);
  if (!page.title || !page.description || !titleFor(page)) throw new Error('Metadados incompletos: ' + page.slug);
  for (const slug of page.relatedServices || []) {
    if (!servicesBySlug.has(slug)) throw new Error('Serviço relacionado inválido em ' + page.slug + ': ' + slug);
  }
}

const organization = {
  '@type': 'Organization',
  '@id': organizationId,
  name: site.brand,
  url: companyUrl,
  description: site.description,
  email: contact.email,
  telephone: '+' + contact.whatsappNumber,
  areaServed,
  contactPoint: {
    '@type': 'ContactPoint',
    contactType: 'Atendimento comercial',
    telephone: '+' + contact.whatsappNumber,
    email: contact.email,
    url: whatsappUrl(),
    availableLanguage: 'pt-BR',
  },
  hasOfferCatalog: {
    '@type': 'OfferCatalog',
    name: 'Serviços de engenharia e arquitetura',
    itemListElement: servicePages.map(page => ({
      '@type': 'Offer',
      itemOffered: { '@type': 'Service', '@id': serviceUrl(page.slug) + '#servico', name: labelFor(page), url: serviceUrl(page.slug), areaServed },
    })),
  },
};
const responsible = {
  '@type': 'Person',
  '@id': responsibleId,
  jobTitle: 'Responsável técnico',
  affiliation: { '@id': organizationId },
  identifier: { '@type': 'PropertyValue', propertyID: 'CREA-BA', value: registration },
};

function breadcrumbs(items) {
  return `<nav class="seo-breadcrumbs" aria-label="Navegação estrutural"><ol>${items.map((item, index) => `<li>${index === items.length - 1 ? `<span aria-current="page">${escape(item.name)}</span>` : `<a href="${escape(item.url)}">${escape(item.name)}</a>`}</li>`).join('')}</ol></nav>`;
}

function breadcrumbSchema(items, url) {
  return { '@type': 'BreadcrumbList', '@id': url + '#navegacao', itemListElement: items.map((item, index) => ({ '@type': 'ListItem', position: index + 1, name: item.name, item: item.url })) };
}

function graphFor(url, page, items, entity = null) {
  const webPage = {
    '@type': entity?.['@type'] === 'Article' ? 'WebPage' : url === companyUrl ? 'AboutPage' : 'WebPage',
    '@id': url + '#pagina',
    url,
    name: page.title,
    description: page.description,
    inLanguage: 'pt-BR',
    about: { '@id': organizationId },
    mainEntity: { '@id': entity ? entity['@id'] : organizationId },
    breadcrumb: { '@id': url + '#navegacao' },
  };
  return { '@context': 'https://schema.org', '@graph': [organization, responsible, webPage, breadcrumbSchema(items, url), ...(entity ? [entity] : [])] };
}

function renderSections(sections = []) {
  return sections.map(section => `<section class="seo-section"><h2>${escape(section.heading)}</h2>${(section.paragraphs || []).map(paragraph => `<p>${escape(paragraph)}</p>`).join('')}${section.items?.length ? `<ul>${section.items.map(item => `<li>${escape(item)}</li>`).join('')}</ul>` : ''}</section>`).join('\n');
}

function renderFaq(faqs = []) {
  return faqs.length ? `<section class="seo-section seo-faq" aria-labelledby="faqTitle"><h2 id="faqTitle">Perguntas frequentes</h2>${faqs.map(faq => `<details><summary>${escape(faq.question)}</summary><p>${escape(faq.answer)}</p></details>`).join('')}</section>` : '';
}

function renderSources(sources = []) {
  return sources.length ? `<section class="seo-section seo-sources"><h2>Fontes e referências</h2><ul>${sources.map(source => {
    const url = new URL(source.url);
    if (!['https:', 'http:'].includes(url.protocol)) throw new Error('Protocolo de fonte inválido: ' + source.url);
    return `<li><a href="${escape(url.href)}" target="_blank" rel="noopener noreferrer">${escape(source.title)}</a></li>`;
  }).join('')}</ul></section>` : '';
}

function credential() {
  return `<p class="seo-credential">CREA-BA do responsável técnico: <strong>${escape(registration)}</strong>.</p>`;
}

function callToAction(topic) {
  const href = whatsappUrl('Olá! Gostaria de conversar com a ' + site.brand + ' sobre ' + topic + '.');
  return `<section class="seo-section seo-cta"><h2>Converse com o escritório</h2><p>Conte o serviço de que precisa, a cidade e as informações disponíveis. O escritório avaliará o escopo da sua solicitação.</p><a class="button-primary" href="${escape(href)}" target="_blank" rel="noopener noreferrer">Falar no WhatsApp</a>${credential()}<a class="text-link" href="${escape(companyPath)}">Voltar para a empresa</a></section>`;
}

function serviceCards(pages = servicePages) {
  return `<div class="seo-grid">${pages.map(page => `<article class="seo-article-card"><h3><a href="${escape(serviceUrl(page.slug))}">${escape(labelFor(page))}</a></h3><p>${escape(page.description)}</p><a class="text-link" href="${escape(serviceUrl(page.slug))}">Conhecer o serviço<span class="seo-sr-only">: ${escape(labelFor(page))}</span></a></article>`).join('')}</div>`;
}

function articleCards(pages = articlePages) {
  return `<div class="seo-grid">${pages.map(page => `<article class="seo-article-card"><h3><a href="${escape(articleUrl(page.slug))}">${escape(titleFor(page))}</a></h3><p>${escape(page.description)}</p><a class="text-link" href="${escape(articleUrl(page.slug))}">Ler o guia<span class="seo-sr-only">: ${escape(titleFor(page))}</span></a></article>`).join('')}</div>`;
}

const companyTitle = 'Engenharia em Vitória da Conquista - BA | A91';
const companyDescription = 'Laudos, projetos estruturais e arquitetônicos, fiscalização e gestão de obras, recuperação estrutural, reformas e retrofit em Vitória da Conquista e região.';
const companyCrumbs = [{ name: 'Início', url: absolute(basePath) }, { name: 'Empresa', url: companyUrl }];

export const companyMeta = { title: companyTitle, description: companyDescription, url: companyUrl, jsonld: graphFor(companyUrl, { title: companyTitle, description: companyDescription }, companyCrumbs) };
export const companyIntro = `<section class="seo-section seo-company-intro" aria-labelledby="companyServicesTitle"><h2 id="companyServicesTitle">Engenharia para Vitória da Conquista, Jequié e região</h2><p>A ${escape(site.brand)} oferece fiscalização e acompanhamento de obras, gestão e controle físico-financeiro, laudos periciais, projetos estruturais e arquitetônicos, recuperação estrutural, execução de obras, construção, reformas e retrofit.</p><p>Atendemos Vitória da Conquista, Jequié e região, com atuação em todo o Brasil. Conheça os escopos de contratação e converse com o escritório sobre a sua necessidade.</p></section>`;
export const companySections = `<section id="servicos-detalhados" class="seo-section"><h2>Serviços para o seu imóvel e sua obra</h2><p>Consulte as páginas de cada serviço para conhecer os possíveis escopos, os entregáveis e as perguntas frequentes. A proposta define as etapas que serão contratadas.</p>${serviceCards()}</section><section class="seo-section"><h2>Guias de engenharia e arquitetura</h2><p>Informações para entender sua necessidade e preparar a conversa com o escritório.</p>${articleCards()}<a class="text-link" href="${escape(articlesPath)}">Ver todos os artigos</a></section><section class="seo-section seo-credentials"><h2>Responsabilidade técnica</h2>${credential()}<p>O escopo e os documentos aplicáveis ao serviço são definidos na proposta de contratação.</p></section>`;

const serviceEntries = servicePages.map(page => {
  const url = serviceUrl(page.slug);
  const crumbs = [...companyCrumbs, { name: labelFor(page), url }];
  const entity = { '@type': 'Service', '@id': url + '#servico', name: labelFor(page), serviceType: labelFor(page), description: page.description, url, provider: { '@id': organizationId }, areaServed };
  const related = [...new Set(page.relatedServices || [])].filter(slug => slug !== page.slug).map(slug => servicesBySlug.get(slug));
  const guides = articlePages.filter(article => (article.relatedServices || []).includes(page.slug));
  const requestHref = whatsappUrl('Olá! Gostaria de conversar com a ' + site.brand + ' sobre ' + labelFor(page).toLowerCase() + '.');
  return {
    path: page.slug + '/index.html', assetBase: '../', title: page.title, description: page.description, url,
    body: `${breadcrumbs(crumbs)}<header class="seo-hero"><p class="eyebrow">Serviços de engenharia e arquitetura</p><h1>${escape(titleFor(page))}</h1><p>${escape(page.lead)}</p><p><a class="text-link" href="${escape(requestHref)}" target="_blank" rel="noopener noreferrer">Solicitar proposta para ${escape(labelFor(page).toLowerCase())}</a></p></header>${renderSections(page.sections)}${renderFaq(page.faqs)}${callToAction(labelFor(page).toLowerCase())}${renderSources(page.sources)}${guides.length ? `<section class="seo-section"><h2>Guias relacionados</h2>${articleCards(guides)}</section>` : ''}${related.length ? `<section class="seo-section"><h2>Outros serviços do escritório</h2>${serviceCards(related)}</section>` : ''}`,
    jsonld: graphFor(url, page, crumbs, entity),
  };
});

const articlesTitle = 'Artigos e guias de engenharia | A91';
const articlesDescription = 'Guias sobre fissuras, vistoria de entrega de apartamento e perícias de engenharia. Orientações da A91 para preparar sua contratação.';
const articlesUrl = absolute(articlesPath);
const articlesCrumbs = [...companyCrumbs, { name: 'Artigos', url: articlesUrl }];
const articlesIndex = {
  path: 'artigos/index.html', assetBase: '../', title: articlesTitle, description: articlesDescription, url: articlesUrl,
  body: `${breadcrumbs(articlesCrumbs)}<header class="seo-hero"><p class="eyebrow">Guias de engenharia</p><h1>Artigos e guias para o seu imóvel e sua obra</h1><p>Entenda questões comuns sobre estruturas, vistorias e perícias e veja quais informações levar ao contratar um serviço.</p></header><section class="seo-section" aria-label="Artigos disponíveis">${articleCards()}</section>${callToAction('a necessidade do meu imóvel ou da minha obra')}`,
  jsonld: graphFor(articlesUrl, { title: articlesTitle, description: articlesDescription }, articlesCrumbs, { '@type': 'CollectionPage', '@id': articlesUrl + '#colecao', url: articlesUrl, name: articlesTitle, hasPart: articlePages.map(page => ({ '@type': 'Article', '@id': articleUrl(page.slug) + '#artigo', url: articleUrl(page.slug), headline: titleFor(page) })) }),
};

const articleEntries = articlePages.map(page => {
  const url = articleUrl(page.slug);
  const crumbs = [...articlesCrumbs, { name: titleFor(page), url }];
  const related = servicePages.filter(service => (page.relatedServices || []).includes(service.slug));
  const entity = { '@type': 'Article', '@id': url + '#artigo', headline: titleFor(page), description: page.description, url, inLanguage: 'pt-BR', mainEntityOfPage: { '@id': url + '#pagina' }, author: { '@id': organizationId }, publisher: { '@id': organizationId } };
  return {
    path: 'artigos/' + page.slug + '/index.html', assetBase: '../../', title: page.title, description: page.description, url, article: true,
    body: `${breadcrumbs(crumbs)}<article class="seo-article"><header class="seo-hero"><p class="eyebrow">Guia de engenharia</p><h1>${escape(titleFor(page))}</h1><p>Publicado pela <a href="${escape(companyPath)}#sobre">${escape(site.brand)}</a></p><p>${escape(page.lead)}</p></header>${renderSections(page.sections)}${renderFaq(page.faqs)}${renderSources(page.sources)}</article>${related.length ? `<section class="seo-section"><h2>Serviços relacionados</h2>${serviceCards(related)}</section>` : ''}${callToAction('o guia “' + titleFor(page) + '”')}`,
    jsonld: graphFor(url, page, crumbs, entity),
  };
});

export const seoPages = [...serviceEntries, articlesIndex, ...articleEntries];
