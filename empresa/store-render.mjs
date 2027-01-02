import { site, paths, portfolio, whatsappUrl } from './config.mjs';
import { storeCatalog, storePath, packageDisciplines, storeFaq } from './store-catalog.mjs';
import * as catalogData from './store-catalog.mjs';

const escape = value => String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
const assetBase = site.basePath.replace(/\/?$/, '/') + site.route;
const absolute = value => new URL(value, site.origin).href;
const storeUrl = absolute(storePath);
const number = value => new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 }).format(value);
const stringList = value => Array.isArray(value) ? value.filter(item => typeof item === 'string' && item.trim()).map(item => item.trim()) : [];
const contactLink = message => escape(whatsappUrl(message));
const external = ' target="_blank" rel="noopener noreferrer"';

function imageSource(value) {
  if (typeof value !== 'string' || !value.trim()) throw new Error('A prévia do projeto precisa de uma imagem pública.');
  const url = new URL(value, absolute(assetBase));
  if (!['http:', 'https:'].includes(url.protocol) || !/\.(?:avif|jpe?g|png|svg|webp)$/i.test(url.pathname)) {
    throw new Error('Somente imagens de prévia podem ser publicadas no catálogo: ' + value);
  }
  return url.origin === site.origin ? url.pathname + url.search + url.hash : url.href;
}

function imageMarkup(image, { lazy = true, sizes = '(min-width: 1000px) 400px, (min-width: 700px) 46vw, calc(100vw - 48px)' } = {}) {
  if (!image || typeof image.alt !== 'string' || !image.alt.trim()) throw new Error('Informe a descrição da imagem de prévia.');
  const dimensions = Number.isInteger(image.width) && image.width > 0 && Number.isInteger(image.height) && image.height > 0
    ? ` width="${image.width}" height="${image.height}"` : '';
  const thumbnail = image.thumbnail;
  const responsive = thumbnail && Number.isInteger(thumbnail.width) && thumbnail.width > 0 && image.width > thumbnail.width
    ? ` srcset="${escape(imageSource(thumbnail.src))} ${thumbnail.width}w, ${escape(imageSource(image.src))} ${image.width}w" sizes="${escape(sizes)}"` : '';
  return `<img src="${escape(imageSource(image.src))}"${responsive} alt="${escape(image.alt)}"${dimensions} decoding="async"${lazy ? ' loading="lazy"' : ''}>`;
}

function validateProject(project) {
  if (!project || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(project.slug || '')) throw new Error('Slug de projeto inválido.');
  if (typeof project.title !== 'string' || !project.title.trim() || typeof project.description !== 'string' || !project.description.trim()) {
    throw new Error('Título e descrição são obrigatórios: ' + project.slug);
  }
  if (project.previewImages !== undefined && !Array.isArray(project.previewImages)) throw new Error('As prévias devem ser uma lista: ' + project.slug);
  for (const image of project.previewImages || []) imageMarkup(image);
  for (const [key, value] of Object.entries(project.facts || {})) {
    if (!['area', 'lotWidth', 'lotDepth', 'bedrooms', 'bathrooms', 'parkingSpaces', 'floors'].includes(key)) continue;
    if (value === null || value === undefined) continue;
    const dimension = ['area', 'lotWidth', 'lotDepth'].includes(key);
    if (typeof value !== 'number' || !Number.isFinite(value) || (dimension ? value <= 0 : value < 0) || (!dimension && !Number.isInteger(value)) || (key === 'floors' && value === 0)) {
      throw new Error('Característica inválida: ' + project.slug + '/' + key);
    }
  }
  if (project.price && (project.price.currency !== 'BRL' || typeof project.price.amount !== 'number' || !Number.isFinite(project.price.amount) || project.price.amount < 0)) {
    throw new Error('Preço inválido: ' + project.slug);
  }
  return project;
}

function validatePublishedProject(project) {
  validateProject(project);
  if (!project.previewImages?.length) throw new Error('O projeto publicado precisa de uma imagem de prévia: ' + project.slug);
  for (const discipline of packageDisciplines) {
    if (!stringList(project.disciplines?.[discipline.id]).length) {
      throw new Error('Informe os entregáveis da disciplina ' + discipline.title + ': ' + project.slug);
    }
  }
  return project;
}

