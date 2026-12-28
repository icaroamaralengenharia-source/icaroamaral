import { getQuickReply } from './elo-respostas-rapidas.mjs?v=a91-elo-fast-1';
import { classifyStoreSocial } from './lisa-social.mjs?v=a91-lisa-200-1';
import { contact, services } from './config.mjs?v=20261226-10';
import { storeCatalog, storePath } from './store-catalog.mjs?v=a91-store-launch-1';

// Amplia apenas a forma de perguntar. Respostas, preços e canais continuam nas
// fontes públicas; pedidos com condições ou assuntos adicionais não são locais.
const normalize = value => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
const hasPhrase = (text, phrase) => (' ' + text + ' ').includes(' ' + phrase + ' ');
const vocabulary = value => new Set(value.split(/\s+/).filter(Boolean));
const common = 'a o as os e eh ou de do da dos das em no na nos nas para por pelo pela pelos pelas com ao aos um uma uns umas meu minha seu sua esse essa este esta isso isto desse dessa deste desta voce voces a91 escritorio empresa eu me mim qual quais que como quanto sao ser esta estao tem tenho ja depois pode podem posso faco fazer quero queria gostaria preciso saber dizer informe informar me diga por favor';
const controlled = (text, words, required, limit = 45) => {
  const tokens = text.split(' ').filter(Boolean);
  const allowed = vocabulary(common + ' ' + words);
  return tokens.length <= limit && tokens.every(token => allowed.has(token)) && required.every(pattern => pattern.test(text));
};
const stripGreeting = text => text.replace(/^(?:(?:oi+|ola|alo|bom dia|boa tarde|boa noite)\s+)+/, '')
  .replace(/\s+por favor$/, '').trim();
const published = storeCatalog.projects.filter(project => project.status === 'published');
const aliases = project => [normalize(project.title), normalize(project.code)];
const namedProjects = text => published.filter(project => aliases(project).some(alias => hasPhrase(text, alias)));
const withoutName = (text, project) => aliases(project).reduce((value, alias) => value.replaceAll(alias, ' '), text).replace(/\s+/g, ' ').trim();
const productWords = vocabulary(common + ' oi ola bom dia boa tarde noite informacoes informacao detalhes sobre modelo modelos projeto projetos pacote completo custa custam custo sai fica valor valores preco precos inicial iniciais comprar contratar venda disponivel referencia codigo arquitetonico estrutural eletrico hidrossanitario minha obra gostei gosto interessa interesse conhecer estou olhando vendo olhei olhava conte mostrar mostra passa passar corresponde dele dela nesse nessa naquele naquela so somente apenas disciplina disciplinas isolado isolada individual separado separada');
const safeProductWords = text => {
  const tokens = text.split(' ').filter(Boolean);
  return tokens.length <= 40 && tokens.every(token => productWords.has(token));
};
const priceRequest = text => /\b(?:preco|precos|valor|valores|custa|custam|custo)\b/.test(text)
  || /\bquanto\s+(?:e|sai|fica)\b/.test(text);
const smallTalk = text => /^(?:(?:oi+|ola|alo|bom dia|boa tarde|boa noite|tudo bem|tudo bom|obrigado|obrigada|muito obrigado|muito obrigada|valeu|ok|certo)\s*)+$/.test(text);
const isSocialTurn = message => {
  const social = classifyStoreSocial(message);
  return social?.intent === 'greeting' || social?.intent === 'thanks' || social?.intent === 'bye';
};
const factsHistory = history => {
  let skipAssistant = false;
  return history.filter(turn => {
    if (turn?.role === 'user') {
      skipAssistant = isSocialTurn(turn.content);
      return !skipAssistant;
    }
    return !(turn?.role === 'assistant' && skipAssistant);
  });
};
const barePrice = text => priceRequest(text) && safeProductWords(text)
  && !/\b(?:arquitetonico|estrutural|eletrico|hidrossanitario|obra|construcao|construir|execucao)\b/.test(text);

