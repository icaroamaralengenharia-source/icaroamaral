import { site, services, whatsappUrl } from './config.mjs';
import { createRequestMessage, validateRequest, normalizeServiceInterest } from './lead-request.mjs';
import { emitCommercialEvent } from './commercial-events.mjs';

const serviceModal = document.getElementById('serviceModal');
const contactModal = document.getElementById('contactModal');
const form = document.getElementById('contactForm');
const status = document.getElementById('contactStatus');
const fallback = document.getElementById('whatsappFallback');
const copyButton = document.getElementById('copyRequestMessage');
const messageFallback = document.getElementById('requestMessageFallback');
const messageText = document.getElementById('requestMessageText');
const copyStatus = document.getElementById('requestCopyStatus');
const fieldNames = ['name', 'city', 'subject', 'propertyType', 'message', 'deadline'];
let returnFocus = null;
let activeService = null;
let preparedMessage = '';
let copyAttempt = 0;

function track(event, service) {
  emitCommercialEvent(event, { service, page: window.location.pathname });
}

function pageService() {
  const path = window.location.pathname;
  if (path.includes('/fiscalizacao-de-obras/')) return 'fiscalizacao';
  if (path.includes('/laudos-tecnicos-e-pericias/')) return 'laudos';
  if (path.includes('/recuperacao-de-estruturas/')) return 'recuperacao';
  if (path.includes('/projetos-arquitetonicos/') || path.includes('/projetos-estruturais/') || path.includes('/projetos-prontos/')) return 'projetos';
  if (path.includes('/execucao-de-obras-e-construcao/')) return 'execucao';
  if (path.includes('/reformas-e-retrofit/')) return 'reformas';
  if (path.includes('/apoio-tecnico-para-empresas/')) return 'apoio-empresas';
  return 'geral';
}

function viewportHeight() {
  document.documentElement.style.setProperty('--mar-viewport-height', `${window.visualViewport?.height || window.innerHeight}px`);
  document.documentElement.style.setProperty('--mar-viewport-top', `${window.visualViewport?.offsetTop || 0}px`);
}
viewportHeight();
window.visualViewport?.addEventListener('resize', viewportHeight);
window.visualViewport?.addEventListener('scroll', viewportHeight);
window.addEventListener('resize', viewportHeight);

function openModal(dialog, trigger) {
  if (!dialog) return false;
  const otherDialog = document.querySelector('dialog[open]');
  if (otherDialog && otherDialog !== serviceModal && otherDialog !== contactModal) return false;
  if (dialog.open) return false;
  if (!serviceModal?.open && !contactModal?.open) returnFocus = trigger || document.activeElement;
  if (serviceModal?.open) serviceModal.close();
  if (contactModal?.open) contactModal.close();
  document.body.classList.add('modal-open');
  dialog.showModal();
  dialog.scrollTop = 0;
  for (const region of dialog.querySelectorAll('.dialog-shell, .dialog-scroll')) region.scrollTop = 0;
  if (dialog === contactModal) form.elements.namedItem('name')?.focus({ preventScroll: true });
  else document.getElementById('serviceTitle')?.focus({ preventScroll: true });
  return true;
}

function openContact(interest, trigger) {
  if (!form || contactModal?.open) return;
  const previous = normalizeServiceInterest(form.elements.namedItem('subject')?.value);
  const contextual = normalizeServiceInterest(interest);
  const selected = contextual || previous || pageService();
  if (!openModal(contactModal, trigger)) return;
  form.elements.namedItem('subject').value = selected;
  lastSelectedService = selected;
  clearFieldError('subject');
  clearContinuation();
  track('form_open', selected);
  if (contextual && selected !== previous) track('service_select', selected);
}

for (const trigger of document.querySelectorAll('[data-service]')) {
  trigger.addEventListener('click', () => {
    activeService = services.find(service => service.id === trigger.dataset.service);
    if (!activeService) return;
    document.getElementById('serviceTitle').textContent = activeService.title;
    document.getElementById('serviceDescription').textContent = activeService.description;
    document.getElementById('serviceItems').replaceChildren(...activeService.activities.map(activity => {
      const li = document.createElement('li'); li.textContent = activity; return li;
    }));
    const gallery = document.getElementById(`gallery-${activeService.id}`);
    document.getElementById('serviceGallery').replaceChildren(...(gallery ? [gallery.content.cloneNode(true)] : []));
    openModal(serviceModal, trigger);
  });
}

for (const trigger of document.querySelectorAll('#generalContact, [data-open-contact]')) {
  trigger.addEventListener('click', event => {
    event.preventDefault();
    openContact(trigger.dataset.serviceInterest || (pageService() !== 'geral' ? pageService() : ''), trigger);
  });
}
document.getElementById('requestService')?.addEventListener('click', () => {
  if (activeService) openContact(activeService.interest || activeService.id || activeService.title);
});

