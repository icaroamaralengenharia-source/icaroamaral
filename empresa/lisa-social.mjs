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
const tokenAliases = new Map([
  ['vc', 'voce'], ['qm', 'quem'], ['qem', 'quem'],
  ['obg', 'obrigado'], ['obgd', 'obrigado'], ['vlw', 'valeu'],
  ['flw', 'falou'], ['tchao', 'tchau'], ['maiss', 'mais'],
  ['dya', 'dia'], ['obrigadaa', 'obrigada'], ['ajudaa', 'ajuda'],
  ['tardee', 'tarde'], ['noit', 'noite'],
]);

function normalizeSocial(message) {
  if (typeof message !== 'string' || !message.trim() || message.length > 600) return '';
  // Somente emojis decorativos conhecidos nas bordas. Símbolos de urgência,
  // código, marcação e demais caracteres desconhecidos continuam inválidos.
  const decoration = '(?:👋|🙏|🙂|😊|😀|😄|🤝|👍|🙌|📴)(?:\\uFE0F)?(?:[\\u{1F3FB}-\\u{1F3FF}])?';
  let text = message.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[.,!?;:()…-]/g, ' ').replace(/\s+/g, ' ').trim();
  text = text.replace(new RegExp(`^(?:${decoration}\\s*)+|(?:\\s*${decoration})+$`, 'gu'), ' ').trim();
  if (!/^[a-z0-9 ]+$/.test(text)) return '';
  // Substitui tokens inteiros e nunca elimina palavras de um pedido composto.
  return text.split(' ').map(token => tokenAliases.get(token) || token).join(' ');
}

const address = '(?:elo|lisa|assistente|pessoal(?: da a91)?|gente|equipe(?: a91)?|turma|a91)';
const hello = '(?:oi{1,3}e{0,2}|ola{1,2}|bom dia|boa tarde|boa noite|boa madrugada|e ai|eai|eae|salve|fala|alo|opa|ei)';
const wellbeing = '(?:tudo (?:bem|bom|certo)(?: por ai)?|beleza|como (?:vai|voce esta|voce vai|estamos|vao as coisas(?: por ai)?)|espero que (?:voce )?esteja bem)';
const greeting = `(?:${address} )?(?:${hello}(?: ${address})?(?:(?: e)? ${hello})?(?: ${wellbeing})?|${wellbeing}|passando (?:para|pra) dar um oi)(?: ${address})?`;
const gratitudeWord = '(?:obrigad[oa]|obrigadao|brigad[oa]|brigadao|valeu|agradeco|gratidao|agradecid[oa])';
const gratitudeObject = '(?:ajuda|atencao|explicacao|resposta|informacao|orientacao|retorno|tudo|paciencia|explicar|esclarecer|responder|orientar)';
const appreciation = '(?:(?:voce )?ajudou(?: (?:muito|bastante|demais))?|foi de (?:grande|muita) ajuda)';
const gratitude = `(?:(?:(?:show|perfeito|era isso|ficou claro|tmj|consegui entender|a explicacao ajudou|agora ficou mais claro|muito gentil da sua parte)(?: e)? )?(?:eu )?(?:muito )?${gratitudeWord}(?: mesmo)?(?: (?:pela|pelo|por|a) ${gratitudeObject})?(?: mesmo)?(?: de (?:coracao|verdade))?(?: ${appreciation})?|${appreciation})`;
const thanks = `(?:${address} )?${gratitude}(?: ${address})?`;
const farewell = `(?:${address} )?(?:tchau(?:zinho)?|ate (?:mais|logo|a proxima(?: conversa)?|breve|amanha|outra hora|depois)|falou|fui|vou sair(?: agora| da conversa)?|vou encerrar(?: o chat| por (?:aqui|hoje))?|vou ficar por aqui|encerramos(?: por (?:aqui|hoje))?|(?:ficamos|fico) por aqui|por hoje e so|a gente se fala depois|volto (?:mais tarde|depois)|preciso ir|ja vou indo|um abraco|tenha (?:um bom dia|uma boa tarde|uma boa noite))(?: ${address})?`;

// Os complementos são sociais e limitados; nunca aceitam texto livre depois de
// uma saudação, um agradecimento ou uma despedida.
const byePattern = new RegExp(`^(?:(?:${greeting}|${thanks})(?: e)? )?${farewell}(?:(?: e)? (?:${farewell}|${thanks}|${greeting})){0,2}$`);
const thanksPattern = new RegExp(`^(?:${greeting}(?: e)? )?${thanks}(?:(?: e)? ${thanks})?(?: ${greeting})?$`);
const greetingPattern = new RegExp(`^${greeting}$`);

