# Forja • Execução e conferência de treino

Branch de trabalho `forja/execucao-conferencia`, criada a partir de `10539c7`. Para revisar, compare a branch com a base e leia o [mapa de exercícios](mapa-unilateral.md). A lista de 52 IDs habilitados está em training-sets.js. Desses, 36 exigem confirmação de compatibilidade ao alternar para unilateral.

## Onde continuar

- Em app.js, modeSwitch e mixedSeries controlam a execução por série. openWorkoutReview abre o painel final. finishWorkout persiste a sessão. styles.css contém os estilos e o suporte a movimento reduzido.
- Séries bilaterais mantêm o formato anterior. As novas séries unilaterais usam execution igual a unilateral e objetos left e right. Drops são filhos da série em drops. Uma dupla completa conta uma vez. O editor anterior com sideSeries permanece separado.
- engine.js filtra o histórico por modalidade e lado. training-sets.js valida séries e reduções de carga. unilateral-storage.js também trata o salvamento transacional.
- A observação individual fica em entry.note e a geral em session.notes. A avaliação do joelho continua por exercício. O esforço final opcional usa finalEffort no rascunho e energy na sessão salva.
- flex.js também corrige a busca pelo ID exato do exercício.

## Verificação

Execute `node --test tests/*.test.cjs` na raiz. Foram aprovados 941 testes, incluindo tests/execution-modes.test.cjs. Houve testes locais de navegador com dados sintéticos em 320, 390 e 430 px. Os roteiros de navegador usados nessa verificação foram avulsos.

Antes da integração, revisar os testes Python que ainda procuram controles antigos de dor e esforço ou salvamento direto. Revalidar o fluxo completo em Android físico, incluindo teclado, Voltar, restauração do rascunho e backup. Não houve homologação física nem geração de APK nesta etapa.
