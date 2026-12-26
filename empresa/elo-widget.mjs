import { services, presentation, contact, whatsappUrl } from './config.mjs?v=20261226-9';

const widget = document.getElementById('eloWidget');
const launcher = document.getElementById('eloLauncher');
const panel = document.getElementById('eloPanel');
const title = document.getElementById('eloTitle');
const closeButton = document.getElementById('eloClose');
const log = document.getElementById('eloMessages');
const options = document.getElementById('eloOptions');
const form = document.getElementById('eloForm');
const input = document.getElementById('eloInput');
const officeLink = document.getElementById('eloWhatsApp');

const structure = services.find(service => service.id === 'estruturas');
const architecture = services.find(service => service.id === 'arquitetura');
const expertise = services.find(service => service.id === 'pericias');
const topics = [
  { id: 'fiscalizacao', label: 'Fiscalização e gestão', match: /fiscal|gestao|acompanh/, answer: [structure.activities[2], structure.activities[4]].join(' ') },
  { id: 'estruturas', label: 'Recuperação estrutural', match: /estrutur|recupera|reforc|trinca|rachadur/, answer: structure.activities.slice(0, 2).join(' ') },
  { id: 'execucao', label: 'Execução de obras', match: /execuc|executa|construcao|construir/, answer: structure.activities[3] },
  { id: 'pericias', label: 'Perícias e laudos', match: /pericia|laudo|judicia|qualidade|conflito|vistoria/, answer: expertise.description },
  { id: 'projetos', label: 'Projetos e complementares', match: /arquitet|eletric|hidrossanit|incendio|complementar|habite|regulariza|retrofit|projet|reform/, answer: architecture.description },
];
const selectedTopics = new Set();
const visitorMessages = [];
const normalize = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const nextStep = 'Conte brevemente o que você precisa e em qual cidade será o atendimento. Posso incluir essas informações no seu contato com o escritório.';

function updateOfficeLink() {
  const summary = ['Olá! Conversei com o ELO no site da MAR e gostaria de falar com o escritório.'];
  if (selectedTopics.size) summary.push('', 'Interesse: ' + [...selectedTopics].join(', '));
  if (visitorMessages.length) summary.push('', 'Minha solicitação:', ...visitorMessages.slice(-3).map(message => '- ' + message));
  officeLink.href = whatsappUrl(summary.join('\n'));
}

function appendMessage(speaker, text) {
  const message = document.createElement('div');
  message.className = 'elo-message';
  message.dataset.speaker = speaker;
  const name = document.createElement('span');
  name.className = 'elo-speaker';
  name.textContent = speaker === 'visitor' ? 'Você' : 'ELO';
  const copy = document.createElement('p');
  copy.textContent = text;
  message.append(name, copy);
  log.insertBefore(message, options);
  while (log.querySelectorAll('.elo-message').length > 40) log.querySelector('.elo-message').remove();
  requestAnimationFrame(() => { log.scrollTop = log.scrollHeight; });
}