function selectedProject(text, history, pagePath) {
  const named = namedProjects(text);
  if (named.length) return named.length === 1 ? named[0] : null;
  for (const turn of [...history].reverse()) {
    if (turn?.role !== 'user') continue;
    const previous = stripGreeting(normalize(turn.content));
    if (smallTalk(previous) || (barePrice(previous) && namedProjects(previous).length === 0)) continue;
    if (/\b(?:nao|nunca|sem|esquece|cancelar|cancela)\b/.test(previous)) return null;
    const projects = namedProjects(previous);
    if (projects.length !== 1 || !safeProductWords(withoutName(previous, projects[0]))) return null;
    return projects[0];
  }
  return published.find(project => pagePath === storePath + project.slug + '/' || pagePath === storePath + project.slug + '/index.html') || null;
}

const canonical = (question, history, pagePath) => getQuickReply(question, history, pagePath);
const serviceDescription = id => services.find(service => service.id === id)?.description || null;
const otherContactOwner = text => /\b(?:meus?|minhas?|nossos?|nossas?)\b/.test(text)
  || /\b(?:seu|sua) contato\b/.test(text);
const contactQuestion = text => /^(?:(?:por favor )?(?:qual|quais|como)\b|(?:me )?(?:diga|informe|passa|passe)\b|(?:pode|podem)(?: me)? (?:dizer|informar|passar)\b|(?:voces|a91|o escritorio|a empresa) tem\b)/.test(text);

