// Somente prévias públicas. Plantas e arquivos de entrega ficam fora do catálogo.
import { site } from './config.mjs';
export const storePath = site.basePath.replace(/\/?$/, '/') + 'projetos-prontos/';
export const exchangeReference = {
  brlPerUsd: 5.65, brlPerBtc: 283399.10, asOf: '2026-12-27',
  sourceUrl: 'https://www.coinbase.com/en-br/converter/btc-para-brl',
  usdSourceUrl: 'https://www.oeb.org.br/indicadores/dolar',
  sourceLabel: 'Coinbase (BTC) e OEB (USD)',
};
export const packageDisciplines = [
  { id: 'arquitetonico', number: '01', title: 'Arquitetônico', description: 'Plantas, cortes, fachadas e implantação desenvolvidos para o programa e o terreno definidos na contratação.' },
  { id: 'estrutural', number: '02', title: 'Estrutural', description: 'Dimensionamento e detalhamento da estrutura e fundações, conforme arquitetura, cargas e dados do solo.' },
  { id: 'eletrico', number: '03', title: 'Elétrico', description: 'Pontos, circuitos, quadros, diagramas e especificações das instalações elétricas do escopo contratado.' },
  { id: 'hidrossanitario', number: '04', title: 'Hidrossanitário', description: 'Água, esgoto e águas pluviais, com traçados, dimensionamento e especificações compatibilizados.' },
];
export const storeFaq = [
  { question: 'O preço é do projeto ou da construção?', answer: 'É do pacote de projetos, a partir do valor indicado. Execução da obra, materiais, terreno, taxas e serviços externos não estão incluídos. A proposta confirma área, escopo, adaptações, prazo e condições antes da contratação.' },
  { question: 'O que recebo no pacote completo?', answer: 'O pacote contratado reúne arquitetônico, estrutural, elétrico e hidrossanitário, com desenhos e documentos definidos na proposta. As imagens mostram os modelos de referência; as plantas e os complementares são desenvolvidos e compatibilizados após a definição do terreno e do programa. Não há download imediato.' },
  { question: 'O projeto já está aprovado pela prefeitura?', answer: 'Não. A documentação para aprovação é preparada conforme o município e o terreno informados. Implantação, recuos, uso, acessibilidade e demais exigências locais precisam ser conferidos. A aprovação depende da análise do órgão competente e não é automática.' },
  { question: 'Posso adaptar a fachada e a planta?', answer: 'Sim. Informe cidade, dimensões e topografia do terreno, ambientes desejados e alterações. O escritório confirma a viabilidade e apresenta o valor final, incluindo o que será adaptado e os estudos necessários.' },
  { question: 'Posso usar o mesmo projeto em vários imóveis?', answer: 'A contratação padrão prevê licença não exclusiva para uma implantação, identificada na proposta. Reprodução, revenda ou implantação adicional dependem de autorização específica da A91. Os direitos autorais dos projetos e imagens são reservados.' },
  { question: 'Há projetos para praças, empresas e prefeituras?', answer: 'Sim. O catálogo inclui fachadas comerciais, paisagismo e conceitos para espaços públicos. Para órgãos públicos, a proposta técnica e a eventual contratação seguem o escopo e o procedimento aplicável de cada administração.' },
];
const disciplines = {
  arquitetonico: ['Plantas de layout e cotas, cortes, fachadas e cobertura do escopo contratado.', 'Implantação e documentação arquitetônica adequadas ao terreno e às exigências locais informadas.'],
  estrutural: ['Critérios e desenhos de dimensionamento e detalhamento estrutural.', 'Definição de fundações condicionada aos dados geotécnicos e à implantação.'],
  eletrico: ['Planta de pontos, circuitos e quadros, diagramas e especificações.', 'Dimensionamento conforme cargas e alimentação definidas para a edificação.'],
  hidrossanitario: ['Plantas, esquemas e dimensionamento de água, esgoto e águas pluviais.', 'Compatibilização com arquitetura, estrutura e condições de ligação locais.'],
};
const commonNotes = [
  'Modelo comercializado para desenvolvimento do pacote completo após contratação. As imagens são perspectivas de apresentação e não substituem plantas ou documentos técnicos.',
  'Preço inicial do pacote, sem custo de construção. Área, terreno, programa e adaptações definem a proposta final; prazo, formatos e registros de responsabilidade técnica serão discriminados antes da contratação.',
  'Levantamento topográfico, sondagem, taxas públicas, aprovações e execução da obra não integram o preço-base. Serviços adicionais serão informados na proposta.',
  'Licença não exclusiva para uma implantação. Projetos e imagens protegidos por direitos autorais da A91 — Engenharia & Arquitetura. Reprodução, revenda ou uso adicional dependem de autorização.',
];
const image = (src, alt, width, height, caption = 'Perspectiva de apresentação do modelo. Definições finais conforme o projeto contratado.') => ({ src, alt, width, height, caption });
const thumbnailNames = { 'residencia-esquina': 'residencia-esquina', 'residencia-jardim': 'residencia-jardim', 'edificio-brises': 'edificio-brises' };
const model = (slug, code, title, category, categoryLabel, amount, description, previewImages, notes = []) => ({
  slug, code, title, category, categoryLabel, description, status: 'published', deliveryMode: 'desenvolvimento-apos-contratacao',
  previewImages: previewImages.map((preview, index) => index ? preview : { ...preview, thumbnail: { src: './assets/projetos/' + (thumbnailNames[slug] || slug) + '-720.webp', width: 720, height: Math.round(preview.height * 720 / preview.width) } }), disciplines, formats: [], price: { amount, currency: 'BRL' }, notes: [...notes, ...commonNotes],
});
export const storeCatalog = {
  title: 'Projetos prontos',
  description: 'Escolha uma fachada A91 e contrate o pacote completo: arquitetônico, estrutural, elétrico e hidrossanitário, com desenvolvimento e adaptação ao seu terreno.',
  projects: [
    model('residencia-esquina', 'A91-001', 'Residência Esquina', 'residencial', 'Residencial', 7490,
      'Volumes marcantes, pedra natural e brises de madeira em uma residência contemporânea com presença nas duas frentes.', [
        image('./assets/portfolio-residencia-de-esquina.webp', 'Fachada de esquina contemporânea com pilares de pedra, vidro e brises de madeira ao entardecer', 1596, 985),
        image('./assets/projetos/residencia-esquina-dia.webp', 'Vista diurna da Residência Esquina com volumes horizontais e paisagismo', 1596, 985),
        image('./assets/projetos/residencia-esquina-croqui.webp', 'Croqui autoral da Residência Esquina, mostrando o desenvolvimento da linguagem arquitetônica', 1448, 1086, 'Do traço à arquitetura: estudo de concepção do modelo. Não é prancha executiva.'),
      ]),
    model('residencia-jardim', 'A91-002', 'Residência Jardim', 'residencial', 'Residencial', 4990,
      'Uma linguagem térrea com grandes aberturas, brises verticais e integração visual com o jardim.', [
        image('./assets/portfolio-residencia-terrea-com-brises.webp', 'Residência térrea com brises verticais, varanda envidraçada e jardim iluminado', 1600, 900)]),
    model('casa-compacta', 'A91-003', 'Casa Compacta', 'residencial', 'Residencial', 2490,
      'Uma proposta compacta e acolhedora, com madeira aparente, painéis claros e faixa de ventilação junto à cobertura.', [
        image('./assets/projetos/casa-compacta.webp', 'Casa compacta com painéis claros, madeira aparente e entorno tratado para apresentação arquitetônica', 1448, 1086, 'Visualização com tratamento do entorno para apresentação. Sistema construtivo e dimensões serão definidos tecnicamente.')]),
    model('edificio-brises', 'A91-004', 'Edifício Brises', 'comercial', 'Comercial', 11900,
      'Uma fachada vertical para negócios, com planos brancos, vidro, brises e iluminação arquitetônica.', [
        image('./assets/portfolio-fachada-urbana-com-brises.webp', 'Fachada comercial vertical com brises escuros, planos brancos, vidro e iluminação quente', 1448, 1086)]),
    model('loja-triangular', 'A91-005', 'Loja Prisma', 'comercial', 'Comercial', 4490,
      'Vitrine geométrica e iluminação linear em uma fachada comercial pensada para valorizar a presença da loja.', [
        image('./assets/projetos/loja-triangular.webp', 'Fachada de loja com vitrine triangular, revestimento branco e iluminação linear', 1755, 896)]),
    model('fachada-tematica', 'A91-006', 'Fachada Morango', 'comercial', 'Comercial', 6490,
      'Uma identidade lúdica inspirada no morango, para discutir propostas de lojas, espaços infantis e experiências temáticas.', [
        image('./assets/projetos/fachada-tematica.webp', 'Fachada temática em forma de morango, com folhas verdes e composição lúdica na entrada', 1448, 1086)],
      ['Elementos cenográficos, esculturas e comunicação visual serão detalhados conforme o uso e a contratação. A perspectiva apresenta uma possibilidade de ambientação.']),
    model('complexo-comercial', 'A91-007', 'Complexo Horizonte', 'comercial', 'Comercial', 24900,
      'Um conjunto comercial de presença horizontal, com brises, acesso valorizado e integração de circulação, iluminação e paisagismo.', [
        image('./assets/visualizacao-complexo-comercial.webp?v=20261226-4', 'Complexo comercial com brises dourados, praça de acesso e paisagismo ao pôr do sol', 1672, 941)]),
    model('edificio-linear', 'A91-008', 'Edifício Linear', 'comercial', 'Comercial', 19900,
      'Ritmo horizontal, fachada envidraçada e iluminação de destaque para uma proposta de edifício comercial ou corporativo.', [
        image('./assets/projetos/edificio-linear.webp', 'Edifício comercial de fachada horizontal envidraçada com iluminação quente ao entardecer', 2020, 778)]),
    model('praca-jardins', 'A91-009', 'Praça Jardins', 'urbano', 'Praças e urbanismo', 14900,
      'Um conceito de paisagismo para espaços de convivência, com percursos, vegetação, bancos e iluminação integrados.', [
        image('./assets/projetos/praca-jardins.webp', 'Estudo ilustrativo de implantação paisagística de praça com percursos, canteiros e mobiliário', 1448, 1086, 'Estudo conceitual sem escala. Quantidades e localização da referência precisam de levantamento e validação no novo local.')],
      ['Para prefeituras, condomínios e empreendimentos. O pacote da intervenção terá paisagismo, acessibilidade, estrutura dos elementos previstos, elétrica e soluções hidrossanitárias/pluviais conforme o escopo.']),
    model('praca-cobertura', 'A91-010', 'Praça Conexões', 'urbano', 'Praças e urbanismo', 34900,
      'Portais e cobertura de formas orgânicas compõem uma proposta de marco urbano, com áreas de encontro e paisagismo.', [
        image('./assets/projetos/praca-cobertura.webp', 'Visualização conceitual de praça com portais, cobertura orgânica suspensa e paisagismo', 1740, 904),
        image('./assets/projetos/praca-croqui-montagem.webp', 'Montagem do croqui de concepção e da visualização da praça com cobertura orgânica', 1672, 941, 'Do croqui à visualização: apresentação conceitual para discutir uma intervenção urbana. Não é projeto executivo.'),
      ], ['Para prefeituras e empreendimentos: análise de implantação, acessibilidade, uso e manutenção antecede a definição do projeto. Cobertura, apoios, iluminação e eventuais elementos de água exigem dimensionamento específico.']),
    model('distrito-urbano', 'A91-011', 'Distrito Águas', 'urbano', 'Praças e urbanismo', 69000,
      'Uma visão de conjunto urbano com edificações, eixos de circulação, canais e espaços públicos conectados.', [
        image('./assets/projetos/distrito-urbano.webp', 'Conceito de distrito urbano com edifícios contemporâneos, canais e espaços públicos arborizados', 1448, 1086),
        image('./assets/projetos/distrito-urbano-croqui.webp', 'Desenho de concepção do distrito urbano com edificações e canais em perspectiva', 1536, 1024, 'Croqui de estudo urbano. Implantação, infraestrutura e edificações dependem de escopo e levantamentos próprios.'),
      ], ['O valor inicial refere-se a uma intervenção de escopo delimitado na proposta, com as quatro disciplinas aplicáveis. Não corresponde ao projeto executivo irrestrito de todo um bairro ou de todos os edifícios mostrados. Estudos urbanos, ambientais e de infraestrutura serão dimensionados para cada contratação.']),
  ],
};
export const projects = storeCatalog.projects;
