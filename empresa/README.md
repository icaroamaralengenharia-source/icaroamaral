# MAR Engenharia & Arquitetura — /empresa/

Página estática integrada ao site de Ícaro Amaral, seguindo a estrutura existente de pastas com `index.html`. URL canônica: https://www.icaroamaral.com.br/empresa/. O acesso sem barra deve redirecionar para essa URL, conforme o comportamento de diretórios do GitHub Pages.

## Executar e editar

Requisito: Node.js 18 ou superior. Não há instalação de dependências para gerar ou servir a página.

```powershell
cd "C:\Users\Wia Engenharia\Documents\ChatGPT\SaaS Inspeção Técnica\mar-empresa\publicacao-main\empresa"
npm run build
npm run check
npm run preview
```

Abra http://127.0.0.1:5501/empresa/. Para outra porta, defina `$env:MAR_PORT = '5502'` antes da prévia. A prévia serve exclusivamente a rota MAR. Não é o servidor das demais páginas do site.

- `config.mjs`: serviços, imagens, contatos, áreas de atuação, domínio e caminho público. Edite aqui e execute o build para atualizar os cards, assuntos, galerias e metadados em `index.html`.
- `build.mjs`: gera o HTML estático, sem Tailwind/CDN. O HTML permite ler todos os serviços e usar os contatos mesmo sem JavaScript.
- `app.mjs`: diálogos, foco, validação e abertura explícita do WhatsApp.
- `styles.css`: estilos limitados à página MAR, incluindo celular, paisagem, foco e movimento reduzido.
- `assets/` e `fonts/`: recursos locais. As imagens integrais e a assinatura da visualização arquitetônica são preservadas. As variantes só reduzem resolução/compressão; o enquadramento dos cards é feito por CSS.
- `assets/panorama-arquitetonico-1536.webp` e variante de 768 px: nova ilustração arquitetônica decorativa do rodapé, criada com IA para a página. O PNG original também está preservado em `assets/`.

As referências originais completas permanecem em `mar-empresa/referencias-originais/mar_codex`, fora da pasta pública do site. O build usa apenas os recursos locais atuais. A revisão visual posiciona a marca e os cards mais acima, dá mais espaço às fotos e usa cantos arredondados, um fundo suave com linhas e gradientes e a nova ilustração no rodapé.

## Contato e privacidade

WhatsApp: (77) 98121-4968 / https://wa.me/5577981214968. E-mail: icaroamaralengenharia@gmail.com. O formulário não envia e-mail nem exige servidor, SMTP ou credenciais. Ele valida os campos e abre o WhatsApp com nome, contato, assunto e mensagem. O visitante revisa e toca em enviar. Um link alternativo fica disponível se a nova janela não abrir.

Os dados permanecem nos campos enquanto a página está aberta, inclusive em caso de validação ou falha na abertura. Não há armazenamento local, analytics ou envio a serviços intermediários. Editar um campo invalida o link da solicitação anterior. Telefone e e-mail ficam nos atalhos e no diálogo de contato; não aparecem no rodapé. O e-mail permanece selecionável no diálogo e utiliza `mailto:`.

## Conteúdo pendente de confirmação

Os valores do protótipo — “mais de 20 anos”, 200 projetos/recuperações, 3.000 m² e 154 laudos/vistorias — não são exibidos. `institutional.experience` está nulo e `institutional.metrics` vazio. A faixa conserva a composição de três colunas com áreas de atuação já informadas: projetos, obras e perícias. Endereço e Instagram também permanecem nulos.

Para indicadores aprovados, preencha `institutional.metrics` com objetos `{ value, label }` e, se confirmado, `institutional.experience`. Para Instagram, use `{ url, label }`. Não preencha com dados presumidos.

## Publicação no site existente

A configuração da API do GitHub Pages foi consultada: repositório `icaroamaralengenharia-source/icaroamaral`, modo legacy, origem `main:/`, domínio `www.icaroamaral.com.br`. A rota era nova na árvore remota examinada. A página deve entrar como `empresa/index.html` e seus recursos, na raiz publicada.

O `npm run build` da raiz do site é específico do ObraReport e gera apenas `dist/relatorio-qualidade-obras`. Ele não publica as páginas estáticas da raiz. Não substitua o site pelo `dist/` desse build.

Para uma atualização futura, obtenha a versão atual de `main`, copie somente a pasta `empresa/` atualizada, execute os comandos acima e revise o diff. Envie um commit normal para a branch publicada, preservando todas as demais pastas, `CNAME` e `.nojekyll`. Aguarde o build de Pages e confira `/empresa`, `/empresa/`, recarregamento e recursos. Se a configuração de hospedagem mudar, confirme novamente a origem de publicação antes de enviar.

Para migrar o domínio ou usar uma subpasta, altere `site.origin` e `site.basePath` em `config.mjs`, gere novamente o HTML e publique toda a pasta no caminho configurado. Os recursos da página usam caminhos relativos; canonical e compartilhamento são derivados da configuração. DNS e compra de domínio não fazem parte desta entrega.

O estado efetivo de publicação e os resultados de verificação estão registrados no relatório de entrega, fora da pasta pública.
