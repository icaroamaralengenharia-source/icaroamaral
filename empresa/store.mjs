const launcher = document.getElementById('eloLauncher');
const panel = document.getElementById('eloPanel');
const input = document.getElementById('eloInput');

for (const button of document.querySelectorAll('[data-store-assistant]')) {
  button.addEventListener('click', () => {
    if (!launcher || !panel || !input || launcher.closest('[hidden]')) return;
    const name = button.dataset.storeProjectName?.trim();
    const code = button.dataset.storeProjectCode?.trim();
    const reference = name ? ` do projeto ${name}${code ? ` (código ${code})` : ''}` : ' dos projetos prontos da A91';
    const question = `Gostaria de informações sobre o pacote completo${reference}, com arquitetônico, estrutural, elétrico e hidrossanitário.`;
    if (!input.value.trim() && !input.readOnly) input.value = question.slice(0, input.maxLength);
    if (panel.hidden) launcher.click();
  });
}

const categoryFilters = document.querySelector('[data-store-filters]');
const categoryButtons = [...document.querySelectorAll('[data-store-category]')];
const catalogCards = [...document.querySelectorAll('[data-shop-card]')];
const filterStatus = document.querySelector('[data-store-filter-status]');

if (categoryFilters && catalogCards.length) {
  categoryFilters.hidden = false;
  for (const button of categoryButtons) {
    button.addEventListener('click', () => {
      const category = button.dataset.storeCategory;
      let visible = 0;
      for (const card of catalogCards) {
        const show = category === 'all' || card.dataset.category === category;
        card.hidden = !show;
        if (show) visible++;
      }
      for (const filter of categoryButtons) filter.setAttribute('aria-pressed', String(filter === button));
      if (filterStatus) {
        const count = `${visible} ${visible === 1 ? 'modelo' : 'modelos'}`;
        filterStatus.textContent = category === 'all' ? `${count} apresentados` : `${count} em ${button.dataset.storeCategoryLabel}`;
      }
    });
  }
}
