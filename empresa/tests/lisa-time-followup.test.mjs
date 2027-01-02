import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { resolveLisaStore } from '../elo-lisa-loja.mjs';

const fixed = new Date('2027-01-02T17:05:00Z').getTime();
const dateReply = 'Hoje é sábado, 2 de janeiro de 2027.';
const timeReply = 'Agora são 14:05 (horário de Brasília).';
const turn = (role, content) => ({ role, content });
const dateHistory = [turn('user', 'que dia é hoje?'), turn('assistant', dateReply)];
function freeze(t, now = fixed) { t.mock.timers.enable({ apis: ['Date'], now }); }

test('caso do print: data seguida de e o horário recebe resposta local natural', t => {
  freeze(t);
  assert.equal(resolveLisaStore('que dia é hoje?'), dateReply);
  assert.equal(resolveLisaStore('e o horário', dateHistory), timeReply);
});

test('seguimentos com acentos, caixa e cortesia mantêm o assunto de relógio', t => {
  freeze(t);
  for (const question of ['e o horário?', 'e a hora?', 'E O HORÁRIO?', 'por favor, e o horário?', 'e a hora atual?']) assert.equal(resolveLisaStore(question, dateHistory), timeReply, question);
  const history = [...dateHistory, turn('user', 'e o horário?'), turn('assistant', timeReply)];
  assert.equal(resolveLisaStore('e a hora?', history), timeReply);
});

test('hora explícita funciona sem histórico e sem chamar rede', t => {
  freeze(t);
  const previous = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = () => { calls++; throw new Error('network must not run'); };
  try {
    for (const question of ['que horas são?', 'hora atual', 'qual é a hora agora?', 'me informe o horário atual']) assert.equal(resolveLisaStore(question), timeReply, question);
    assert.equal(calls, 0);
  } finally { globalThis.fetch = previous; }
});

test('data e hora usam a mesma referência de Brasília na virada do dia', t => {
  freeze(t, new Date('2027-01-03T01:30:00Z').getTime());
  assert.equal(resolveLisaStore('que dia é hoje?'), dateReply);
  assert.equal(resolveLisaStore('que horas são?'), 'Agora são 22:30 (horário de Brasília).');
});

test('uma hora usa concordância singular', t => {
  freeze(t, new Date('2027-01-02T04:05:00Z').getTime());
  assert.equal(resolveLisaStore('que horas são?'), 'Agora é 01:05 (horário de Brasília).');
});

test('atendimento do escritório não recebe um horário inventado', () => {
  for (const question of ['qual é o horário de atendimento?', 'horário de funcionamento', 'qual o horário de vocês?', 'que horas vocês abrem?', 'vocês atendem até que horas?']) {
    const answer = resolveLisaStore(question);
    assert.match(answer, /não tem um horário de atendimento publicado/);
    assert.match(answer, /Falar com o escritório/);
    assert.doesNotMatch(answer, /\d{1,2}:\d{2}|segunda a sexta/);
  }
});

test('atendimento explícito prevalece mesmo após conversa sobre data', () => {
  assert.match(resolveLisaStore('e o horário de atendimento?', dateHistory), /não tem um horário de atendimento publicado/);
});

test('seguimento após atendimento conserva o contexto do escritório', () => {
  const history = [turn('user', 'qual é o horário de atendimento?'), turn('assistant', 'Confirme a disponibilidade com o escritório.')];
  assert.match(resolveLisaStore('e o horário?', history), /não tem um horário de atendimento publicado/);
});

test('horário sem contexto suficiente pede esclarecimento', () => {
  const clarify = 'Você quer saber a hora atual ou o horário de atendimento do escritório?';
  assert.equal(resolveLisaStore('e o horário?'), clarify);
  assert.equal(resolveLisaStore('qual o horário?', [turn('user', 'Quero contratar fiscalização de obras.')]), clarify);
});

test('mudança de assunto encerra a referência anterior ao relógio', () => {
  assert.match(resolveLisaStore('e a hora?', [...dateHistory, turn('user', 'Quero um projeto arquitetônico.')]), /^Você quer saber a hora atual/);
});

test('datas relativas e limites de mês continuam locais e por extenso', t => {
  freeze(t, new Date('2027-01-31T17:00:00Z').getTime());
  assert.equal(resolveLisaStore('que dia é amanhã?'), 'Amanhã será segunda-feira, 1 de fevereiro de 2027.');
  assert.match(resolveLisaStore('qual a data do primeiro dia do próximo mês?'), /segunda-feira, 1 de fevereiro de 2027/);
  assert.equal(resolveLisaStore('que mês vem depois deste?'), 'O próximo mês será fevereiro de 2027.');
});

test('pedidos técnicos e mensagens compostas não viram respostas de relógio', () => {
  for (const question of ['qual o horário adequado para concretar uma laje?', 'que dia é hoje e dimensione a viga', 'qual o prazo para executar uma fundação?']) {
    const answer = resolveLisaStore(question);
    assert.doesNotMatch(answer || '', /^Hoje é |^Agora (?:são|é) |^O escritório não tem um horário de atendimento publicado/);
  }
  assert.match(resolveLisaStore('quanto é 2 + 2?'), /4/);
});