function answerFor(text, topicId) {
  const normalized = normalize(text);
  const chosen = topics.find(topic => topic.id === topicId);
  if (chosen) {
    selectedTopics.add(chosen.label);
    return chosen.answer + '\n\n' + nextStep;
  }
  if (topicId === 'atendimento' || /atendem|atende[mr]?\b|regiao|todo o brasil|onde fica|onde voces|localiza|area de atendimento/.test(normalized)) {
    return presentation.serviceArea + '. Informe a cidade e o serviço de que precisa para o escritório avaliar sua solicitação.';
  }
  if (topicId === 'proposta' || /valor|preco|orcamento|custo|quanto|cobram/.test(normalized)) {
    selectedTopics.add('Proposta de serviços');
    return 'Para preparar uma proposta, o escritório precisa conhecer o serviço, o local e o escopo. ' + nextStep;
  }
  if (/e-?mail/.test(normalized)) return 'O e-mail do escritório é ' + contact.email + '. Você também pode usar “Falar com o escritório” para continuar pelo WhatsApp.';
  if (/whats|telefone|contato|humano|pessoa|atendente|falar com|conversar com/.test(normalized)) {
    return 'Use “Falar com o escritório” abaixo para continuar no WhatsApp da MAR. Sua solicitação será preenchida para você revisar e enviar.';
  }
  if (/horario|sabado|domingo|aberto|disponibilidade/.test(normalized)) {
    return 'Para confirmar a disponibilidade de atendimento, use “Falar com o escritório” e converse diretamente com a MAR.';
  }
  if (/quem e|quem voce|voce e|inteligencia artificial|\bia\b|robo/.test(normalized)) {
    return 'Sou o ELO, assistente virtual da MAR. Minhas respostas aqui são baseadas nas informações e dúvidas frequentes do escritório. Posso apresentar os serviços e ajudar a encaminhar sua solicitação.';
  }
  const matched = topics.filter(topic => topic.match.test(normalized));
  if (matched.length) {
    matched.forEach(topic => selectedTopics.add(topic.label));
    return matched.slice(0, 2).map(topic => topic.answer).join('\n\n') + '\n\n' + nextStep;
  }
  if (/^(oi|ola|bom dia|boa tarde|boa noite|tudo bem)[!?.\s]*$/.test(normalized)) {
    return 'Olá! Posso ajudar com os serviços da MAR. Escolha um assunto abaixo ou conte o que você precisa.';
  }
  if (/obrigad|valeu|agradec/.test(normalized)) return 'Por nada! Se quiser continuar com o escritório, o botão do WhatsApp está logo abaixo.';
  return 'Seu relato foi incluído no resumo para o escritório. Você pode acrescentar o serviço, a cidade e outros detalhes nesta conversa. Para avaliar a solicitação e esclarecer dúvidas específicas, a equipe da MAR continua o atendimento pelo botão “Falar com o escritório”.';
}

function sendMessage(text, topicId) {
  const message = text.trim().slice(0, 600).toWellFormed();
  if (!message) return;
  if (!topicId) {
    visitorMessages.push(message);
    if (visitorMessages.length > 8) visitorMessages.shift();
  }
  appendMessage('visitor', message);
  appendMessage('elo', answerFor(message, topicId));
  updateOfficeLink();
}

function openPanel() {
  if (document.querySelector('dialog[open]')) return;
  for (const image of panel.querySelectorAll('img[data-elo-src]')) {
    image.src = image.dataset.eloSrc;
    image.removeAttribute('data-elo-src');
  }
  panel.hidden = false;
  widget.classList.add('is-open');
  launcher.setAttribute('aria-expanded', 'true');
  title.focus({ preventScroll: true });
}

function closePanel(restoreFocus = true) {
  if (panel.hidden) return;
  panel.hidden = true;
  widget.classList.remove('is-open');
  launcher.setAttribute('aria-expanded', 'false');
  if (restoreFocus) launcher.focus({ preventScroll: true });
}

launcher.addEventListener('click', () => panel.hidden ? openPanel() : closePanel());
closeButton.addEventListener('click', () => closePanel());
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !panel.hidden && !document.querySelector('dialog[open]')) {
    event.preventDefault();
    closePanel();
  }
});
for (const dialog of document.querySelectorAll('.mar-dialog')) {
  new MutationObserver(() => { if (dialog.open) closePanel(false); }).observe(dialog, { attributes: true, attributeFilter: ['open'] });
}
form.addEventListener('submit', event => {
  event.preventDefault();
  sendMessage(input.value);
  input.value = '';
  input.focus({ preventScroll: true });
});

for (const topic of [...topics, { id: 'atendimento', label: 'Área de atendimento' }, { id: 'proposta', label: 'Pedir proposta' }]) {
  const button = document.createElement('button');
  button.className = 'elo-option';
  button.type = 'button';
  button.textContent = topic.label;
  button.addEventListener('click', () => sendMessage(topic.label, topic.id));
  options.append(button);
}
appendMessage('elo', 'Olá! Sou o ELO, assistente virtual da MAR. Posso apresentar nossos serviços e ajudar a encaminhar sua solicitação ao escritório. Como posso ajudar?');
updateOfficeLink();
widget.hidden = false;