export function getPublishedProjects(data = storeCatalog) {
  const items = Array.isArray(data) ? data : data?.projects || [];
  const published = items.filter(project => project?.status === 'published').map(validatePublishedProject);
  if (new Set(published.map(project => project.slug)).size !== published.length) throw new Error('Há slugs repetidos no catálogo.');
  return published;
}

export const publishedProjects = getPublishedProjects();

function breadcrumbs(items) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, url], index) => ({ '@type': 'ListItem', position: index + 1, name, item: url })),
  };
}

function topbar(project = false) {
  return `<nav class="shop-topbar" aria-label="Navegação da loja"><a class="shop-back-link" href="${escape(project ? storePath : paths.home)}"><span aria-hidden="true">←</span> ${project ? 'Todos os projetos' : 'Voltar ao site'}</a><span class="shop-topbar-brand">Coleção A91 <span aria-hidden="true">©</span></span><a href="${escape(paths.company)}">Serviços do escritório</a></nav>`;
}

function assistantButton(project = null) {
  return `<button type="button" class="shop-assistant-link" data-store-assistant${project?.title ? ` data-store-project-name="${escape(project.title)}"` : ''}${project?.code ? ` data-store-project-code="${escape(project.code)}"` : ''}>Perguntar ao ELO <span aria-hidden="true">↗</span></button>`;
}

function packageMarkup(hasPublished = false) {
  return `<section id="pacote" class="shop-section" aria-labelledby="shopPackageTitle">
    <div class="shop-section-heading"><div><p class="shop-eyebrow">Uma visão integrada</p><h2 id="shopPackageTitle">Um pacote, quatro disciplinas</h2></div><p>${hasPublished ? 'Escolha uma referência arquitetônica e contrate o desenvolvimento do pacote para a sua obra. As quatro disciplinas integram a contratação, com escopo, prazos e condições definidos na proposta.' : 'Os projetos serão apresentados com a relação de desenhos, documentos e formatos de cada modelo. Assim, você poderá conferir todo o escopo antes de decidir.'}</p></div>
    <div class="shop-package-grid">${packageDisciplines.map(discipline => `<article class="shop-discipline"><span class="shop-discipline-number">${discipline.number}</span><h3>${discipline.title}</h3><p>${discipline.description}</p></article>`).join('')}</div>
  </section>`;
}

function factsFor(project) {
  const facts = project.facts || {};
  const rows = [];
  if (facts.area > 0) rows.push(['Área construída', number(facts.area) + ' m²']);
  if (facts.lotWidth > 0 && facts.lotDepth > 0) rows.push(['Terreno de referência', number(facts.lotWidth) + ' × ' + number(facts.lotDepth) + ' m']);
  else if (facts.lotWidth > 0) rows.push(['Frente de referência', number(facts.lotWidth) + ' m']);
  else if (facts.lotDepth > 0) rows.push(['Profundidade de referência', number(facts.lotDepth) + ' m']);
  for (const [key, label] of [['bedrooms', 'Dormitórios'], ['bathrooms', 'Banheiros'], ['parkingSpaces', 'Vagas'], ['floors', 'Pavimentos']]) {
    if (Number.isFinite(facts[key])) rows.push([label, number(facts[key])]);
  }
  return rows;
}

