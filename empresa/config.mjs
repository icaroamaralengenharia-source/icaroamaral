// Fonte única para conteúdo, canais e futura mudança de domínio.
const officeBrand = 'A91 - Engenharia & Arquitetura';
export const site = {
  origin: 'https://www.icaroamaral.com.br',
  basePath: '/',
  route: 'empresa/',
  shortName: 'A91',
  brand: officeBrand,
  title: 'Fiscalização de obras, vistorias e laudos técnicos | A91',
  description: 'Fiscalização e acompanhamento de obras, vistorias e laudos técnicos em Vitória da Conquista, Jequié e região. Conheça a A91 e solicite a avaliação do serviço.',
};
export const contact = {
  phone: '(77) 98121-4968',
  whatsappNumber: '5577981214968',
  whatsappBase: 'https://wa.me/',
  email: 'icaroamaralengenharia@gmail.com',
};
// Dados informados pelo responsável. O registro pertence à pessoa física.
export const responsible = {
  name: 'Ícaro Amaral',
  title: 'Engenheiro civil',
  registrationCouncil: 'CREA-BA',
  registration: '300016964BA',
};
export const serviceArea = {
  primary: 'Vitória da Conquista, Jequié e região',
  additional: 'Atendimento em outras localidades avaliado conforme o serviço.',
};
export const images = {
  building: {
    src: './assets/edificacao-em-construcao.webp',
    srcset: './assets/edificacao-em-construcao-432.webp 432w, ./assets/edificacao-em-construcao.webp 864w',
    width: 864, height: 1152,
    alt: 'Edificação de múltiplos pavimentos em construção',
    caption: 'Edificação em construção',
  },
  architecture: {
    src: './assets/visualizacao-complexo-comercial.webp?v=20261226-4',
    srcset: './assets/visualizacao-complexo-comercial-640.webp?v=20261226-4 640w, ./assets/visualizacao-complexo-comercial-1000.webp?v=20261226-4 1000w, ./assets/visualizacao-complexo-comercial.webp?v=20261226-4 1672w',
    width: 1672, height: 941,
    alt: 'Visualização arquitetônica de complexo comercial ao entardecer',
    caption: 'Visualização arquitetônica de complexo comercial',
  },
  judicial: {
    src: './assets/laudos-prancheta-martelo.webp',
    srcset: './assets/laudos-prancheta-martelo-480.webp 480w, ./assets/laudos-prancheta-martelo-960.webp 960w, ./assets/laudos-prancheta-martelo.webp 1448w',
    width: 1448, height: 1086,
    alt: 'Prancheta com desenho técnico e martelo de tribunal sobre uma mesa clara',
    caption: 'Prancheta e martelo — imagem ilustrativa',
  },
};
export const portfolio = [
  {
    src: './assets/portfolio-residencia-de-esquina.webp',
    width: 1596, height: 985,
    title: 'Residência de esquina',
    alt: 'Fachada residencial com pilares de pedra, balanços revestidos de madeira e iluminação ao anoitecer',
  },
  {
    src: './assets/portfolio-residencia-terrea-com-brises.webp',
    width: 1600, height: 900,
    title: 'Residência térrea com brises',
    alt: 'Residência térrea com brises verticais, painéis de vidro e jardim iluminado',
  },
  {
    src: './assets/portfolio-fachada-urbana-com-brises.webp',
    width: 1448, height: 1086,
    title: 'Fachada urbana com brises',
    alt: 'Fachada urbana com volumes brancos, brises escuros e iluminação linear',
  },
];
export const services = [
  {
    id: 'estruturas', title: 'Recuperação de Estruturas', cardLabel: 'Estruturas e Obras', image: 'building',
    related: ['Projetos Estruturais', 'Fiscalização de Obras', 'Execução de Obras', 'Gestão e Acompanhamento'],
    description: 'Soluções de engenharia para recuperação estrutural e projetos estruturais, com fiscalização de obras, execução, gestão e acompanhamento das etapas contratadas.',
    activities: [
      'Recuperação de estruturas: diagnóstico, reforço e intervenções nos elementos estruturais.',
      'Projetos estruturais para obras, ampliações e intervenções.',
      'Fiscalização de obras, com acompanhamento técnico dos serviços e da qualidade.',
      'Execução de obras conforme os projetos e o escopo contratado.',
      'Gestão e acompanhamento de etapas, prazos, custos e qualidade.',
    ],
    gallery: ['building', 'architecture'],
  },
  {
    id: 'arquitetura', title: 'Projetos Arquitetônicos de Alto Padrão', cardLabel: 'Arquitetura e Regularização', image: 'architecture',
    related: ['Projetos Complementares', 'Habite-se', 'Regularização de Imóveis', 'Reformas e Retrofit'],
    description: 'Projetos arquitetônicos e complementares elétricos, hidrossanitários e de combate a incêndio, com apoio técnico aos processos de habite-se e regularização de imóveis, reformas e retrofit.',
    activities: [
      'Projetos arquitetônicos de alto padrão, do estudo inicial ao detalhamento.',
      'Projetos elétricos, hidrossanitários e de combate a incêndio conforme as necessidades do empreendimento.',
      'Documentação técnica para processos de habite-se.',
      'Regularização de imóveis junto aos órgãos competentes.',
      'Projetos para reformas e retrofit.',
    ],
    gallery: ['architecture'],
  },
  {
    id: 'pericias', title: 'Perícias Judiciais', cardLabel: 'Perícias e Laudos', image: 'judicial',
    related: ['Laudos', 'Relatórios de Qualidade', 'Resolução de Conflitos'],
    description: 'Avaliações técnicas de engenharia para perícias judiciais, elaboração de laudos e relatórios de qualidade, com análises que apoiam a resolução de conflitos.',
    activities: [
      'Perícias judiciais em questões técnicas de engenharia.',
      'Laudos técnicos sobre edificações e serviços.',
      'Relatórios de qualidade e avaliação das condições construtivas.',
      'Subsídios técnicos para a resolução de conflitos, dentro da atuação de engenharia.',
    ],
    gallery: ['judicial'],
  },
];
// Indicadores numéricos, endereço e Instagram só aparecem após confirmação.
// Preencher exclusivamente com dados aprovados pelo proprietário.
export const institutional = {
  experience: null,
  metrics: [],
  address: null,
  instagram: null,
  areas: [
    { value: 'Projetos', label: 'Planejamento e detalhamento' },
    { value: 'Obras', label: 'Gestão e acompanhamento' },
    { value: 'Perícias', label: 'Análise e documentação técnica' },
  ],
};
export const presentation = {
  headline: 'Fiscalização - Recuperação Estrutural - Execução de Obras - Perícias de Engenharia - Projetos Arquitetônicos e Complementares',
  serviceArea: serviceArea.primary + '. ' + serviceArea.additional.replace(/\.$/, ''),
  officeName: site.brand,
  officeTitle: 'O escritório',
  introduction: 'Escritório especializado em recuperação estrutural, fiscalização e gestão de obras.',
  nextStep: 'Desenvolvimento de projetos estruturais, arquitetônicos, elétricos, hidrossanitários e de combate a incêndio.',
  samples: [
    { image: 'building', kind: 'Fotografia' },
    { image: 'architecture', kind: 'Visualização arquitetônica' },
  ],
};
const basePath = site.basePath.replace(/\/?$/, '/');
export const paths = { home: basePath, company: basePath + site.route, systems: basePath + 'sistemas.html' };
export const publicUrl = new URL(paths.home, site.origin).href;
export const whatsappUrl = (text = '') => contact.whatsappBase + contact.whatsappNumber + (text ? '?text=' + encodeURIComponent(text) : '');
export const emailUrl = 'mailto:' + contact.email;

export function createRequestMessage(values) {
  return ['Olá! Gostaria de solicitar atendimento à ' + site.brand + '.', '',
    'Nome: ' + values.name.trim(), 'Contato: ' + values.contact.trim(),
    'Assunto: ' + values.subject, 'Mensagem: ' + values.message.trim()].join('\n');
}

export function validateRequest(values) {
  const errors = {};
  const name = values.name.trim();
  const channel = values.contact.trim();
  const message = values.message.trim();
  if (name.length < 2 || name.length > 120) errors.name = 'Informe seu nome, com 2 a 120 caracteres.';
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(channel);
  const phone = /^\+?[\d\s().-]+$/.test(channel) && channel.replace(/\D/g, '').length >= 10 && channel.replace(/\D/g, '').length <= 15;
  if (channel.length > 160 || (!email && !phone)) errors.contact = 'Informe um e-mail válido ou telefone com DDD.';
  if (![...services.map(service => service.title), 'Dúvida Geral'].includes(values.subject)) errors.subject = 'Escolha um dos assuntos disponíveis.';
  if (message.length < 3 || message.length > 3000) errors.message = 'Descreva sua necessidade, com 3 a 3.000 caracteres.';
  return errors;
}
