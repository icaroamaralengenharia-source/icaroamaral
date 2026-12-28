// Reconhece apenas mensagens sociais completas. Qualquer pedido adicional fica
// fora destas gramáticas e deve continuar pelo fluxo normal do assistente.
const canonicalInputs = Object.freeze({
  greeting: 'olá',
  thanks: 'obrigado',
  bye: 'tchau',
  identity: 'quem é você',
  help: 'ajuda',
  offline: 'estou offline',
});

function normalizeSocial(message) {
  if (typeof message !== 'string' || !message.trim() || message.length > 600) return '';
  // Não apaga código, marcação nem caracteres desconhecidos para fabricar uma
  // frase social a partir de um pedido diferente. Pontuação vira separador.
  const text = message.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[.,!?;:()…-]/g, ' ').replace(/\s+/g, ' ').trim();
  return /^[a-z0-9 ]+$/.test(text) ? text : '';
}

const address = '(?:elo|lisa|pessoal|gente|equipe|a91)';
const hello = '(?:oi|oie|ola|bom dia|boa tarde|boa noite|e ai|eai|salve|fala)';
const wellbeing = '(?:tudo (?:bem|bom|certo)|como (?:vai|voce esta|voce vai))';
const greeting = `(?:${address} )?(?:${hello}(?: ${address})?(?: ${wellbeing})?|${wellbeing})(?: ${address})?`;
const gratitude = '(?:(?:muito )?(?:obrigad[oa]|brigad[oa]|brigadao|valeu|agradeco)(?: mesmo)?(?: (?:pela|pelo|por) (?:ajuda|atencao|explicacao|resposta|informacao|orientacao|retorno|tudo))?(?: mesmo)?(?: de (?:coracao|verdade))?(?: (?:voce )?ajudou(?: (?:muito|bastante|demais))?)?)';
const thanks = `(?:${address} )?${gratitude}(?: ${address})?`;
const farewell = `(?:${address} )?(?:tchau|ate (?:mais|logo|a proxima|breve)|falou|vou sair(?: agora)?|vou encerrar(?: por (?:aqui|hoje))?|encerramos(?: por (?:aqui|hoje))?|ficamos por aqui|por hoje e so)(?: ${address})?`;

// Os complementos são sociais e limitados; nunca aceitam texto livre depois de
// uma saudação, um agradecimento ou uma despedida.
const byePattern = new RegExp(`^(?:(?:${greeting}|${thanks}) )?${farewell}(?: (?:${farewell}|${thanks}|${greeting})){0,2}$`);
const thanksPattern = new RegExp(`^(?:${greeting} )?${thanks}(?: ${thanks})?(?: ${greeting})?$`);
const greetingPattern = new RegExp(`^${greeting}$`);

function completeQuestion(phrases) {
  return new RegExp(`^(?:${greeting} )?(?:por favor )?(?:${address} )?(?:${phrases.join('|')})(?: ${address})?(?: por favor)?$`);
}

const identityPattern = completeQuestion([
  'quem (?:e|eh) voce',
  '(?:qual (?:e )?(?:o )?)?(?:seu|teu) nome',
  'com quem (?:estou|to) (?:conversando|falando)',
  '(?:voce|vc) (?:trabalha|atua) (?:para|pra|em) qual empresa',
  'de qual empresa (?:voce|vc) e',
  '(?:voce|vc) e (?:o elo|a lisa|(?:um |uma )?(?:pessoa|ser humano|humano|humana|robo|bot|assistente(?: virtual)?))(?: ou (?:um |uma )?(?:pessoa|ser humano|humano|humana|robo|bot|assistente(?: virtual)?))?',
  'fal[ae] (?:de|sobre) voce',
]);

const helpPattern = completeQuestion([
  'ajuda|comandos',
  '(?:me )?ajud[ae]|ajude me',
  '(?:eu )?preciso de (?:uma )?(?:ajuda|ajudinha|orientacao)(?: (?:por )?aqui)?',
  '(?:voce )?(?:pode|consegue|poderia) me (?:ajudar|orientar)(?: (?:por )?aqui)?',
  'o que (?:voce )?(?:(?:consegue|pode|sabe) fazer|faz)(?: (?:aqui|neste chat|nesse chat|nesta conversa|nessa conversa))?',
  '(?:como|em que) voce pode me ajudar',
  '(?:voce )?(?:pode|consegue|poderia) me orientar a usar (?:esta|essa) (?:conversa|ferramenta|pagina)',
  'como (?:eu )?(?:uso|posso usar) (?:este|esse|o) (?:chat|assistente)',
  'nao sei por onde comecar(?: (?:aqui|neste chat))?',
]);

const disconnected = '(?:sem (?:internet|conexao)|offline|em modo aviao)';
const offlinePattern = completeQuestion([
  '(?:(?:estou|to) )?(?:sem (?:internet|conexao)|offline)(?: agora)?',
  'modo aviao|tem internet',
  `(?:voce )?(?:funciona|responde|continua funcionando)(?: ${disconnected}| se a (?:internet|conexao) cair)`,
  `(?:o que|quais perguntas) (?:eu )?(?:ainda )?(?:consigo|posso) (?:perguntar|fazer) ${disconnected}`,
  `(?:voce )?(?:consegue|pode) (?:responder|conversar|falar comigo)(?: ${disconnected}| com a pagina (?:ja )?(?:aberta|carregada) e o (?:celular|computador|dispositivo) ${disconnected})`,
  `(?:esta|essa|a) pagina (?:funciona|continua funcionando) ${disconnected}`,
  `como (?:voce|o chat) funciona ${disconnected}`,
]);

/** @returns {{input: string, intent: 'greeting'|'thanks'|'bye'|'identity'|'help'|'offline'} | null} */
export function classifyStoreSocial(message) {
  const text = normalizeSocial(message);
  if (!text) return null;
  const rules = [
    ['bye', byePattern],
    ['thanks', thanksPattern],
    ['identity', identityPattern],
    ['offline', offlinePattern],
    ['help', helpPattern],
    ['greeting', greetingPattern],
  ];
  for (const [intent, pattern] of rules) {
    if (pattern.test(text)) return { input: canonicalInputs[intent], intent };
  }
  return null;
}
