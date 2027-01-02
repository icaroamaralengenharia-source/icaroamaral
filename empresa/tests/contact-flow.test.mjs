import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { services } from '../config.mjs';
import { serviceInterests, normalizeServiceInterest } from '../lead-request.mjs';
import { COMMERCIAL_EVENT } from '../commercial-events.mjs';

let instance = 0;
async function boot({ blocked = false, clipboard = 'unavailable' } = {}) {
  const markup = `<button id="entry" data-open-contact data-service-interest="fiscalizacao">Solicitar avaliação</button>
    <button id="otherEntry" data-open-contact data-service-interest="laudos">Avaliar problema</button>
    <button id="generalContact">Contato</button><button id="serviceEntry" data-service="${services[0].id}">Detalhes</button>
    <a id="direct" href="https://wa.me/5577981214968">WhatsApp</a>
    <dialog id="emailModal"><button>E-mail</button></dialog>
    <dialog id="serviceModal"><div class="dialog-shell"><button class="dialog-close">Fechar</button>
    <h2 id="serviceTitle" tabindex="-1"></h2><div class="dialog-scroll"><p id="serviceDescription"></p>
    <ul id="serviceItems"></ul><div id="serviceGallery"></div></div><button id="requestService">Solicitar</button></div></dialog>
    <template id="gallery-${services[0].id}"><p>Imagem de teste</p></template>
    <dialog id="contactModal"><div class="dialog-shell"><button class="dialog-close">Fechar contato</button><div class="dialog-scroll">
    <form id="contactForm" novalidate>${['name', 'city', 'propertyType', 'message', 'deadline'].map(name => `<label for="${name}">${name}</label><input id="${name}" name="${name}" aria-describedby="${name}Error"><p id="${name}Error" hidden></p>`).join('')}
    <label for="subject">Serviço</label><select id="subject" name="subject">${[...serviceInterests].reverse().map(interest => `<option value="${interest.id}">${interest.label}</option>`).join('')}</select><p id="subjectError" hidden></p>
    <button id="submit" type="submit">Continuar no WhatsApp</button><p id="contactStatus" role="status"></p>
    <a id="whatsappFallback" hidden>Abrir mensagem no WhatsApp</a><button type="button" id="copyRequestMessage" hidden>Copiar mensagem</button>
    <div id="requestMessageFallback" hidden><label for="requestMessageText">Mensagem preparada</label><textarea id="requestMessageText" readonly></textarea></div><p id="requestCopyStatus" role="status"></p>
    </form><a id="officeEmail" href="mailto:teste@example.invalid">E-mail</a></div></div></dialog>`;
  const dom = new JSDOM(markup, { url: 'http://127.0.0.1/empresa/?nome=privado#teste', pretendToBeVisual: true });
  const { window } = dom;
  const descriptors = new Map(['window', 'document', 'navigator', 'FormData'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  for (const key of descriptors.keys()) Object.defineProperty(globalThis, key, { configurable: true, writable: true, value: key === 'window' ? window : window[key] });
  window.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  window.HTMLDialogElement.prototype.close = function () { this.open = false; this.dispatchEvent(new window.Event('close')); };
  window.HTMLElement.prototype.getClientRects = function () { return this.closest('[hidden]') ? [] : [{ width: 100 }]; };
  const opened = []; const copied = []; const events = [];
  window.open = (...args) => { if (blocked) throw new Error('blocked'); opened.push(args); return null; };
  if (clipboard !== 'unavailable') Object.defineProperty(window.navigator, 'clipboard', { value: {
    writeText: async value => { if (clipboard === 'denied') throw new Error('denied'); copied.push(value); },
  } });
  window.document.addEventListener(COMMERCIAL_EVENT, event => events.push(event.detail));
  await import(`../app.mjs?contact-test=${++instance}`);
  const byId = id => window.document.getElementById(id);
  const fill = () => {
    for (const [name, value] of Object.entries({ name: 'Pessoa de Teste', city: 'Jequié/BA', subject: 'fiscalizacao', propertyType: 'Condomínio', message: 'Fissuras & infiltração na área comum.', deadline: '' })) byId(name).value = value;
  };
  const submit = () => byId('contactForm').dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
  return { dom, window, byId, opened, copied, events, fill, submit, cleanup() {
    window.close();
    for (const [key, descriptor] of descriptors) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  } };
}

test('formulário contextual e foco: abertura, Escape, serviço e retorno ao acionador', async () => {
  const app = await boot();
  try {
    app.byId('entry').focus(); app.byId('entry').click();
    assert.equal(app.byId('contactModal').open, true);
    assert.equal(app.byId('subject').value, 'fiscalizacao');
    assert.equal(app.window.document.activeElement, app.byId('name'));
    assert.equal(app.events.filter(event => event.event === 'form_open').length, 1);
    app.byId('entry').click();
    assert.equal(app.events.filter(event => event.event === 'form_open').length, 1);
    app.byId('contactModal').dispatchEvent(new app.window.Event('cancel', { cancelable: true }));
    assert.equal(app.byId('contactModal').open, false);
    assert.equal(app.window.document.activeElement, app.byId('entry'));
    app.byId('serviceEntry').focus(); app.byId('serviceEntry').click();
    assert.equal(app.byId('serviceModal').open, true);
    app.byId('requestService').click();
    assert.equal(app.byId('serviceModal').open, false);
    assert.equal(app.byId('subject').value, normalizeServiceInterest(services[0].id));
    app.byId('contactModal').querySelector('.dialog-close').click();
    assert.equal(app.window.document.activeElement, app.byId('serviceEntry'));
  } finally { app.cleanup(); }
});

test('validação preserva os valores, foca o erro e não abre WhatsApp', async () => {
  const app = await boot();
  try {
    app.byId('entry').click(); app.fill(); app.byId('city').value = 'Jequié'; app.submit();
    assert.equal(app.opened.length, 0);
    assert.equal(app.byId('city').getAttribute('aria-invalid'), 'true');
    assert.equal(app.window.document.activeElement, app.byId('city'));
    assert.equal(app.byId('name').value, 'Pessoa de Teste');
    assert.equal(app.byId('message').value, 'Fissuras & infiltração na área comum.');
    app.byId('city').value = 'Jequié/BA'; app.byId('city').dispatchEvent(new app.window.Event('input'));
    assert.equal(app.byId('city').hasAttribute('aria-invalid'), false);
    app.submit();
    assert.equal(app.opened.length, 1);
    assert.equal(new URL(app.opened[0][0]).searchParams.get('text').includes('Cidade/UF: Jequié/BA'), true);
    assert.match(app.byId('contactStatus').textContent, /ainda não recebeu/);
    assert.equal(app.byId('whatsappFallback').hidden, false);
    assert.deepEqual(app.events.filter(event => event.event === 'whatsapp_open'), [{ event: 'whatsapp_open', service: 'fiscalizacao', page: '/empresa/' }]);
    assert.equal(app.window.localStorage.length, 0);
    assert.equal(app.window.sessionStorage.length, 0);
  } finally { app.cleanup(); }
});

test('popup bloqueado e Clipboard negado mantêm link e mensagem selecionável', async () => {
  const app = await boot({ blocked: true, clipboard: 'denied' });
  try {
    app.byId('entry').click(); app.fill(); app.submit();
    assert.match(app.byId('whatsappFallback').href, /^https:\/\/wa\.me\//);
    assert.equal(app.byId('copyRequestMessage').hidden, false);
    app.byId('copyRequestMessage').click(); await Promise.resolve(); await Promise.resolve();
    const textarea = app.byId('requestMessageText');
    assert.equal(app.byId('requestMessageFallback').hidden, false);
    assert.ok(textarea.value.includes('Necessidade: Fissuras & infiltração'));
    assert.equal(textarea.selectionStart, 0); assert.equal(textarea.selectionEnd, textarea.value.length);
    assert.match(app.byId('requestCopyStatus').textContent, /Ctrl\+C/);
    app.byId('message').dispatchEvent(new app.window.Event('input'));
    assert.equal(app.byId('requestMessageFallback').hidden, true);
    assert.equal(app.byId('whatsappFallback').hidden, true);
    assert.equal(textarea.value, '');
  } finally { app.cleanup(); }
});

test('cópia autorizada não informa recebimento e seleção emite uma vez', async () => {
  const app = await boot({ clipboard: 'available' });
  try {
    app.byId('entry').click(); app.fill(); app.submit(); app.byId('copyRequestMessage').click();
    await Promise.resolve(); await Promise.resolve();
    assert.equal(app.copied.length, 1);
    assert.match(app.byId('requestCopyStatus').textContent, /Mensagem copiada/);
    app.byId('subject').value = 'laudos';
    app.byId('subject').dispatchEvent(new app.window.Event('input'));
    app.byId('subject').dispatchEvent(new app.window.Event('change'));
    app.byId('subject').dispatchEvent(new app.window.Event('change'));
    assert.equal(app.events.filter(event => event.event === 'service_select' && event.service === 'laudos').length, 1);
    assert.ok(app.events.every(event => Object.keys(event).sort().join(',') === 'event,page,service'));
  } finally { app.cleanup(); }
});

test('modal contém Tab e não abre sobre o diálogo de e-mail', async () => {
  const app = await boot();
  try {
    app.byId('emailModal').showModal(); app.byId('entry').click();
    assert.equal(app.byId('emailModal').open, true); assert.equal(app.byId('contactModal').open, false);
    app.byId('emailModal').close(); app.byId('entry').click();
    const last = app.byId('officeEmail'); last.focus();
    last.dispatchEvent(new app.window.KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }));
    assert.equal(app.window.document.activeElement, app.byId('contactModal').querySelector('.dialog-close'));
    app.window.document.activeElement.dispatchEvent(new app.window.KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true }));
    assert.equal(app.window.document.activeElement, last);
  } finally { app.cleanup(); }
});
