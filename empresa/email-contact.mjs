const trigger = document.getElementById('emailContact');
const dialog = document.getElementById('emailModal');
const title = document.getElementById('emailTitle');
const address = document.getElementById('officeEmailAddress');
const copyButton = document.getElementById('copyOfficeEmail');
const copyStatus = document.getElementById('emailCopyStatus');

if (trigger && dialog && title && address && copyButton && copyStatus) {
  let previousFocus = null;
  let copyAttempt = 0;
  let startedOnBackdrop = false;

  trigger.addEventListener('click', event => {
    event.preventDefault();
    if (dialog.open) {
      title.focus({ preventScroll: true });
      return;
    }
    if (document.querySelector('dialog[open]')) return;
    previousFocus = document.activeElement;
    copyAttempt += 1;
    copyStatus.textContent = '';
    document.body.classList.add('modal-open');
    dialog.showModal();
    dialog.scrollTop = 0;
    dialog.querySelector('.dialog-scroll').scrollTop = 0;
    title.focus({ preventScroll: true });
  });

  dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    dialog.close();
  });
  const isOutside = event => {
    const box = dialog.getBoundingClientRect();
    return event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom;
  };
  dialog.addEventListener('pointerdown', event => {
    startedOnBackdrop = event.target === dialog && isOutside(event);
  });
  dialog.addEventListener('click', event => {
    if (startedOnBackdrop && event.target === dialog && isOutside(event)) dialog.close();
    startedOnBackdrop = false;
  });
  dialog.addEventListener('close', () => {
    copyAttempt += 1;
    startedOnBackdrop = false;
    if (document.querySelector('dialog[open]')) return;
    document.body.classList.remove('modal-open');
    const focusTarget = trigger.isConnected ? trigger : previousFocus;
    if (focusTarget?.isConnected) focusTarget.focus({ preventScroll: true });
  });
  dialog.addEventListener('keydown', event => {
    if (event.key !== 'Tab') return;
    const focusable = [...dialog.querySelectorAll('button, a[href], [tabindex="0"]')]
      .filter(element => !element.disabled && element.getClientRects().length);
    const first = focusable[0];
    const last = focusable.at(-1);
    if (event.shiftKey && (document.activeElement === first || !focusable.includes(document.activeElement))) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  });

  function selectAddress() {
    try {
      address.focus({ preventScroll: true });
      const range = document.createRange();
      range.selectNodeContents(address);
      const selection = window.getSelection();
      if (!selection) return false;
      selection.removeAllRanges();
      selection.addRange(range);
      return selection.toString() === address.textContent.trim();
    } catch {
      return false;
    }
  }

  copyButton.addEventListener('click', async () => {
    const attempt = ++copyAttempt;
    copyStatus.textContent = '';
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(address.textContent.trim());
        if (attempt === copyAttempt && dialog.open) copyStatus.textContent = 'Endereço de e-mail copiado.';
        return;
      } catch {
        // A seleção abaixo mantém uma alternativa sem depender da área de transferência.
      }
    }
    if (attempt !== copyAttempt || !dialog.open) return;
    const selected = selectAddress();
    copyStatus.textContent = selected
      ? 'Endereço selecionado. Use Ctrl+C ou a opção Copiar do seu dispositivo.'
      : 'Selecione e copie o endereço de e-mail exibido acima.';
  });
}
