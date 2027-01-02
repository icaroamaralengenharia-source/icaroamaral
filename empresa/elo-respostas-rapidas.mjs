import { site, presentation } from './config.mjs?v=20261226-10';
import { storeCatalog, storeFaq, storePath } from './store-catalog.mjs?v=a91-store-launch-1';

// Respostas institucionais verificáveis não precisam aguardar o serviço de IA.
// Intenções ambíguas e perguntas técnicas continuam no atendimento conversacional.
const normalize = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
const hasPhrase = (text, phrase) => (' ' + text + ' ').includes(' ' + phrase + ' ');
const published = storeCatalog.projects.filter(project => project.status === 'published');
const brl = amount => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(amount);
const greeting = /^(?:(?:oi+|ola|alo|bom dia|boa tarde|boa noite|tudo bem com voce|tudo bem|tudo bom|como vai|e ai)\s*)+$/;
const polite = new Set(['obrigado', 'obrigada', 'muito obrigado', 'muito obrigada', 'valeu', 'ok obrigado', 'ok obrigada', 'certo obrigado', 'certo obrigada']);
const priceQuestions = new Set(['quanto custa', 'qual o preco', 'quais os precos', 'quais os valores', 'quanto custam os projetos', 'qual o valor do pacote completo']);
const isSmallTalk = text => greeting.test(text) || polite.has(text);
const aliases = project => [normalize(project.title), normalize(project.code)];
const namedProjects = text => published.filter(project => aliases(project).some(alias => hasPhrase(text, alias)));
const shortProductWords = new Set(('oi ola bom dia boa tarde noite qual o os a as um uma e de do da dos das por favor me diga pode voce voces gostaria quero tenho interesse saber informacoes informacao detalhes sobre esse este essa esta modelo projeto pacote completo custa quanto valor valores preco precos comprar contratar venda disponivel referencia codigo arquitetonico estrutural eletrico hidrossanitario com para minha obra').split(' '));

function currentProject(text, history, pagePath) {
  const named = namedProjects(text);
  if (named.length) return named.length === 1 ? named[0] : null;
  for (const turn of [...history].reverse()) {
    if (turn.role !== 'user') continue;
    const previousText = normalize(turn.content);
    if (isSmallTalk(previousText) || priceQuestions.has(previousText)) continue;
    if (/\b(?:nao|nunca|sem)\b/.test(previousText)) return null;
    const previous = namedProjects(previousText);
    if (previous.length) return previous.length === 1 ? previous[0] : null;
    // Uma mudança de assunto impede atribuir automaticamente o preço da página.
    return null;
  }
  return published.find(project => pagePath === storePath + project.slug + '/' || pagePath === storePath + project.slug + '/index.html') || null;
}

// Palavras do catálogo também aparecem em perguntas gerais. Só conserva o
// atalho comercial quando a referência ao produto/escritório é identificável.
// Não acrescenta respostas de conhecimentos gerais: esses pedidos seguem à IA.
export function isClearlyGeneralStoreQuestion(message, history = [], pagePath = '') {
  const text = normalize(message);
  const explicitStore = namedProjects(text).length > 0 || /\b(?:a91|catalogo|loja|pacote completo|pacote de projetos)\b/.test(text);
  if (explicitStore) return false;
  const question = text.replace(/^(?:(?:oi+|ola|bom dia|boa tarde|boa noite|por favor)\s+)+/, '')
    .replace(/^(?:quero saber|gostaria de saber|pode me dizer)\s+/, '');
  const definition = question.match(/^(?:o que (?:e|sao|significa|significam)|qual (?:e )?o significado de|(?:me )?(?:defina|explique)(?: (?:o conceito|o significado) de)?|como (?:e|sao|funciona|funcionam))\s+(.+)$/);
  if (definition) {
    const subject = definition[1].replace(/^(?:um|uma|o|a|os|as)\s+/, '').replace(/\s+(?:em geral|no geral)$/, '');
    if (/^(?:e mail|email|correio eletronico|whatsapp|disciplinas?|direitos? autorais|licencas?(?: de uso)?|pacote|planta|projeto|praca|jardim)$/.test(subject)) return true;
  }
  const ownCreativeWork = /\b(?:meu|minha|meus|minhas) (?:imagens?|fotos?|desenhos?|projetos?|plantas?|arquivos?)\b/.test(question)
    && /\b(?:usar|publicar|reproduzir|distribuir|revender|alterar|editar|modificar|mudar)\b/.test(question);
  if (ownCreativeWork && !currentProject(question, Array.isArray(history) ? history : [], pagePath)) return true;
  if (/\b(?:preco|custo|valor|custa)\b/.test(question) && /\b(?:construcao|construir|execucao|obra|casa pronta)\b/.test(question)
    && !/\b(?:pacote|projetos?|modelos?)\b/.test(question)) return true;
  return /\b(?:preco|valor|custo) (?:final )?(?:de|do|da) (?:(?:um|uma|meu|minha|este|esse|o|a) )?terreno\b/.test(question);
}

function productReply(project) {
  const price = project.price ? '\n\nO pacote completo tem preço inicial de ' + brl(project.price.amount) + '. É o valor dos projetos, sem a construção.' : '';
  return project.title + ' (' + project.code + '): ' + project.description + price +
    '\n\nInclui arquitetônico, estrutural, elétrico e hidrossanitário, desenvolvidos após a contratação. Terreno, área, adaptações, prazos e entregáveis são confirmados na proposta. A aprovação municipal depende das exigências locais.\n\nUse “Falar com o escritório” para solicitar a proposta deste modelo.';
}

