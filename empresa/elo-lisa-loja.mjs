import { createLisaCore } from './lisa-core.mjs?v=a91-lisa-store-1';
import { resolveStoreFacts } from './lisa-loja-fatos.mjs?v=a91-lisa-100k-1';
import { classifyStoreSocial } from './lisa-social.mjs?v=a91-lisa-100k-1';
import { visitorCapabilityReply, visitorQueryCorrection, resolveVisitorUtility } from './elo-visitante-motor.mjs?v=a91-lisa-100k-1';
import { site } from './config.mjs?v=20261226-10';

const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const words = value => normalize(value).replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
const offlineRequests = new Set(['estou sem internet', 'estou offline', 'sem internet', 'modo aviao', 'tem internet']);
const socialAliases = new Map([
  ['qual e o seu nome', 'quem é você'], ['qual e seu nome', 'quem é você'],
  ['ate logo', 'tchau'], ['oi elo', 'oi'], ['ola elo', 'olá'],
  ['bom dia elo', 'bom dia'], ['boa tarde elo', 'boa tarde'], ['boa noite elo', 'boa noite'],
]);

const calendarRequest = '(?:(?:me )?(?:diga|informe|mostre)|(?:pode|poderia|consegue)(?: me)? (?:informar|dizer|mostrar)|(?:eu )?(?:preciso|quero|gostaria de) saber)';
const calendarTarget = '(hoje|amanha|ontem|depois de amanha|anteontem|(?:daqui a|em|ha) \\d{1,3} dias?|\\d{1,3} dias? (?:atras|antes de hoje))';
const calendarDay = '(?:data|dia(?: (?:do calendario|da semana))?)';
const complete = pattern => new RegExp(`^${pattern}$`);
const dateQuestions = [
  `(?:qual (?:e |sera |foi |era )?(?:(?:a|o) )?|que )${calendarDay}(?: (?:e|sera|foi|era))? (?:(?:de|do dia(?: de)?|para) )?${calendarTarget}(?: no calendario)?`,
  `qual data (?:consta|constava|vem)(?: no calendario)?(?: para)? ${calendarTarget}`,
  `${calendarTarget} (?:corresponde|correspondeu) a qual data`,
  `que data corresponde a ${calendarTarget}`,
  `que data (?:teremos|tivemos) ${calendarTarget}`,
  `em (?:que|qual) data (?:estamos|estaremos) ${calendarTarget}`,
  `${calendarRequest} (?:a )?(?:data (?:(?:de|do dia(?: de)?|para) )?|dia mes e ano (?:de )?)${calendarTarget}(?: no calendario)?`,
  `(?:a )?data (?:de|do dia(?: de)?) ${calendarTarget}`,
].map(complete);
const todayQuestions = complete(`(?:em que data estamos(?: hoje)?|hoje e que dia|data atual|qual (?:e )?(?:a )?data atual|${calendarRequest} (?:a )?data atual)`);
const clockMoment = '(?: atual| atuais| de agora| agora| neste (?:momento|instante)| no relogio(?: agora)?| do dispositivo)?';
const clockObject = '(?:(?:a )?hora(?: e (?:os )?minutos)?|(?:o )?horario|(?:as )?horas e (?:os )?minutos)';
const clockQuestions = complete(`(?:hora atual|horario atual|que horas sao(?: agora| neste (?:momento|instante))?|qual (?:e )?(?:a hora|o horario)${clockMoment}|qual hora o relogio marca(?: agora)?|que horas o relogio(?: do dispositivo)? marca(?: agora)?|agora sao que horas(?: no relogio)?|como esta a hora no relogio(?: agora)?|qual horario o dispositivo informa(?: agora)?|${calendarRequest} ${clockObject}${clockMoment})`);
const nextMonth = '(?:do proximo mes|do mes seguinte)';
const currentMonth = '(?:deste mes|do mes atual)';
const firstMonthDay = `(?:(?:a )?data (?:do primeiro dia|de inicio|de abertura|inicial)|(?:o )?primeiro dia(?: do calendario)?) ${nextMonth}`;
const lastMonthDay = `(?:(?:a )?data (?:do ultimo dia|de encerramento|de fim|de fechamento|final)|(?:o )?ultimo dia(?: do calendario)?) ${currentMonth}`;
const monthQuestion = '(?:qual (?:e |sera )?|quando (?:e |sera )?)';
const firstMonthQuestions = complete(`(?:(?:${monthQuestion}|${calendarRequest} )${firstMonthDay}|(?:em (?:que|qual) data|quando) (?:comeca|inicia) (?:o proximo mes|o mes seguinte)|qual data marca o inicio ${nextMonth}|(?:o )?primeiro dia ${nextMonth})`);
const lastMonthQuestions = complete(`(?:(?:${monthQuestion}|${calendarRequest} )${lastMonthDay}|(?:em (?:que|qual) data|quando) (?:termina|acaba) (?:este mes|o mes atual)|qual data marca o fim ${currentMonth}|(?:o )?ultimo dia ${currentMonth})`);
const nextMonthObject = `(?:(?:o )?(?:nome(?: e o ano)?|mes e o ano) ${nextMonth}|(?:o )?mes que vem depois deste|(?:o )?mes e o ano seguintes ao atual|(?:o )?proximo mes|(?:o )?mes seguinte)`;
const nextMonthQuestions = complete(`(?:que mes vem depois deste|qual mes vem depois deste|qual mes sucede o mes atual|depois deste mes vem qual mes|(?:qual (?:e|sera) |${calendarRequest} )${nextMonthObject}(?: no calendario)?|como se chama o proximo mes)`);
const calendarEnvelope = complete(`(?:${calendarRequest}|por favor)[: ]+(.+)`);

