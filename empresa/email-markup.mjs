export function renderEmailContact(email, escape, icon, brand) {
  email = String(email || '').trim();
  if (!email) return '';
  const subject = 'Contato com a ' + brand;
  const gmail = 'https://mail.google.com/mail/?' + new URLSearchParams({ view: 'cm', fs: '1', to: email, su: subject });
  const outlook = 'https://outlook.live.com/mail/0/deeplink/compose?' + new URLSearchParams({ to: email, subject });
  const mailto = 'mailto:' + email + '?subject=' + encodeURIComponent(subject);
  return `<dialog id="emailModal" class="mar-dialog email-dialog" aria-labelledby="emailTitle" aria-describedby="emailIntro">
    <div class="dialog-shell">
      <header class="dialog-header">
        <h2 id="emailTitle" tabindex="-1">E-mail do escritório</h2>
        <button type="button" class="dialog-close" aria-label="Fechar opções de e-mail">${icon('close')}</button>
      </header>
      <div class="dialog-scroll">
        <p id="emailIntro" class="email-contact-intro">Escolha onde escrever. O envio é concluído no seu e-mail.</p>
        <p id="officeEmailAddress" class="email-address" tabindex="0">${escape(email)}</p>
        <div class="email-compose-options">
          <a class="email-compose-link" href="${escape(gmail)}" target="_blank" rel="noopener noreferrer">Escrever no Gmail</a>
          <a class="email-compose-link" href="${escape(outlook)}" target="_blank" rel="noopener noreferrer">Escrever no Outlook.com</a>
          <a class="email-compose-link email-app-link" href="${escape(mailto)}">Abrir no aplicativo de e-mail</a>
        </div>
        <button type="button" id="copyOfficeEmail" class="email-copy-button">Copiar endereço de e-mail</button>
        <p id="emailCopyStatus" class="email-copy-status" role="status" aria-live="polite" aria-atomic="true"></p>
      </div>
    </div>
  </dialog>`;
}
