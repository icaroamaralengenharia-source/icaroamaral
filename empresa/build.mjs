import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { site, contact, images, portfolio, services, presentation, paths, publicUrl, whatsappUrl, emailUrl } from './config.mjs';
import { renderEmailContact } from './email-markup.mjs';
import { companyMeta, companyIntro, companySections, seoPages } from './seo-render.mjs';
import { storePages } from './store-render.mjs';
import { storePath, projects, exchangeReference } from './store-catalog.mjs';

const root = new URL('./', import.meta.url);
const escape = value => String(value).replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));
const icon = (type) => {
  const paths = {
    close: '<path d="m6 6 12 12M6 18 18 6"/>',
    elo: '<path d="M10 13a4 4 0 0 0 6 .2l3-3a4 4 0 0 0-5.6-5.6l-1.7 1.7M14 11a4 4 0 0 0-6-.2l-3 3a4 4 0 0 0 5.6 5.6l1.7-1.7"/>',
    message: '<path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8z"/><path d="M8 11.5h.01M12 11.5h.01M16 11.5h.01"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    whatsapp: '<path d="M20 11.5a8.5 8.5 0 0 1-12.6 7.4L3 20l1.2-4.3A8.5 8.5 0 1 1 20 11.5Z"/><path d="M8.1 7.1c-.7.5-.8 1.5-.3 2.7 1.1 2.7 3 4.5 5.6 5.3 1.2.4 2.1 0 2.4-.8l.2-.8-2.5-1.2-.8 1c-1.5-.6-2.7-1.8-3.3-3.2l.9-.9-1.2-2.4Z"/>',
  };
  return `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[type]}</svg>`;
};
export function renderPage(isHome, page = null) {
const assetBase = page?.assetBase || (isHome ? './' + site.route : './');
const meta = page || (isHome ? { title: site.title, description: site.description, url: publicUrl } : companyMeta);
const asset = relative => assetBase + relative.replace(/^\.\//, '');
const fontExtension = isHome ? 'ttf' : 'woff2';
const greeting = whatsappUrl('Olá! Gostaria de conversar sobre um serviço da ' + site.brand + '.');
const image = (key, variant = 'card') => {
  const item = images[key];
  const sourceSet = item.srcset.split(',').map(candidate => {
    const [source, width] = candidate.trim().split(/\s+/);
    return asset(source) + ' ' + width;
  }).join(', ');
  const sizes = variant === 'gallery' ? '(max-width: 540px) calc(100vw - 72px), 430px'
    : variant === 'reference' ? '(min-width: 900px) 620px, calc(100vw - 48px)'
    : '(min-width: 1600px) 462px, (min-width: 900px) calc((100vw - 216px) / 3), (min-width: 700px) 636px, calc(100vw - 48px)';
  return `<img src="${escape(asset(item.src))}" srcset="${escape(sourceSet)}" sizes="${sizes}" width="${item.width}" height="${item.height}" alt="${escape(item.alt)}" decoding="async"${variant !== 'card' ? ' loading="lazy"' : ''}>`;
};
const cards = services.map(service => `<article class="service-card ${service.image}-card">
  <div class="card-media">${image(service.image)}</div>
  <div class="card-content"><h2>${escape(service.title)}</h2><p class="card-context">${escape(service.cardLabel)}</p><ul class="card-service-list">${service.related.map(item => `<li>${escape(item)}</li>`).join('')}</ul>
  ${isHome ? `<button type="button" class="service-trigger" data-service="${service.id}" aria-haspopup="dialog" aria-controls="serviceModal" aria-label="Detalhes de ${escape(service.title)}"><span class="card-details">Detalhes</span></button>` : `<a class="service-trigger" href="${escape(paths.company + ({ estruturas: 'recuperacao-de-estruturas', arquitetura: 'projetos-arquitetonicos', pericias: 'laudos-tecnicos-e-pericias' })[service.id] + '/')}" aria-label="Detalhes de ${escape(service.title)}"><span class="card-details">Detalhes</span></a>`}</div>
</article>`).join('\n');
const galleryData = services.map(service => `<template id="gallery-${service.id}">${service.gallery.map(key => `<figure>${image(key, 'gallery')}<figcaption>${escape(images[key].caption)}</figcaption></figure>`).join('')}</template>`).join('\n');
const referenceData = presentation.samples.map(sample => `<figure><div class="reference-image">${image(sample.image, 'reference')}</div><figcaption><strong>${escape(images[sample.image].caption)}</strong><span>${escape(sample.kind)}</span></figcaption></figure>`).join('');
const priceBRL = amount => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(amount);
const priceOther = amount => '≈ ' + new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(amount / exchangeReference.brlPerUsd) + ' · ≈ ' + new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 5 }).format(amount / exchangeReference.brlPerBtc) + ' BTC';
const storeHome = `
    <section class="shop-home-feature" aria-labelledby="shopEntryTitle">
      <div class="shop-home-copy"><span class="shop-eyebrow">Coleção A91 · Projetos à venda</span><h2 id="shopEntryTitle">Escolha a fachada.<br>Vamos projetar o seu próximo passo.</h2><p>Arquitetônico, estrutural, elétrico e hidrossanitário em um pacote desenvolvido para o seu terreno.</p><p class="shop-home-from">Modelos a partir de <strong>${escape(priceBRL(2490))}</strong></p><div class="shop-home-actions"><a class="shop-button-primary" href="${escape(storePath)}">Escolher meu projeto <span aria-hidden="true">↗</span></a><a class="shop-home-secondary" href="#servicos">Serviços do escritório</a></div><p class="shop-home-note">Valor do projeto, sem construção. Escopo e adaptações confirmados antes da contratação.</p></div>
      <a class="shop-home-image" href="${escape(storePath + 'residencia-esquina/')}"><img src="${escape(asset('./assets/portfolio-residencia-de-esquina.webp'))}" width="1596" height="985" alt="Residência Esquina: fachada contemporânea com pedra, madeira e vidro, disponível para contratação do pacote A91" decoding="async" fetchpriority="high"><span class="shop-home-image-caption">Residência Esquina <span aria-hidden="true">↗</span></span></a>
    </section>
    <section class="shop-home-picks" aria-labelledby="shopPicksTitle"><div class="shop-section-heading"><h2 id="shopPicksTitle">Três formas de começar</h2><a href="${escape(storePath)}">Ver os 11 modelos <span aria-hidden="true">↗</span></a></div><div class="shop-home-picks-grid">${['casa-compacta', 'residencia-jardim', 'residencia-esquina'].map(slug => {
      const product = projects.find(item => item.slug === slug); const preview = product.previewImages[0];
      return `<a class="shop-home-pick" href="${escape(storePath + slug + '/')}"><img src="${escape(asset(preview.src))}" srcset="${escape(asset(preview.thumbnail.src))} 720w, ${escape(asset(preview.src))} ${preview.width}w" sizes="(min-width: 900px) 420px, calc(100vw - 48px)" width="${preview.width}" height="${preview.height}" alt="${escape(preview.alt)}" loading="lazy" decoding="async"><div><p class="shop-eyebrow">Pacote completo · ${escape(product.code)}</p><h3>${escape(product.title)}</h3><p class="shop-home-pick-price">A partir de <strong>${escape(priceBRL(product.price.amount))}</strong><small>${escape(priceOther(product.price.amount))}</small></p></div></a>`;
    }).join('')}</div><p class="shop-home-note">Equivalências indicativas de 27/12/2026. <a href="${escape(storePath)}#cotacoes">Ver cotações e condições</a>. Projetos e imagens protegidos por direitos autorais da A91.</p></section>`;
