# A91 - Engenharia & Arquitetura — cartão de visitas público

A implementação mantém a apresentação pública na página inicial e usa `/empresa/` como página institucional com diretório de serviços e artigos. Cada página tem URL canônica própria. O acesso sem barra às pastas redireciona para a versão com barra, conforme o comportamento de diretórios do GitHub Pages.

## Executar e editar

Requisito: Node.js 18 ou superior. Não há instalação de dependências para gerar ou servir a página.

```powershell
cd "C:\Users\Wia Engenharia\Documents\ChatGPT\SaaS Inspeção Técnica\mar-empresa\publicacao-main\empresa"
npm run build
npm run check
npm run preview
```

Abra http://127.0.0.1:5501/ ou http://127.0.0.1:5501/empresa/. Para outra porta, defina `$env:MAR_PORT = '5502'` antes da prévia. O servidor permite conferir a apresentação pública e o bloqueio da página `/sistemas.html`; os demais aplicativos continuam com sua estrutura e servidores próprios.

- `config.mjs`: serviços, imagens, contatos, apresentação, região de atendimento, domínio e caminhos públicos. Edite aqui e execute o build para atualizar os cards, assuntos, galerias e metadados.
- `build.mjs`: gera `../index.html` (página inicial) e `empresa/index.html`, sem Tailwind/CDN. Os dois documentos compartilham o conteúdo da configuração e usam os recursos de `empresa/`. O build atualiza a página inicial; não sobrescreve `sistemas.html`.
- `app.mjs`: diálogos, foco, validação e abertura explícita do WhatsApp.
- `styles.css`: estilos limitados à página A91, incluindo celular, paisagem, foco e movimento reduzido.
- `business-card.css`: composição da apresentação, chamadas de contato, bloco do escritório e silhueta discreta no topo. No computador, as linhas compartilhadas dos cards alinham os subtítulos e “Detalhes”; no celular, os cards mantêm o fluxo natural e seus intervalos.
- `assets/` e `fonts/`: recursos locais. A visualização arquitetônica teve a assinatura removida a pedido do proprietário, mantendo as dimensões e a composição. O original assinado permanece nas referências fora dos recursos atuais. As variantes usam resolução/compressão adequadas; o enquadramento dos cards é feito por CSS.
- `assets/panorama-arquitetonico-1536.webp` e variante de 768 px: nova ilustração arquitetônica decorativa do rodapé, criada com IA para a página. O PNG original também está preservado em `assets/`.

As referências originais completas permanecem em `mar-empresa/referencias-originais/mar_codex`, fora da pasta pública do site. O build usa apenas os recursos locais atuais. O botão do WhatsApp fica centralizado abaixo da apresentação, sem texto de região ao lado. O bloco institucional informa o atendimento em todo o Brasil e descreve o escritório, especializado em recuperação estrutural, fiscalização e gestão de obras e projetos estruturais, arquitetônicos, elétricos, hidrossanitários e de combate a incêndio. Mantém os títulos originais, fotos grandes e arredondadas e o panorama do rodapé, com uma cópia decorativa no topo. O menu, “Ver serviços”, o botão “Sistemas” e o cabeçalho da galeria foram removidos conforme os prints solicitados.

## Sistemas e acesso separado

`../sistemas.html` conserva integralmente o HTML da antiga página inicial, a partir dos bytes do commit `62df1c8c776a0a240699d450059455c79b797988`. O arquivo permanece na mesma raiz, mantendo a resolução dos links e recursos relativos. Os includes do bloqueio por senha são os mesmos; os arquivos `assets/site-access-gate.js` e `.css` não foram modificados. Os aplicativos e seus próprios acessos permanecem intactos.

A apresentação pública não carrega os estilos ou o script do bloqueio. O botão público “Sistemas” foi retirado, mas o endereço `/sistemas.html` permanece disponível diretamente e mantém o bloqueio existente. Não adicionar `<base>` à página preservada.

## Contato e privacidade

WhatsApp: (77) 98121-4968 / https://wa.me/5577981214968. E-mail: icaroamaralengenharia@gmail.com. O formulário não envia e-mail nem exige servidor, SMTP ou credenciais. Ele valida os campos e abre o WhatsApp com nome, contato, assunto e mensagem. O visitante revisa e toca em enviar. Um link alternativo fica disponível se a nova janela não abrir.

Os dados permanecem nos campos enquanto a página está aberta, inclusive em caso de validação ou falha na abertura. Não há armazenamento local, analytics ou envio a serviços intermediários. Editar um campo invalida o link da solicitação anterior. Telefone e e-mail ficam nos atalhos e no diálogo de contato; não aparecem no rodapé.

