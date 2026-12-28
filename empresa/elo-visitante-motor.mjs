// Motor exclusivo do atendimento público. Sem rede, ferramentas, documentos,
// armazenamento, credenciais ou dependência do aplicativo ELO oficial.
const fold=value=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const decoration='(?:👋|🙏|🙂|😊|😀|😄|🤝|👍|🙌|📴)(?:\\uFE0F)?(?:[\\u{1F3FB}-\\u{1F3FF}])?';
const edgeDecoration=new RegExp(`^(?:${decoration}\\s*)+|(?:\\s*${decoration})+$`,'gu');

function questionText(message){
 if(typeof message!=='string'||!message.trim()||message.length>600)return null;
 let text=fold(message).replace(/[.,!?;:()…—-]/g,' ').replace(/\s+/g,' ').trim();
 text=text.replace(edgeDecoration,' ').trim();
 if(!/^[a-z0-9 ]+$/.test(text))return null;
 return text.replace(/^(?:(?:oi+|oie|ola|bom dia|boa tarde|boa noite)(?: elo| lisa| assistente)? |por favor ){1,2}/,'')
  .replace(/ (?:elo|lisa|assistente)$/,'').replace(/ por favor$/,'').trim();
}

const document='(?:(?:um|uma|o|a|os|as) )?(?:pdf|relatorios?|documentos?|arquivos?(?: (?:de )?(?:pdf|word|docx|texto|relatorio))?|anexos?)(?: ou (?:um |uma )?(?:pdf|relatorios?|documentos?|arquivos?))?';
const siteActor='(?:(?:o|este|esse) (?:elo|chat|assistente|atendimento)(?: da a91)?(?: neste chat| nesse chat)?)';
const location='(?:aqui|por aqui|neste chat|nesse chat|nesta conversa|nessa conversa|neste atendimento|nesse atendimento)';
const fileVerb='(?:gerar|criar|anexar|enviar|produzir|entregar|disponibilizar)';
const capabilityPatterns=[
 new RegExp(`^voce (?:pode|consegue) ${fileVerb} ${document}(?: para download)? ${location}$`),
 new RegExp(`^voce tem (?:capacidade|funcao|ferramenta)(?: de| para) ${fileVerb} ${document} ${location}$`),
 new RegExp(`^${siteActor} (?:pode|consegue) ${fileVerb} ${document}(?: para download)?(?: ${location})?$`),
 new RegExp(`^${siteActor} tem (?:capacidade|funcao|ferramenta)(?: de| para) ${fileVerb} ${document}(?: ${location})?$`),
 new RegExp(`^e possivel receber ${document} (?:produzido|gerado|criado) por ${siteActor}$`),
 new RegExp(`^quais (?:sao )?(?:os )?limites (?:deste|desse|do) (?:chat|assistente) para ${document}$`),
 new RegExp(`^da (?:para|pra) saber se ${siteActor} (?:cria|gera|anexa|envia|produz) ${document}(?: ${location})?$`),
 new RegExp(`^voce (?:pode|consegue) (?:explicar|informar|esclarecer) se (?:${siteActor} )?(?:gera|cria|produz) ${document}(?: em arquivo)?$`),
 new RegExp(`^voce (?:so|apenas) orienta ou tambem (?:cria|gera|produz) ${document} ${location}$`),
 new RegExp(`^voce (?:cria|gera|produz) ${document} ou orienta o contato com o escritorio$`),
 new RegExp(`^${siteActor} (?:gera|cria|produz) ${document}(?: para (?:download|baixar))?$`),
];

export function visitorCapabilityReply(message){
 const text=questionText(message);
 if(!text||!capabilityPatterns.some(pattern=>pattern.test(text)))return null;
 return 'Sou o ELO de atendimento do site da A91. Posso explicar os serviços, os projetos do catálogo e as informações publicadas. Não gero nem anexo PDFs, relatórios ou documentos técnicos neste chat, e não acesso os sistemas internos. Para contratar um laudo ou outro documento técnico, use “Falar com o escritório”.';
}

// Só termos públicos do atendimento. Nunca corrige números, códigos,
// nomes de clientes, negações ou verbos que poderiam transformar uma ação.
const vocabulary=new Set(('projeto projetos pacote pacotes preco precos valor valores contato contatos contrato contratos escritorio empresa servico servicos arquitetura arquitetonico arquitetonicos arquitetonica estrutural estruturais estrutura estruturas eletrico eletricos eletrica hidrossanitario hidrossanitarios instalacao instalacoes fiscalizacao acompanhamento recuperacao construcao execucao reforma reformas retrofit prefeitura aprovacao aprovado aprovados adaptacao adaptacoes terreno terrenos fachada fachadas planta plantas licenca licencas direitos autorais whatsapp telefone email documentos documento relatorio relatorios catalogo modelo modelos referencia referencias informacao informacoes residencia paisagismo urbanismo disciplina disciplinas').split(' '));
const candidates=[...vocabulary].filter(word=>word.length>=6);
const preserve=new Set(('projetor projetores planeta planetas plantas plantao preto pretos preta pretas placas placa preso presos presas vapores vapor assinatura assinaturas emissao emissoes senha senhas certificado certificados').split(' '));

function keyboardEdit(a,b){
 if(Math.abs(a.length-b.length)>1)return false;
 if(a.length===b.length){
  let i=0;while(i<a.length&&a[i]===b[i])i++;
  return i<a.length-1&&a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2);
 }
 const longer=a.length>b.length?a:b,shorter=a.length>b.length?b:a;
 let i=0;while(i<shorter.length&&longer[i]===shorter[i])i++;
 return longer.slice(i+1)===shorter.slice(i);
}

export function visitorQueryCorrection(message){
 if(typeof message!=='string'||!message.trim()||message.length>600)return null;
 // Não remove marcação, programação ou símbolos para fabricar outra intenção.
 if(!/^[\p{L}\p{M}\d\s.,!?;:()…—-]+$/u.test(message))return null;
 const text=fold(message);
 // Identidade, autoria e dados de uma pessoa ou de um contrato não são
 // consultas neutras de catálogo. Em dúvida, conserva o texto para a IA.
 if(/\b(?:quem|cliente|clientes|comprador|compradora|compradores|compradoras|meu|minha|meus|minhas|nosso|nossa|nossos|nossas)\b/.test(text))return null;
 let changed=0,ambiguous=false;
 const corrected=message.replace(/[\p{L}\p{M}\d_]+(?:-[\p{L}\p{M}\d_]+)*/gu,(raw,offset,input)=>{
  const word=fold(raw);
  if(/[\d_-]/.test(raw)||input[offset-1]==='.'||/^\s*\(/.test(input.slice(offset+raw.length)))return raw;
  if(word.length<5||word.length>25||vocabulary.has(word)||preserve.has(word))return raw;
  if(word.endsWith('s')&&vocabulary.has(word.slice(0,-1)))return raw;
  if(/(?:ou|aram|avam|ando|endo|indo|amos|aria|ariam|asse|assem|ar|er|ir)$/.test(word))return raw;
  const matches=candidates.filter(target=>keyboardEdit(word,target));
  if(matches.length>1){ambiguous=true;return raw;}
  if(matches.length===1){changed++;return matches[0];}
  return raw;
 });
 return changed>0&&changed<=2&&!ambiguous?corrected:null;
}