const portfolioMarkup = !page && !isHome ? `
    <section id="projetos" class="seo-section project-portfolio" aria-labelledby="portfolioTitle">
      <h2 id="portfolioTitle">Projetos</h2>
      <div class="portfolio-grid">
${portfolio.map(project => {
  const src = escape(asset(project.src));
  return `        <figure>
          <a href="${src}" aria-label="Ampliar ${escape(project.title)}">
            <img src="${src}" width="${project.width}" height="${project.height}" alt="${escape(project.alt)}" loading="lazy" decoding="async">
          </a>
          <figcaption>${escape(project.title)}</figcaption>
        </figure>`;
}).join('\n')}
      </div>
    </section>` : '';
const markup = `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#ffffff">
  <title>${escape(meta.title)}</title>
  <meta name="description" content="${escape(meta.description)}">${page?.noindex ? '\n  <meta name="robots" content="noindex, follow">' : ''}
  <link rel="canonical" href="${escape(meta.url)}">
  <meta property="og:type" content="${page?.article ? 'article' : 'website'}">
  <meta property="og:locale" content="pt_BR">
  <meta property="og:site_name" content="${escape(site.brand)}">
  <meta property="og:title" content="${escape(meta.title)}">
  <meta property="og:description" content="${escape(meta.description)}">
  <meta property="og:url" content="${escape(meta.url)}">
  <meta property="og:image" content="${escape(page?.ogImage || new URL(paths.company + images.architecture.src.replace(/^\.\//, ''), site.origin).href)}">
  <meta property="og:image:alt" content="${escape(page?.ogImageAlt || images.architecture.alt)}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="${asset('./favicon.svg')}?v=20261226-10" type="image/svg+xml">
  <link rel="preload" href="${asset('./fonts/inter-300.' + fontExtension)}" as="font" type="font/${fontExtension}" crossorigin>
  <link rel="preload" href="${asset('./fonts/montserrat-300.' + fontExtension)}" as="font" type="font/${fontExtension}" crossorigin>
  <link rel="stylesheet" href="${asset('./fonts/' + (isHome ? 'fonts.css' : 'optimized.css'))}">
  <link rel="stylesheet" href="${asset('./styles.css')}?v=20261226-5">
  <link rel="stylesheet" href="${asset('./business-card.css')}?v=20261226-8">
  <link rel="stylesheet" href="${asset('./elo-widget.css')}?v=cp176-mobile-fullscreen-1">
  <link rel="stylesheet" href="${asset('./email-contact.css')}?v=20261226-10">${!page || page.shop ? `\n  <link rel="stylesheet" href="${asset('./store.css')}?v=a91-store-launch-1">` : ''}
  ${!isHome ? `<link rel="stylesheet" href="${asset('./seo.css')}?v=20261226-11">` : ''}${!page ? `
  <link rel="stylesheet" href="${asset('./portfolio.css')}?v=portfolio-a91-1">` : ''}
  <script type="module" src="${asset('./app.mjs')}?v=20261226-10"></script>
  <script type="module" src="${asset('./elo-widget.mjs')}?v=cp176-mobile-back-1"></script>
  <script type="module" src="${asset('./email-contact.mjs')}?v=20261226-10"></script>${page?.shop ? `\n  <script type="module" src="${asset('./store.mjs')}?v=a91-store-launch-1"></script>` : ''}
  ${meta.jsonld ? `<script type="application/ld+json">${JSON.stringify(meta.jsonld).replace(/</g, '\\u003c')}</script>` : ''}
</head>
<body class="mar-page${page ? ' seo-subpage' : isHome ? '' : ' company-page'}${page?.shop ? ' shop-page' : ''}">
  <div class="mar-site-content">
  <div class="top-skyline" aria-hidden="true"><img src="${asset('./assets/panorama-arquitetonico-1536.webp')}" srcset="${asset('./assets/panorama-arquitetonico-768.webp')} 768w, ${asset('./assets/panorama-arquitetonico-1536.webp')} 1536w" sizes="(min-width: 1286px) 900px, (min-width: 600px) 70vw, 100vw" width="1536" height="512" alt="" decoding="async"></div>
  <a href="#conteudo" class="skip-link">Pular para o conteúdo</a>
  <header class="mar-header">
    <a class="brand-home" href="${escape(page?.brandHome || (page ? paths.company : paths.home))}" aria-label="${escape(site.brand)} — início">${page ? `<p class="brand-mark">${escape(site.shortName)}</p>` : `<h1>${escape(site.shortName)}</h1>`}<p class="brand-subtitle">Engenharia &amp; Arquitetura</p>${page ? '' : `<p id="introTitle" class="brand-tagline">${escape(presentation.headline)}</p>`}</a>
  </header>
  <main id="conteudo" class="mar-main">
    ${page ? page.body : `
    <section class="mar-intro" aria-labelledby="introTitle">
      <div class="intro-actions"><a class="button-primary" href="${escape(greeting)}" target="_blank" rel="noopener noreferrer">Falar no WhatsApp</a><a class="portfolio-link" href="${escape(storePath)}">Projetos à venda</a></div>
    </section>
    ${storeHome}
    <section id="servicos" aria-label="Serviços principais"><div class="service-grid">${cards}</div></section>
    ${!isHome ? companyIntro : ''}
    <section id="sobre" class="about-section" aria-labelledby="aboutTitle">
      <div class="about-copy"><span class="eyebrow">${escape(presentation.officeName)}</span><h2 id="aboutTitle">${escape(presentation.officeTitle)}</h2><p>${escape(presentation.introduction)}</p><p>${escape(presentation.nextStep)}</p><p class="about-location">${escape(presentation.serviceArea)}</p>${isHome ? `<a class="text-link" href="${escape(paths.company)}">Serviços e guias do escritório</a>` : ''}</div>
    </section>${portfolioMarkup}
    <section id="referencias" class="reference-section" aria-label="Imagens de arquitetura e construção">
      <div class="reference-grid">${referenceData}</div>
    </section>
    ${!isHome ? companySections : ''}
    <section id="contato" class="final-contact" aria-labelledby="finalContactTitle">
      <h2 id="finalContactTitle">Conte o que você precisa</h2><p>Fale sobre seu projeto, sua obra ou uma avaliação técnica. Escolha o contato direto ou detalhe sua solicitação.</p>
      <div class="contact-actions"><a class="button-primary" href="${escape(greeting)}" target="_blank" rel="noopener noreferrer">Falar no WhatsApp</a><button class="text-link contact-form-trigger" type="button" data-open-contact aria-haspopup="dialog" aria-controls="contactModal">Prefiro detalhar minha solicitação</button></div>
    </section>
    `}
  </main>
  <footer class="mar-footer">
    <div class="footer-drawing"><img src="${asset('./assets/panorama-arquitetonico-1536.webp')}" srcset="${asset('./assets/panorama-arquitetonico-768.webp')} 768w, ${asset('./assets/panorama-arquitetonico-1536.webp')} 1536w" sizes="(min-width: 1520px) 1440px, (min-width: 600px) calc(100vw - 80px), 100vw" alt="" width="1536" height="512" loading="lazy" decoding="async" aria-hidden="true"></div>
    <p class="footer-brand">${escape(site.brand)}</p>${!page ? `
    <p class="portfolio-rights">Projetos e imagens protegidos por direitos autorais. Todos os direitos reservados.</p>` : ''}
  </footer>
  </div>
  <aside class="contact-shortcuts" aria-label="Atalhos de contato">
    <button type="button" class="shortcut" id="generalContact" aria-label="Ajuda e contato" aria-haspopup="dialog" aria-controls="contactModal">${icon('message')}<span class="tooltip">Ajuda / Contato</span></button>
    <a class="shortcut" id="emailContact" href="${escape(emailUrl)}" aria-label="Opções de e-mail para ${escape(contact.email)}" aria-haspopup="dialog" aria-controls="emailModal">${icon('mail')}<span class="tooltip">E-mail</span></a>
    <a class="shortcut" href="${escape(whatsappUrl())}" target="_blank" rel="noopener noreferrer" aria-label="Abrir WhatsApp da ${escape(site.shortName)}">${icon('whatsapp')}<span class="tooltip">WhatsApp</span></a>
  </aside>
  <div id="eloWidget" class="elo-widget" hidden>
    <button type="button" id="eloLauncher" class="elo-launcher" aria-label="Conversar com ELO, assistente virtual da ${escape(site.shortName)}" aria-haspopup="dialog" aria-controls="eloPanel" aria-expanded="false">
      <span class="elo-avatar">${icon('elo')}</span><span class="elo-launcher-label">ELO</span><span class="elo-launcher-hint">Como posso ajudar?</span>
    </button>
    <section id="eloPanel" class="elo-panel" role="dialog" aria-labelledby="eloTitle" aria-describedby="eloSubtitle" hidden>
      <header class="elo-header"><span class="elo-avatar">${icon('elo')}</span><div><h2 id="eloTitle" tabindex="-1">ELO</h2><p id="eloSubtitle">Assistente virtual da ${escape(site.shortName)}</p></div><button type="button" id="eloClose" class="elo-close" aria-label="Fechar conversa com ELO">${icon('close')}</button></header>
      <div id="eloMessages" class="elo-messages" role="log" aria-label="Conversa com ELO" aria-live="polite" aria-relevant="additions" tabindex="0"></div>
      <form id="eloForm" class="elo-form"><label for="eloInput" class="elo-sr-only">Sua mensagem para o ELO</label><input id="eloInput" name="message" type="text" maxlength="600" autocomplete="off" placeholder="Escreva sua dúvida…"><button type="submit" aria-label="Enviar mensagem para ELO"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m22 2-7 20-4-9L2 9Z"/><path d="m22 2-11 11"/></svg></button></form>
      <footer class="elo-footer"><a id="eloWhatsApp" class="elo-office-link" href="${escape(greeting)}" target="_blank" rel="noopener noreferrer">${icon('whatsapp')}<span>Falar com o escritório</span></a><p>Você revisa e envia a mensagem no WhatsApp.</p></footer>
    </section>
  </div>
  ${renderEmailContact(contact.email, escape, icon, site.brand)}
  <dialog id="serviceModal" class="mar-dialog service-dialog" aria-labelledby="serviceTitle">
    <div class="dialog-shell">
      <header class="dialog-header"><span class="eyebrow">Especialidade</span><h2 id="serviceTitle" tabindex="-1"></h2><button type="button" class="dialog-close" aria-label="Fechar detalhes">${icon('close')}</button></header>
      <div class="dialog-scroll" tabindex="0" role="region" aria-label="Descrição e imagens da especialidade"><p id="serviceDescription" class="service-description"></p><ul id="serviceItems" class="service-items"></ul><div id="serviceGallery" class="service-gallery"></div></div>
      <footer class="dialog-actions"><button type="button" class="button-primary" id="requestService">Solicitar Atendimento</button></footer>
    </div>
  </dialog>
  <dialog id="contactModal" class="mar-dialog contact-dialog" aria-labelledby="contactTitle" aria-describedby="contactIntro">
    <div class="dialog-shell">
      <header class="dialog-header"><span class="eyebrow">Atendimento</span><h2 id="contactTitle">Ajuda / Contato</h2><button type="button" class="dialog-close" aria-label="Fechar contato">${icon('close')}</button></header>
      <div class="dialog-scroll">
        <p id="contactIntro" class="service-description">Preencha os dados abaixo para solicitar atendimento.</p>
        <form id="contactForm" novalidate>
          <div class="field"><label for="name">Nome</label><input id="name" name="name" type="text" autocomplete="name" required minlength="2" maxlength="120" placeholder="Seu nome completo" aria-describedby="nameError"><p id="nameError" class="field-error" hidden></p></div>
          <div class="field"><label for="contact">E-mail ou WhatsApp</label><input id="contact" name="contact" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" required maxlength="160" placeholder="Seu e-mail ou telefone com DDD" aria-describedby="contactError"><p id="contactError" class="field-error" hidden></p></div>
          <div class="field"><label for="subject">Assunto</label><select id="subject" name="subject" required aria-describedby="subjectError"><option value="Dúvida Geral">Dúvida Geral</option>${services.map(service => `<option value="${escape(service.title)}">${escape(service.title)}</option>`).join('')}</select><p id="subjectError" class="field-error" hidden></p></div>
          <div class="field"><label for="message">Mensagem</label><textarea id="message" name="message" rows="3" required minlength="3" maxlength="3000" placeholder="Descreva brevemente sua necessidade..." aria-describedby="messageError"></textarea><p id="messageError" class="field-error" hidden></p></div>
          <p id="whatsappNote" class="form-note">O WhatsApp será aberto com sua mensagem preenchida. Revise e toque em enviar para concluir.</p>
          <button type="submit" class="button-primary" aria-describedby="whatsappNote">Continuar no WhatsApp</button>
          <p id="contactStatus" class="form-status" role="status" aria-live="polite"></p>
          <a id="whatsappFallback" class="fallback-link" target="_blank" rel="noopener noreferrer" hidden>Abrir mensagem no WhatsApp</a>
        </form>
        <div class="contact-direct"><a href="${escape(whatsappUrl())}" target="_blank" rel="noopener noreferrer">${escape(contact.phone)}</a><a href="${escape(emailUrl)}">${escape(contact.email)}</a></div>
      </div>
    </div>
  </dialog>
  ${galleryData}
  <noscript><p class="noscript-note">Para abrir os detalhes e preencher o formulário, ative o JavaScript. Você também pode entrar em contato pelo <a href="${escape(whatsappUrl())}">WhatsApp</a> ou pelo <a href="${escape(emailUrl)}">e-mail</a>.</p></noscript>
</body>
</html>
`;
return markup.replace(/[ \t]+$/gm, '');
}
export async function buildSite() {
  await writeFile(new URL('./index.html', root), renderPage(false));
  await writeFile(new URL('../index.html', root), renderPage(true));
  for (const page of [...seoPages, ...storePages]) {
    const destination = new URL(page.path, root);
    await mkdir(new URL('./', destination), { recursive: true });
    await writeFile(destination, renderPage(false, page));
  }
  // Atualiza somente as rotas pertencentes à loja; conserva as demais URLs do domínio.
  const sitemapFile = new URL('../sitemap.xml', root);
  const sitemap = await readFile(sitemapFile, 'utf8');
  const shopPrefix = new URL(storePath, site.origin).href;
  const preserved = sitemap.replace(/\s*<url>\s*<loc>([^<]+)<\/loc>[\s\S]*?<\/url>/g, (entry, url) => url.startsWith(shopPrefix) ? '' : entry);
  const entries = storePages.filter(page => !page.noindex).map(page => `  <url>\n    <loc>${escape(page.url)}</loc>\n  </url>`).join('\n');
  await writeFile(sitemapFile, preserved.replace(/\s*<\/urlset>/, '\n' + entries + '\n</urlset>'));
  console.log('Apresentação pública gerada: ' + fileURLToPath(new URL('../index.html', root)));
  console.log('Rota /empresa/ gerada: ' + fileURLToPath(new URL('./index.html', root)));
  console.log('Loja gerada: ' + fileURLToPath(new URL('../projetos-prontos/index.html', root)));
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) await buildSite();
