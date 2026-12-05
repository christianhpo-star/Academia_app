# FORJA UI System v88 — primeira etapa

Base: main `be2800d2fade219b1bce2ec4a1cc719ac5a56ca3` (v87). Escopo aprovado em 05/12/2026: iniciar a estabilização e a padronização visual propostas na auditoria. Sem autorização de merge ou publicação nesta etapa.

## Decisões
- Preservar marca FORJA, tema escuro, verde de ação, estados de erro e avisos existentes.
- Reunir tokens de espaçamento, raios, tipografia de registro, tamanho de toque e foco no bloco FORJA UI System em styles.css; aplicá-los incrementalmente a controles existentes, ficha, diário e evolução.
- Não trocar a stack, importar uma biblioteca experimental, adicionar dependências, ocultar validações ou alterar os modelos de treino/nutrição, rascunhos, chaves ou contratos de dados.
- Manter as regras específicas de telas estreitas e a distinção entre carga, repetições, tempo e RIR.
- Atualizar versão dos recursos e cache juntos; os dados do localStorage não fazem parte do cache.
- Contrapelo UI v0.13.0 e catálogo visual v0.5.0 consultados na auditoria, revisão `665efc9fb515cf5b96b253c5638403ef639e6612`. Referência metodológica somente; sem adoção de marca/ativos e sem importação de componentes.

## Estabilidade
O PR da v87 foi aprovado no run 47566264658 e integrado; a validação específica do commit de main deve ser conferida em 47566834517. Os PRs #75 (edição de histórico) e #67 (History API) estão em conflito; não mesclar seus snapshots antigos. Reaplicar as mudanças necessárias em uma revisão atualizada, mantendo a correção de carga zero.

## Critérios de aceitação
- Reutilização dos tokens nos controles, cartões e formulários, foco visível e numeração tabular nos campos de treino.
- Verificar 320, 360, 390, 412 e 768 px; sem overflow horizontal, campos utilizáveis e estado preservado ao redimensionar.
- Verificar registro focado e abertura do editor alimentar; executar toda a suíte existente, inclusive carga zero e cache offline, mais smoke_ui_system.py.
- Conferir as capturas sintéticas navigation-ui-system-* do teste novo. CI é evidência automatizada, não homologação visual nem teste físico Android.
- Não publicar nem mesclar antes da revisão dos resultados e autorização pertinente.

## Próximas entregas
Revisão visual de v88; v89 refina o fluxo de séries e Muay Thai; v90 central do dia/diário; v91 análise visual. A navegação Android e edição de histórico devem ser conciliadas com main, separadamente, sem regressão de dados.