// A gramática consome a mensagem inteira. Prazos, compromissos e pedidos
// técnicos com palavras de calendário não se tornam consultas ao relógio.
function calendar(message) {
  let text = normalize(message).replace(/[.!?]+$/g, '').replace(/,/g, ' ').replace(/\s+/g, ' ').trim()
    .replace(/(?: por favor){1,2}$/, '');
  if (!/^[a-z0-9 :]+$/.test(text)) return null;
  // Envelopes de pergunta/polidez são limitados. O argumento restante ainda
  // precisa corresponder por inteiro a uma consulta explícita de calendário.
  for (let depth = 0; depth < 4; depth++) {
    if (clockQuestions.test(text)) return { input: 'hora atual', clock: true };
    if (todayQuestions.test(text)) return { input: 'data de hoje', offset: 0 };
    if (firstMonthQuestions.test(text)) return { input: 'primeiro dia do próximo mês', boundary: 'next-month-first' };
    if (lastMonthQuestions.test(text)) return { input: 'último dia deste mês', boundary: 'current-month-last' };
    if (nextMonthQuestions.test(text)) return { input: 'que mês vem depois deste', nextMonth: true };
    for (const pattern of dateQuestions) {
      const target = text.match(pattern)?.[1];
      if (!target) continue;
      const future = target.match(/^(?:daqui a|em) (\d{1,3}) dias?$/);
      if (future) return { input: `daqui a ${Number(future[1])} dias`, offset: Number(future[1]) };
      const past = target.match(/^(?:ha (\d{1,3}) dias?|(\d{1,3}) dias? (?:atras|antes de hoje))$/);
      if (past) return { input: 'data de hoje', offset: -Number(past[1] || past[2]) };
      return { input: { hoje: 'data de hoje', amanha: 'que dia é amanhã', ontem: 'que dia foi ontem', 'depois de amanha': 'depois de amanhã', anteontem: 'anteontem' }[target], offset: { hoje: 0, amanha: 1, ontem: -1, 'depois de amanha': 2, anteontem: -2 }[target] };
    }
    const envelope = text.match(calendarEnvelope);
    if (!envelope) return null;
    text = envelope[1].trim();
  }
  return null;
}

const clockZone = 'America/Sao_Paulo';
const temporalText = message => words(message).replace(/^por favor /, '').replace(/ por favor$/, '');
const ambiguousClockQuestion = complete('(?:(?:e )?(?:(?:o )?horario|(?:a )?hora|as horas)|qual (?:e )?o horario)');
const explicitClockFollowup = complete('(?:e )?(?:(?:o )?horario|(?:a )?hora)(?: atual| de agora| agora)');
const officeSubject = '(?:voces|vcs|o escritorio|a a91)';
const officeHoursQuestion = complete(`(?:e )?(?:${[
  '(?:(?:qual|quais) (?:e |sao )?)?(?:(?:o|os) )?horarios? (?:de )?(?:atendimento|funcionamento|comercial)(?: (?:de voces|do escritorio|da a91))?(?: hoje| amanha)?',
  '(?:qual (?:e )?o )?horario de voces',
  `(?:que horas|quando) ${officeSubject} (?:abre|abrem|fecha|fecham)`,
  `${officeSubject} (?:atende|atendem|funciona|funcionam) (?:em (?:que|qual) horario|ate que horas)`,
].join('|')})`);
const officeHoursReply = 'O escritório não tem um horário de atendimento publicado. Use “Falar com o escritório” para confirmar a disponibilidade.';

function previousTemporalTopic(history) {
  let topic = '';
  for (const turn of history) {
    if (turn?.role !== 'user' || typeof turn.content !== 'string') continue;
    const text = temporalText(turn.content);
    if (officeHoursQuestion.test(text)) topic = 'office';
    else if (ambiguousClockQuestion.test(text)) continue;
    else if (explicitClockFollowup.test(text) || calendar(turn.content)) topic = 'clock';
    else topic = '';
  }
  return topic;
}

