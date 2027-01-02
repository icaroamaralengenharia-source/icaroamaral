import { getQuickReply, isClearlyGeneralStoreQuestion } from './elo-respostas-rapidas.mjs?v=a91-elo-fast-1';
import { classifyStoreSocial } from './lisa-social.mjs?v=a91-lisa-100k-1';
import { contact, services } from './config.mjs?v=20261226-10';
import { storeCatalog, storePath, packageDisciplines } from './store-catalog.mjs?v=a91-store-launch-1';

function officeEmailAnswer() {
  return contact.email
    ? 'O e-mail público do escritório é ' + contact.email + '. Informe o modelo ou serviço, a cidade e o que precisa contratar.'
    : 'Fale com o escritório pelo WhatsApp ' + contact.phone + ': ' + contact.whatsappBase + contact.whatsappNumber + '. Use “Falar com o escritório” e informe o modelo ou serviço, a cidade e o que precisa contratar.';
}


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

// Vocabulários por assunto, sempre consumindo a pergunta inteira. Não há busca
// por frase de teste nem resposta obtida de palavras soltas em texto arbitrário.
const wideCommon = common + ' se sim nao mas ainda tambem mesmo mesma mesmo apenas so todo toda todos todas cada algo outro outra outros outras mais menos la aqui ai antes durante apos desde ate entre sem fora segundo segundo pela pelos parte partes vez momento agora depois necessario necessarios necessaria necessarias precisa precisamos precisam preciso precisaria devo deve devem sera seriam seria seja sejam ficam fica ficar fiquei recebe recebemos receber recebo vem traz trazer tem temos ter ha existe existem consta constam encontro encontrar consigo consegue conseguem possivel podemos poderia poderiam gostaria gostariamos estou estamos consultando vendo olhando querendo selecionando escolhido escolhida escolhi selecionei anterior aquela aquele aquilo nesse nessa naquele naquela neste nesta dessas desses dessas dessas daquele daquela minha meu seus suas meus minhas voce voces vc equipe profissional profissionais cliente clientes interessado interessada interesse gostou gostei querer saber entendo entender esclarecer esclarece explique explicar explicacao informacao informacoes infos detalhe detalhes detalhar detalha apresenta apresentar apresentado informado informada informados informar informe informa me diz diga dizer passa passe passar pode favor gentileza pfv pra pro para quanto qual quais que porque como quando onde e eh ou isso isto esse essa este esta dessa desse dele dela por aqui inclusive realmente exatamente ja entao comercial comerciais publico publica publicos publicas oficial nacional basico basica padrao completo completa completos completas pacote pacotes projeto projetos modelo modelos referencia referencias codigo codigos catalogo loja vitrine proposta propostas contratacao contratar contrato contratos compra comprar comprado comprada comprador pedido pedir solicitar solicitado solicitacao atendimento servico servicos trabalho trabalhos contato contatos a91 escritorio empresa frentes tipos atividades areas atuacao atua atuam atuamos trabalha trabalham trabalhar faz fazemos fazem fazer oferece oferecem oferecer realizam realiza desenvolve desenvolvem desenvolvimento elaborar elaboram elaboracao faz parte parte caminho inicio iniciar comeco comecar assunto caminho identifico identificar escolhido escolhida escolha opcao opcoes consulta conversar conversa falando falei foi indicado indiquei vimos ficou tela pagina abri cliquei relacao voltando continuar continuando';
const wideFiller = 'sobre partir fala falar sabe achei ele ela identificado identificada mandar conta contar comparar aparece aparecem entram entra entram entram permitido permitida quem serao feitos feitas feito feita inclui incluem incluir incluidos incluidas incluido incluida incluso inclusa havera assim sera serao desenvolvida desenvolvido desenvolvidas desenvolvidos contrata ajud a ajuda ajudam pedidas pedido exige exigem autoriza autorizar usado usada usados usadas depende dependem falamos informa informar informada confirmado confirmadas confirmados confirmar discriminar vou avaliar possam disponivel disponiveis disponiveis encontra encontram encontrou encontro atende atendem entro peço peco site cidade nome nomear anunciado anunciados anunciada anunciado em relacao entr ar acontece execucao imagem imagens desenhos executivos projetada tecnica tecnicas basico basica engenharia empresas publico orgao alem depois obra obras e-mail';
const wideVocabularyCache = new Map();
const wideAllows = (text, words, required, limit = 65) => {
  const tokens = text.split(' ').filter(Boolean);
  let allowed = wideVocabularyCache.get(words);
  if (!allowed) { allowed = vocabulary(wideCommon + ' ' + wideFiller + ' ' + words); wideVocabularyCache.set(words, allowed); }
  return tokens.length > 0 && tokens.length <= limit && tokens.every(token => allowed.has(token)) && required.every(pattern => pattern.test(text));
};
// Retira só enquadramentos informativos completos e ancorados. Não remove texto
// livre depois de uma palavra-chave, nem elimina outro objetivo do pedido.
const informationPrefix = /^(?:(?:eu )?gostaria de confirmar uma informacao|me ajud[ae] com (?:esta|essa) duvida(?: da a91)?|antes de (?:procurar o escritorio|pedir uma proposta(?: a a91)?) (?:eu )?queria saber|antes de pedir uma proposta a a91|estou (?:olhando as opcoes do site|consultando a loja e queria saber)|(?:voce )?pode esclarecer (?:para mim|esta duvida do catalogo)|minha duvida sobre o atendimento e esta|no contexto do atendimento(?: da a91)?|quero organizar meu pedido ao escritorio|estou com (?:esta|essa) pergunta|(?:voce )?consegue esclarecer|(?:voce )?poderia me responder esta questao do atendimento|no atendimento comercial|tenho uma duvida antes de pedir proposta)\s+/;
const informationSuffix = /\s+(?:pode me explicar por aqui|queria entender antes de seguir|fico no aguardo da explicacao|e isso que estou tentando entender|pode orientar meu proximo contato com o escritorio)$/;
function prepareQuestion(message) {
  let text = normalize(message)
    .replace(/\b(?:qto|qnto)\b/g, 'quanto').replace(/\bvlr\b/g, 'valor').replace(/\b(?:pcte|pcto)\b/g, 'pacote')
    .replace(/\bvcs\b/g, 'voces').replace(/\bvc\b/g, 'voce').replace(/\bpfv\b/g, 'por favor').replace(/\bqaul\b/g, 'qual')
    .replace(/\b(?:projs|progetos)\b/g, 'projetos').replace(/\b(?:proj|progeto)\b/g, 'projeto')
    .replace(/\beh\b/g, 'e').replace(/\bta\b/g, 'esta').replace(/\bto\b/g, 'estou');
  for (let count = 0; count < 8; count++) {
    const next = stripGreeting(text).replace(/^(?:por favor|por gentileza|com licenca)\s+/, '').replace(informationPrefix, '').replace(informationSuffix, '').trim();
    if (next === text) break;
    text = next;
  }
  return text;
}
const widePriceWords = 'preco precos precinho valor valores custo custa custam custando sai fica cobrando cobra cobram investimento inicial iniciais inicial entrada partida anunciado anunciada anunciado anuncios publicado publicada publicados anunciado anuncia anunciam publicacao disponivel disponibilizado valor anunciado confirmar confirma confirme consultar confira queria por inteiro todo quatro arquitetonico estrutural eletrico hidrossanitario disciplinas disciplina isolado isolada separado separada individual inteiro';
const wideProduct = text => wideAllows(text, widePriceWords, [], 55);
const wideBarePrice = text => priceRequest(text) || /\b(?:investimento|precinho|cobrando)\b/.test(text);
function wideSelected(text, history, pagePath) {
  const named = namedProjects(text);
  if (named.length) return named.length === 1 ? named[0] : null;
  for (const turn of [...history].reverse()) {
    if (turn?.role !== 'user') continue;
    const prior = prepareQuestion(turn.content);
    if (smallTalk(prior) || isSocialTurn(turn.content)) continue;
    if (/\b(?:nao|nunca|sem|esquece|cancelar|cancela|obra|construcao|execucao|outro|outra|outros|outras|servico|servicos|orcamento|orcamentos)\b/.test(prior)) return null;
    const projects = namedProjects(prior);
    if (projects.length === 0 && wideBarePrice(prior) && wideProduct(prior)) continue;
    return projects.length === 1 && wideProduct(withoutName(prior, projects[0])) ? projects[0] : null;
  }
  return published.find(project => pagePath === storePath + project.slug + '/' || pagePath === storePath + project.slug + '/index.html') || null;
}
const publicNote = beginning => published.flatMap(project => project.notes || []).find(note => note.startsWith(beginning)) || null;