function completeQuestion(phrases, introductions = []) {
  // Cordialidades e contexto de uso só valem quando o restante da mensagem
  // também corresponde por inteiro a uma pergunta de escopo conhecido.
  const courtesy = '(?:por favor|com licenca|se possivel)';
  const introduction = introductions.length ? `(?:(?:${introductions.join('|')}) )?` : '';
  return new RegExp(`^(?:${courtesy} )?(?:${greeting} )?(?:${courtesy} )?${introduction}(?:${address} )?(?:${phrases.join('|')})(?: ${address})?(?: por favor)?$`);
}

const identityEntity = '(?:pessoa(?: de verdade)?|ser humano|humano|humana|robo|bot|assistente(?: virtual)?|inteligencia artificial|ia|maquina|programa|atendente(?: humano)?|sistema automatico|atendimento automatico|funcionario(?: humano)?(?: da a91)?)';
const identityPattern = completeQuestion([
  'quem (?:e|eh) (?:voce|(?:esse|este|o) elo)',
  '(?:qual (?:e )?(?:o )?)?(?:seu|teu) nome',
  'como voce se chama',
  'como posso chamar voce',
  'com quem (?:(?:estou|to) (?:conversando|falando)|(?:eu )?converso)',
  'voce (?:trabalha|atua) (?:para|pra|em) qual empresa',
  'de qual empresa voce e',
  '(?:qual|que) empresa voce (?:representa|integra)',
  'de quem e (?:este|esse|o) assistente',
  'quem (?:responde|(?:esta )?respondendo)(?: (?:(?:neste|nesse|no) chat|aqui))?',
  'tem (?:uma )?pessoa (?:respondendo|falando) (?:aqui|neste chat)',
  '(?:estou|to) falando com (?:uma? )?(?:maquina|pessoa|ia|assistente(?: virtual)?)',
  '(?:voce )?(?:pode|poderia) se apresentar',
  '(?:me )?dig[ae] (?:o )?(?:seu|teu) nome',
  '(?:voce )?(?:pode|poderia) dizer quem esta falando comigo',
  '(?:qual|que) (?:e )?(?:a )?sua identidade',
  'que tipo de assistente voce e',
  'voce representa a a91',
  'e (?:uma )?ia que responde aqui',
  'voce tem (?:um )?nome',
  '(?:eu )?queria saber quem voce e',
  'qual (?:e )?o nome (?:deste|desse|do) assistente',
  '(?:este|esse|o) chat tem (?:um )?assistente virtual',
  'o que significa voce ser (?:virtual|(?:um )?assistente(?: virtual)?)',
  'voce faz parte da a91',
  `(?:voce|o elo|a lisa) e (?:o elo|a lisa|(?:um |uma |o |a )?${identityEntity})(?: ou (?:um |uma )?${identityEntity})?`,
  'fal[ae] (?:de|sobre) voce',
]);

const helpPattern = completeQuestion([
  'ajuda|comandos',
  '(?:me )?ajud[ae]|ajude me',
  '(?:eu )?preciso de (?:uma )?(?:ajuda|ajudinha|orientacao)(?: (?:por )?aqui)?',
  '(?:voce )?(?:pode|consegue|poderia) me (?:ajudar|ajuda|orientar)(?: (?:por )?aqui)?',
  'o que (?:voce )?(?:(?:consegue|pode|sabe) fazer|faz)(?: (?:aqui|neste chat|nesse chat|nesta conversa|nessa conversa))?',
  '(?:como|em que) voce (?:pode|consegue) me (?:ajudar|orientar)',
  'o que (?:eu )?posso (?:fazer|perguntar)(?: (?:aqui|neste chat|nesse chat|nesta conversa|com (?:este|esse|o) assistente))?',
  '(?:voce )?(?:pode|consegue|poderia) me orientar a usar (?:esta|essa) (?:conversa|ferramenta|pagina)',
  'como (?:eu )?(?:uso|posso usar|funciona) (?:este|esse|esta|essa|o|a) (?:chat|conversa|assistente|atendimento|pagina)',
  '(?:voce )?(?:(?:pode|poderia|consegue) me explicar|me explic[ae]) como (?:usar (?:o|este|esse) chat|conversar(?: aqui)?|funciona (?:este|esse|o) (?:chat|assistente|atendimento))',
  'quais (?:sao )?(?:as )?(?:suas|tuas) (?:funcoes|possibilidades|capacidades)',
  '(?:me )?mostr[ae] por onde comecar',
  '(?:eu )?quero (?:conhecer (?:este|esse|o) (?:chat|atendimento|assistente)|saber (?:as )?(?:suas|tuas) (?:possibilidades|funcoes|capacidades))',
  'e (?:a )?minha primeira vez aqui(?: como comeco)?',
  '(?:eu )?preciso de (?:uma )?(?:orientacao|ajuda|ajudinha) para (?:usar|entender) (?:esta|essa|a) (?:pagina|conversa|ferramenta)',
  '(?:me )?d[ae] uma mao(?: (?:por )?aqui)?',
  '(?:voce )?(?:consegue|pode|poderia) me dar (?:uma )?(?:ajuda|mao)',
  'tem como me ajudar(?: aqui)?',
  'nao sei por onde comecar(?: (?:aqui|neste chat))?',
  'quais perguntas cabem (?:neste|nesse) atendimento',
  'qual (?:e )?o (?:assunto|alcance) (?:deste|desse|do) (?:chat|atendimento)',
  'como comeco a (?:falar|conversar) com (?:este|esse|o) assistente',
  '(?:eu )?quero entender o que (?:este|esse|o) atendimento oferece',
  'por onde comeco (?:nesta|nessa) pagina',
  'voce (?:pode|consegue) explicar (?:as )?suas funcoes',
  'em que assuntos voce ajuda(?: aqui)?',
  '(?:me )?cont[ae] para que serve (?:este|esse|o) chat',
  'como consigo (?:uma )?orientacao inicial',
  'estou conhecendo (?:esta|essa|a) pagina (?:voce )?pode me orientar',
  'que informacoes voce (?:pode|consegue) explicar(?: por aqui)?',
  'ainda nao entendi como conversar(?: aqui)?',
  'voce (?:pode|consegue) explicar como funciona (?:esta|essa|a) conversa',
], [
  'acabei de abrir (?:esta|essa|a) pagina',
  'estou conhecendo o atendimento',
  'tenho uma duvida sobre (?:este|esse|o) chat',
  'nunca usei (?:esta|essa|a) conversa antes',
]);