const faqAlternatives = [
  ['o preco e do projeto ou da construcao', 'isso inclui a construcao', 'o valor inclui a obra', 'o preco inclui a construcao', 'o valor e da casa ou do projeto'],
  ['o que vem no pacote', 'o que inclui o pacote', 'o que inclui o pacote completo', 'o que esta incluido no pacote', 'o que recebo no pacote completo', 'quais projetos estao incluidos', 'o que acompanha o projeto'],
  ['o projeto ja esta aprovado', 'o projeto ja vem aprovado', 'o projeto ja esta aprovado pela prefeitura', 'voces garantem a aprovacao na prefeitura', 'ja posso aprovar na prefeitura'],
  ['posso adaptar o projeto', 'posso adaptar a fachada e a planta', 'posso pedir adaptacoes', 'posso alterar a planta', 'posso adaptar ao meu terreno'],
  ['posso usar o mesmo projeto em varios imoveis', 'posso usar o projeto em dois terrenos', 'posso revender o projeto', 'quais sao os direitos autorais'],
  ['ha projetos para pracas empresas e prefeituras', 'voces fazem projetos para prefeituras', 'voces fazem projetos de pracas', 'tem projeto de praca'],
];
const faqAnswers = new Map();
storeFaq.forEach(faq => {
  const alternatives = faqAlternatives.find(group => group.includes(normalize(faq.question))) || [];
  for (const question of [normalize(faq.question), ...alternatives]) faqAnswers.set(question, faq.answer);
});

export function getQuickReply(message, history = [], pagePath = '') {
  const text = normalize(message);
  if (!text) return null;
  if (isClearlyGeneralStoreQuestion(message, history, pagePath)) return null;
  if (greeting.test(text)) {
    const salutation = hasPhrase(text, 'boa tarde') ? 'Boa tarde!' : hasPhrase(text, 'boa noite') ? 'Boa noite!' : hasPhrase(text, 'bom dia') ? 'Bom dia!' : 'Olá!';
    return salutation + ' Como posso ajudar? Posso explicar os projetos à venda, o pacote completo ou encaminhar você ao escritório da ' + site.shortName + '.';
  }
  if (polite.has(text)) return 'Por nada! Se precisar de mais informações, é só escrever. Para solicitar uma proposta, use “Falar com o escritório”.';

  // Retira somente uma saudação inicial; o restante precisa corresponder à pergunta inteira.
  const question = text.replace(/^(?:(?:oi+|ola|bom dia|boa tarde|boa noite)\s+)+/, '');
  if (faqAnswers.has(question)) return faqAnswers.get(question);
  if (['quais servicos voces oferecem', 'quais sao os servicos', 'quais servicos', 'o que a a91 faz'].includes(question)) {
    return presentation.introduction + ' ' + presentation.nextStep + '\n\n' + presentation.serviceArea + '. Você procura um projeto, acompanhamento de obra ou uma avaliação técnica?';
  }
  if (['qual a area de atendimento', 'onde voces atendem', 'voces atendem em todo o brasil'].includes(question)) return presentation.serviceArea + '. Informe a cidade e o serviço para o escritório avaliar o atendimento.';
  if (['como falar com o escritorio', 'quero falar com o escritorio', 'quero falar com uma pessoa', 'quero falar com um atendente', 'como contratar'].includes(question)) {
    return 'Toque em “Falar com o escritório”, abaixo da conversa. Você poderá revisar a mensagem no WhatsApp e informar o modelo ou serviço, a cidade e o que precisa contratar.';
  }

  const project = currentProject(question, Array.isArray(history) ? history : [], pagePath);
  const residual = project ? aliases(project).reduce((value, alias) => value.replaceAll(alias, ' '), question).trim() : question;
  const simpleProductRequest = residual.split(/\s+/).filter(Boolean).length <= 35 && residual.split(/\s+/).filter(Boolean).every(word => shortProductWords.has(word));
  const asksPrice = /\b(?:preco|precos|valor|valores|custa|quanto)\b/.test(question);
  const namesProject = namedProjects(question).length === 1;
  if (project && simpleProductRequest && (asksPrice || namesProject)) {
    const disciplines = ['arquitetonico', 'estrutural', 'eletrico', 'hidrossanitario'].filter(part => hasPhrase(question, part));
    if (asksPrice && disciplines.length > 0 && disciplines.length < 4 && !hasPhrase(question, 'pacote completo')) {
      return 'O preço publicado de ' + brl(project.price.amount) + ' para ' + project.title + ' é do pacote completo, com arquitetônico, estrutural, elétrico e hidrossanitário. Não há preço de disciplina isolada publicado. Para contratar somente parte do pacote, o escritório precisa avaliar o escopo e apresentar uma proposta.';
    }
    return productReply(project);
  }
  if (priceQuestions.has(question)) {
    if (history.some(turn => turn.role === 'user' && !isSmallTalk(normalize(turn.content)))) {
      return 'Você quer o preço de qual modelo ou serviço? Informe o nome ou código do projeto, ou o serviço de engenharia. Assim não confundo o valor do catálogo com outro atendimento.';
    }
    if (pagePath.startsWith(storePath)) {
      const prices = published.filter(item => item.price?.currency === 'BRL').map(item => item.price.amount);
      if (!prices.length) return 'Os valores dos modelos serão confirmados pelo escritório. Conte qual projeto você procura para solicitar uma proposta.';
      return 'Os pacotes do catálogo começam em ' + brl(Math.min(...prices)) + ', com arquitetônico, estrutural, elétrico e hidrossanitário. São preços iniciais dos projetos, sem construção, e o valor final depende do escopo e das adaptações. Qual modelo chamou sua atenção?';
    }
    return 'Você procura o preço de um projeto do catálogo ou de um serviço de engenharia? Informe o modelo ou o serviço para eu orientar o contato com o escritório.';
  }
  return null;
}