// Executa o handler real de envio, isolado de layout/DOM e sem dependências.
// O prewarm GET ao abrir o painel fica fora deste teste; não é um POST de conversa.
const widgetSource = await readFile(new URL('../elo-widget.mjs', import.meta.url), 'utf8');
const start = widgetSource.indexOf('async function sendMessage()');
const end = widgetSource.indexOf('\nfunction syncPanelMode()', start);
assert.ok(start >= 0 && end > start);
const handlerSource = widgetSource.slice(start, end);
function widgetHandler({ history = [], remoteFails = false, mobile = true } = {}) {
  const messages = [], calls = [], focus = [];
  const document = { activeElement: null };
  const input = { value: '', readOnly: false, focus() { document.activeElement = input; focus.push('input'); } };
  const log = { scrollTop: 0, scrollHeight: 100, focus() { document.activeElement = log; focus.push('log'); } };
  const form = { contains: element => element === input, setAttribute() {}, removeAttribute() {} };
  const context = {
    sending: false, failedAttempt: null, history, form, document, input, log, submit: { disabled: false },
    VISITOR_MESSAGE_LIMIT: 600, VISITOR_ANSWER_LIMIT: 5000, VISITOR_HISTORY_LIMIT: 16,
    PUBLIC_CHAT_PATH: 'https://example.invalid/conversation', navigator: { onLine: true },
    window: { location: { pathname: '/empresa/' }, matchMedia: () => ({ matches: mobile }) },
    resolveLisaStore: remoteFails ? () => null : resolveLisaStore,
    saveHistory() {}, updateOfficeLink() {}, requestAnimationFrame: callback => callback(),
    setTimeout, clearTimeout, AbortSignal,
    async fetch(url, options) { calls.push({ url, options }); throw new Error('provider timeout'); },
    appendMessage(role, text) {
      const paragraph = { textContent: text, setAttribute() {}, removeAttribute() {} };
      const message = { role, paragraph, querySelector: () => paragraph, remove() { messages.splice(messages.indexOf(message), 1); } };
      messages.push(message); return message;
    },
  };
  const send = vm.runInNewContext(handlerSource + '\nsendMessage;', context);
  return { context, calls, messages, focus, async send(message) { input.value = message; document.activeElement = input; await send(); } };
}

test('handler responde ao caso do print sem POST, pending ou erro do provedor', async t => {
  freeze(t);
  const widget = widgetHandler();
  await widget.send('que dia é hoje?');
  await widget.send('e o horário');
  assert.deepEqual(widget.messages.filter(message => message.role === 'assistant').map(message => message.paragraph.textContent), [dateReply, timeReply]);
  assert.equal(widget.calls.length, 0);
  assert.equal(widget.context.history.length, 4);
  assert.equal(widget.context.input.value, '');
  assert.deepEqual(widget.focus, ['log', 'log']);
  assert.doesNotMatch(widget.messages.map(message => message.paragraph.textContent).join(' '), /Respondendo|demorando|indisponível|provedor/);
});

test('handler trata ambiguidade e atendimento localmente sem POST', async () => {
  const widget = widgetHandler();
  await widget.send('e o horário?');
  await widget.send('horário de atendimento');
  assert.equal(widget.calls.length, 0);
  assert.match(widget.messages.at(-1).paragraph.textContent, /não tem um horário de atendimento publicado/);
});

test('handler calcula percentual e unidades locais sem chamar o motor online', async () => {
  const widget = widgetHandler();
  await widget.send('Qual é 13 por cento de 850?');
  assert.equal(widget.messages.at(-1).paragraph.textContent, '13% de 850 = 110,5.');
  await widget.send('Converta 2,7 metros em centímetros.');
  assert.equal(widget.messages.at(-1).paragraph.textContent, '2,7 m = 270 cm.');
  await widget.send('Converta 2 m² para mm.');
  assert.equal(widget.messages.at(-1).paragraph.textContent, 'Não há conversão direta entre área e comprimento.');
  assert.equal(widget.calls.length, 0);
  assert.equal(widget.context.input.value, '');
});

test('falha remota mantém pergunta, oferece contato e não refoca teclado móvel', async () => {
  const widget = widgetHandler({ remoteFails: true });
  const question = 'Pergunta específica que depende de consulta online.';
  await widget.send(question);
  assert.equal(widget.calls.length, 1);
  assert.equal(widget.calls[0].options.method, 'POST');
  assert.equal(JSON.parse(widget.calls[0].options.body).message, question);
  assert.equal(widget.context.input.value, question);
  assert.equal(widget.context.input.readOnly, false);
  assert.equal(widget.context.submit.disabled, false);
  assert.deepEqual(widget.focus, ['log']);
  assert.equal(widget.messages.filter(message => message.role === 'user').length, 1);
  assert.equal(widget.messages.find(message => message.role === 'user').paragraph.textContent, question);
  const reply = widget.messages.at(-1).paragraph.textContent;
  assert.match(reply, /^Não consegui responder agora\./);
  assert.match(reply, /WhatsApp/);
  assert.ok(reply.length < 180);
});

test('repetir a pergunta após falha não duplica o balão nem grava erro no histórico', async () => {
  const widget = widgetHandler({ remoteFails: true });
  await widget.send('Qual é a capital da Bahia?');
  await widget.send('Qual é a capital da Bahia?');
  assert.equal(widget.calls.length, 2);
  assert.equal(widget.messages.filter(message => message.role === 'user').length, 1);
  assert.equal(widget.messages.filter(message => message.role === 'assistant').length, 1);
  assert.equal(widget.context.history.length, 0);
  assert.deepEqual(widget.focus, ['log', 'log']);
});
