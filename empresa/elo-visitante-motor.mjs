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

// Utilidades aritméticas fechadas: não interpretam código, dados de projetos,
// dinheiro, densidade, taxas financeiras ou expressões técnicas livres.
const utilityNumber = '[+-]?(?:[1-9]\\d{0,2}(?:\\.\\d{3})+(?:,\\d{1,12})?|\\d+(?:,\\d{1,12})?|\\d+\\.\\d{1,2})';
const utilityNumberOnly = new RegExp('^' + utilityNumber + '$');
function utilityValue(raw) {
 if(!utilityNumberOnly.test(raw))return null;
 const value=Number(raw.includes(',')?raw.replaceAll('.','').replace(',','.'):/^[+-]?[1-9]\d{0,2}(?:\.\d{3})+$/.test(raw)?raw.replaceAll('.',''):raw);
 return Number.isFinite(value)&&Math.abs(value)<=1e12?value:null;
}
function utilityFormat(value) {
 return new Intl.NumberFormat('pt-BR',{maximumSignificantDigits:15}).format(Object.is(value,-0)?0:value);
}
function utilityResult(value) { return Number.isFinite(value)&&Math.abs(value)<=Number.MAX_SAFE_INTEGER; }
const utilityUnits=new Map();
function utilityUnit(dimension,factor,label,names) { for(const name of names.split('|'))utilityUnits.set(name,{dimension,factor,label}); }
utilityUnit('comprimento',0.001,'mm','mm|milimetro|milimetros');
utilityUnit('comprimento',0.01,'cm','cm|centimetro|centimetros');
utilityUnit('comprimento',0.1,'dm','dm|decimetro|decimetros');
utilityUnit('comprimento',1,'m','m|metro|metros');
utilityUnit('comprimento',1000,'km','km|quilometro|quilometros');
utilityUnit('área',0.000001,'mm²','mm2|mm^2|milimetro quadrado|milimetros quadrados');
utilityUnit('área',0.0001,'cm²','cm2|cm^2|centimetro quadrado|centimetros quadrados');
utilityUnit('área',0.01,'dm²','dm2|dm^2|decimetro quadrado|decimetros quadrados');
utilityUnit('área',1,'m²','m2|m^2|metro quadrado|metros quadrados');
utilityUnit('área',1000000,'km²','km2|km^2|quilometro quadrado|quilometros quadrados');
utilityUnit('área',10000,'ha','ha|hectare|hectares');
utilityUnit('volume',0.000000001,'mm³','mm3|mm^3|milimetro cubico|milimetros cubicos');
utilityUnit('volume',0.000001,'cm³','cm3|cm^3|centimetro cubico|centimetros cubicos');
utilityUnit('volume',0.001,'dm³','dm3|dm^3|decimetro cubico|decimetros cubicos');
utilityUnit('volume',1,'m³','m3|m^3|metro cubico|metros cubicos');
utilityUnit('volume',0.001,'L','l|litro|litros');
utilityUnit('volume',0.000001,'mL','ml|mililitro|mililitros');
utilityUnit('massa',0.000001,'mg','mg|miligrama|miligramas');
utilityUnit('massa',0.001,'g','g|grama|gramas');
utilityUnit('massa',1,'kg','kg|quilograma|quilogramas|quilo|quilos');
utilityUnit('massa',1000,'t','t|tonelada|toneladas');
utilityUnit('tempo',1,'s','s|segundo|segundos');
utilityUnit('tempo',60,'min','min|minuto|minutos');
utilityUnit('tempo',3600,'h','h|hora|horas');
utilityUnit('tempo',86400,'dias','dia|dias');
utilityUnit('tempo',604800,'semanas','semana|semanas');
const durationWords=new Map(['zero','um','dois','tres','quatro','cinco','seis','sete','oito','nove','dez','onze','doze'].map((word,index)=>[word,index]));
durationWords.set('uma',1);durationWords.set('duas',2);
const durationNumber='(?:'+utilityNumber+'|'+[...durationWords.keys()].join('|')+')';
const percentageQuestion=new RegExp('^(?:(?:qual|quanto) (?:e |sao )?|calcule )?('+utilityNumber+')\\s*(?:%|por cento) (?:de|do valor de) ('+utilityNumber+')$');
const conversionQuestion=new RegExp('^(?:(?:converta|converter|transforme|transformar) )?('+utilityNumber+')\\s*([a-z0-9²³^ ]{1,35}?) (?:em|para) ([a-z0-9²³^ ]{1,35})$');
const durationQuestion=new RegExp('^(?:(?:converta|transforme) )?('+durationNumber+')\\s*(?:horas?|h)\\s*(?:e\\s*)?('+durationNumber+')\\s*(?:minutos?|min) (?:(?:em|para) minutos?|(?:correspondem|equivalem) a quantos minutos)$');
const meanQuestion=/^(?:(?:qual e|qual) a media(?: aritmetica)? (?:dos numeros|de)|calcule (?:a )?media(?: aritmetica)? (?:dos numeros|de)) (.+)$/;

export function resolveVisitorUtility(message) {
 if(typeof message!=='string'||!message.trim()||message.length>600)return null;
 const text=fold(message).replace(/\s+/g,' ').trim().replace(/[.!?]+$/g,'').replace(/^por favor[, ]+/,'').replace(/[, ]+por favor$/,'').trim();
 let match=text.match(percentageQuestion);
 if(match){const rate=utilityValue(match[1]),base=utilityValue(match[2]);if(rate===null||base===null)return null;const result=rate*base/100;return utilityResult(result)?`${utilityFormat(rate)}% de ${utilityFormat(base)} = ${utilityFormat(result)}.`:null;}
 match=text.match(durationQuestion);
 if(match){const quantity=raw=>durationWords.has(raw)?durationWords.get(raw):utilityValue(raw);const hours=quantity(match[1]),minutes=quantity(match[2]);if(hours===null||minutes===null||hours<0||minutes<0)return null;const total=hours*60+minutes;return utilityResult(total)?`${utilityFormat(hours)} h e ${utilityFormat(minutes)} min = ${utilityFormat(total)} minutos.`:null;}
 match=text.match(conversionQuestion);
 if(match){const value=utilityValue(match[1]),unit=name=>utilityUnits.get(name.trim().replaceAll('²','2').replaceAll('³','3'));const from=unit(match[2]),to=unit(match[3]);if(value===null||!from||!to)return null;if(from.dimension!==to.dimension)return `Não há conversão direta entre ${from.dimension} e ${to.dimension}.`;const result=value*from.factor/to.factor;return utilityResult(result)?`${utilityFormat(value)} ${from.label} = ${utilityFormat(result)} ${to.label}.`:null;}
 match=text.match(meanQuestion);
 if(match){const tokens=match[1].replace(/\s+e\s+/g,';').split(/;\s*|,\s+/).map(token=>token.trim());if(tokens.length<2||tokens.length>32)return null;const values=tokens.map(utilityValue);if(values.some(value=>value===null))return null;const mean=values.reduce((sum,value)=>sum+value,0)/values.length;return utilityResult(mean)?`A média é ${utilityFormat(mean)}.`:null;}

 return null;
}
