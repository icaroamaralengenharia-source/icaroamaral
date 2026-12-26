// Conteúdo público da A91. Escopos e entregáveis dependem da proposta contratada.
const region = 'Vitória da Conquista - BA';
const nationalCoverage = 'Atendimento em Vitória da Conquista, Jequié e região, com atuação em todo o Brasil conforme o serviço a contratar.';
const sources = {
  creaAssessment: {
    title: 'Crea-SP — avaliação das condições técnicas de edificações',
    url: 'https://www.creasp.org.br/faq/a-fiscalizacao-do-crea-sp-avalia-riscos-relacionados-as-edificacoes-fissuras-trincas-rachaduras-fendas-corrosao-deformacoes-contencao-de-encostas-impermeabilizacao-e-outros/',
  },
  civilDefense: {
    title: 'Defesa Civil Nacional — orientações sobre movimentos de massa',
    url: 'https://www.gov.br/mdr/pt-br/assuntos/protecao-e-defesa-civil/informacoes-uteis/centro-nacional-de-gerenciamento-de-riscos-e-desastres-cenad/MovimentosdeMassa.pdf',
  },
  receiving: {
    title: 'IBAPE-SP — procedimentos técnicos de entrega e recebimento de obras',
    url: 'https://www.ibape-sp.org.br/adm/upload/uploads/1545070292-NORMA_PARA_PROCEDIMENTOS_ENTREGA_RECEBIMENTO_OBRAS_APROVADO.pdf',
  },
  civilProcedure: {
    title: 'Código de Processo Civil — prova pericial, artigos 464 a 480',
    url: 'https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2015/lei/l13105.htm#art464',
  },
};

