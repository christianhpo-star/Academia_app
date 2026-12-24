# Forja • Execução e conferência de treino

Branch de trabalho `forja/execucao-conferencia`, criada a partir de `10539c7`. Para revisar, compare a branch com a base e leia o [mapa de exercícios](mapa-unilateral.md). A lista de 55 IDs habilitados está em training-sets.js. Desses, 39 exigem confirmação de compatibilidade ao alternar para unilateral.

## Onde continuar

- Em app.js, modeSwitch e mixedSeries controlam a execução por série. openWorkoutReview abre o painel final. finishWorkout persiste a sessão. styles.css contém os estilos e o suporte a movimento reduzido.
- Séries bilaterais mantêm o formato anterior. As novas séries unilaterais usam execution igual a unilateral e objetos left e right. Drops são filhos da série em drops. Uma dupla completa conta uma vez. O editor anterior com sideSeries permanece separado.
- engine.js filtra o histórico por modalidade e lado. training-sets.js valida séries e reduções de carga. unilateral-storage.js também trata o salvamento transacional.
- A observação individual fica em entry.note e a geral em session.notes. A avaliação do joelho continua por exercício. O esforço final opcional usa finalEffort no rascunho e energy na sessão salva.
- flex.js também corrige a busca pelo ID exato do exercício.

## Verificação

Execute `node --test tests/*.test.cjs` na raiz. Foram aprovados 941 testes, incluindo tests/execution-modes.test.cjs. Houve testes locais de navegador com dados sintéticos em 320, 390 e 430 px. Os roteiros de navegador usados nessa verificação foram avulsos.

Antes da integração, revisar os testes Python que ainda procuram controles antigos de dor e esforço ou salvamento direto. Revalidar o fluxo completo em Android físico, incluindo teclado, Voltar, restauração do rascunho e backup. Não houve homologação física nem geração de APK nesta etapa.

## Catálogo e busca • 24/12/2026

O catálogo inclui 122 IDs. Os oito novos movimentos entram inativos e usam as famílias existentes no registro de evidências. A classificação por família é uma decisão de organização. Não houve nova revisão de estudos nem recomendação individual. Para evitar ambiguidade, os termos genéricos retornam opções. A busca por pulldown também encontra o pullover na polia, interpretado como a variante de braços estendidos. O tipo de suporte do sumô não foi especificado.

A busca local em exercise-search.js preserva filtros e tenta corrigir a grafia apenas quando a consulta original falha. O limite é uma edição a partir de quatro letras e duas a partir de oito. Empates mantêm o termo original. O agrupamento em app.js usa resultados visíveis e preserva IDs. Os controles de variação funcionam por rolagem horizontal, botões e teclado. Referências de interação e busca consultadas em 24/12/2026 incluem [W3C WAI](https://www.w3.org/WAI/tutorials/carousels/controls/) e [Algolia](https://www.algolia.com/doc/guides/managing-results/optimize-search-results/typo-tolerance). Nenhuma consulta do usuário é enviada a esses serviços.

Validação local de 944 testes Node, incluindo tests/catalog-variants.test.cjs. Verificação do catálogo e treino livre em emulação móvel de 320, 390 e 430 px.
