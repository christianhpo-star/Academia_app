# Separação de configuração pessoal — contrato de plano local

Plano mestre #100. Incremento isolado sobre a base web consolidada f734fe8311595cf2c7e7901bd869907cef495cfd. O objetivo é separar a lógica reutilizável de opções de refeições dos dados de um plano particular. Não transportar um plano real para novos commits, CI, logs ou fixtures.

nutrition-presets.js preserva a API e comportamento do conjunto legado. A fábrica fromLocalPlan(json) constrói um conjunto independente, sem trocar o ativo, gravar armazenamento ou acionar rede. parseLocalPlan valida e projeta exclusivamente a estrutura schemaVersion 2 / meals que o editor usa: tipos de refeição, IDs únicos, opções, grupos, alternativas, quantidade conhecida ou null, unidade, notas, referência de receita e página opcional. Limites de tamanho, texto, cardinalidade e quantidade; erros genéricos sem ecoar conteúdo. Campos externos à projeção não entram no runtime. Valores desconhecidos não viram zero; catálogo ausente permanece composição desconhecida; dados do importado imutáveis.

Sete testes sintéticos exercitam independência, alternativas, quantidade ausente, proteção de composição desconhecida, validação e imutabilidade. A CI específica usa somente um conjunto sintético injetado antes de carregar o módulo, sem rodar a suíte web completa prematuramente. Essa prova não homologa a futura importação real, persistência ou UI.

## Gates que permanecem
- O arquivo original de configuração deve ser preservado integralmente fora do Git público. A projeção não é um backup completo da dieta (não inclui metadados, receitas auxiliares, água ou outras orientações). Não excluir o arquivo original.
- Antes de remover defaults personalizados: projetar exportação explícita do plano original e configuração junto ao backup, armazenar/validar configuração local no contrato existente, integrar UI de importação e escolha com confirmação, não trocar a ficha/metas já gravadas. Examinar também defaults e exemplos de peso/treino e metas em outros módulos.
- Revisar separadamente o papel dos valores profissionais e da preferência energética na criação de estados vazios. Nunca inserir pesos, metas ou registros inventados em contas reais. Preservar a chave de armazenamento, datas, fontes e históricos; ausência de configuração deve resultar em estado vazio claro, não sobrescrita.
- Trocar arquivos de exemplo e testes por fixtures realmente sintéticas; a base histórica já era pública. Novo commit não remove cópias antigas; mudança de visibilidade/despublicação/reescrita exige autorização específica. Não divulgar detalhes individuais no plano público.
- Após integrar armazenamento/UI e fixtures, sincronizar cache/asset versions e validar regressões completas uma vez. Testar backup antigo/novo, prévia, cancelamento, erro e instalação vazia. Inspeção no dispositivo antes de liberar.
- Nenhuma alteração na main, deploy, distribuição, conexão Firebase ou migração de dados nesta branch. Não considerar a separação concluída.