for (const dialog of [serviceModal, contactModal].filter(Boolean)) {
  dialog.querySelector('.dialog-close')?.addEventListener('click', () => dialog.close());
  dialog.addEventListener('cancel', event => { event.preventDefault(); dialog.close(); });
  let startedOnBackdrop = false;
  const isOutside = event => {
    const box = dialog.getBoundingClientRect();
    return event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom;
  };
  dialog.addEventListener('pointerdown', event => { startedOnBackdrop = event.target === dialog && isOutside(event); });
  dialog.addEventListener('click', event => {
    if (startedOnBackdrop && event.target === dialog && isOutside(event)) dialog.close();
    startedOnBackdrop = false;
  });
  dialog.addEventListener('close', () => {
    startedOnBackdrop = false;
    if (dialog === contactModal) copyAttempt += 1;
    if (document.querySelector('dialog[open]')) return;
    document.body.classList.remove('modal-open');
    if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
  });
  dialog.addEventListener('keydown', event => {
    if (event.key !== 'Tab') return;
    const focusable = [...dialog.querySelectorAll('button, a[href], input, select, textarea, [tabindex="0"]')]
      .filter(element => !element.disabled && !element.closest('[hidden]') && element.getClientRects().length);
    const first = focusable[0]; const last = focusable.at(-1);
    if (event.shiftKey && (document.activeElement === first || !focusable.includes(document.activeElement))) {
      event.preventDefault(); last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault(); first?.focus();
    }
  });
}

function clearContinuation() {
  copyAttempt += 1;
  preparedMessage = '';
  if (status) status.textContent = '';
  if (fallback) { fallback.hidden = true; fallback.removeAttribute('href'); }
  if (copyButton) copyButton.hidden = true;
  if (messageFallback) messageFallback.hidden = true;
  if (messageText) messageText.value = '';
  if (copyStatus) copyStatus.textContent = '';
}

function clearFieldError(name) {
  const field = form?.elements.namedItem(name);
  const error = document.getElementById(name + 'Error');
  field?.removeAttribute('aria-invalid');
  if (error) { error.hidden = true; error.textContent = ''; }
}

for (const name of fieldNames) {
  const field = form?.elements.namedItem(name);
  if (!field) continue;
  const onEdit = () => { clearFieldError(name); clearContinuation(); };
  field.addEventListener('input', onEdit);
  if (field.tagName === 'SELECT') field.addEventListener('change', onEdit);
}
let lastSelectedService = normalizeServiceInterest(form?.elements.namedItem('subject')?.value);
form?.elements.namedItem('subject')?.addEventListener('change', event => {
  const service = normalizeServiceInterest(event.currentTarget.value);
  if (service && service !== lastSelectedService) track('service_select', service);
  lastSelectedService = service;
});

for (const link of document.querySelectorAll('a[href^="https://wa.me/"], #whatsappFallback')) {
  link.addEventListener('click', () => {
    if (!link.getAttribute('href')) return;
    const service = link === fallback ? form?.elements.namedItem('subject')?.value : link.dataset.serviceInterest || pageService();
    track('whatsapp_open', service);
  });
}

copyButton?.addEventListener('click', async () => {
  if (!preparedMessage || !messageText || !messageFallback || !copyStatus) return;
  const attempt = ++copyAttempt;
  const text = preparedMessage;
  copyStatus.textContent = '';
  try {
    if (!navigator.clipboard?.writeText) throw new Error('Clipboard indisponível');
    await navigator.clipboard.writeText(text);
    if (attempt === copyAttempt && contactModal.open) copyStatus.textContent = 'Mensagem copiada. Cole no atendimento e envie quando estiver pronta.';
    return;
  } catch {
    if (attempt !== copyAttempt || !contactModal.open) return;
    messageFallback.hidden = false;
    messageText.value = text;
    messageText.focus({ preventScroll: true });
    messageText.select();
    copyStatus.textContent = 'Mensagem selecionada. Use Ctrl+C ou a opção Copiar do seu dispositivo. Você também pode usar o telefone ou e-mail abaixo.';
  }
});

form?.addEventListener('submit', event => {
  event.preventDefault();
  clearContinuation();
  const values = Object.fromEntries(new FormData(form));
  const errors = validateRequest(values);
  for (const name of fieldNames) {
    const field = form.elements.namedItem(name); const error = document.getElementById(name + 'Error');
    if (error) { error.textContent = errors[name] || ''; error.hidden = !errors[name]; }
    if (errors[name]) field?.setAttribute('aria-invalid', 'true');
    else field?.removeAttribute('aria-invalid');
  }
  const firstInvalid = Object.keys(errors)[0];
  if (firstInvalid) {
    status.textContent = 'Confira os campos indicados para continuar.';
    form.elements.namedItem(firstInvalid)?.focus();
    return;
  }
  preparedMessage = createRequestMessage(values, site.brand);
  const url = whatsappUrl(preparedMessage);
  fallback.href = url;
  fallback.hidden = false;
  if (copyButton) copyButton.hidden = false;
  status.textContent = 'A mensagem está pronta para o WhatsApp. Revise e toque em Enviar no aplicativo. Se ele não abriu, use as opções abaixo. O escritório ainda não recebeu sua solicitação.';
  // Abertura síncrona por ação do visitante. Somente o visitante envia no aplicativo.
  try {
    window.open(url, '_blank', 'noopener,noreferrer');
    track('whatsapp_open', values.subject);
  } catch {
    status.textContent = 'Use o link abaixo ou copie a mensagem para entrar em contato. Você ainda precisa enviá-la no WhatsApp; o escritório não recebeu sua solicitação.';
  }
});