export const servicePages = [
  {
    slug: 'recuperacao-de-estruturas',
    title: 'Recuperação estrutural em Vitória da Conquista | A91',
    description: 'Avaliação, projetos e recuperação de estruturas em Vitória da Conquista e região. Conheça o escopo da A91 e solicite uma proposta pelo WhatsApp.',
    h1: 'Recuperação de estruturas em ' + region,
    lead: 'A A91 atua na avaliação de manifestações patológicas, no desenvolvimento de projetos estruturais e no planejamento de intervenções de recuperação e reforço. ' + nationalCoverage,
    sections: [
      {
        heading: 'Entender a estrutura antes de intervir',
        paragraphs: ['Fissuras, corrosão aparente e alterações percebidas na edificação são motivos para solicitar uma avaliação técnica. A necessidade de investigação, projeto ou intervenção é definida a partir das condições do imóvel e dos objetivos do contratante.'],
      },
      {
        heading: 'O que pode compor o serviço',
        paragraphs: ['A proposta distingue as etapas de avaliação, projeto, fiscalização e execução. Podem ser contratadas em conjunto ou separadamente, conforme a necessidade identificada.'],
        items: ['Levantamento de informações, documentos e condições observadas na vistoria.', 'Análise técnica e indicação de investigações complementares, quando necessárias.', 'Projeto estrutural, detalhamento de reforço ou especificação de recuperação previstos no escopo.', 'Fiscalização, execução ou acompanhamento das intervenções contratadas.'],
      },
      {
        heading: 'Entregáveis e contratação',
        paragraphs: ['Relatórios, desenhos, memoriais, especificações e registros de acompanhamento são definidos na proposta, com as respectivas etapas, responsabilidades e limitações. Para iniciar o contato, informe a cidade, o tipo de edificação e o que motivou a solicitação.'],
      },
    ],
    faqs: [
      { question: 'Uma foto permite definir a causa de uma rachadura?', answer: 'Fotos ajudam a apresentar a necessidade, mas a avaliação técnica pode exigir vistoria, documentos e investigações complementares. A proposta define como esse levantamento será realizado.' },
      { question: 'Projeto e execução estão sempre no mesmo contrato?', answer: 'Não necessariamente. A proposta informa quais etapas serão contratadas e quais entregáveis correspondem a cada uma.' },
      { question: 'Vocês também fazem projetos estruturais?', answer: 'Sim. A A91 oferece projetos estruturais para obras, ampliações e intervenções, conforme o escopo a combinar.' },
      { question: 'O atendimento é somente em Vitória da Conquista?', answer: nationalCoverage },
    ],
    sources: [sources.creaAssessment],
    relatedServices: ['fiscalizacao-de-obras', 'laudos-tecnicos-e-pericias'],
  },
  {
    slug: 'laudos-tecnicos-e-pericias',
    title: 'Laudos e perícias em Vitória da Conquista | A91',
    description: 'Laudos técnicos, vistorias e perícias de engenharia em Vitória da Conquista e região. Apresente sua necessidade à A91 e solicite uma proposta.',
    h1: 'Laudos técnicos e perícias de engenharia em ' + region,
    lead: 'Avaliações técnicas para esclarecer condições construtivas, registrar constatações e apoiar questões de engenharia. A atuação pode envolver laudos, vistorias, perícias judiciais e assistência técnica, conforme o objeto e a contratação. ' + nationalCoverage,
    sections: [
      {
        heading: 'Um escopo definido para cada avaliação',
        paragraphs: ['O serviço começa pela definição da questão técnica, dos elementos a examinar e dos documentos disponíveis. O método, as referências técnicas aplicáveis e a necessidade de exames complementares dependem desse objeto. A proposta deve identificar as normas técnicas aplicáveis, incluindo referências ABNT pertinentes ao trabalho contratado.'],
      },
      {
        heading: 'O que pode ser contratado',
        paragraphs: ['A proposta informa os serviços incluídos, o acesso necessário ao imóvel e os produtos previstos. Entre as possibilidades estão:'],
        items: ['Vistorias para registro das condições observadas na edificação.', 'Laudos e relatórios técnicos com análise do objeto contratado.', 'Relatórios de qualidade de obras e serviços.', 'Assistência técnica em questões de engenharia e apoio à formulação de quesitos e análise de documentos.'],
      },
      {
        heading: 'Documentos e entregáveis',
        paragraphs: ['O produto pode reunir registros fotográficos, descrição das constatações, análise e conclusões dentro dos limites da avaliação. Informações sobre o imóvel, plantas, histórico de intervenções e documentos relacionados à questão ajudam a definir o trabalho.'],
      },
    ],
    faqs: [
      { question: 'Qual a diferença entre perito judicial e assistente técnico?', answer: 'O perito judicial é nomeado pelo juízo. O assistente técnico é indicado pela parte. A contratação deve identificar qual atuação é necessária no caso.' },
      { question: 'Todo atendimento exige uma perícia judicial?', answer: 'Não. Vistorias e laudos podem atender a necessidades técnicas fora de um processo judicial. O objetivo da avaliação orienta o escopo.' },
      { question: 'O laudo inclui qualquer ensaio ou investigação?', answer: 'Somente o que estiver previsto na contratação. Caso sejam necessárias investigações adicionais, elas devem ser definidas e combinadas com o contratante.' },
      { question: 'Como solicitar uma proposta de laudo ou vistoria?', answer: 'Informe a cidade, o tipo de imóvel, a questão que precisa esclarecer e os documentos disponíveis. A A91 avalia essas informações para propor o escopo.' },
    ],
    sources: [sources.civilProcedure],
    relatedServices: ['recuperacao-de-estruturas', 'fiscalizacao-de-obras'],
  },
  {
    slug: 'projetos-arquitetonicos',
    title: 'Projetos arquitetônicos em Vitória da Conquista | A91',
    description: 'Projetos arquitetônicos, complementares e regularização em Vitória da Conquista e região. Conheça os serviços da A91 e converse sobre seu projeto.',
    h1: 'Projetos arquitetônicos e complementares em ' + region,
    lead: 'Projetos arquitetônicos de alto padrão, projetos complementares e apoio técnico à regularização de imóveis. A A91 desenvolve soluções a partir das necessidades de uso e das condições do empreendimento. ' + nationalCoverage,
    sections: [
      {
        heading: 'Do levantamento à definição do projeto',
        paragraphs: ['A contratação começa pela apresentação do imóvel, do programa de necessidades e das informações disponíveis. As etapas de estudo, desenvolvimento e detalhamento são combinadas conforme o objetivo do projeto.'],
      },
      {
        heading: 'Serviços que podem integrar a proposta',
        paragraphs: ['Cada disciplina e etapa é identificada na proposta para deixar claras as entregas e as interfaces do trabalho.'],
        items: ['Projetos arquitetônicos para obras, reformas e retrofit.', 'Projetos elétricos, hidrossanitários e de combate a incêndio.', 'Projetos estruturais em escopo específico ou integrado à contratação.', 'Documentação técnica para regularização de imóveis e processos de habite-se.'],
      },
      {
        heading: 'Entregáveis e regularização',
        paragraphs: ['Plantas, desenhos, detalhamentos e memoriais são definidos conforme as etapas e disciplinas contratadas. Quando há processo de aprovação ou regularização, a proposta especifica a documentação e o acompanhamento técnico incluídos; a decisão dos órgãos competentes segue seu próprio procedimento.'],
      },
    ],
    faqs: [
      { question: 'Os projetos complementares estão incluídos no arquitetônico?', answer: 'A proposta define as disciplinas contratadas. Projetos elétricos, hidrossanitários, estruturais e de combate a incêndio podem compor o trabalho conforme a necessidade do empreendimento.' },
      { question: 'Vocês trabalham com reformas e retrofit?', answer: 'Sim. Esses serviços fazem parte da atuação da A91 e devem considerar as condições do imóvel e o escopo solicitado.' },
      { question: 'A A91 oferece apoio ao habite-se e à regularização?', answer: 'Sim. O apoio técnico e a documentação incluídos são definidos conforme a situação do imóvel e as etapas do processo.' },
      { question: 'O que devo enviar no primeiro contato?', answer: 'Informe a cidade, o tipo de imóvel, o que pretende construir ou modificar e quais plantas ou documentos já possui.' },
    ],
    sources: [],
    relatedServices: ['fiscalizacao-de-obras', 'recuperacao-de-estruturas'],
  },
  {
    slug: 'fiscalizacao-de-obras',
    title: 'Fiscalização de obras em Vitória da Conquista | A91',
    description: 'Fiscalização, gestão e acompanhamento técnico de obras em Vitória da Conquista e região. Conheça o escopo da A91 e solicite uma proposta.',
    h1: 'Fiscalização de obras em ' + region,
    lead: 'Acompanhamento técnico para organizar informações da obra, verificar serviços e apoiar o controle de etapas, prazos e qualidade. A frequência das visitas e a forma de acompanhamento são definidas na contratação. ' + nationalCoverage,
    sections: [
      {
        heading: 'Acompanhamento com objetivos claros',
        paragraphs: ['A proposta identifica a obra, os serviços a acompanhar, os projetos disponíveis e os responsáveis pelas atividades. Com isso, são combinados o fluxo de comunicação, os registros e as verificações previstas.'],
      },
      {
        heading: 'O que pode compor o acompanhamento',
        paragraphs: ['O escopo pode abranger atividades de fiscalização e gestão, com limites e periodicidade definidos para cada obra.'],
        items: ['Visitas técnicas e registros das etapas acompanhadas.', 'Verificação dos serviços em relação aos projetos e critérios previstos no escopo.', 'Acompanhamento de cronograma, pendências e informações de qualidade.', 'Gestão e acompanhamento de etapas, prazos e custos contratados.'],
      },
      {
        heading: 'Registros e entregas',
        paragraphs: ['Relatórios de visita, registros fotográficos, listas de pendências e informações de acompanhamento podem integrar a proposta. Informe a cidade, a fase da obra e os serviços em andamento para definir o formato de atendimento.'],
      },
    ],
    faqs: [
      { question: 'A fiscalização inclui presença diária na obra?', answer: 'A frequência e o tempo de acompanhamento são definidos na proposta. Visitas periódicas e presença contínua correspondem a escopos diferentes.' },
      { question: 'Fiscalização e execução são o mesmo serviço?', answer: 'São atividades distintas. A proposta identifica o que será executado ou fiscalizado e as responsabilidades de cada contratação.' },
      { question: 'Posso contratar acompanhamento para uma obra já iniciada?', answer: 'A solicitação pode ser avaliada conforme a etapa atual, os documentos disponíveis e as condições de acesso à obra.' },
      { question: 'O acompanhamento inclui relatórios?', answer: 'Os tipos de registro, sua frequência e o conteúdo são definidos na contratação, conforme os objetivos do acompanhamento.' },
    ],
    sources: [],
    relatedServices: ['recuperacao-de-estruturas', 'projetos-arquitetonicos'],
  },
];