function factsMarkup(project, className = 'shop-facts') {
  const rows = factsFor(project);
  return rows.length ? `<dl class="${className}">${rows.map(([label, value]) => `<div><dt>${escape(label)}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl>` : '';
}

function exchangeSnapshot() {
  const reference = catalogData.exchangeReference;
  if (!reference) return null;
  const date = new Date(reference.asOf);
  if (![reference.brlPerUsd, reference.brlPerBtc].every(value => typeof value === 'number' && Number.isFinite(value) && value > 0) || Number.isNaN(date.getTime())) throw new Error('Referência de conversão inválida.');
  for (const value of [reference.sourceUrl, reference.usdSourceUrl].filter(Boolean)) {
    if (new URL(value).protocol !== 'https:') throw new Error('A fonte da conversão precisa usar HTTPS.');
  }
  return { ...reference, label: new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC' }).format(date) };
}

export function btcPriceMarkup(value, { className = 'shop-price-btc' } = {}) {
  const reference = exchangeSnapshot();
  if (!reference || typeof value !== 'number' || !Number.isFinite(value) || value < 0) return '';
  const btc = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 5, maximumFractionDigits: 5 }).format(value / reference.brlPerBtc);
  return `<p class="${escape(className)}"><span>≈ ${escape(btc)} BTC</span><small>Ref. <time datetime="${escape(reference.asOf)}">${escape(reference.label)}</time> · <a href="${escape(storePath)}#cotacoes">Cotação e condições</a></small></p>`;
}

function priceMarkup(project) {
  if (!project.price) return '';
  const reference = exchangeSnapshot();
  const value = project.price.amount;
  const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
  const usd = reference ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'USD' }).format(value / reference.brlPerUsd) : '';
  return `<div class="shop-price"><span>A partir de</span><strong>${escape(brl)}</strong>${btcPriceMarkup(value)}${reference ? `<details class="shop-price-conversions-secondary"><summary>Referência em dólar</summary><div class="shop-price-conversions" aria-label="Conversão aproximada em dólar"><span>≈ ${escape(usd)}</span></div><small>Referência de ${escape(reference.label)} · <a href="${escape(storePath)}#cotacoes">Fontes e condições</a></small></details>` : ''}</div><p class="shop-price-scope">Desenvolvimento e adaptação a partir do modelo. Documentos preparados após a contratação; sem download imediato.</p>`;
}

function exchangeNote() {
  const reference = exchangeSnapshot();
  if (!reference) return '';
  const sources = reference.usdSourceUrl ? `<a href="${escape(reference.usdSourceUrl)}"${external}>OEB · USD</a> e <a href="${escape(reference.sourceUrl)}"${external}>Coinbase · BTC</a>` : `<a href="${escape(reference.sourceUrl)}"${external}>${escape(reference.sourceLabel || 'Fonte das conversões')}</a>`;
  return `<div id="cotacoes" class="shop-exchange-note"><p>USD e BTC são referências aproximadas de conversão em <time datetime="${escape(reference.asOf)}">${escape(reference.label)}</time>, sem atualização em tempo real. A proposta e as condições de pagamento são confirmadas em reais.</p><p>Fontes: ${sources}. Os preços iniciais variam conforme o escopo e as adaptações da obra.</p></div>`;
}

function projectCard(project) {
  const image = project.previewImages?.[0];
  const url = storePath + project.slug + '/';
  return `<article class="shop-project-card" data-shop-card data-category="${escape(project.category || 'outros')}" data-search="${escape([project.title, project.code, project.description].filter(Boolean).join(' '))}" data-bedrooms="${escape(project.facts?.bedrooms ?? '')}" data-floors="${escape(project.facts?.floors ?? '')}" data-area="${escape(project.facts?.area ?? '')}">
    ${image ? `<a class="shop-project-card-media" href="${escape(url)}" tabindex="-1" aria-hidden="true">${imageMarkup(image)}</a>` : ''}
    <div class="shop-project-card-body"><div class="shop-card-kicker">${project.categoryLabel ? `<span>${escape(project.categoryLabel)}</span>` : ''}${project.code ? `<span>${escape(project.code)}</span>` : ''}</div><h3><a href="${escape(url)}">${escape(project.title)}</a></h3><p>${escape(project.description)}</p>${factsMarkup(project, 'shop-project-card-facts')}${priceMarkup(project)}<a class="shop-card-link" href="${escape(url)}">Ver projeto e pacote <span aria-hidden="true">↗</span></a></div>
  </article>`;
}

function emptyCatalog() {
  return `<div class="shop-empty">
    <div class="shop-empty-copy"><span class="shop-status">Em preparação</span><h3>Estamos preparando os primeiros projetos</h3><p>O catálogo vai reunir modelos com o pacote arquitetônico, estrutural, elétrico e hidrossanitário. Conte ao escritório o que você procura enquanto organizamos os primeiros lançamentos.</p><a class="button-primary" href="${contactLink('Olá! Gostaria de saber sobre os projetos prontos da A91 e o pacote completo com arquitetônico, estrutural, elétrico e hidrossanitário.')}"${external}>Consultar o escritório</a></div>
    <div class="shop-empty-art" aria-hidden="true"><svg viewBox="0 0 360 260" fill="none"><rect x="38" y="30" width="284" height="200" rx="4"/><path d="M54 48h140v72h110v92H54V48Zm140 0h110v72M54 148h140v64M128 48v72M224 120v92M54 120h84M164 120h30M194 148h30M194 174v38M72 192h34M245 145h39M245 162h39M245 179h39M37 244h286M24 30v200"/><path d="m32 244 9-5v10l-9-5Zm295 0-9-5v10l9-5ZM24 26l-5 9h10l-5-9Zm0 208-5-9h10l-5 9Z"/></svg></div>
  </div>`;
}

function faqMarkup(items = storeFaq, id = 'shopFaqTitle') {
  return `<section class="shop-section shop-faq" aria-labelledby="${id}"><div class="shop-section-heading"><div><p class="shop-eyebrow">Antes de escolher</p><h2 id="${id}">Perguntas frequentes</h2></div></div><div class="shop-faq-list">${items.map(item => `<details><summary>${escape(item.question)}</summary><div><p>${escape(item.answer)}</p></div></details>`).join('')}</div></section>`;
}

function filtersMarkup(items) {
  if (!items.length) return '';
  const categories = new Map();
  for (const project of items) {
    const key = project.category || 'outros';
    if (!categories.has(key)) categories.set(key, { label: project.categoryLabel || 'Outros projetos', count: 0 });
    categories.get(key).count++;
  }
  return `<div class="shop-catalog-toolbar"><div class="shop-category-filters" data-store-filters hidden role="group" aria-label="Filtrar modelos por categoria"><button type="button" data-store-category="all" data-store-category-label="Todos" aria-pressed="true">Todos <span>${items.length}</span></button>${[...categories].map(([key, value]) => `<button type="button" data-store-category="${escape(key)}" data-store-category-label="${escape(value.label)}" aria-pressed="false">${escape(value.label)} <span>${value.count}</span></button>`).join('')}</div><p class="shop-filter-status" data-store-filter-status role="status" aria-live="polite">${items.length} modelos apresentados</p></div>`;
}

function conditionsMarkup() {
  return `<section class="shop-section shop-conditions" aria-labelledby="shopConditionsTitle"><div class="shop-section-heading"><div><p class="shop-eyebrow">Para a sua obra</p><h2 id="shopConditionsTitle">Desenvolvimento com escopo definido</h2></div></div><div class="shop-conditions-grid"><article><h3>Desenvolvido após a contratação</h3><p>As imagens apresentam o conceito arquitetônico de referência. Os projetos e documentos técnicos do pacote são desenvolvidos e adaptados após a contratação, nos prazos e formatos acordados na proposta. Não há download imediato.</p></article><article><h3>Adequação ao terreno</h3><p>Implantação, dimensionamentos e fundações dependem dos dados do terreno, das condições do solo e das exigências da localidade. Aprovação municipal, escopo de adaptações e responsabilidades técnicas serão tratados na proposta e nos registros técnicos aplicáveis.</p></article><article><h3>Licença para uma obra</h3><p>Licença de uso não exclusiva, para uma única implantação no endereço definido em contrato. Reutilização em outro terreno, cessão e revenda dos arquivos precisam de autorização específica da A91.</p></article></div><p class="shop-copyright">© A91 - Engenharia &amp; Arquitetura. Todos os direitos reservados sobre os projetos e as imagens apresentados.</p></section>`;
}

function urbanFeature(items) {
  const project = items.find(item => item.slug === 'praca-cobertura' && item.previewImages?.some(image => image.src.includes('praca-croqui-montagem.webp')));
  if (!project) return '';
  const image = { src: './assets/projetos/praca-croqui-montagem.webp', width: 1672, height: 941, alt: 'Do croqui de concepção à visualização da Praça Conexões, com cobertura orgânica e paisagismo' };
  return `<section class="shop-urban-feature" aria-labelledby="shopUrbanTitle"><div class="shop-urban-copy"><p class="shop-eyebrow">Praças e espaços públicos</p><h2 id="shopUrbanTitle">Do croqui à vida na cidade</h2><p>Ideias para lugares de encontro. A A91 desenvolve intervenções para prefeituras, condomínios e empreendimentos, com arquitetura, paisagismo e as disciplinas técnicas do escopo contratado.</p><div class="shop-actions"><a class="button-primary" href="${escape(storePath + project.slug + '/')}">Conhecer a Praça Conexões</a><a class="shop-text-link" href="${contactLink('Olá! Gostaria de consultar uma intervenção para praça ou espaço público com a A91, incluindo o pacote de projetos arquitetônico, estrutural, elétrico e hidrossanitário conforme o escopo.')}"${external}>Consultar uma intervenção <span aria-hidden="true">↗</span></a></div><p class="shop-urban-note">Estudo conceitual. Implantação e contratação conforme as exigências de cada local.</p></div><figure class="shop-urban-image"><a href="${escape(storePath + project.slug + '/')}">${imageMarkup(image, { sizes: '(min-width: 1200px) 680px, (min-width: 700px) 55vw, calc(100vw - 48px)' })}</a><figcaption>© A91 - Engenharia &amp; Arquitetura.</figcaption></figure></section>`;
}

function contactMarkup(project = null) {
  const subject = project ? ` sobre o projeto ${project.title}${project.code ? ' (' + project.code + ')' : ''} e seu pacote completo` : ' sobre o pacote completo de projetos prontos';
  return `<section class="shop-contact" aria-labelledby="shopContactTitle"><div><p class="shop-eyebrow">Do seu jeito</p><h2 id="shopContactTitle">Vamos conversar sobre o seu projeto?</h2><p>Informe as características do terreno e o que você deseja adaptar. O escritório avaliará as possibilidades com você.</p></div><div class="shop-actions"><a class="button-primary" href="${contactLink('Olá! Gostaria de conversar com a A91' + subject + ', com arquitetônico, estrutural, elétrico e hidrossanitário, e avaliar adaptações para o meu terreno.')}"${external}>Quero adaptar um projeto</a>${assistantButton(project)}</div></section>`;
}

export function renderCatalogPage(data = storeCatalog) {
  const items = getPublishedProjects(data);
  const faq = storeFaq;
  const institution = portfolio[0];
  const featured = items[0];
  const heroImage = featured?.previewImages?.[0] || institution;
  const institutionFigure = heroImage ? `<figure class="shop-hero-figure">${featured ? `<a href="${escape(storePath + featured.slug + '/')}" aria-label="Conhecer ${escape(featured.title)}">${imageMarkup(heroImage, { lazy: false, sizes: '(min-width: 1200px) 680px, (min-width: 700px) 55vw, calc(100vw - 48px)' })}<span class="shop-hero-image-label">${escape(featured.title)} <span aria-hidden="true">↗</span></span></a>` : imageMarkup(heroImage, { lazy: false })}<figcaption>${featured ? 'Conceito de referência · © A91 - Engenharia &amp; Arquitetura.' : 'Imagem de portfólio da A91. Não representa um produto disponível para compra.'}</figcaption></figure>` : '';
  const description = data.description || storeCatalog.description;
  return {
    path: '../projetos-prontos/index.html', assetBase, brandHome: paths.home, shop: true, noindex: items.length === 0,
    title: 'Projetos prontos | Pacote completo de engenharia e arquitetura | A91',
    description, url: storeUrl,
    ogImage: heroImage ? absolute(imageSource(heroImage.src)) : undefined,
    ogImageAlt: heroImage?.alt,
    jsonld: {
      '@context': 'https://schema.org', '@graph': [
        { '@type': 'CollectionPage', '@id': storeUrl + '#catalogo', name: 'Projetos prontos da A91', description, url: storeUrl, inLanguage: 'pt-BR', mainEntity: { '@type': 'ItemList', numberOfItems: items.length, itemListElement: items.map((project, index) => ({ '@type': 'ListItem', position: index + 1, name: project.title, url: absolute(storePath + project.slug + '/') })) } },
        breadcrumbs([['Início', absolute(paths.home)], ['Projetos prontos', storeUrl]]),
      ],
    },
    body: `${topbar()}
      <header class="shop-hero"><div class="shop-hero-copy"><p class="shop-eyebrow">Projetos prontos · A91</p><h1>Projetos prontos</h1><p class="shop-lead">${items.length ? 'Escolha uma arquitetura. Desenvolvemos o pacote completo para a sua obra.' : 'Arquitetônico, estrutural, elétrico e hidrossanitário em um só pacote.'}</p><p>${items.length ? 'Do conceito de fachada ao desenvolvimento dos projetos arquitetônico, estrutural, elétrico e hidrossanitário. Conheça os modelos e converse com a A91 sobre a contratação.' : 'Conheça a proposta da A91 para escolher um modelo e avaliar sua adaptação ao terreno e às necessidades da sua obra.'}</p><div class="shop-actions"><a class="button-primary" href="${items.length ? '#catalogo' : '#pacote'}">${items.length ? 'Explorar os modelos' : 'Conhecer o pacote'}</a><a class="shop-text-link" href="${items.length ? '#pacote' : '#catalogo'}">${items.length ? 'Conhecer o pacote' : 'Próximos projetos'} <span aria-hidden="true">↗</span></a></div>${items.length ? `<dl class="shop-hero-meta"><div><dt>Modelos</dt><dd>${items.length.toString().padStart(2, '0')}</dd></div><div><dt>Disciplinas</dt><dd>04</dd></div><div><dt>Desenvolvimento</dt><dd>Sob contratação</dd></div></dl>` : ''}</div>${institutionFigure}</header>
      <section id="catalogo" class="shop-section shop-catalog" aria-labelledby="shopCatalogTitle"><div class="shop-section-heading"><div><p class="shop-eyebrow">Encontre seu próximo projeto</p><h2 id="shopCatalogTitle">${items.length ? 'Arquiteturas para inspirar sua obra' : 'O catálogo está chegando'}</h2></div><p>${items.length ? 'Explore as fachadas e veja o escopo previsto para cada pacote. Os valores são iniciais; a proposta define o desenvolvimento e a adaptação para a sua obra.' : 'Estamos organizando os modelos e os materiais que acompanharão cada pacote.'}</p></div>${items.length ? `${filtersMarkup(items)}<div class="shop-catalog-grid">${items.map(projectCard).join('')}</div>${exchangeNote()}` : emptyCatalog()}</section>
      ${urbanFeature(items)}${packageMarkup(items.length > 0)}
      <section class="shop-section" aria-labelledby="shopStepsTitle"><div class="shop-section-heading"><div><p class="shop-eyebrow">Da referência ao desenvolvimento</p><h2 id="shopStepsTitle">Como contratar seu projeto</h2></div></div><ol class="shop-steps"><li><span>01</span><h3>Escolha a referência</h3><p>${items.length ? 'Veja as fachadas, escolha o conceito que combina com a sua obra e conheça o pacote proposto.' : 'Confira as imagens, as características e o terreno de referência quando os projetos estiverem disponíveis.'}</p></li><li><span>02</span><h3>Definimos a proposta</h3><p>Informe os dados do terreno. Escopo, adaptações, prazos, responsabilidades e condições são definidos para a contratação.</p></li><li><span>03</span><h3>Desenvolvemos o pacote</h3><p>Após a contratação, os projetos das quatro disciplinas são preparados conforme as etapas e os entregáveis acordados.</p></li></ol></section>
      ${conditionsMarkup()}${faqMarkup(faq)}${contactMarkup()}`,
  };
}

export function renderProjectPage(project, { preview = false } = {}) {
  validateProject(project);
  if (!preview && project.status !== 'published') throw new Error('Projeto ainda não aprovado para publicação: ' + project.slug);
  if (!preview) validatePublishedProject(project);
  const url = absolute(storePath + project.slug + '/');
  const previews = project.previewImages || [];
  const description = project.description;
  const identity = project.title + (project.code ? ' (' + project.code + ')' : '');
  const hasDeliverables = packageDisciplines.some(discipline => stringList(project.disciplines?.[discipline.id]).length);
  const productFaq = [
    { question: 'O que está incluído na contratação?', answer: hasDeliverables ? 'O escopo previsto está organizado por disciplina nesta página. Os projetos e documentos são desenvolvidos após a contratação, conforme os entregáveis, os formatos e os prazos definidos na proposta.' : 'Consulte o escritório para definir os desenhos, documentos e formatos que serão desenvolvidos para este modelo após a contratação.' },
    { question: 'Recebo os arquivos imediatamente?', answer: 'Não há download imediato. A contratação abrange o desenvolvimento e a adaptação do pacote a partir da referência arquitetônica apresentada. A entrega segue o escopo e os prazos acordados na proposta.' },
    { question: 'Como é confirmado o valor final?', answer: 'O preço em reais é inicial, a partir do valor informado. A proposta considera o escopo, os dados do terreno e as adaptações necessárias. USD e BTC são equivalências aproximadas de referência.' },
    ...storeFaq,
  ];
  const formats = stringList(project.formats);
  const notes = stringList(project.notes);
  const page = {
    path: '../projetos-prontos/' + project.slug + '/index.html', assetBase, brandHome: paths.home, shop: true,
    noindex: preview || project.status !== 'published', title: project.title + ' | Projetos prontos A91', description, url,
    ogImage: previews[0] ? absolute(imageSource(previews[0].src)) : undefined, ogImageAlt: previews[0]?.alt,
    jsonld: preview ? null : {
      '@context': 'https://schema.org', '@graph': [
        { '@type': 'Product', '@id': url + '#projeto', name: project.title, description, url, brand: { '@type': 'Brand', name: site.brand }, category: project.categoryLabel || 'Desenvolvimento de pacote de projetos de arquitetura e engenharia', ...(previews.length ? { image: previews.map(image => absolute(imageSource(image.src))) } : {}), ...(project.code ? { sku: project.code } : {}) },
        breadcrumbs([['Início', absolute(paths.home)], ['Projetos prontos', storeUrl], [project.title, url]]),
      ],
    },
    body: `${topbar(true)}${preview ? '<p class="shop-preview-notice" role="note">Prévia de apresentação. Este modelo de página não é uma oferta de venda.</p>' : ''}
      <section class="shop-product-hero" aria-labelledby="shopProductTitle"><div class="shop-product-gallery">${previews.length ? previews.map((image, index) => `<figure><a class="shop-gallery-image-link" href="${escape(imageSource(image.src))}" aria-label="Ampliar prévia de ${escape(project.title)}"${external}>${imageMarkup(image, { lazy: index !== 0, sizes: '(min-width: 1200px) 720px, (min-width: 700px) 58vw, calc(100vw - 48px)' })}<span class="shop-gallery-enlarge">Ampliar prévia <span aria-hidden="true">↗</span></span></a><figcaption>${image.caption ? `<span>${escape(image.caption)}</span>` : ''}<span>© A91 - Engenharia &amp; Arquitetura. Todos os direitos reservados.</span></figcaption></figure>`).join('') : '<div class="shop-image-pending"><p>As imagens de apresentação deste projeto estão em preparação.</p></div>'}</div><div class="shop-purchase"><div class="shop-card-kicker">${project.categoryLabel ? `<span>${escape(project.categoryLabel)}</span>` : ''}${project.code ? `<span>${escape(project.code)}</span>` : ''}</div><h1 id="shopProductTitle">${escape(project.title)}</h1><p class="shop-lead">${escape(description)}</p><p class="shop-package-label">Arquitetônico · Estrutural · Elétrico · Hidrossanitário</p>${factsMarkup(project)}${priceMarkup(project)}<p class="shop-availability"><strong>Desenvolvimento após a contratação.</strong> A referência apresentada orienta o desenvolvimento e a adaptação do pacote para a sua obra, com escopo e prazos definidos na proposta.</p><div class="shop-actions"><a class="button-primary" href="${contactLink('Olá! Gostaria de solicitar uma proposta para desenvolver o modelo ' + identity + ' da A91, com pacote completo de projetos arquitetônico, estrutural, elétrico e hidrossanitário para a minha obra.')}"${external}>Solicitar proposta deste modelo</a>${assistantButton(project)}</div></div></section>
      ${exchangeNote()}<section class="shop-section shop-deliverables" aria-labelledby="shopDeliverablesTitle"><div class="shop-section-heading"><div><p class="shop-eyebrow">Incluído na contratação</p><h2 id="shopDeliverablesTitle">Escopo previsto do pacote</h2></div><p>As quatro disciplinas serão desenvolvidas para a obra após a contratação. Confira os itens previstos; os entregáveis e as etapas finais serão confirmados na proposta.</p></div><div class="shop-package-grid">${packageDisciplines.map(discipline => { const items = stringList(project.disciplines?.[discipline.id]); return `<article class="shop-discipline"><span class="shop-discipline-number">${discipline.number}</span><h3>${discipline.title}</h3>${items.length ? `<ul>${items.map(item => `<li>${escape(item)}</li>`).join('')}</ul>` : '<p>Consulte o escritório para definir os materiais desta disciplina na contratação.</p>'}</article>`; }).join('')}</div>${formats.length ? `<div class="shop-formats"><h3>Formatos previstos</h3><ul>${formats.map(format => `<li>${escape(format)}</li>`).join('')}</ul><p>Os formatos e as versões de entrega serão confirmados na proposta.</p></div>` : ''}${notes.length ? `<div class="shop-project-notes"><h3>Sobre este pacote</h3>${notes.map(note => `<p>${escape(note)}</p>`).join('')}</div>` : ''}</section>
      ${conditionsMarkup()}${faqMarkup(productFaq)}${contactMarkup(project)}`,
  };
  return page;
}

export const storePages = [renderCatalogPage(), ...publishedProjects.map(project => renderProjectPage(project))];
export { storeCatalog, storePath };