// Uma oferta do escritório não significa inclusão em todos os produtos da loja.
// As disciplinas incluídas vêm do mesmo catálogo público que compõe as páginas.
function contractServiceReply(text, history, pagePath) {
  const named = namedProjects(text);
  if (named.length > 1) return null;
  const question = named.length ? withoutName(text, named[0]) : text;
  if (!wideAllows(question, 'arquitetura arquitetonico arquitetonicos arquitetonica arquitetonicas estrutural estruturais eletrico eletricos eletrica eletricas hidrossanitario hidrossanitarios combate contra incendio incendios reformas reforma retrofit disciplina disciplinas projeto projetos pacote pacotes junto inclui incluido incluida inclusos inclusas inclusoes automaticamente automatico automatica parte integra integrar servem serve fazem oferecem elaboram trabalham atendem confirma confirmar proxima proximas existentes existente apoio', [], 65)) return null;
  if (/\b(?:preco|valor|custa|custam|custo|orcamento|dimensione|calcule)\b/.test(question)) return null;
  const advertised = [
    { id: 'incendio', pattern: /\bincendios?\b/, source: 'arquitetura', label: 'combate a incêndio', evidence: /\bincendio\b/ },
    { id: 'arquitetonico', pattern: /\b(?:arquitetura|arquitetonic[oa]s?)\b/, source: 'arquitetura', label: 'projetos arquitetônicos', evidence: /\bprojetos arquitetonicos\b/ },
    { id: 'estrutural', pattern: /\b(?:estrutural|estruturais)\b/, source: 'estruturas', label: 'projetos estruturais', evidence: /\bprojetos estruturais\b/ },
    { id: 'eletrico', pattern: /\beletric[oa]s?\b/, source: 'arquitetura', label: 'projetos elétricos', evidence: /\beletricos\b/ },
    { id: 'hidrossanitario', pattern: /\bhidrossanitarios?\b/, source: 'arquitetura', label: 'projetos hidrossanitários', evidence: /\bhidrossanitarios\b/ },
    { id: 'reformas', pattern: /\b(?:reformas?|retrofit)\b/, source: 'arquitetura', label: 'reformas e retrofit', evidence: /\breformas e retrofit\b/ },
  ].filter(item => item.pattern.test(question) && item.evidence.test(normalize(serviceDescription(item.source))));
  if (!advertised.length) return null;
  const priorUser = [...history].reverse().find(turn => turn?.role === 'user' && typeof turn.content === 'string');
  const prior = normalize(priorUser?.content);
  const followup = /^(?:e |tambem |quanto ao |quanto a |e quanto ao |e quanto a )/.test(question);
  const priorService = /\b(?:pacote|disciplina|projeto|projetos|servico|servicos|contratacao)\b/.test(prior) || namedProjects(prior).length === 1
    || (/\b(?:voces|a91|escritorio|empresa)\b/.test(prior) && /\b(?:faz|fazem|oferece|oferecem|trabalha|trabalham|atende|atendem)\b/.test(prior) && /\b(?:estrutural|estruturais|eletric[oa]s?|hidrossanitarios?|incendio|reformas?|retrofit)\b/.test(prior));
  const inclusionQuestion = /\b(?:inclui|incluid[oa]s?|inclus[oa]s?|parte|integra|vem junto)\b/.test(question);
  const packageContext = named.length === 1 || /\b(?:pacote|catalogo|loja|quatro disciplinas|4 disciplinas)\b/.test(question)
    || (followup && /\b(?:pacote|disciplinas?|inclui|incluid[oa]s?|parte)\b/.test(prior))
    || (followup && Boolean(wideSelected(text, history, pagePath)));
  const offeringQuestion = /\b(?:voces|a91|escritorio|empresa)\b/.test(question) && /\b(?:faz|fazem|oferece|oferecem|trabalha|trabalham|elabora|elaboram|desenvolve|desenvolvem|atende|atendem)\b/.test(question);
  const intakeQuestion = /\b(?:posso|podemos|quero|gostaria|preciso)\b/.test(question) && /\b(?:conversar|falar|solicitar|pedir|contratar)\b/.test(question) && /\b(?:projetos?|servicos?|proposta|contratacao)\b/.test(question);
  if (!packageContext && !inclusionQuestion && !offeringQuestion && !intakeQuestion && !(followup && priorService)) return followup ? { answer: null } : null;
  const subjectLabels = advertised.map(item => item.label).join(', ');
  const discipline = advertised.length === 1 ? packageDisciplines.find(item => item.id === advertised[0].id) : null;
  const outsidePackage = advertised.filter(item => !packageDisciplines.some(discipline => discipline.id === item.id));
  const packageList = packageDisciplines.map(item => item.title.toLocaleLowerCase('pt-BR')).join(', ');
  if (packageContext && outsidePackage.length) {
    return { answer: 'O pacote padrão da loja reúne ' + packageDisciplines.length + ' disciplinas: ' + packageList + '. A oferta de ' + outsidePackage.map(item => item.label).join(', ') + ' é anunciada pelo escritório, mas esse serviço não está incluído automaticamente nesse pacote. A necessidade e a contratação específica devem ser definidas na proposta. Qual é o imóvel e a cidade do serviço?' };
  }
  if (packageContext) {
    return { answer: 'O pacote padrão da loja reúne ' + packageDisciplines.length + ' disciplinas: ' + packageList + '. ' + (discipline ? discipline.description + ' ' : '') + 'Escopo, dados necessários e entregas são definidos na proposta. Qual modelo do catálogo você quer consultar?' };
  }
  if (inclusionQuestion) {
    return { answer: 'A A91 anuncia ' + subjectLabels + ' entre seus serviços. A inclusão na sua contratação depende do escopo definido na proposta; a oferta do serviço não confirma que ele já foi contratado. Você está consultando uma nova proposta ou quer confirmar uma contratação existente?' };
  }
  const existingBuilding = advertised.some(item => item.id === 'reformas')
    ? ' Informe também as condições existentes no imóvel. O escopo das intervenções será definido na proposta.' : '';
  return { answer: 'Sim. A A91 anuncia ' + subjectLabels + ' entre seus serviços. ' + (discipline ? discipline.description + ' ' : '') + 'Para definir a proposta, informe a cidade, o tipo de imóvel e o que precisa desenvolver ou alterar. Assim, o escritório identifica as atividades e os documentos necessários para a contratação.' + existingBuilding };
}

