# Fontes tipográficas

Os arquivos TTF em `fonts/` foram extraídos, sem alteração, das fontes incorporadas em `referencias-originais/mar_codex/previa_mar_imagens.html`, fornecido pelo usuário. A prévia registra Google Fonts como origem. Não há dependência de Google Fonts em tempo de execução.

| Família | Pesos normais incluídos | Titular indicado no material |
| --- | --- | --- |
| Montserrat | 200, 300, 400, 500 | Copyright 2011 The Montserrat Project Authors (https://github.com/JulietaUla/Montserrat) |
| Inter | 300, 400, 500 | Copyright 2016 The Inter Project Authors (https://github.com/rsms/inter) |

A licença indicada nos metadados preservados da prévia é https://openfontlicense.org. Estes créditos reproduzem os metadados do material fornecido; não acrescentam uma verificação externa da licença. Os arquivos originais e seus metadados permanecem na pasta de referências.

Para usar todas as faces locais, inclua `fonts/fonts.css`. O CSS usa `font-display: swap` e caminhos relativos aos próprios arquivos.

As páginas em `/empresa/` usam `fonts/optimized.css`, com versões WOFF2 comprimidas a partir desses mesmos TTF pelo conversor Google WOFF2 via `wawoff2` 2.0.1. Todos os glifos foram mantidos; a reconstrução confirmou cobertura, nomes e métricas tipográficas iguais aos originais. Os TTF e suas licenças continuam disponíveis como fallback, e a página inicial mantém os recursos anteriores. Não há dependência do conversor no site em execução.