function temporalReply(request) {
  const now = new Date();
  if (!Number.isFinite(now.getTime())) return 'Não consegui ler o relógio agora. Confira a data e a hora no seu dispositivo.';
  if (request.clock) {
    const label = new Intl.DateTimeFormat('pt-BR', { timeZone: clockZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now);
    return (label.startsWith('01:') ? 'Agora é ' : 'Agora são ') + label + ' (horário de Brasília).';
  }
  // A mesma referência de Brasília vale para o dia e a hora, inclusive na virada.
  const parts = new Intl.DateTimeFormat('en', { timeZone: clockZone, year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(now);
  const part = type => Number(parts.find(item => item.type === type).value);
  const target = new Date(Date.UTC(part('year'), part('month') - 1, part('day'), 12));
  if (request.nextMonth) {
    target.setUTCMonth(target.getUTCMonth() + 1, 1);
    return 'O próximo mês será ' + new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC', month: 'long', year: 'numeric' }).format(target) + '.';
  }
  let prefix;
  if (request.boundary === 'next-month-first') {
    target.setUTCMonth(target.getUTCMonth() + 1, 1);
    prefix = 'O primeiro dia do próximo mês será ';
  } else if (request.boundary === 'current-month-last') {
    target.setUTCMonth(target.getUTCMonth() + 1, 0);
    prefix = 'O último dia deste mês será ';
  } else {
    target.setUTCDate(target.getUTCDate() + request.offset);
    prefix = ({ 0: 'Hoje é ', 1: 'Amanhã será ', '-1': 'Ontem foi ', 2: 'Depois de amanhã será ', '-2': 'Anteontem foi ' })[request.offset]
      || (request.offset > 0 ? `Daqui a ${request.offset} dias será ` : `Há ${Math.abs(request.offset)} dias foi `);
  }
  return prefix + new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(target) + '.';
}

function resolveTemporal(message, history) {
  const text = temporalText(message);
  if (officeHoursQuestion.test(text)) return officeHoursReply;
  if (ambiguousClockQuestion.test(text)) {
    const topic = previousTemporalTopic(history);
    if (topic === 'clock') return temporalReply({ clock: true });
    if (topic === 'office') return officeHoursReply;
    return 'Você quer saber a hora atual ou o horário de atendimento do escritório?';
  }
  if (explicitClockFollowup.test(text)) return temporalReply({ clock: true });
  const request = calendar(message);
  return request ? temporalReply(request) : null;
}

// Aceita somente contas explícitas sem unidades ou instruções técnicas.
function arithmetic(text, trusted = false) {
  let expression = normalize(text).replace(/[.!?]+$/g, '').replace(/\s+/g, ' ').trim()
    .replace(/^por favor /, '').replace(/,? por favor$/, '')
    .replace(/^((?:calcule|resolva|(?:faz|faca) (?:a|esta|essa) conta)),? por favor,? /, '$1 ')
    .replace(/^(?:quanto (?:e|da)|qual (?:e )?o resultado de|(?:me )?(?:diga|informe) quanto (?:e|da)|(?:pode|poderia|consegue)(?: me)? (?:calcular|resolver)|(?:eu )?preciso do resultado de|(?:calcule|calcular|resolva|resolver)(?: (?:a|esta|essa) conta)?|(?:faz|faca) (?:a|esta|essa) conta(?: de)?)(?::\s*|\s+)/, '');
  if (expression.length > 100 || (!trusted && /\d[.,]\d{3}(?:\D|$)/.test(expression))) return null;
  expression = expression.replace(/dividido por/g, '/').replace(/vezes|×|x/g, '*').replace(/\bmais\b/g, '+').replace(/\bmenos\b/g, '-').replace(/,/g, '.').trim();
  expression = expression.replace(/([+*/-])\s*(-(?:\d+(?:\.\d*)?|\.\d+))/g, '$1($2)');
  if (!/^[\d\s+*/().-]+$/.test(expression) || !/\d/.test(expression) || !/[+*/-]/.test(expression) || /\*\*|\/\/|\/\*|\*\//.test(expression)) return null;
  if ((expression.match(/\d+(?:\.\d*)?|\.\d+/g) || []).length < 2) return null;
  if (!trusted && (expression.match(/\d+/g) || []).some(number => number.length > 12)) return null;
  return expression;
}

function continuation(text, base) {
  if (!Number.isFinite(base) || Math.abs(base) > Number.MAX_SAFE_INTEGER) return null;
  const match = normalize(text).replace(/[.!?]+$/g, '').match(/^(?:e\s+)?(mais|menos|vezes|dividido por)\s+(-?\d+(?:,\d{1,2})?)$/);
  if (!match) return null;
  const operation = { mais: '+', menos: '-', vezes: '*', 'dividido por': '/' }[match[1]];
  return arithmetic('(' + String(base) + ') ' + operation + ' (' + match[2] + ')', true);
}

function restoreArithmetic(core, history) {
  for (const turn of history) {
    if (turn?.role !== 'user' || typeof turn.content !== 'string') continue;
    const expression = continuation(turn.content, core.getState().lastResult) || arithmetic(turn.content);
    if (expression) {
      const result = core.resolve(expression);
      if (result?.sessionIntent !== 'offline_calculation' || !Number.isFinite(core.getState().lastResult)) core.reset();
    } else core.reset();
  }
}

function resolveExactVisitorMessage(message, history = [], pagePath = '') {
  if (typeof message !== 'string' || !message.trim() || message.length > 600) return null;
  const previous = Array.isArray(history) ? history.slice(-8) : [];
  const temporal = resolveTemporal(message, previous);
  if (temporal) return temporal;
  const utility = resolveVisitorUtility(message);
  if (utility) return utility;
  const core = createLisaCore();
  restoreArithmetic(core, previous);
  const previousResult = core.getState().lastResult;

  // A LISA real recebe cada mensagem primeiro, em ambiente sem acesso ao ELO principal.
  const social = classifyStoreSocial(message);
  const result = core.resolve(social?.input || socialAliases.get(words(message)) || message);
  // Uma intenção social reconhecida pela mensagem inteira tem precedência:
  // “com licença” não deve ser confundido com a licença de um projeto.
  if (social && result?.sessionIntent === 'offline_conversation') {
    const reply = socialReply(core.getState().topic, message, social);
    if (reply) return reply;
  }
  // A base pública da A91 completa a LISA com os dados exatos da loja.
  const officeAnswer = resolveStoreFacts(message, previous, pagePath);
  if (officeAnswer) return officeAnswer;

  const expression = continuation(message, previousResult) || arithmetic(message);
  if (expression) {
    const calculation = core.resolve(expression);
    const value = core.getState().lastResult;
    if (calculation?.sessionIntent === 'offline_calculation' && Number.isFinite(value) && Math.abs(value) <= Number.MAX_SAFE_INTEGER) return calculation.fullAnswer;
    return null;
  }

  if (result?.sessionIntent !== 'offline_conversation') return null;
  return socialReply(core.getState().topic, message, social);
}

function socialReply(topic, message, social) {
  if (topic === 'greeting') {
    const greeting = words(message).includes('boa tarde') ? 'Boa tarde!' : words(message).includes('boa noite') ? 'Boa noite!' : words(message).includes('bom dia') ? 'Bom dia!' : 'Olá!';
    return greeting + ' Como posso ajudar? Posso explicar os projetos à venda, o pacote completo ou encaminhar você ao escritório da ' + site.shortName + '.';
  }
  if (topic === 'thanks') return 'Por nada! Se precisar de mais informações, é só escrever. Para solicitar uma proposta, use “Falar com o escritório”.';
  if (topic === 'bye') return 'Até mais! Quando precisar, o escritório da ' + site.shortName + ' está disponível pelo botão “Falar com o escritório”.';
  if (topic === 'identity') return 'Sou o ELO, assistente virtual da ' + site.shortName + '. Posso explicar os serviços e os projetos do catálogo e ajudar você a falar com o escritório.';
  if (topic === 'help' && words(message) !== 'socorro') return 'Posso ajudar com informações sobre os projetos à venda, o pacote completo e os serviços da ' + site.shortName + '. Conte o que você procura.';
  if (topic === 'offline' && (social?.intent === 'offline' || offlineRequests.has(words(message)))) return 'Com esta página já carregada, posso continuar respondendo às perguntas simples e às informações cadastradas da loja. Perguntas que precisam da IA e o contato pelo WhatsApp dependem de conexão.';
  // Sem comandos de sistemas, mídia, dados privados ou orientação técnica genérica.
  return null;
}

export function resolveLisaStore(message, history = [], pagePath = '') {
  if (typeof message !== 'string' || !message.trim() || message.length > 600) return null;
  const exact = resolveExactVisitorMessage(message, history, pagePath);
  if (exact) return exact;
  const capability = visitorCapabilityReply(message);
  if (capability) return capability;
  const corrected = visitorQueryCorrection(message);
  // Só tenta novamente com uma correção única e limitada. O widget preserva
  // a mensagem e o histórico originais ao enviar uma consulta para a IA.
  return corrected ? resolveExactVisitorMessage(corrected, history, pagePath) || visitorCapabilityReply(corrected) : null;
}