export function resolveStoreFacts(message, history = [], pagePath = '') {
  if (typeof message !== 'string' || !message.trim() || message.length > 600) return null;
  const previous = Array.isArray(history) ? history : [];
  // Só pares sociais completos deixam de interromper o contexto de catálogo.
  // O histórico original continua intacto para o envio conversacional remoto.
  const lookupHistory = factsHistory(previous);
  const text = stripGreeting(normalize(message));
  if (!text) return null;

  // O helper antigo também aceita a palavra "obra" numa pergunta de modelo.
  // Antes de consultá-lo, separe custo da construção do preço dos projetos.
  if (priceRequest(text) && /\b(?:obra|construcao|construir|execucao)\b|\bcasa pronta\b/.test(text)) {
    const models = namedProjects(text);
    const question = models.length === 1 ? withoutName(text, models[0]) : text;
    if (models.length > 1 || !controlled(question, 'preco precos valor valores projeto projetos pacote completo construcao construir obra execucao casa pronta custa custam custo sai fica inclui incluido incluida incluso inclusa cobre tudo', [
      /\b(?:preco|precos|valor|valores|custa|custam|custo|quanto)\b/, /\b(?:obra|construcao|construir|execucao|casa pronta)\b/
    ])) return null;
    return canonical('O preço é do projeto ou da construção?', lookupHistory, pagePath);
  }

  const existing = getQuickReply(message, lookupHistory, pagePath);
  if (existing) return existing;
  const answer = question => canonical(question, lookupHistory, pagePath);

  // Cada regra consome o vocabulário da mensagem inteira: uma palavra de preço,
  // cidade, condição de pagamento ou dado técnico extra impede o atalho de FAQ.
  if (controlled(text, 'preco valor pacote completo projeto projetos construcao construir obra casa pronta inclui incluido incluida inclusa incluso cobre tudo', [
    /\b(?:preco|valor|inclui|cobre)\b/, /\b(?:construcao|obra|casa)\b/
  ])) return answer('O preço é do projeto ou da construção?');

  if (controlled(text, 'pacote completo projeto projetos quatro 4 disciplinas vem inclui incluido incluida inclusos incluidas recebo receber acompanha acompanham composto compoe plantas desenhos documentos', [
    /\b(?:pacote|projetos)\b/, /\b(?:vem|inclui|incluid[oa]s?|inclus[oa]s?|recebo|receber|acompanha|acompanham|disciplinas|composto|compoe)\b/
  ])) return answer('O que recebo no pacote completo?');

  if (controlled(text, 'planta plantas arquivo arquivos download downloads baixar baixo disponivel disponiveis ficam fica assim pago pagar pagamento compra contratar contratacao apos imediato imediata imediatamente recebo receber', [
    /\b(?:plantas?|arquivos?|downloads?|baixar)\b/, /\b(?:imediat[oa]|imediatamente|assim|pago|pagar|pagamento|compra|contratacao)\b/
  ])) return answer('O que recebo no pacote completo?');

  if (controlled(text, 'projeto projetos tudo aprovado aprovada aprovados aprovadas aprovacao prefeitura municipio municipal automatico automatica garantem garantido garantida garantia vem pronto pronta', [
    /\b(?:aprovad[oa]s?|aprovacao)\b/, /\b(?:prefeitura|municipio|municipal|garantem|garantid[oa]|garantia|automatic[oa]|vem)\b/
  ])) return answer('O projeto já está aprovado pela prefeitura?');

  if (controlled(text, 'da pra dar adaptar adaptacoes adaptacao mudar alterar alteracoes modificar fachada fachadas planta plantas terreno ambientes ambiente distribuicao informacoes precisam necessario necessarias preciso cidade municipio dimensoes medidas topografia desejados programa', [
    /\b(?:adaptar|adaptacoes|adaptacao|mudar|alterar|alteracoes|modificar)\b/, /\b(?:fachadas?|plantas?|terreno|ambientes?|distribuicao)\b/
  ])) return answer('Posso adaptar a fachada e a planta?');

  if (controlled(text, 'usar utilizar construir reproduzir mesmo projeto projetos varios varias dois duas terrenos terreno imovel imoveis implantacao implantacoes', [
    /\b(?:usar|utilizar|construir|reproduzir)\b/, /\b(?:varios|varias|dois|duas|implantacoes)\b/, /\b(?:projetos?|terrenos?|imoveis|imovel|implantacoes)\b/
  ])) return answer('Posso usar o mesmo projeto em vários imóveis?');

  if (controlled(text, 'compra comprar contratacao licenca exclusiva exclusivo exclusividade direitos autorais da nao projeto projetos arquivos arquivo revender revenda reproduzir reproducao', [
    /\b(?:licenca|direitos|revender|revenda|reproduzir|reproducao)\b/,
    /\b(?:exclusiv[ao]|exclusividade|autorais|revender|revenda|reproduzir|reproducao)\b/
  ])) return answer('Quais são os direitos autorais?');

  if (controlled(text, 'ha existem existe tem projeto projetos fazem fazem projetam trabalham praca pracas paisagismo espacos publicos empresas prefeituras prefeitura orgaos administracao cidade minha contratar contratacao', [
    /\b(?:pracas?|prefeituras?|orgaos|espacos publicos)\b/, /\b(?:projetos?|contratar|contratacao|fazem|projetam)\b/
  ])) return answer('Há projetos para praças, empresas e prefeituras?');

  if (controlled(text, 'servicos oferece oferecem faz fazem trabalha trabalham atuam engenharia arquitetura', [
    /\bservicos\b/, /\b(?:oferece|oferecem|faz|fazem|trabalha|trabalham|atuam|sao)\b/
  ])) return answer('Quais serviços vocês oferecem?');

  if (controlled(text, 'trabalham atua atuam fazem oferece oferecem realizam recuperacao estrutural estruturas projetos reforco diagnostico intervencoes', [
    /\b(?:trabalham|atua|atuam|fazem|oferece|oferecem|realizam)\b/, /\brecuperacao\b/, /\b(?:estrutural|estruturas)\b/
  ])) return serviceDescription('estruturas');

  if (controlled(text, 'trabalham atua atuam fazem oferece oferecem realizam desenvolvem elaboram projetos projeto arquitetonicos arquitetonico eletricos eletrico hidrossanitarios hidrossanitario complementares combate incendio', [
    /\b(?:trabalham|atua|atuam|fazem|oferece|oferecem|realizam|desenvolvem|elaboram)\b/,
    /\bprojetos?\b/, /\b(?:arquitetonicos?|eletricos?|hidrossanitarios?|complementares|incendio)\b/
  ])) return serviceDescription('arquitetura');

  if (controlled(text, 'trabalham atua atuam fazem oferece oferecem realizam elaboram laudo laudos pericia pericias judicial judiciais engenharia tecnicos tecnicas', [
    /\b(?:trabalham|atua|atuam|fazem|oferece|oferecem|realizam|elaboram)\b/, /\b(?:laudos?|pericias?)\b/
  ])) return serviceDescription('pericias');

  if (controlled(text, 'area regiao onde atendimento atendem atende atendida atendido brasil todo inteira inteiro pais nacional alcance', [
    /\b(?:atendimento|atendem|atende|atendida|atendido)\b/, /\b(?:area|regiao|onde|brasil|pais|nacional|alcance)\b/
  ])) return answer('Qual a área de atendimento?');

  if (!otherContactOwner(text) && contactQuestion(text) && controlled(text, 'whatsapp telefone celular numero contato publico falar entrar uso usado passa passe passar', [
    /\b(?:whatsapp|telefone|celular|numero)\b/
  ])) return 'O WhatsApp público da A91 é ' + contact.phone + ': ' + contact.whatsappBase + contact.whatsappNumber + '. Você também pode usar “Falar com o escritório”, abaixo da conversa.';

  if (!otherContactOwner(text) && contactQuestion(text) && controlled(text, 'e mail email contato publico endereco uso usar pedir solicitar enviar mandar orcamento mensagem proposta atendimento passa passe passar', [
    /\b(?:email|e mail)\b/
  ])) return 'Para pedir atendimento ou uma proposta, use o e-mail público do escritório: ' + contact.email + '. Informe o modelo ou serviço, a cidade e o que precisa contratar.';

  if (!otherContactOwner(text) && controlled(text, 'falar conversar contato entrar pessoa atendente humano humana alguem engenheiro engenheira arquiteto arquiteta contratar contratacao atendimento solicitar solicito', [
    /\b(?:falar|conversar|contato|contratar|contratacao)\b/
  ])) return answer('Como falar com o escritório?');

  if (controlled(text, 'preco base valor pacote inclui incluido incluida inclusos incluidas incluso inclusa cobre cobre sondagem topografia levantamento topografico taxas publicas prefeitura aprovacoes', [
    /\b(?:preco|valor|pacote)\b/, /\b(?:inclui|incluid[oa]s?|inclus[oa]s?|cobre)\b/, /\b(?:sondagem|topografia|topografico|taxas|aprovacoes)\b/
  ])) return published.flatMap(project => project.notes || []).find(note => /^Levantamento topográfico, sondagem, taxas públicas, aprovações/.test(note)) || null;

  // O nome/código deve identificar um único modelo. O restante só pode conter
  // uma consulta simples: números, negações e requisitos adicionais ficam fora.
  const named = namedProjects(text);
  if (named.length > 1 || /\b(?:nao|nunca|sem|esquece|cancelar|cancela)\b/.test(text)) return null;
  const project = selectedProject(text, lookupHistory, pagePath);
  const residual = project ? withoutName(text, project) : text;
  if (!safeProductWords(residual)) return null;
  if (project && (priceRequest(text) || named.length === 1)) {
    const parts = ['arquitetonico', 'estrutural', 'eletrico', 'hidrossanitario'].filter(part => hasPhrase(text, part));
    const isolated = /\b(?:so|somente|apenas|isolad[oa]|individual|separad[oa])\b/.test(residual);
    if (priceRequest(text) && parts.length > 0 && parts.length < 4 && (isolated || !hasPhrase(text, 'pacote completo'))) {
      return answer('Qual o preço ' + parts.join(' ') + ' ' + project.title + '?');
    }
    return answer('Qual o preço do pacote completo ' + project.title + '?');
  }
  if (barePrice(text)) return answer('Qual o preço?');
  return null;
}