function expandedFacts(text, history, pagePath) {
  const named = namedProjects(text);
  if (named.length > 1) return null;
  const question = named.length === 1 ? withoutName(text, named[0]) : text;
  if (!named.length && /^(?:(?:preciso de|sobre|queria saber de) )?(?:preco|valor|valores|orcamento|pacote|projetos?|catalogo|fachada|estrutural|arquitetonico|hidrossanitario|eletrico|licenca|prefeitura|adaptacao|planta)$/.test(question)) return 'Qual modelo ou serviço você quer consultar? Conte sua dúvida para eu orientar o atendimento.';
  // Não completa políticas, condições, dimensões ou instruções que não existem
  // na base pública. Códigos válidos já foram retirados antes da checagem numérica.
  if (/\b(?:bitcoin|btc|pix|parcelado|parcelas|juros|cartao|desconto|cashback|carteira|cotacao|franquias?|marca|transferir|transfira|pague|saldo|senha|cpf|cnpj|secreto|privado|particular|cadastrado|cadastro|armazenado|nominal|faturamento|funcionarios|instagram|plantao|chave|banco|dimensione|dimensionar|calcule|armadura|espessura|diametro|disjuntor|potencia|talude|argiloso|contemplacao|su[ií]tes?|quartos?|banheiros?|metragem|largura|minima|alvara|horas|dias|semana|semanas|amanha)\b/.test(question) || /\b\d+\b/.test(question.replace(/\b4\b/g, 'quatro'))) return null;
  const answer = value => canonical(value, history, pagePath);
  const fits = (words, required) => wideAllows(question, words, required);

  if (named[0]?.slug === 'distrito-urbano' && fits('bairro bairros inteiro inteira irrestrito irrestrita limite limites delimitado delimitada edificios predios mostrados mostradas imagem imagens urbano urbana urbanos infraestrutura estudos levantamentos representa equivale cobre cobrindo todos depende dependem dimensionados escopo proprio propria executivo executiva intervencao intervencoes inicial preco valor inclui incluido contratacao define definir definicao desenho conceito', [/\b(?:bairro|predios|edificios|intervencao|infraestrutura|urbano|urbana)\b/, /\b(?:escopo|proposta|inclui|incluid\w*|cobre|representa|equivale|define|definir|depende|dependem|delimitad[oa]|irrestrit[oa]|dimensionados)\b/])) return publicNote('O valor inicial refere-se a uma intervenção');

  if (fits('sondagem topografia topografico levantamento levantamentos taxas municipais municipio prefeitura aprovacoes aprovacao preco precos inicial valor base custo custos anunciado cobrado cobrados cobradas adicional adicionais incluidos incluidas incluido incluida incluso inclusa inclui cobre integrar integram ficam fora externa externos externos tratada tratado acontece informados informa terreno', [/\b(?:sondagem|topografia|topografico|taxas|levantamentos|externos|adicionais|aprovacoes)\b/, /\b(?:preco|valor|custos?|inclui|incluid[oa]s?|inclus[oa]s?|cobre|cobrad\w*|adiciona[li]s?|fora|acontece|integram)\b/])) return publicNote('Levantamento topográfico, sondagem');

  if (fits('licenca licencas exclusiva exclusivo exclusividade direitos autorais reservados reservadas reservado reservada desenhos imagens plantas arquivos material materiais mesmo mesma duas dois tres varios varias lotes lote terreno terrenos imoveis imovel implantacao implantacoes implantar reproduzir reproducao repetir repeticao distribuicao distribuir livremente revender revendido revenda transfere transferir autorizacao especifica adicional adicionais permite uso usar utilizar construir identificada identifica corresponde libera liberar livre internet endereco enderecos segunda outro outra unica unico detentor pessoa pessoas comprados compradas', [/\b(?:licencas?|direitos|autorais|exclusiv\w*|revend\w*|reprodu\w*|repeti\w*|distribuir|implant\w*|usado|usar)\b/])) return answer('Quais são os direitos autorais?');

  if (fits('plantas planta arquivos arquivo pranchas download downloads baixar baixo pago pagar pagamento fechar fecha depois apos hora instante imediato imediata imediatamente instantaneo instantanea automatico automatica automaticamente liberacao liberado disponivel disponiveis prontos pronto prontas pronta acesso tenho feitos feitas definido definicao terreno desenvolvimento entrega', [/\b(?:plantas?|arquivos?|pranchas|downloads?|baixar|desenvolvimento|projetos|entrega)\b/, /\b(?:imediat\w*|instant\w*|automatic\w*|pagar|pago|pagamento|compra|contratar|contratacao|hora|instante|depois|apos|definid[oa]|definicao|desenvolvimento|disponiveis|prontos)\b/])) return answer('O que recebo no pacote completo?');

  if (fits('imagens imagem perspectivas perspectiva visualizacao visualizacoes foto fotos croqui croquis desenho desenhos pranchas prancha plantas planta documento documentos tecnico tecnicos executiva executivas executivo executivos apresentacao apresentado apresentados referencia referencias mostrada mostrado mostrados serve servir substitui substituem equivalem equivale garantem garante define definicoes finais referencia linguagem vitrine comercial comerciais desenvolvimento apenas construir execucao', [/\b(?:imagem|imagens|perspectivas?|visualiza\w*|fotos?|croquis?|desenhos)\b/, /\b(?:substitu\w*|executiv\w*|documentos?|tecnic\w*|apresenta\w*|referencia|define|definicoes|garante|equivale|equivalem|serve|prancha|execucao)\b/])) return publicNote('Modelo comercializado para desenvolvimento');

  if (fits('aprovacao aprovado aprovada aprovados aprovadas aprovar municipal municipais municipio municipios prefeitura cliente automatico automatica automaticamente garante garantem garantida garantido analise analisar orgao competente documentacao compra comprado acontece regras cidade cidades conferidas conferir verificada verificar necessario recuos exigencias locais implantacao decide significa pronto pronta qualquer', [/\b(?:aprovacao|aprovad\w*|aprovar|analise|orgao)\b/, /\b(?:prefeitura|municip\w*|orgao|cidade|automatic\w*|analise|recuos|exigencias|implantacao|aprovad\w*)\b/])) return answer('O projeto já está aprovado pela prefeitura?');

  if (fits('adaptar adaptacao adaptacoes adequar adequacao mudar mudancas alterar alteracoes alteracao modificacoes modificar ajuste ajustar ajustado ajustada adaptado adaptada terreno fachada fachadas planta plantas ambientes ambiente distribuicao programa cidade dimensoes topografia medidas desejados desejadas desejo viabilidade escopo informo informar dados mandar necessario necessarios necessarias avalia avaliam avaliacao define definem definido definir definicao em relacao imagem solicitacoes', [/\b(?:adapt\w*|adequa\w*|mudar|mudancas|alter\w*|modific\w*|ajust\w*|viabilidade)\b/, /\b(?:terreno|fachadas?|plantas?|ambientes?|programa|viabilidade|escopo|projeto|cidade|dimensoes)\b/])) return answer('Posso adaptar a fachada e a planta?');

  if (fits('prazo prazos formatos formato arquivos entrega entregues entregaveis documentos documentacao condicoes tecnicas tecnicos registros responsabilidade tecnica discriminada discriminados combinados combinado combinadas combinada acertados acertado definidos definido definidas definida define definem definir momento explica explicado informado informada informados apresentada apresenta avaliar explicados vao vai ocorre fechamento fechar', [/\b(?:formatos?|entregaveis|prazo|documentos|documentacao|registros|responsabilidade|condicoes tecnicas)\b/, /\b(?:proposta|contratacao|contrato|antes|defini\w*|combinad\w*|informad\w*|acertad\w*|explica\w*|discrimina\w*|apresenta\w*|momento)\b/])) return publicNote('Preço inicial do pacote');

  if (/\b(?:final|definitiv\w*|fechad\w*|muda|depend\w*|conforme|influencia|considera|area|terreno|programa|adaptacoes)\b|\be apenas\b|\binicial ou\b/.test(question) && fits('preco precos valor valores final finais inicial iniciais definitivo definitiva definitivo fechado fechada orcamento muda mudar depende depender conforme escopo adaptacoes adaptacao adaptado area terreno programa influencia influenciar confirma confirmado confirmar considera considerar consideram conheca conhecer anunciado anunciada publicado publicada apenas vitrine definicao ocorre depois definido definir', [/\b(?:preco|valor|orcamento|area|terreno|programa|adaptacoes|proposta)\b/, /\b(?:final|inicial|definitiv\w*|fechad\w*|escopo|muda|depend\w*|conforme|influencia|considera|confirm\w*|definicao)\b/])) return publicNote('Preço inicial do pacote');

  if (fits('preco valor quantia anunciado anunciado anunciada publicado inicial paga pagar pagando materiais material construcao construir construida construido obra obras casa pronta pronto inteira inteiro execucao mao mao obra terreno parte inclui incluido incluida incluso inclusa cobre cobre tambem corresponde so dos projetos vendido vendem vendido paga pagando inteira engenharia', [/\b(?:preco|valor|quantia|paga|pagando|vendem|vendido|inclui|incluid\w*|inclus\w*)\b/, /\b(?:construcao|construir|construid\w*|obra|casa|materiais|terreno|execucao|quantia)\b/])) return answer('O preço é do projeto ou da construção?');

  if (fits('quatro 4 disciplinas disciplina compoe compoem composto formada formado formacao composicao conjunto escopo recebe recebo reunem reune acompanha acompanham inclui incluidos incluidas incluido incluida incluso inclusa arquitetura estrutura instalacoes eletrico eletricos hidrossanitario hidrossanitarios arquitetonico estrutural plantas desenhos documentos vem alem so fachada parte complementares vendido', [/\b(?:pacote|projetos?|disciplinas|conjunto|composicao|arquitetonico|estrutural)\b/, /\b(?:disciplinas|compo\w*|formad\w*|reune|reunem|arquitet\w*|receb\w*|inclui|vem|acompanha|escopo|entender)\b/])) return answer('O que recebo no pacote completo?');

  if (fits('praca pracas paisagismo espacos convivencia publicos publicas orgaos prefeituras prefeitura administracao procedimento conceitos conceito fachadas residencias comercial comerciais atende atendem nacional urbana urbanismo seguem segue encontra encontram solicitar proposta depende escopo trabalho equipe interessar interessam', [/\b(?:pracas?|paisagismo|espacos|prefeituras?|orgaos?|urbanismo|fachadas comerciais)\b/])) return answer('Há projetos para praças, empresas e prefeituras?');

  if (fits('regiao regioes abrangencia alcance geografico geografica atende atendem atendimento territorio nacional brasileiro brasileira brasileiros brasileiras brasil bahia fora pais estados outras outros qualquer inteiro inteira todo toda', [/\b(?:atendimento|atendem|atende|abrangencia|alcance|trabalham)\b/, /\b(?:regiao|regioes|brasil|brasileir\w*|territorio|nacional|pais|estados|geografico|geografica|abrangencia|alcance|bahia)\b/])) return answer('Qual a área de atendimento?');

  const contactOwned = /\b(?:meus?|minhas?|nossos?|nossas?) (?:telefones?|celular|numeros?|contatos?|empresas?|escritorios?|emails?|e mail|enderecos?)\b|\b(?:seu|sua) contato\b/.test(question);
  if (!(/\b(?:contratar|contratacao|proposta)\b/.test(question) && /\b(?:como|onde|quero|pedir|peco|solicitar|informar|inicio)\b/.test(question)) && fits('tipos servicos frentes engenharia arquitetura apresenta apresentar atividades principais atuacao obras avaliacoes tecnicas projetos equipe areas conhecer encontro acompanhamento disponivel disponiveis', [/\b(?:servicos?|frentes|atividades|areas|atuacao|projetos obras|atendimento de engenharia)\b/])) return answer('Quais serviços vocês oferecem?');
  if (!contactOwned && fits('whatsapp zap telefone telefonico telefonico telefonico telefonico celular numero link chamar chama encontre encontra encontro oficial publico comercial passa passe passar poderia me diga contato acesso acessar uso usar', [/\b(?:whatsapp|zap|telefone|telefonico|celular)\b/])) return 'O WhatsApp público da A91 é ' + contact.phone + ': ' + contact.whatsappBase + contact.whatsappNumber + '. Use “Falar com o escritório” para solicitar atendimento.';
  if (!contactOwned && fits('e mail email correio eletronico endereco enderecos duvida envie envio enviar uso usar orcamento mensagem recebe solicitacoes solicitar contato atendimento proposta comercial oficial publico poderia diga diga pedir pedido', [/\b(?:email|e mail|correio eletronico|contato eletronico)\b/]) && !/^(?:quero |vou )?(?:enviar|mande|envie)\b/.test(question)) return officeEmailAnswer();
  if (!contactOwned && !/\bquais? servicos\b/.test(question) && fits('falar falo converso conversar encaminhar pessoa pessoas atendente atendimento humano humana alguem equipe profissional responsavel direto direta entrar acesso acessar botao clico clicar onde encontrado encontra contactar contatos proposta contratar solicito caminho caminho inicio iniciar informo informar assunto precisa precisar comeco comecar interesse envie enviar envio meu minha modelo servico apresentar apresento pedido pedidos solicitar esclarecimento duvida entende informa informacao informacoes uso usar', [/\b(?:falar|falo|converso|conversar|contato|contratar|contratacao|solicitar|proposta|envio|inicio|informar|atendimento humano)\b/, /\b(?:pessoa|atendente|humano|humana|alguem|equipe|profissional|responsavel|escritorio|a91|botao|contato|contratar|contratacao|proposta|modelo|servico|assunto)\b/])) return answer('Como falar com o escritório?') + '\n\nQual modelo ou serviço você procura?';

  if (fits('recuperacao recuperar reforco reforcar estrutural estruturais estruturas elementos intervencao intervencoes diagnostico diagnosticos ampliacoes ampliacao', [/\b(?:recuperacao|reforco|estrutural|estruturais|estruturas)\b/])) return serviceDescription('estruturas');
  if (fits('fiscalizacao fiscalizar gestao gerenciamento acompanhamento acompanha acompanhar execucao executar obras obra etapas prazos prazo custos custo qualidade construcao servicos contratadas contratados tecnico tecnica tecnicos tecnicas', [/\b(?:fiscalizacao|gestao|gerenciamento|acompanha\w*|execucao)\b/, /\b(?:obras?|etapas|servicos|qualidade|construcao|execucao)\b/])) return serviceDescription('estruturas');
  if (fits('arquitetura arquitetonico arquitetonicos complementares complementares eletrico eletricos hidrossanitario hidrossanitarios hidraulica hidraulico agua esgoto instalacoes prediais edificacao empreendimento empreendimentos edificacoes combate prevencao protecao contra incendio alto alta padrao estudo inicial detalhamento reforma reformas retrofit regularizacao imoveis imovel apoio apoiam processos processo habite se documentacao tecnica tecnicos necessidades projetado desenvolvem desenvolvimento solicita projeto eletrica eletrica eletricas', [/\b(?:arquitet\w*|complementares|eletric\w*|hidrossanit\w*|hidraul\w*|instalacoes|incendio|retrofit|reformas?|regularizacao|habite)\b/])) return serviceDescription('arquitetura');
  if (fits('laudo laudos pericia pericias judicial judiciais engenharia tecnico tecnicos tecnica tecnicas relatorio relatorios qualidade avaliacoes avaliacao conflitos conflito questoes edificacao edificacoes construtivas construtiva condicoes produz produzir produzem elabora elaborar elaboracao subsidios apoio apoia atendida construcao', [/\b(?:laudos?|pericias?|relatorios|avaliacoes tecnicas)\b/])) return serviceDescription('pericias');
  if (fits('tipos servicos frentes engenharia arquitetura apresenta apresentar atividades principais atuacao obras avaliacoes tecnicas projetos equipe areas conhecer encontr o encontro pode solicitar acompanha acompanhamento antes proposta', [/\b(?:servicos?|frentes|atividades|areas|atuacao|projetos e acompanhamento|projetos obras)\b/])) return answer('Quais serviços vocês oferecem?');

  if (/\b(?:nao|nunca|sem|esquece|descartei|recusa|cancelar|cancela)\b/.test(question) || !wideProduct(question)) return null;
  if (!named.length && /\b(?:outro|outra|outros|outras|servico|servicos)\b/.test(question)) return 'De qual modelo ou serviço você quer saber o valor? Informe a referência ou o atendimento que precisa contratar.';
  const project = wideSelected(text, history, pagePath);
  if (project && (named.length === 1 || wideBarePrice(question))) {
    const parts = ['arquitetonico', 'estrutural', 'eletrico', 'hidrossanitario'].filter(part => hasPhrase(question, part));
    const isolated = /\b(?:so|somente|apenas|isolad[oa]|individual|separad[oa])\b/.test(question);
    if (wideBarePrice(question) && parts.length > 0 && parts.length < 4 && (isolated || !hasPhrase(question, 'pacote completo'))) return answer('Qual o preço ' + parts.join(' ') + ' ' + project.title + '?');
    return answer('Qual o preço do pacote completo ' + project.title + '?');
  }
  if (wideBarePrice(question)) return answer('Qual o preço?');
  return null;
}