export const articlePages = [
  {
    slug: 'fissura-trinca-ou-rachadura-quando-chamar-um-engenheiro',
    title: 'Fissura, trinca ou rachadura: quando chamar um engenheiro?',
    description: 'Saiba quando solicitar avaliação técnica de fissuras, trincas e rachaduras e quais informações reunir para conversar com um engenheiro.',
    h1: 'Fissura, trinca ou rachadura: quando chamar um engenheiro?',
    lead: 'Uma abertura na parede ou na estrutura merece ser entendida antes de receber uma solução. Para contratar uma avaliação, é mais útil descrever o que está acontecendo do que tentar dar um diagnóstico pelo nome da abertura.',
    sections: [
      {
        heading: 'O nome não substitui a avaliação',
        paragraphs: ['A avaliação das condições técnicas de uma edificação deve ser feita por profissional habilitado, com vistoria e análise adequadas ao caso. Uma fotografia ou a aparência da abertura, isoladamente, não define a causa nem a intervenção necessária.'],
      },
      {
        heading: 'Quando procurar atendimento',
        paragraphs: ['Procure avaliação ao perceber uma manifestação que precise esclarecer, especialmente quando há mudança nas condições observadas. Ao entrar em contato, informe quando a abertura apareceu, onde está, se percebeu evolução e se existem obras ou intervenções recentes no imóvel.', 'Rachaduras no terreno, inclinação de árvores ou postes e levantamento do piso podem indicar movimentação do solo. A Defesa Civil orienta sair da área de risco e solicitar atendimento ao órgão municipal nessas situações. Um pedido comercial de vistoria não substitui esse atendimento emergencial.'],
      },
      {
        heading: 'O que reunir para solicitar uma proposta',
        paragraphs: ['Separe a localização do imóvel, fotos obtidas sem se expor a risco, plantas disponíveis e um breve histórico. Esses dados ajudam a combinar o objetivo da vistoria, o acesso necessário e os entregáveis. A A91 atua em recuperação estrutural, projetos, laudos e acompanhamento de intervenções, conforme o serviço contratado.'],
      },
    ],
    faqs: [
      { question: 'É possível definir a gravidade apenas pela largura?', answer: 'Uma medida isolada não substitui a avaliação do conjunto de condições da edificação e da manifestação observada.' },
      { question: 'Posso pedir uma proposta pelo WhatsApp?', answer: 'Sim. Informe a cidade, o tipo de edificação e sua necessidade para a A91 avaliar o escopo do atendimento.' },
    ],
    sources: [sources.creaAssessment, sources.civilDefense],
    relatedServices: ['recuperacao-de-estruturas', 'laudos-tecnicos-e-pericias'],
  },
  {
    slug: 'laudo-tecnico-de-entrega-de-apartamento',
    title: 'Laudo técnico de entrega de apartamento: o que é verificado?',
    description: 'Entenda como definir o escopo da vistoria de entrega de apartamento, os documentos úteis e os registros que podem compor o laudo técnico.',
    h1: 'Laudo técnico de entrega de apartamento: o que é verificado?',
    lead: 'A vistoria de entrega organiza a avaliação das condições do apartamento dentro de um escopo definido. Antes de contratar, combine o que será examinado e quais documentos, acessos e recursos estarão disponíveis.',
    sections: [
      {
        heading: 'A verificação começa pelos documentos',
        paragraphs: ['Projetos, memorial descritivo e informações do imóvel ajudam a estabelecer as referências do trabalho. A análise deve considerar o objetivo da contratação e as condições de acesso aos ambientes e sistemas.'],
      },
      {
        heading: 'O que pode ser examinado',
        paragraphs: ['Conforme a proposta, a vistoria pode abranger condições aparentes de pisos, revestimentos, esquadrias e outros componentes, além de verificações de funcionamento previstas para as instalações acessíveis. Elementos encobertos, exames destrutivos e ensaios específicos exigem definição própria de escopo e das condições para sua realização.'],
      },
      {
        heading: 'Como os resultados são registrados',
        paragraphs: ['O laudo pode organizar constatações, fotografias, referências utilizadas e conclusões compatíveis com o trabalho realizado. A descrição das limitações evita confundir o que foi observado com aquilo que não pôde ser examinado.', 'Recebimento de obra e inspeção predial de uma edificação em uso têm finalidades diferentes. Na contratação, descreva que se trata da entrega do apartamento, quais questões deseja esclarecer e qual produto espera receber. A A91 avalia a necessidade para propor o atendimento.'],
      },
    ],
    faqs: [
      { question: 'Todos os ensaios estão incluídos na vistoria?', answer: 'Os exames e ensaios incluídos devem estar definidos na proposta. Necessidades adicionais precisam ser avaliadas e combinadas.' },
      { question: 'Que informações devo enviar à A91?', answer: 'Informe a cidade, a data ou etapa prevista para a entrega, o tipo de unidade e quais plantas, memoriais ou outros documentos possui.' },
    ],
    sources: [sources.receiving],
    relatedServices: ['laudos-tecnicos-e-pericias', 'fiscalizacao-de-obras'],
  },
  {
    slug: 'diferenca-entre-perito-judicial-e-assistente-tecnico',
    title: 'Diferença entre perito judicial e assistente técnico na engenharia',
    description: 'Entenda as funções do perito judicial e do assistente técnico e como apresentar sua necessidade de assistência técnica de engenharia.',
    h1: 'Diferença entre perito judicial e assistente técnico na engenharia',
    lead: 'Uma questão de engenharia em um processo pode envolver profissionais com funções diferentes. Identificar a atuação necessária ajuda a solicitar o serviço técnico adequado.',
    sections: [
      {
        heading: 'Perito judicial: nomeação pelo juízo',
        paragraphs: ['O Código de Processo Civil prevê que o juiz nomeie perito especializado no objeto da perícia. A atuação corresponde ao encargo definido no processo e à produção da prova técnica.'],
      },
      {
        heading: 'Assistente técnico: indicação pela parte',
        paragraphs: ['O mesmo Código permite que a parte indique assistente técnico. Esse profissional pode acompanhar o trabalho pericial, examinar questões técnicas e apresentar seu parecer no âmbito do processo. A contratação deve definir os serviços necessários e as etapas a acompanhar.'],
      },
      {
        heading: 'Como apresentar a necessidade ao escritório',
        paragraphs: ['Informe a natureza da questão de engenharia, a fase do processo e os documentos disponíveis. Isso permite discutir o objeto do trabalho, o acesso a imóveis ou documentos e os entregáveis de uma eventual assistência técnica.', 'A A91 oferece avaliações e subsídios técnicos dentro de sua atuação de engenharia. A nomeação como perito judicial depende do juízo; a contratação de assistência técnica deve ser organizada de acordo com as necessidades da parte. Questões de estratégia processual e prazos devem ser tratadas com o advogado responsável.'],
      },
    ],
    faqs: [
      { question: 'Posso contratar diretamente o perito judicial do processo?', answer: 'A função de perito judicial decorre da nomeação pelo juízo. Para apoio à parte, a necessidade pode ser de assistência técnica, que deve ser discutida com o advogado responsável.' },
      { question: 'Como solicitar uma proposta de assistência técnica?', answer: 'Apresente a questão de engenharia, a localização do imóvel quando houver e a etapa do processo para definir o escopo a avaliar.' },
    ],
    sources: [sources.civilProcedure],
    relatedServices: ['laudos-tecnicos-e-pericias'],
  },
];
