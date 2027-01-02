// Conteúdo público da A91. Escopos e entregáveis dependem da proposta contratada.
const region = 'Vitória da Conquista - BA';
const nationalCoverage = 'Atendimento em Vitória da Conquista, Jequié e região. Outras localidades são avaliadas de acordo com o serviço e as condições de atendimento.';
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
    title: 'Vistorias e laudos técnicos em Vitória da Conquista | A91',
    description: 'Vistorias e laudos para infiltrações, fissuras, inconformidades e recebimento de imóveis. Atendimento em Vitória da Conquista, Jequié e região.',
    h1: 'Vistorias e laudos técnicos em ' + region,
    lead: 'Infiltrações, fissuras, inconformidades na execução ou dúvidas no recebimento de um imóvel precisam de uma avaliação com objetivo claro. A A91 organiza as constatações e a análise de engenharia para ajudar proprietários, condomínios e empresas a compreender a questão técnica. ' + nationalCoverage,
    interest: 'laudos',
    sections: [
      {
        heading: 'Qual situação você precisa esclarecer?',
        paragraphs: ['O primeiro contato parte do problema percebido e do uso que será dado ao documento técnico. Entre as situações atendidas estão:'],
        cards: [
          { title: 'Infiltrações e fissuras', text: 'Registrar as condições observadas e investigar a questão apresentada na edificação.' },
          { title: 'Qualidade de serviços', text: 'Examinar inconformidades de execução e organizar constatações sobre os serviços avaliados.' },
          { title: 'Recebimento de imóvel', text: 'Verificar os elementos previstos para a vistoria de entrega e documentar as pendências identificadas.' },
          { title: 'Questões técnicas e conflitos', text: 'Reunir análise de engenharia para apoiar decisões, inclusive em uma assistência técnica específica.' },
        ],
      },
      {
        heading: 'O que será definido na proposta',
        paragraphs: ['A conversa inicial delimita a questão de engenharia, os ambientes ou elementos a examinar e a finalidade da avaliação. A proposta apresenta o método de trabalho, as referências técnicas pertinentes, os acessos necessários, as etapas e o documento a entregar.'],
        items: ['Vistoria para registro das condições encontradas.', 'Relatório de qualidade, relatório técnico ou laudo, de acordo com a finalidade do trabalho.', 'Análise dos documentos relacionados ao objeto da avaliação.', 'Assistência técnica, análise de quesitos e documentos quando essa for a necessidade específica.'],
      },
      {
        heading: 'Como funciona o atendimento',
        steps: ['Apresente a cidade, o tipo de imóvel e a questão que deseja esclarecer.', 'Receba a proposta com objetivo, etapas, condições de acesso e entregas.', 'Após a contratação, são realizadas a análise documental e as verificações previstas.', 'Receba o documento técnico com constatações, registros, análise e conclusões correspondentes ao trabalho realizado.'],
      },
      {
        heading: 'Documentos úteis para preparar a avaliação',
        paragraphs: ['Não é necessário enviar documentos sensíveis na triagem inicial. Informe quais materiais possui; o envio será combinado durante o atendimento.'],
        items: ['Plantas, projetos e memorial descritivo disponíveis.', 'Histórico do problema e de intervenções anteriores.', 'Registros de manutenção e documentos dos serviços envolvidos.', 'Informações de entrega do imóvel ou documentos relacionados à questão técnica.'],
      },
      {
        heading: 'Limites e atividades adicionais',
        paragraphs: ['A avaliação se restringe ao objeto, aos elementos acessíveis e às verificações descritas na proposta. Uma fotografia ou uma medição isolada não define a causa de um problema. Ensaios, investigações complementares, abertura de elementos, projeto de intervenção, execução de reparos e retornos ao local exigem previsão na contratação ou ajuste posterior.', 'Vistorias e laudos também atendem necessidades fora de processos judiciais. Em um processo, a perícia judicial depende de nomeação pelo juízo; a assistência técnica é uma atuação específica a definir com o contratante.'],
      },
    ],
    faqs: [
      { question: 'Preciso saber o nome do serviço antes de entrar em contato?', answer: 'Não. Descreva o que está acontecendo e o que precisa esclarecer. Essas informações ajudam a definir se a necessidade é de uma vistoria, um relatório, um laudo ou outra atividade técnica.' },
      { question: 'Posso solicitar uma vistoria antes de receber um apartamento?', answer: 'Sim. Informe a cidade, a etapa da entrega, a previsão de acesso e quais plantas ou memoriais estão disponíveis para organizar a proposta.' },
      { question: 'Tenho uma questão judicial. Como iniciar o contato?', answer: 'Informe a natureza da questão de engenharia e a etapa do processo. Os documentos e as atividades de uma eventual assistência técnica serão combinados com o responsável pelo atendimento.' },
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
    title: 'Fiscalização de obras em Vitória da Conquista e Jequié | A91',
    description: 'Visita técnica pontual, acompanhamento periódico e apoio a registros e quantitativos de obras em Vitória da Conquista, Jequié e região.',
    h1: 'Fiscalização de obras em ' + region,
    lead: 'Acompanhamento técnico para verificar a execução, registrar inconformidades e organizar informações da obra. Para proprietários, condomínios e empresas que precisam de uma visão técnica sobre uma etapa ou sobre o andamento dos serviços. ' + nationalCoverage,
    interest: 'fiscalizacao',
    sections: [
      {
        heading: 'Três formatos para a necessidade da sua obra',
        cards: [
          { title: 'Visita técnica pontual', text: 'Para examinar uma etapa, uma pendência ou uma questão delimitada, com as verificações e o registro definidos antes da visita.' },
          { title: 'Acompanhamento periódico', text: 'Para acompanhar o avanço dos serviços, com frequência de visitas, comunicação e entregas ajustadas à obra.' },
          { title: 'Apoio a quantitativos e documentação', text: 'Para conferir quantitativos das etapas acompanhadas e organizar medições, registros e documentos que apoiem as decisões do contratante.' },
        ],
      },
      {
        heading: 'O que será definido na proposta',
        paragraphs: ['A proposta identifica a obra e as etapas a acompanhar, os projetos de referência e os responsáveis pelas atividades. Também estabelece a frequência de atendimento, as verificações, o fluxo de comunicação e as entregas.'],
        items: ['Serviços e etapas que serão verificados em relação aos projetos e critérios de referência.', 'Relatórios de visita, registros fotográficos e listas de pendências.', 'Conferência de quantitativos, medições e organização de documentos relacionados às etapas acompanhadas.', 'Acompanhamento de cronograma e controle físico-financeiro, quando incluídos no trabalho.'],
      },
      {
        heading: 'Como funciona o acompanhamento',
        steps: ['Apresente a cidade, o tipo de obra, a fase atual e a necessidade de acompanhamento.', 'Defina com o escritório o formato de atendimento e receba a proposta.', 'Após a contratação, são realizadas as visitas, as verificações e os registros previstos.', 'Receba as entregas e os apontamentos para tratar pendências com os responsáveis pela obra.'],
      },
      {
        heading: 'Documentos úteis para começar',
        paragraphs: ['Informe quais documentos estão disponíveis. A seleção e o envio dos arquivos serão combinados no atendimento.'],
        items: ['Projetos e revisões usados na execução.', 'Cronograma, contratos e descrição dos serviços em andamento.', 'Orçamento de referência, medições e registros de serviços e pagamentos, para acompanhamento físico-financeiro.', 'Relatórios anteriores, fotografias e lista de dúvidas ou pendências.'],
      },
      {
        heading: 'Limites e atividades adicionais',
        paragraphs: ['A fiscalização cobre as etapas e as verificações previstas na proposta, nos momentos em que o acompanhamento é realizado. A frequência de visitas não equivale à presença diária na obra. Presença contínua, execução dos serviços, compra de materiais, elaboração de projetos, ensaios e outras atividades adicionais precisam de contratação correspondente.', 'A conferência de quantitativos e o acompanhamento físico-financeiro dependem das referências e dos registros disponibilizados. O trabalho organiza diferenças entre o previsto e o realizado; as decisões e responsabilidades dos demais participantes da obra devem estar identificadas na contratação.'],
      },
    ],
    faqs: [
      { question: 'Posso contratar uma única visita?', answer: 'Sim. A visita pontual atende uma etapa ou questão delimitada. Informe o objetivo e a fase da obra para definir as verificações e a entrega.' },
      { question: 'A obra já começou. Ainda posso solicitar acompanhamento?', answer: 'Sim. A etapa atual, os documentos disponíveis e as condições de acesso são avaliados para propor o atendimento a partir desse momento.' },
      { question: 'Como é definida a frequência das visitas?', answer: 'Ela é combinada considerando as etapas que precisam ser acompanhadas, o ritmo da obra e o fluxo de informações. A proposta registra a frequência e as entregas.' },
      { question: 'O que significa comparar o previsto com o realizado?', answer: 'É relacionar as etapas e os valores de referência com o avanço dos serviços e os custos registrados no período acompanhado.' },
    ],
    sources: [],
    relatedServices: ['recuperacao-de-estruturas', 'projetos-arquitetonicos'],
  },
  {
    slug: 'execucao-de-obras-e-construcao',
    title: 'Execução de obras e construção em Vitória da Conquista | A91',
    description: 'Execução de obras e construção em Vitória da Conquista e região. Planejamento, cronograma e controle de qualidade conforme o escopo contratado com a A91.',
    h1: 'Execução de obras e construção em ' + region,
    lead: 'A A91 oferece execução de obras e construção, com planejamento das etapas, acompanhamento do cronograma e controle de qualidade dos serviços contratados. A proposta define as responsabilidades, os projetos de referência e as atividades incluídas. ' + nationalCoverage,
    sections: [
      {
        heading: 'Planejamento antes da execução',
        paragraphs: ['O atendimento começa pelas informações do terreno ou imóvel, pelo objetivo da construção e pelos projetos disponíveis. Esses elementos ajudam a definir as etapas de execução, as condições de acesso, as atividades necessárias e a forma de acompanhamento da obra.'],
      },
      {
        heading: 'O que pode compor o serviço',
        paragraphs: ['A contratação pode reunir planejamento e execução, com os serviços e as responsabilidades identificados na proposta. Entre as atividades que podem integrar o escopo estão:'],
        items: ['Organização das etapas de construção a partir dos projetos e das informações disponíveis.', 'Planejamento do cronograma e das condições necessárias para iniciar cada etapa.', 'Execução dos serviços previstos na proposta, conforme os projetos de referência.', 'Verificações de qualidade e registros do andamento dos serviços contratados.'],
      },
      {
        heading: 'Etapas, entregáveis e responsabilidades',
        paragraphs: ['A proposta deve esclarecer quais etapas serão executadas, como será feito o acompanhamento e quais registros ou relatórios serão entregues. Prazos, fornecimentos, interfaces com outros prestadores e alterações de escopo precisam ser combinados para a obra específica.', 'Para solicitar uma proposta, informe a cidade, o tipo de construção, a situação atual do imóvel ou terreno e quais projetos já possui. Essas informações permitem discutir o escopo de execução e as próximas etapas.'],
      },
    ],
    faqs: [
      { question: 'A execução inclui a elaboração de todos os projetos?', answer: 'Os projetos e a execução podem ser contratados em escopos distintos. A proposta informa as disciplinas incluídas, os projetos que serão fornecidos pelo contratante e as etapas de execução previstas.' },
      { question: 'É possível contratar a execução de uma obra já iniciada?', answer: 'A solicitação pode ser avaliada a partir da etapa atual, dos projetos, dos registros disponíveis e das condições observadas no local. O escopo da continuidade precisa ser definido para essa obra.' },
      { question: 'Como são definidos o cronograma e os fornecimentos?', answer: 'O cronograma é planejado conforme as etapas e as condições da obra. A proposta deve identificar as responsabilidades por materiais, serviços e demais fornecimentos previstos na contratação.' },
      { question: 'O acompanhamento inclui relatórios de andamento?', answer: 'Os registros, os relatórios e sua frequência são definidos na proposta, de acordo com as etapas e a forma de acompanhamento contratadas.' },
    ],
    sources: [],
    relatedServices: ['projetos-arquitetonicos', 'fiscalizacao-de-obras', 'reformas-e-retrofit'],
  },
  {
    slug: 'reformas-e-retrofit',
    title: 'Reformas e retrofit em Vitória da Conquista | A91',
    description: 'Reformas e retrofit em Vitória da Conquista e região. Levantamento do imóvel, projetos, planejamento e execução ou acompanhamento conforme a contratação.',
    h1: 'Reformas e retrofit em ' + region,
    lead: 'A A91 atua com reformas e retrofit, da definição das necessidades do imóvel ao planejamento das intervenções. Projetos, execução e acompanhamento podem compor o serviço conforme as condições existentes e o escopo contratado. ' + nationalCoverage,
    sections: [
      {
        heading: 'O ponto de partida é o imóvel existente',
        paragraphs: ['A conversa inicial reúne o objetivo da reforma, o uso do imóvel, os projetos disponíveis e as alterações pretendidas. O levantamento das condições existentes ajuda a identificar o que precisa ser estudado e quais informações adicionais serão necessárias antes de definir a intervenção.'],
      },
      {
        heading: 'Projeto, planejamento e intervenção',
        paragraphs: ['A proposta organiza os serviços de reforma ou atualização da edificação. As etapas podem ser contratadas em conjunto ou separadamente, com as interfaces e os limites de cada atividade definidos.'],
        items: ['Levantamento das condições do imóvel e das necessidades de uso apresentadas pelo contratante.', 'Definição do escopo e desenvolvimento dos projetos arquitetônicos e complementares contratados.', 'Compatibilização dos projetos envolvidos e planejamento da sequência das intervenções.', 'Execução, fiscalização ou acompanhamento dos serviços de reforma e retrofit previstos na proposta.'],
      },
      {
        heading: 'Entregáveis e condições de execução',
        paragraphs: ['Desenhos, memoriais, especificações, cronograma e registros de acompanhamento dependem das etapas contratadas. A proposta também deve tratar das condições de acesso, do uso do imóvel durante os trabalhos e das responsabilidades pelos serviços.', 'Para apresentar sua necessidade, informe a cidade, o tipo de imóvel, as áreas que pretende modificar e o resultado de uso que busca. Fotos, plantas e um histórico das intervenções ajudam a preparar a conversa com o escritório.'],
      },
    ],
    faqs: [
      { question: 'Posso contratar somente o projeto da reforma?', answer: 'Sim. Projeto, execução e acompanhamento podem ter escopos distintos. A proposta identifica as disciplinas, os entregáveis e as etapas que serão contratadas.' },
      { question: 'A A91 também pode executar a reforma?', answer: 'A execução pode integrar a contratação, conforme a avaliação das condições do imóvel e a definição dos serviços. A proposta esclarece as atividades incluídas e as responsabilidades.' },
      { question: 'É possível planejar a reforma de um imóvel em uso?', answer: 'As condições de acesso, o uso dos ambientes e a sequência das intervenções devem ser avaliados para esse imóvel. A forma de execução e as limitações precisam ser combinadas antes dos trabalhos.' },
      { question: 'O que devo enviar para pedir uma proposta de retrofit?', answer: 'Informe a cidade, o tipo de edificação, o uso atual e o que pretende atualizar. Envie as plantas, as fotos e os registros de intervenções que tiver disponíveis para o escritório avaliar o escopo.' },
    ],
    sources: [],
    relatedServices: ['projetos-arquitetonicos', 'execucao-de-obras-e-construcao', 'fiscalizacao-de-obras'],
  },
  {
    slug: 'projetos-estruturais',
    title: 'Projetos estruturais em Vitória da Conquista | A91',
    description: 'Projetos estruturais em Vitória da Conquista e região, com desenhos, detalhamento e compatibilização conforme a contratação. Converse com a A91 sobre sua obra.',
    h1: 'Projetos estruturais em ' + region,
    lead: 'A A91 desenvolve projetos estruturais para obras, ampliações e intervenções. O trabalho parte do uso da edificação, das informações disponíveis e dos projetos envolvidos para definir as etapas de estudo, dimensionamento e detalhamento contratadas. ' + nationalCoverage,
    sections: [
      {
        heading: 'Informações para iniciar o projeto',
        paragraphs: ['Apresente a localização da obra, o uso previsto, o projeto arquitetônico e as informações que possui sobre o terreno ou a edificação existente. Esses elementos permitem discutir as necessidades do projeto e os levantamentos ou investigações que precisam integrar o escopo.', 'Em ampliações e intervenções, os documentos e as condições da estrutura existente precisam ser considerados para definir o trabalho. A proposta informa os dados de entrada necessários, as etapas do projeto e as responsabilidades pela obtenção das informações.'],
      },
      {
        heading: 'Etapas e entregáveis do projeto estrutural',
        paragraphs: ['A contratação identifica quais estudos, desenhos e documentos serão desenvolvidos para a obra. As entregas são organizadas conforme a fase do projeto e os elementos estruturais incluídos.'],
        items: ['Definição da configuração estrutural a partir das informações e dos requisitos do projeto.', 'Dimensionamento e detalhamento dos elementos estruturais previstos na contratação.', 'Desenhos, memoriais e especificações correspondentes às etapas contratadas.', 'Revisões e esclarecimentos técnicos dentro do escopo e das etapas combinadas.'],
      },
      {
        heading: 'Compatibilização com arquitetura e instalações',
        paragraphs: ['A compatibilização considera as interfaces entre a estrutura, a arquitetura e os projetos complementares disponíveis. Níveis, aberturas e interferências identificadas no desenvolvimento são tratados entre as disciplinas incluídas no trabalho.', 'Projeto, execução e fiscalização podem corresponder a contratações diferentes. Informe se precisa apenas do projeto estrutural ou também de execução ou acompanhamento da obra para que a proposta esclareça as entregas e as responsabilidades.'],
      },
    ],
    faqs: [
      { question: 'O que devo enviar para solicitar um projeto estrutural?', answer: 'Informe a cidade, o tipo e o uso da edificação e o que pretende construir ou modificar. Envie o projeto arquitetônico e os documentos do terreno ou da estrutura existente que tiver disponíveis para a A91 avaliar as etapas necessárias.' },
      { question: 'O projeto estrutural já inclui a execução da obra?', answer: 'A proposta identifica as etapas contratadas. Projeto estrutural, execução e fiscalização podem ser serviços distintos, com entregáveis e responsabilidades próprios.' },
      { question: 'O projeto pode ser compatibilizado com arquitetura e projetos complementares?', answer: 'Sim. A proposta define as disciplinas envolvidas, as informações que precisam estar disponíveis e as etapas de compatibilização incluídas no serviço.' },
      { question: 'É possível contratar um projeto para ampliar uma edificação existente?', answer: 'A solicitação pode ser avaliada a partir do objetivo da ampliação, dos documentos disponíveis e das condições da edificação. O levantamento e as investigações necessários devem ser definidos antes de estabelecer o escopo do projeto.' },
    ],
    sources: [],
    relatedServices: ['projetos-arquitetonicos', 'recuperacao-de-estruturas', 'fiscalizacao-de-obras'],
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