export function resolveStoreFacts(message, history = [], pagePath = '') {
  if (typeof message !== 'string' || !message.trim() || message.length > 600) return null;
  const previous = Array.isArray(history) ? history : [];
  // Só pares sociais completos deixam de interromper o contexto de catálogo.
  // O histórico original continua intacto para o envio conversacional remoto.
  const lookupHistory = factsHistory(previous);
  const text = prepareQuestion(message);
  if (!text) return null;
  if (isClearlyGeneralStoreQuestion(message, lookupHistory, pagePath)) return null;
  if (/^(?:nao|nunca) (?:informe|informar|explique|explicar|fale|falar|mande|envie|mostre|diga|passe|passa|responda)\b/.test(text)) return null;
  if (/\b(?:contatos?|whatsapp|zap|telefone|celular|email|e mail|correio eletronico)\b/.test(text) && /\b(?:cliente|clientes|comprador|compradora|compradores|compradoras|outro|outra|terceiro|terceiros|anterior)\b/.test(text)) return null;
  if (/\b(?:nao|nunca) (?:quero|preciso|procuro|desejo)\b|\b(?:esquece|descartei|em vez de|troque o assunto)\b|\bdeixe\b.{0,30}\bpara depois\b/.test(text)) return null;
  const contractService = contractServiceReply(text, lookupHistory, pagePath);
  if (contractService) return contractService.answer;
  const expanded = expandedFacts(text, lookupHistory, pagePath);
  if (expanded) return expanded;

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
  ])) return officeEmailAnswer();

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
