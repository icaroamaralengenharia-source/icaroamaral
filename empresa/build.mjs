import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { site, contact, images, services, institutional, publicUrl, whatsappUrl, emailUrl } from './config.mjs';

const root = new URL('./', import.meta.url);
const escape = value => String(value).replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));
const icon = (type) => {
  const paths = {
    close: '<path d="m6 6 12 12M6 18 18 6"/>',
    message: '<path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8z"/><path d="M8 11.5h.01M12 11.5h.01M16 11.5h.01"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    whatsapp: '<path d="M20 11.5a8.5 8.5 0 0 1-12.6 7.4L3 20l1.2-4.3A8.5 8.5 0 1 1 20 11.5Z"/><path d="M8.1 7.1c-.7.5-.8 1.5-.3 2.7 1.1 2.7 3 4.5 5.6 5.3 1.2.4 2.1 0 2.4-.8l.2-.8-2.5-1.2-.8 1c-1.5-.6-2.7-1.8-3.3-3.2l.9-.9-1.2-2.4Z"/>',
  };
  return `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[type]}</svg>`;
};
const image = (key, gallery = false) => {
  const item = images[key];
  return `<img src="${escape(item.src)}" srcset="${escape(item.srcset)}" sizes="${gallery ? '(max-width: 540px) calc(100vw - 72px), 430px' : '(min-width: 1152px) 330px, (min-width: 900px) 30vw, calc(100vw - 48px)'}" width="${item.width}" height="${item.height}" alt="${escape(item.alt)}" decoding="async"${gallery ? ' loading="lazy"' : ''}>`;
};
const cards = services.map(service => `<article class="service-card ${service.image}-card">
  <div class="card-media">${image(service.image)}</div>
  <div class="card-content"><h2>${escape(service.title)}</h2><ul class="card-service-list">${service.related.map(item => `<li>${escape(item)}</li>`).join('')}</ul>
  <button type="button" class="service-trigger" data-service="${service.id}" aria-haspopup="dialog" aria-controls="serviceModal" aria-label="Detalhes de ${escape(service.title)}"><span class="card-details">Detalhes</span></button></div>
</article>`).join('\n');
const indicators = institutional.metrics.length ? institutional.metrics : institutional.areas;
const original = await readFile(new URL('./referencias-originais/mar_codex/previa_mar_imagens.html', root), 'utf8').catch(() => '');
const extracted = original.match(/<svg viewbox="0 0 1200 100"[\s\S]*?<\/svg>/i)?.[0];
if (extracted) await writeFile(new URL('./footer-drawing.svg', root), extracted.replace(/viewbox=/i, 'viewBox=').replace(/preserveaspectratio=/i, 'preserveAspectRatio=').replace(/ class="[^"]*"/, ' color="#b6bcc4"'));
const galleryData = services.map(service => `<template id="gallery-${service.id}">${service.gallery.map(key => `<figure>${image(key, true)}<figcaption>${escape(images[key].caption)}</figcaption></figure>`).join('')}</template>`).join('\n');
const markup = `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#ffffff">
  <title>${escape(site.title)}</title>
  <meta name="description" content="${escape(site.description)}">
  <link rel="canonical" href="${escape(publicUrl)}">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="pt_BR">
  <meta property="og:site_name" content="${escape(site.brand)}">
  <meta property="og:title" content="${escape(site.title)}">
  <meta property="og:description" content="${escape(site.description)}">
  <meta property="og:url" content="${escape(publicUrl)}">
  <meta property="og:image" content="${escape(new URL(images.architecture.src, publicUrl).href)}">
  <meta property="og:image:alt" content="${escape(images.architecture.alt)}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="./favicon.svg" type="image/svg+xml">
  <link rel="preload" href="./fonts/inter-300.ttf" as="font" type="font/ttf" crossorigin>
  <link rel="preload" href="./fonts/montserrat-300.ttf" as="font" type="font/ttf" crossorigin>
  <link rel="stylesheet" href="./fonts/fonts.css">
  <link rel="stylesheet" href="./styles.css">
  <script type="module" src="./app.mjs"></script>
</head>
<body class="mar-page">
  <div class="mar-site-content">
  <a href="#conteudo" class="skip-link">Pular para o conteúdo</a>
  <header class="mar-header"><h1>MAR</h1><p>Engenharia &amp; Arquitetura</p></header>
  <main id="conteudo" class="mar-main">
    <section aria-label="Serviços principais"><div class="service-grid">${cards}</div></section>
    <section class="mar-indicators" aria-label="Áreas de atuação">
      <h2>${escape(institutional.experience || 'Engenharia & Arquitetura')}</h2>
      <div class="indicator-grid">${indicators.map(item => `<div><strong>${escape(item.value)}</strong><span>${escape(item.label)}</span></div>`).join('')}</div>
    </section>
  </main>
  <footer class="mar-footer">
    <div class="footer-drawing"><img src="./footer-drawing.svg" alt="" width="1200" height="100" aria-hidden="true"></div>
    <div class="footer-contacts"><a href="${escape(whatsappUrl())}" target="_blank" rel="noopener noreferrer">${escape(contact.phone)}</a><span aria-hidden="true">|</span><a href="${escape(emailUrl)}">${escape(contact.email)}</a>${institutional.address ? `<span>${escape(institutional.address)}</span>` : ''}${institutional.instagram ? `<a href="${escape(institutional.instagram.url)}" target="_blank" rel="noopener noreferrer">${escape(institutional.instagram.label)}</a>` : ''}</div>
    <p class="footer-brand">${escape(site.brand)}</p>
  </footer>
  </div>
  <aside class="contact-shortcuts" aria-label="Atalhos de contato">
    <button type="button" class="shortcut" id="generalContact" aria-label="Ajuda e contato" aria-haspopup="dialog" aria-controls="contactModal">${icon('message')}<span class="tooltip">Ajuda / Contato</span></button>
    <a class="shortcut" href="${escape(emailUrl)}" aria-label="Enviar e-mail para ${escape(contact.email)}">${icon('mail')}<span class="tooltip">E-mail</span></a>
    <a class="shortcut" href="${escape(whatsappUrl())}" target="_blank" rel="noopener noreferrer" aria-label="Abrir WhatsApp da MAR">${icon('whatsapp')}<span class="tooltip">WhatsApp</span></a>
  </aside>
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
  <noscript><p class="noscript-note">Para abrir os detalhes e preencher o formulário, ative o JavaScript. Você também pode entrar em contato pelo <a href="${escape(whatsappUrl())}">WhatsApp ${escape(contact.phone)}</a> ou pelo <a href="${escape(emailUrl)}">e-mail ${escape(contact.email)}</a>.</p></noscript>
</body>
</html>
`;
await writeFile(new URL('./index.html', root), markup);
console.log('Página estática gerada: ' + fileURLToPath(new URL('./index.html', root)));
