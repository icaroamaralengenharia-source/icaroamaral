import { services, createRequestMessage, validateRequest, whatsappUrl } from './config.mjs?v=20261226-10';

const serviceModal = document.getElementById('serviceModal');
const contactModal = document.getElementById('contactModal');
const form = document.getElementById('contactForm');
const status = document.getElementById('contactStatus');
const fallback = document.getElementById('whatsappFallback');
let returnFocus = null;
let activeService = null;

function viewportHeight() {
  document.documentElement.style.setProperty('--mar-viewport-height', `${window.visualViewport?.height || window.innerHeight}px`);
  document.documentElement.style.setProperty('--mar-viewport-top', `${window.visualViewport?.offsetTop || 0}px`);
}
viewportHeight();
window.visualViewport?.addEventListener('resize', viewportHeight);
window.visualViewport?.addEventListener('scroll', viewportHeight);
window.addEventListener('resize', viewportHeight);

function openModal(dialog, trigger) {
  if (!serviceModal.open && !contactModal.open) returnFocus = trigger || document.activeElement;
  if (serviceModal.open) serviceModal.close();
  if (contactModal.open) contactModal.close();
  document.body.classList.add('modal-open');
  dialog.showModal();
  dialog.scrollTop = 0;
  dialog.querySelector('.dialog-shell').scrollTop = 0;
  dialog.querySelector('.dialog-scroll').scrollTop = 0;
  if (dialog === contactModal) form.elements.name.focus({ preventScroll: true });
  else document.getElementById('serviceTitle').focus({ preventScroll: true });
}

function closeModal(dialog) { dialog.close(); }

function openContact(subject, trigger) {
  form.elements.subject.value = subject;
  clearContinuation();
  openModal(contactModal, trigger);
}

for (const trigger of document.querySelectorAll('[data-service]')) {
  trigger.addEventListener('click', () => {
    activeService = services.find(service => service.id === trigger.dataset.service);
    document.getElementById('serviceTitle').textContent = activeService.title;
    document.getElementById('serviceDescription').textContent = activeService.description;
    document.getElementById('serviceItems').replaceChildren(...activeService.activities.map(activity => {
      const li = document.createElement('li'); li.textContent = activity; return li;
    }));
    document.getElementById('serviceGallery').replaceChildren(document.getElementById(`gallery-${activeService.id}`).content.cloneNode(true));
    openModal(serviceModal, trigger);
  });
}

for (const trigger of document.querySelectorAll('#generalContact, [data-open-contact]')) {
  trigger.addEventListener('click', event => openContact('Dúvida Geral', event.currentTarget));
}
document.getElementById('requestService').addEventListener('click', () => openContact(activeService.title));

for (const dialog of [serviceModal, contactModal]) {
  dialog.querySelector('.dialog-close').addEventListener('click', () => closeModal(dialog));
  dialog.addEventListener('cancel', event => { event.preventDefault(); closeModal(dialog); });
  let startedOnBackdrop = false;
  const isOutside = event => {
    const box = dialog.getBoundingClientRect();
    return event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom;
  };
  dialog.addEventListener('pointerdown', event => { startedOnBackdrop = event.target === dialog && isOutside(event); });
  dialog.addEventListener('click', event => { if (startedOnBackdrop && event.target === dialog && isOutside(event)) closeModal(dialog); });
  dialog.addEventListener('close', () => {
    if (serviceModal.open || contactModal.open) return;
    document.body.classList.remove('modal-open');
    if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
  });
  dialog.addEventListener('keydown', event => {
    if (event.key !== 'Tab') return;
    const focusable = [...dialog.querySelectorAll('button, a[href], input, select, textarea, [tabindex="0"]')].filter(element => !element.disabled && element.getClientRects().length);
    const first = focusable[0]; const last = focusable.at(-1);
    if (event.shiftKey && (document.activeElement === first || !focusable.includes(document.activeElement))) {
      event.preventDefault(); last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault(); first?.focus();
    }
  });
}

function clearContinuation() {
  status.textContent = '';
  fallback.hidden = true;
  fallback.removeAttribute('href');
}

for (const field of form.querySelectorAll('input, select, textarea')) {
  field.addEventListener('input', () => {
    field.removeAttribute('aria-invalid');
    const error = document.getElementById(field.id + 'Error');
    error.hidden = true; error.textContent = '';
    clearContinuation();
  });
}

form.addEventListener('submit', event => {
  event.preventDefault();
  clearContinuation();
  const values = Object.fromEntries(new FormData(form));
  const errors = validateRequest(values);
  for (const name of ['name', 'contact', 'subject', 'message']) {
    const field = form.elements[name]; const error = document.getElementById(name + 'Error');
    error.textContent = errors[name] || ''; error.hidden = !errors[name];
    if (errors[name]) field.setAttribute('aria-invalid', 'true');
    else field.removeAttribute('aria-invalid');
  }
  const firstInvalid = Object.keys(errors)[0];
  if (firstInvalid) {
    status.textContent = 'Confira os campos indicados para continuar.';
    form.elements[firstInvalid].focus();
    return;
  }
  const url = whatsappUrl(createRequestMessage(values));
  fallback.href = url;
  fallback.hidden = false;
  status.textContent = 'Revise e toque em enviar no WhatsApp para concluir. Se ele não abriu, use o link abaixo.';
  // Síncrono e associado ao clique do visitante. Nenhum envio é confirmado aqui.
  try { window.open(url, '_blank', 'noopener,noreferrer'); }
  catch { status.textContent = 'Use o link abaixo para abrir sua mensagem no WhatsApp. Revise e toque em enviar para concluir.'; }
});
