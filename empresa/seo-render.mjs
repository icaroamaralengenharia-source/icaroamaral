import { site, contact, responsible as responsibleProfile, whatsappUrl } from './config.mjs';
import { servicePages, articlePages } from './seo-content.mjs';
import { storePath } from './store-catalog.mjs';

const escape = value => String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
const basePath = site.basePath.replace(/\/?$/, '/');
const companyPath = basePath + site.route.replace(/^\/+|\/+$/g, '') + '/';
const absolute = path => new URL(path, site.origin).href;
const companyUrl = absolute(companyPath);
const articlesPath = companyPath + 'artigos/';
const organizationId = companyUrl + '#organizacao';
const responsibleId = companyUrl + '#responsavel-tecnico';
const serviceLabels = {
  'recuperacao-de-estruturas': 'Recuperação de estruturas',
  'laudos-tecnicos-e-pericias': 'Vistorias e laudos técnicos',
  'projetos-arquitetonicos': 'Projetos arquitetônicos',
  'fiscalizacao-de-obras': 'Fiscalização de obras',
  'execucao-de-obras-e-construcao': 'Execução de obras e construção',
  'reformas-e-retrofit': 'Reformas e retrofit',
  'projetos-estruturais': 'Projetos estruturais',
};
const servicePath = slug => companyPath + slug + '/';
const articlePath = slug => articlesPath + slug + '/';
const serviceUrl = slug => absolute(servicePath(slug));
const articleUrl = slug => absolute(articlePath(slug));
const titleFor = page => page.h1 || page.title;
const labelFor = page => serviceLabels[page.slug] || titleFor(page);
const areaServed = [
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
  ...(contact.email ? { email: contact.email } : {}),
  telephone: '+' + contact.whatsappNumber,
  areaServed,
  contactPoint: {
    '@type': 'ContactPoint',
    contactType: 'Atendimento comercial',
    telephone: '+' + contact.whatsappNumber,
    ...(contact.email ? { email: contact.email } : {}),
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
const responsibleEntity = responsibleProfile.name ? {
  '@type': 'Person',
  '@id': responsibleId,
  name: responsibleProfile.name,
  jobTitle: responsibleProfile.title,
  affiliation: { '@id': organizationId },
  identifier: { '@type': 'PropertyValue', propertyID: responsibleProfile.registrationCouncil, value: responsibleProfile.registration },
} : null;

function breadcrumbs(items) {
  return `<nav class="seo-breadcrumbs" aria-label="Navegação estrutural"><ol>${items.map((item, index) => `<li>${index === items.length - 1 ? `<span aria-current="page">${escape(item.name)}</span>` : `<a href="${escape(new URL(item.url).pathname)}">${escape(item.name)}</a>`}</li>`).join('')}</ol></nav>`;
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
  return { '@context': 'https://schema.org', '@graph': [organization, ...(responsibleEntity ? [responsibleEntity] : []), webPage, breadcrumbSchema(items, url), ...(entity ? [entity] : [])] };
}

function renderSections(sections = []) {
  return sections.map(section => `<section class="seo-section"><h2>${escape(section.heading)}</h2>${(section.paragraphs || []).map(paragraph => `<p>${escape(paragraph)}</p>`).join('')}${section.cards?.length ? `<div class="seo-grid">${section.cards.map(card => `<article class="seo-article-card"><h3>${escape(card.title)}</h3><p>${escape(card.text)}</p></article>`).join('')}</div>` : ''}${section.items?.length ? `<ul>${section.items.map(item => `<li>${escape(item)}</li>`).join('')}</ul>` : ''}${section.steps?.length ? `<ol class="seo-steps">${section.steps.map(step => `<li>${escape(step)}</li>`).join('')}</ol>` : ''}</section>`).join('\n');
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
  const label = responsibleProfile.name ? `${escape(responsibleProfile.name)}, ${escape(responsibleProfile.title.toLowerCase())}` : `Responsável técnico: ${escape(responsibleProfile.title.toLowerCase())}`;
  return `<p class="seo-credential"><strong>${label}</strong> · ${escape(responsibleProfile.registrationCouncil)} ${escape(responsibleProfile.registration)}.</p>`;
}

function requestButton(interest = 'geral', label = 'Solicitar avaliação do serviço') {
  return `<button class="button-primary" type="button" data-open-contact data-service-interest="${escape(interest)}" aria-haspopup="dialog" aria-controls="contactModal">${escape(label)}</button>`;
}

function callToAction(topic, interest = 'geral') {
  const href = whatsappUrl('Olá! Gostaria de conversar com a ' + site.brand + ' sobre ' + topic + '.');
  return `<section class="seo-section seo-cta"><h2>Apresente sua necessidade</h2><p>Informe o serviço, a cidade e uma breve descrição. O escritório avaliará as informações para definir o atendimento e preparar a proposta.</p><div class="contact-actions">${requestButton(interest)}<a class="text-link" href="${escape(href)}" target="_blank" rel="noopener noreferrer">Falar diretamente no WhatsApp</a></div><p class="seo-contact-note">Você revisa e envia a mensagem no WhatsApp.</p>${credential()}<a class="text-link" href="${escape(companyPath)}">Conhecer o escritório</a></section>`;
}

function serviceCards(pages = servicePages) {
  return `<div class="seo-grid">${pages.map(page => `<article class="seo-article-card"><h3><a href="${escape(servicePath(page.slug))}">${escape(labelFor(page))}</a></h3><p>${escape(page.description)}</p><a class="text-link" href="${escape(servicePath(page.slug))}">Conhecer o serviço<span class="seo-sr-only">: ${escape(labelFor(page))}</span></a></article>`).join('')}</div>`;
}

function articleCards(pages = articlePages) {
  return `<div class="seo-grid">${pages.map(page => `<article class="seo-article-card"><h3><a href="${escape(articlePath(page.slug))}">${escape(titleFor(page))}</a></h3><p>${escape(page.description)}</p><a class="text-link" href="${escape(articlePath(page.slug))}">Ler o guia<span class="seo-sr-only">: ${escape(titleFor(page))}</span></a></article>`).join('')}</div>`;
}

const companyTitle = 'A91 — escritório de engenharia';
const companyDescription = 'Conheça o escritório A91. Fiscalização de obras, vistorias, laudos e projetos em Vitória da Conquista, Jequié e região.';
const companyCrumbs = [{ name: 'Início', url: absolute(basePath) }, { name: 'Empresa', url: companyUrl }];

export const companyMeta = { title: companyTitle, description: companyDescription, url: companyUrl, jsonld: graphFor(companyUrl, { title: companyTitle, description: companyDescription }, companyCrumbs) };
export const companyIntro = `<section id="sobre" class="seo-section seo-company-intro" aria-labelledby="companyOfficeTitle"><h2 id="companyOfficeTitle">Um escritório para decisões de engenharia bem documentadas</h2><p>A ${escape(site.brand)} atende proprietários, condomínios e empresas que precisam acompanhar uma obra, avaliar uma questão técnica ou desenvolver um projeto. O atendimento começa pelo entendimento da necessidade e pela definição clara do serviço e das entregas.</p>${credential()}<p>Atendimento em Vitória da Conquista, Jequié e região. Outras localidades são avaliadas de acordo com o serviço e as condições de atendimento.</p></section>`;
const workMethod = `<section class="seo-section" aria-labelledby="companyMethodTitle"><h2 id="companyMethodTitle">Como o trabalho é organizado</h2><ol class="seo-steps"><li><strong>Apresentação da necessidade.</strong> Cidade, tipo de imóvel ou obra e uma breve descrição orientam a conversa inicial.</li><li><strong>Definição da proposta.</strong> Objetivo, etapas, documentos, responsabilidades e entregas são combinados antes do início.</li><li><strong>Execução do serviço.</strong> São realizados os levantamentos, as verificações e os registros previstos para o trabalho.</li><li><strong>Entrega contratada.</strong> Os documentos e os apontamentos são apresentados com as referências e as limitações da avaliação.</li></ol></section>`;
const businessSupport = `<section id="apoio-empresas" class="seo-section"><h2>Apoio técnico para empresas e contratantes públicos</h2><p>Construtoras, condomínios, administradoras e outros contratantes podem apresentar demandas de acompanhamento, registros, relatórios e conferência de quantitativos vinculados às etapas acompanhadas. A proposta identifica a participação técnica, as informações necessárias e as entregas.</p><p>Para demandas de órgãos públicos, os requisitos específicos e a documentação da contratação são analisados para o serviço solicitado.</p><div class="contact-actions">${requestButton('apoio-empresas', 'Apresentar demanda da empresa')}<a class="text-link" href="${escape(companyPath + 'apresentacao/')}">Ver apresentação institucional</a></div></section>`;
export const companySections = `${workMethod}${businessSupport}<section id="servicos-detalhados" class="seo-section"><h2>Serviços para imóveis e obras</h2><p>Comece pelo serviço relacionado à sua necessidade. Cada página apresenta situações atendidas, formatos de contratação e entregas.</p>${serviceCards([servicesBySlug.get('fiscalizacao-de-obras'), servicesBySlug.get('laudos-tecnicos-e-pericias'), ...servicePages.filter(page => !['fiscalizacao-de-obras', 'laudos-tecnicos-e-pericias'].includes(page.slug))])}</section><section class="seo-section"><h2>Guias para preparar a contratação</h2><p>Informações para entender sua necessidade e preparar a conversa com o escritório.</p>${articleCards()}<a class="text-link" href="${escape(articlesPath)}">Ver todos os artigos</a></section><section class="seo-section"><h2>Projetos residenciais</h2><p>A coleção de modelos residenciais é uma linha própria da A91. Consulte os modelos e as condições de desenvolvimento e adaptação do projeto para o terreno.</p><a class="text-link" href="${escape(storePath)}">Conhecer os projetos residenciais</a></section>`;

const presentationTitle = 'Apresentação institucional A91 | Serviços de engenharia';
const presentationDescription = 'Serviços de engenharia, método de trabalho, área de atendimento e contato da A91. Conheça a forma de contratação e os serviços do escritório.';
const presentationUrl = absolute(companyPath + 'apresentacao/');
const presentationCrumbs = [...companyCrumbs, { name: 'Apresentação institucional', url: presentationUrl }];
export const institutionalPresentation = {
  path: 'apresentacao/index.html', assetBase: '../', title: presentationTitle, description: presentationDescription, url: presentationUrl, presentation: true,
  body: `${breadcrumbs(presentationCrumbs)}<article class="seo-presentation"><header class="seo-hero"><p class="eyebrow">Apresentação institucional</p><h1>${escape(site.brand)}</h1><p>Fiscalização e acompanhamento de obras, vistorias, laudos e projetos de engenharia para proprietários, condomínios e empresas.</p>${credential()}<p>Vitória da Conquista, Jequié e região. Atendimento em outras localidades avaliado de acordo com o serviço e as condições de atendimento.</p></header><section class="seo-section"><h2>Serviços e participação técnica</h2><ul><li><strong>Fiscalização e acompanhamento:</strong> visita pontual, acompanhamento periódico, registros, relatórios e apoio à conferência de quantitativos e documentação das etapas acompanhadas.</li><li><strong>Vistorias e laudos:</strong> avaliação de questões técnicas, condições construtivas, inconformidades e recebimento de imóveis. Assistência técnica em demandas específicas.</li><li><strong>Projetos:</strong> arquitetura, estrutura e disciplinas complementares identificadas na proposta.</li><li><strong>Intervenções em edificações:</strong> recuperação de estruturas, execução, reformas e retrofit com atividades e responsabilidades próprias.</li></ul><p>Cada contratação identifica as etapas, os documentos de referência, a participação do profissional e as entregas. Fiscalização, projeto e execução correspondem a atividades distintas.</p></section>${workMethod}<section class="seo-section"><h2>Atendimento a empresas e contratantes públicos</h2><p>Demandas de acompanhamento, registros, relatórios e conferência de quantitativos são avaliadas a partir do objeto e das informações disponíveis. A proposta identifica as atividades e os documentos necessários ao serviço.</p><p>Requisitos específicos e documentação cadastral são tratados no processo de contratação correspondente.</p></section><section class="seo-section seo-presentation-contact"><h2>Contato e próximo passo</h2><p>Apresente a cidade, o tipo de imóvel ou obra e uma breve descrição da necessidade.</p><p><strong>WhatsApp:</strong> <a href="${escape(whatsappUrl())}">${escape(contact.phone)}</a>${contact.email ? `<br><strong>E-mail:</strong> <a href="mailto:${escape(contact.email)}">${escape(contact.email)}</a>` : ""}<br><strong>Site:</strong> <a href="${escape(companyUrl)}">${escape(new URL(companyUrl).host + companyPath)}</a></p><div class="contact-actions">${requestButton('apoio-empresas', 'Apresentar demanda técnica')}<a class="text-link" href="${escape(companyPath)}">Conhecer os serviços do escritório</a></div><p class="seo-print-help">Esta página está organizada para impressão. Use a opção Imprimir do navegador para imprimir ou salvar em PDF.</p></section></article>`,
  jsonld: graphFor(presentationUrl, { title: presentationTitle, description: presentationDescription }, presentationCrumbs),
};

const serviceEntries = servicePages.map(page => {
  const url = serviceUrl(page.slug);
  const crumbs = [...companyCrumbs, { name: labelFor(page), url }];
  const entity = { '@type': 'Service', '@id': url + '#servico', name: labelFor(page), serviceType: labelFor(page), description: page.description, url, provider: { '@id': organizationId }, areaServed };
  const related = [...new Set(page.relatedServices || [])].filter(slug => slug !== page.slug).map(slug => servicesBySlug.get(slug));
  const guides = articlePages.filter(article => (article.relatedServices || []).includes(page.slug));
  return {
    path: page.slug + '/index.html', assetBase: '../', title: page.title, description: page.description, url,
    body: `${breadcrumbs(crumbs)}<header class="seo-hero"><p class="eyebrow">Serviços de engenharia e arquitetura</p><h1>${escape(titleFor(page))}</h1><p>${escape(page.lead)}</p>${requestButton(page.interest)}${credential()}</header>${renderSections(page.sections)}${renderFaq(page.faqs)}${callToAction(labelFor(page).toLowerCase(), page.interest)}${renderSources(page.sources)}${guides.length ? `<section class="seo-section"><h2>Guias relacionados</h2>${articleCards(guides)}</section>` : ''}${related.length ? `<section class="seo-section"><h2>Outros serviços do escritório</h2>${serviceCards(related)}</section>` : ''}`,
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
  const interest = related.find(service => service.interest)?.interest;
  const entity = { '@type': 'Article', '@id': url + '#artigo', headline: titleFor(page), description: page.description, url, inLanguage: 'pt-BR', mainEntityOfPage: { '@id': url + '#pagina' }, author: { '@id': organizationId }, publisher: { '@id': organizationId } };
  return {
    path: 'artigos/' + page.slug + '/index.html', assetBase: '../../', title: page.title, description: page.description, url, article: true,
    body: `${breadcrumbs(crumbs)}<article class="seo-article"><header class="seo-hero"><p class="eyebrow">Guia de engenharia</p><h1>${escape(titleFor(page))}</h1><p>Publicado pela <a href="${escape(companyPath)}#sobre">${escape(site.brand)}</a></p><p>${escape(page.lead)}</p></header>${renderSections(page.sections)}${renderFaq(page.faqs)}${renderSources(page.sources)}</article>${related.length ? `<section class="seo-section"><h2>Serviços relacionados</h2>${serviceCards(related)}</section>` : ''}${callToAction('o guia “' + titleFor(page) + '”', interest)}`,
    jsonld: graphFor(url, page, crumbs, entity),
  };
});

export const seoPages = [...serviceEntries, institutionalPresentation, articlesIndex, ...articleEntries];