const connection = '(?:internet|conexao|rede|net)';
const disconnected = `(?:sem ${connection}|sem dados moveis|offline|em modo aviao)`;
const chatSubject = '(?:voce|o elo|a lisa|o chat|este chat|esse chat|o assistente|este assistente|esse assistente|o atendimento|este atendimento|esta pagina|essa pagina|a pagina)';
const loadedPage = '(?:esta|essa|a) pagina (?:ja )?(?:aberta|carregada)';
const offlinePattern = completeQuestion([
  `(?:(?:estou|to) )?(?:sem ${connection}|offline)(?: agora)?`,
  'modo aviao|tem internet',
  `(?:${chatSubject} )?(?:funciona|responde|continua funcionando)(?: ${disconnected}| se a ${connection} cair)`,
  `(?:o que|quais perguntas) (?:eu )?(?:ainda )?(?:consigo|posso) (?:perguntar|fazer|usar) ${disconnected}`,
  `(?:${chatSubject} )?(?:consegue|pode) (?:responder|conversar|falar comigo)(?: ${disconnected}| com ${loadedPage} e o (?:celular|computador|dispositivo) ${disconnected})`,
  `${chatSubject} conversa comigo com o (?:celular|computador|dispositivo) ${disconnected}`,
  `da (?:para|pra) (?:conversar|perguntar|usar o chat) ${disconnected}`,
  `quais funcoes continuam ${disconnected}`,
  `com ${loadedPage} ${chatSubject} (?:funciona|responde|conversa) ${disconnected}`,
  `${loadedPage} (?:consegue|pode) (?:responder|conversar|funcionar) ${disconnected}`,
  `(?:eu )?consigo consultar as informacoes (?:ja )?carregadas ${disconnected}`,
  `se a ${connection} cair ${chatSubject} (?:ainda )?(?:responde(?: algo)?|conversa|funciona)`,
  `a ${connection} caiu ${chatSubject} (?:ainda )?(?:consegue|pode) (?:conversar|responder|funcionar)`,
  '(?:eu )?quero entender os limites do modo offline',
  `as respostas simples continuam com ${loadedPage} e ${disconnected}`,
  `(?:voce )?(?:pode|consegue) explicar o que depende de ${connection}(?: (?:neste|nesse) atendimento)?`,
  `como ${chatSubject} funciona ${disconnected}`,
  `${chatSubject} continua com (?:alguma|uma) funcao local ${disconnected}`,
  `se (?:esta|essa|a) pagina estiver (?:ja )?carregada o que funciona ${disconnected}`,
  `como ficam as perguntas quando a ${connection} falha`,
  `a ia depende de (?:conexao|internet)(?: (?:neste|nesse) atendimento)?`,
  `o contato com o escritorio precisa de (?:internet|conexao)`,
  `voce (?:consegue|pode) explicar as limitacoes ${disconnected}`,
  'voce (?:pode|consegue) orientar quais respostas sao locais',
  `quais informacoes (?:da|desta|dessa) pagina carregada continuam disponiveis ${disconnected}`,
  'o modo aviao impede todas as respostas (?:deste|desse|do) chat',
  `com a aba aberta consigo conversar ${disconnected}`,
  'o atendimento tem respostas cadastradas para uso local',
  '(?:eu )?quero saber o que continua disponivel quando fico offline',
  'se (?:meu|o) wi fi cair ha alguma resposta simples local',
  'a pagina previamente carregada ajuda no uso sem conexao',
  `voce depende de ${connection} para responder tudo`,
  'voce distingue uma resposta local de uma consulta a ia',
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
