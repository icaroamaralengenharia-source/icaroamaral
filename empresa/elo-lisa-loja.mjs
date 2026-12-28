import { createLisaCore } from './lisa-core.mjs?v=a91-lisa-store-1';
import { resolveStoreFacts } from './lisa-loja-fatos.mjs?v=a91-lisa-200-1';
import { classifyStoreSocial } from './lisa-social.mjs?v=a91-lisa-200-1';
import { site } from './config.mjs?v=20261226-10';

const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const words = value => normalize(value).replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
const dateRequests = new Set(['que dia e hoje', 'data de hoje', 'hoje e que dia', 'que dia e amanha', 'que dia foi ontem', 'que horas sao', 'hora atual']);
const offlineRequests = new Set(['estou sem internet', 'estou offline', 'sem internet', 'modo aviao', 'tem internet']);
const socialAliases = new Map([
  ['qual e o seu nome', 'quem é você'], ['qual e seu nome', 'quem é você'],
  ['ate logo', 'tchau'], ['oi elo', 'oi'], ['ola elo', 'olá'],
  ['bom dia elo', 'bom dia'], ['boa tarde elo', 'boa tarde'], ['boa noite elo', 'boa noite'],
]);

// Aceita somente contas explícitas sem unidades ou instruções técnicas.
function arithmetic(text, trusted = false) {
  let expression = normalize(text).replace(/[.!?]+$/g, '').replace(/^(?:quanto e|calcule|calcular|faz a conta|faca a conta)\s+/, '');
  if (expression.length > 100 || (!trusted && /\d[.,]\d{3}(?:\D|$)/.test(expression))) return null;
  expression = expression.replace(/dividido por/g, '/').replace(/vezes|×|x/g, '*').replace(/\bmais\b/g, '+').replace(/\bmenos\b/g, '-').replace(/,/g, '.').trim();
  expression = expression.replace(/([+*/-])\s*(-\d+(?:\.\d+)?)/g, '$1($2)');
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

export function resolveLisaStore(message, history = [], pagePath = '') {
  if (typeof message !== 'string' || !message.trim() || message.length > 600) return null;
  const previous = Array.isArray(history) ? history.slice(-8) : [];
  const core = createLisaCore();
  restoreArithmetic(core, previous);
  const previousResult = core.getState().lastResult;

  // A LISA real recebe cada mensagem primeiro, em ambiente sem acesso ao ELO principal.
  const social = classifyStoreSocial(message);
  const result = core.resolve(social?.input || socialAliases.get(words(message)) || message);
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

  if (result?.sessionIntent === 'offline_date' && dateRequests.has(words(message))) return result.fullAnswer + ' Conforme o relógio do seu dispositivo.';
  if (result?.sessionIntent !== 'offline_conversation') return null;
  const topic = core.getState().topic;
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
