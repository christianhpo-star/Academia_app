# FORJA · Proposta de musculação no primeiro acesso

27/12/2026 · Base 6c6f6a9 e Lotes 1–3 locais. Apenas consulta inicial, sem alteração de ficha, carga, metas ou histórico.

## Base e limites
Adultos com respostas atuais de triagem e disponibilidade confirmada. Base canônica em [evidence-register.json](evidence-register.json), incluindo currier-2026-acsm, currier-2023-prescription, kassiano-2022-variation e schumann-2022-concurrent. A [síntese ACSM de 2026](https://acsm.org/resistance-training-guidelines-update-2026/) contextualiza a individualização para adultos saudáveis. Os IDs específicos de cada objetivo vêm de consultive-planner.js. Essas fontes não validam o algoritmo, o escore de ordenação ou o tempo individual. Não há estimativa de perda de peso ou liberação médica.

## Decisões de produto
- Usar a consulta corrente de CP2A e a interseção de equipamentos do Lote 2. Excluir alternativas incompatíveis. Triagem incompleta, dor, menoridade, fadiga, esforço concomitante intenso, cardio como objetivo principal ou equipamento pendente permitem apenas organizar a semana. A confirmação de acesso expira ao sair.
- Preservar os padrões, limites de sessões, orçamento ilustrativo e alternativas de CP1. Exibir lacunas com os blocos parciais, sem repetir uma sessão inteira idêntica em uma proposta incompleta. Os padrões não garantem cobertura de cada músculo. Prioridades sem opção direta são sinalizadas. Não inventar movimentos auxiliares.
- Ordenar candidatos por prioridade anatômica direta, estrutura de equipamento para aprendizagem ou retorno, consistência de exercício para força e manutenção, variedade controlada de família para hipertrofia e recomposição e montagem mais simples para redução de gordura. Desempate por ID. Complexidade de montagem é heurística de interface, sem classificação clínica. Não há obrigação de variar um movimento útil.
- Escolher dias no calendário circular de sete dias favorecendo menos sobreposição com Muay Thai e menos dias consecutivos. Não atribuir horários às demais modalidades sem dias informados. A semana não representa uma prescrição de recuperação. Mostrar conflitos inevitáveis e dias livres.
- Sem escrita de proposta ou triagem. Editar respostas deve recalcular. Não aplicar ao plano ativo, não usar histórico ou saúde de outra conta. Próximas etapas devem revisar dose e adequação técnica e exigir confirmação explícita antes da cópia ou ativação.
- Validar em tests/training-proposal.test.cjs com catálogo real, combinações sintéticas, retorno, conflitos, ordem invertida, lacunas e exclusões. Conferir o fluxo no Edge com e sem triagem, ambos os temas e preservação do perfil anterior.

## Lote 5 · Edição consultiva · 27/12/2026

A confirmação da revisão habilita a consulta a consultive-prescription.js (CP3) somente após os filtros do Lote 4. Referências e limites por objetivo constam em DOSE_TABLE.evidenceRefIds e no registro canônico. A [ACSM](https://acsm.org/resistance-training-guidelines-update-2026/) contextualiza o treino de adultos saudáveis. Os números de RIR, tempo e descanso são heurísticas do FORJA, sem validação clínica individual.

A prévia parte do limite inferior de séries, superior de repetições, reserva e descanso das faixas existentes. Para isometrias usa segundos do catálogo e dispensa RIR. Para exercícios por lado, conta uma série lógica e estima o tempo dos dois lados. Orçamento ilustrativo CP1 de cinco minutos iniciais, dois por montagem e um minuto por série dinâmica por lado. Não indica tempo ativo medido. Somar os descansos entre séries. Alertar quando ultrapassar a disponibilidade. O mapa conta séries diretas por região principal sem somar auxiliares e sem classificar suficiência semanal. Uma série com mais de um motor principal pode aparecer em mais de uma região.
Trocas usam somente alternativas confirmadas do mesmo padrão e recalculam parâmetros. Sem progressão, carga sugerida ou escrita em histórico. Recalcular após alterações nas respostas de treino. Edições existem só enquanto a consulta estiver aberta.
