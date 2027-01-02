// IDs estáveis para os CTAs, o formulário e a interface local de eventos.
export const serviceInterests = Object.freeze([
  { id: 'fiscalizacao', label: 'Fiscalização e acompanhamento de obras' },
  { id: 'laudos', label: 'Vistorias, laudos e perícias' },
  { id: 'apoio-empresas', label: 'Apoio técnico para empresas' },
  { id: 'projetos', label: 'Projetos arquitetônicos e estruturais' },
  { id: 'recuperacao', label: 'Recuperação de estruturas' },
  { id: 'execucao', label: 'Execução de obras' },
  { id: 'reformas', label: 'Reformas e retrofit' },
  { id: 'geral', label: 'Quero orientação sobre o serviço' },
].map(interest => Object.freeze(interest)));

const legacyInterests = new Map([
  ['estruturas', 'recuperacao'], ['arquitetura', 'projetos'], ['pericias', 'laudos'],
  ['Recuperação de Estruturas', 'recuperacao'], ['Recuperação de estruturas', 'recuperacao'],
  ['Projetos Arquitetônicos de Alto Padrão', 'projetos'], ['Projetos arquitetônicos', 'projetos'],
  ['Projetos estruturais', 'projetos'], ['Perícias Judiciais', 'laudos'],
  ['Laudos técnicos e perícias', 'laudos'], ['Fiscalização de obras', 'fiscalizacao'],
  ['Execução de obras e construção', 'execucao'], ['Reformas e retrofit', 'reformas'],
  ['Dúvida Geral', 'geral'],
]);

export function normalizeServiceInterest(value) {
  if (typeof value !== 'string') return '';
  const interest = serviceInterests.find(item => item.id === value || item.label === value);
  return interest?.id || legacyInterests.get(value) || '';
}

function text(value) { return typeof value === 'string' ? value.trim() : ''; }
function singleLine(value) { return text(value).replace(/\s+/g, ' '); }

export function validateRequest(values = {}) {
  const errors = {};
  const name = singleLine(values.name);
  const city = singleLine(values.city);
  const propertyType = singleLine(values.propertyType);
  const message = text(values.message);
  if (name.length < 2 || name.length > 120) errors.name = 'Informe seu nome, com 2 a 120 caracteres.';
  if (city.length > 120 || !/^.{2,}\s*\/\s*[a-z]{2}$/i.test(city)) errors.city = 'Informe a cidade e a UF, por exemplo: Vitória da Conquista/BA.';
  if (!normalizeServiceInterest(values.subject)) errors.subject = 'Escolha um dos serviços disponíveis.';
  if (propertyType.length < 2 || propertyType.length > 120) errors.propertyType = 'Informe o tipo de imóvel ou obra, como casa, condomínio ou obra comercial.';
  if (message.length < 3 || message.length > 3000) errors.message = 'Descreva sua necessidade, com 3 a 3.000 caracteres.';
  if (singleLine(values.deadline).length > 120) errors.deadline = 'Resuma o prazo desejado em até 120 caracteres ou deixe em branco.';
  return errors;
}

export function createRequestMessage(values = {}, brand = 'A91 - Engenharia & Arquitetura') {
  const service = serviceInterests.find(item => item.id === normalizeServiceInterest(values.subject));
  const lines = [
    'Olá! Gostaria de avaliar um serviço da ' + brand + '.', '',
    'Nome: ' + singleLine(values.name),
    'Cidade/UF: ' + singleLine(values.city),
    'Serviço de interesse: ' + (service?.label || serviceInterests.at(-1).label),
    'Imóvel ou obra: ' + singleLine(values.propertyType),
    'Necessidade: ' + text(values.message).replace(/\r\n?/g, '\n'),
  ];
  const deadline = singleLine(values.deadline);
  if (deadline) lines.push('Prazo desejado: ' + deadline);
  return lines.join('\n');
}