O atalho de e-mail abre as opções de escrever pelo Gmail, Outlook.com ou aplicativo configurado, além de copiar o endereço. Os links apenas abrem a composição; o visitante conclui o envio na própria conta. A cópia só é confirmada depois que a área de transferência aceita a operação; quando indisponível, o endereço é selecionado para cópia manual. `email-markup.mjs` gera o diálogo; `email-contact.mjs` e `.css` controlam a interação e a apresentação.

## ELO — assistente virtual da A91

O botão no canto abre um atendimento inicial apenas após o clique. O painel apresenta os serviços e responde a dúvidas frequentes com informações de `config.mjs`; o visitante também pode escrever sua necessidade. Este fluxo local não usa IA generativa, o backend do ELO dos sistemas nem informações de obras ou contas. Novos assuntos e respostas podem ser editados em `elo-widget.mjs`.

A conversa permanece somente na memória da página: fechar e reabrir mantém o relato; recarregar limpa a conversa. O painel usa texto livre, sem os botões de assuntos. “Falar com o escritório” abre o WhatsApp com os interesses reconhecidos e até as três mensagens livres mais recentes para o visitante revisar e enviar. A identidade do ELO usa um símbolo geométrico em grafite, incluído no HTML. Escape e o botão de fechar devolvem o foco ao ícone; abrir um dos diálogos de atendimento fecha o painel sem roubar o foco.

## Serviços, artigos e SEO

`seo-content.mjs` reúne os quatro serviços e os três artigos com fontes oficiais. `seo-render.mjs` gera os escopos, FAQs visíveis, navegação, metadados e JSON-LD de Organization, Service, Article e BreadcrumbList. O registro CREA-BA 300016964BA é vinculado somente ao responsável técnico, pessoa física, sem nome pessoal publicado. Não foi cadastrado endereço físico nem criado um registro profissional para a empresa.

O build gera oito subpáginas como diretórios com `index.html`. `seo.css` mantém a tipografia, os cantos arredondados e a composição da apresentação. O diretório de serviços e guias aparece somente em `/empresa/`; os cards dessa página têm links reais, enquanto os da raiz mantêm os diálogos. O sitemap da raiz conserva as entradas anteriores e acrescenta as nove URLs da empresa e seus conteúdos. O robots existente já permite o rastreamento e permanece preservado.

O FAQ é conteúdo público útil para contratação; não foi aplicado FAQPage como promessa de destaque no Google, cujo recurso de resultados enriquecidos de FAQ foi descontinuado em maio de 2026. O conteúdo informa atendimento em Vitória da Conquista, Jequié e região e mantém o atendimento nacional confirmado.

## Conteúdo pendente de confirmação

Os valores do protótipo — “mais de 20 anos”, 200 projetos/recuperações, 3.000 m² e 154 laudos/vistorias — não são exibidos. `institutional.experience` está nulo e `institutional.metrics` vazio. Endereço e Instagram também permanecem nulos. O atendimento nacional foi confirmado e está em `presentation.serviceArea`. Não foram acrescentados registro profissional, depoimentos ou atribuições de execução não confirmadas.

Para indicadores aprovados, preencha `institutional.metrics` com objetos `{ value, label }` e, se confirmado, `institutional.experience`. Para Instagram, use `{ url, label }`. Não preencha com dados presumidos.

## Publicação no site existente

A configuração da API do GitHub Pages foi consultada: repositório `icaroamaralengenharia-source/icaroamaral`, modo legacy, origem `main:/`, domínio `www.icaroamaral.com.br`. A entrega inclui o `index.html` público da raiz, a pasta `empresa/` com os recursos e a página preservada `sistemas.html`.

O `npm run build` da raiz do site é específico do ObraReport e gera apenas `dist/relatorio-qualidade-obras`. Ele não publica as páginas estáticas da raiz. Não substitua o site pelo `dist/` desse build.

Para uma atualização futura, obtenha a versão atual de `main`, execute o build a partir desta pasta e revise o diff dos dois HTMLs gerados e dos recursos alterados. Preserve `sistemas.html`, os aplicativos, os arquivos do bloqueio, `CNAME` e `.nojekyll`. Envie um commit normal para a branch publicada e confira `/`, `/empresa`, `/empresa/`, seus recursos e o acesso separado `/sistemas.html`. Se a configuração de hospedagem mudar, confirme novamente a origem antes de enviar.

Para migrar o domínio ou usar uma subpasta, altere `site.origin` e `site.basePath` em `config.mjs`, gere novamente o HTML e publique toda a pasta no caminho configurado. Os recursos da página usam caminhos relativos; canonical e compartilhamento são derivados da configuração. DNS e compra de domínio não fazem parte desta entrega.

O estado efetivo de publicação e os resultados de verificação estão registrados no relatório de entrega, fora da pasta pública.
