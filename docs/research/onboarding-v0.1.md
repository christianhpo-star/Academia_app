# FORJA — Questionário inicial adaptativo (pesquisa v0.1)

Estado: **proposta científica e de produto, não homologada para prescrição**. Continuação da [base de classificação por experiência](training-status-v0.1.md) e [issue #109](https://github.com/christianhpo-star/Academia_app/issues/109). O objetivo é evitar que o praticante tenha de decidir nível, divisão muscular ou dose antes de compreender suas necessidades.

## Proposta de percurso

Acesso voluntário em Treinos > Minhas fichas, reutilizando o planejador de objetivos e a rotina; no primeiro uso, oferecer o mesmo assistente. Não criar outro perfil, questionário recorrente obrigatório ou abas novas. A triagem inicial abaixo é original e não é o PAR-Q+; não é instrumento validado nem liberação médica.

### Q01 — O que você deseja alcançar?
- `goal`: Reduzir gordura · Ganhar músculos · Recomposição corporal · Aumentar força · Saúde e disposição · Ainda não sei
**Reaproveitamento:** Objetivo existente em Ajustes/planejador, confirmar apenas mudança. **Condição:** Objetivo secundário opcional; após escolha, propor meta de processo e indicadores, confirmar antes de aplicar. Peso/prazo apenas se usuário solicitar e dados apropriados; não exigir.
**Decisões:** goal_action, metrics, objective_priority. Fontes: QF03, QF04, QF05, RT01.

### Q02 — Qual sua experiência com musculação?
- `experience`: Nunca treinei ou estou começando · Treino há alguns meses · Treino há anos · Não sei avaliar
- `continuity`: Treino regularmente · Estou voltando após uma pausa · Não sei informar
- `technique`: Ainda estou aprendendo · Consigo executar os exercícios que conheço · Não sei avaliar
**Reaproveitamento:** Sessões concluídas, cargas/repetições e RIR quando registrados; início da prática e técnica não são inferidos apenas de registros locais. **Condição:** Retorno é eixo separado da experiência; perguntar continuidade e técnica apenas quando não verificadas; se começando, sugerir aprendizagem, sem teste máximo. Preferir domínio por movimento e históricos recentes; não inferir experiência completa de histórico parcial.
**Decisões:** level, return_mode, exercise_complexity. Fontes: RT03, RT04, RT08, RT09, RT13.

### Q03 — Quanto tempo você tem para treinar?
- `days`: 0 · 1 · 2 · 3 · 4 · 5 · 6 · 7 · Não sei
- `minutes`: 20 · 30 · 45 · 60 · 75 · Não sei
**Reaproveitamento:** Rotina configurada como sugestão editável; frequência observada não equivale à disponibilidade futura. **Condição:** Perguntar dias específicos só quando necessário para combinar agenda; zero dias ou desconhecido pede ajuste, não gera ficha. Um dia não implica fracasso. Faixas de tempo são UX; utilizar valor real confirmado.
**Decisões:** suggested_days, structure_options, session_budget. Fontes: QF02, RT01, RT07.

### Q04 — Onde você vai treinar?
- `location`: Academia · Casa com equipamentos · Casa sem equipamentos · Alterno locais · Não sei ainda
**Reaproveitamento:** Equipamentos conhecidos da ficha/catálogo podem ser sugeridos, sem confundir histórico com acesso atual. **Condição:** Quando em casa com equipamentos ou alternando, confirmar inventário por local/dia (pesos, elásticos, banco, barra, máquinas); normalizar equipment em gym, home_none, home_known, home_unknown, mixed_known, mixed_unknown, unknown. Não presumir que academia tenha todos os aparelhos.
**Decisões:** equipment_filter, exercise_alternatives, context_pending. Fontes: QF02, RT01, RT08.

### Q05 — Você pratica outras atividades físicas?
- `activities`: Muay Thai ou outra luta · Corrida · Ciclismo · Esportes · Outras · Nenhuma · Não sei informar
**Reaproveitamento:** Agenda Muay/cardio e sessões existentes, confirmar rotina atual; ausência de registros não equivale a nenhuma atividade. **Condição:** Tipo, dias e intensidade autodeclarada apenas quando ausentes. Normalizar concurrent como none (sem atividade concorrente intensa relatada), hard (intensa), unknown. O protótipo SQL agrupa baixa/moderada em none; no produto real distinguir modalidades e cargas. Revisar agenda e recuperação, não converter cardio/lutas em séries.
**Decisões:** concurrent_action, recovery_review. Fontes: schumann-2022-concurrent, RT01.

### Q06 — Tem alguma preferência de treino?
- `preferences`: Priorizar determinados músculos · Prefiro máquinas · Prefiro pesos livres · Evitar algum exercício · Deixar o FORJA sugerir
**Reaproveitamento:** Preferências e ficha atual, somente como sugestão. **Condição:** Prioridades e exercícios a evitar são opcionais e editáveis; desconforto/dor redireciona à triagem Q07; preferências não superam segurança/equipamento e não prometem perda de gordura localizada.
**Decisões:** exercise_selection, adherence. Fontes: QF03, QF02, RT01, RT08.

### Q07 — Há alguma condição que precisamos considerar para sua segurança?
- `adult`: Tenho 18 anos ou mais · Tenho menos de 18 anos · Prefiro não informar
- `safety`: Nenhuma conhecida · Dor ou limitação de movimento · Condição ou restrição profissional que pode afetar exercício · Sintomas preocupantes atuais ou durante esforço · Não sei ou prefiro não informar
**Reaproveitamento:** Faixa adulta confirmada em perfil quando disponível; confirmar segurança atual. Não inferir saúde por bioimpedância, medicações, histórico incompleto ou relógio. **Condição:** Na interface, permitir múltiplas condições sem exigir diagnóstico; normalizar por prioridade urgent_symptoms > medical_review > movement_pain > unknown > none_reported; 'nenhuma' é exclusiva. Sintomas agudos como dor no peito, falta de ar intensa inesperada ou desmaio requerem interromper e buscar atendimento urgente (SAMU 192 no Brasil se emergência atual); outras condições exigem revisão apropriada antes de recomendação automática. Perguntar somente o necessário e permitir pular com estado pendente. Não copiar PAR-Q+ nem alegar equivalência; ausência de relatos não é liberação. Segurança reavaliada quando contexto muda.
**Decisões:** urgent_stop, adult_scope_pending, professional_review, movement_review, safety_pending. Fontes: QF01, RT01.


Sete blocos, não sete telas obrigatórias. Q06 é opcional; dados já conhecidos são pré-preenchidos com origem e revisão. Sem resposta essencial, manter pendente. Antes de gerar qualquer esboço, verificar idade de escopo e segurança; se sintomas urgentes atuais, interromper e recomendar assistência apropriada, sem atrasar por falta de outros campos. A regra conservadora de bloqueio de rascunho automático para condição/restrição, dor ou incerteza não é o algoritmo médico ACSM nem diagnóstico. Não exigir divulgação de detalhes clínicos. Respostas reais permanecem no contexto privado/local do produto; nenhum envio ao BigQuery de pesquisa, GitHub público ou IA externa por padrão.

## Objetivos e indicadores

- **fat_loss:** Treino resistido e preservação de capacidade/tecido magro, integrado à nutrição conforme contexto. Indicadores: sessões concluídas; desempenho em movimentos estáveis; tendência de cintura/peso, se desejada. Sem meta calórica ou de peso automática; peso isolado não mede gordura.
- **hypertrophy:** Volume tolerado e progressão de carga/repetições. Indicadores: séries de trabalho por grupo; evolução de carga/repetições; medidas opcionais. Volume não garante ganho individual; não confundir bioimpedância com medida direta de hipertrofia.
- **recomp:** Estímulo resistido, recuperação e avaliação de tendências de gordura/massa magra. Indicadores: desempenho; cintura, se desejada; tendências de composição, com incerteza. Não prometer ganho e perda simultâneos; mudanças lentas e erro de medição.
- **strength:** Técnica consistente e progressão nos movimentos prioritários. Indicadores: carga e repetições comparáveis; RIR quando conhecido; estimativa de força somente em movimentos apropriados. Sem teste máximo obrigatório, sem comparar cargas de máquinas distintas.
- **health:** Regularidade, capacidade funcional e preferência. Indicadores: sessões realizadas/planejadas; continuidade; conforto e disposição autorrelatados. Não diagnosticar saúde nem prometer prevenção individual.
- **undecided:** Explorar uma meta de processo escolhida em conjunto. Indicadores: meta semanal factível; sessões realizadas. Não selecionar emagrecimento ou impor meta corporal.

Metas de processo devem ser confirmadas pelo usuário, sem promessa de prazo. Ficha sugerida tem exercícios compatíveis, quantidade de sessões viável e possibilidade de ajuste; não substituir ficha atual automaticamente. Um praticante experiente com dois dias pode receber opção full body. Um iniciante com um dia pode receber proposta mínima e evoluir quando houver tempo. Retorno após pausa pode exigir readaptação sem apagar experiência. Equipamento e tempo são restrições, não classificadores. A duração de sessão e escolha de exercícios precisam ser calculadas/testadas com o catálogo antes de qualquer prescrição automatizada.

## Fontes complementares verificadas no resumo

- **QF01 — Riebe et al. (2015).** [Updating ACSM's Recommendations for Exercise Preparticipation Health Screening](https://pubmed.ncbi.nlm.nih.gov/26473759/). DOI: `10.1249/MSS.0000000000000664`. Mesa-redonda científica ACSM sobre triagem pré-participação. A triagem considera atividade habitual, sinais/sintomas ou doença cardiovascular, metabólica ou renal conhecida, e intensidade desejada. Limite: Não valida este formulário nem sua capacidade de predizer eventos; não exige encaminhamento universal de toda pessoa com fator de risco. O MVP é conservador e não oferece liberação médica.
- **QF02 — Iversen et al. (2021).** [No Time to Lift? Designing Time-Efficient Training Programs for Strength and Hypertrophy: A Narrative Review](https://pubmed.ncbi.nlm.nih.gov/34125411/). DOI: `10.1007/s40279-021-01490-1`. Revisão de literatura sobre eficiência temporal do treino resistido. A disponibilidade de tempo, volume, movimentos multiarticulares e equipamento/preferências ajudam a orientar a montagem de uma ficha viável. Limite: Não valida limites de minutos nem contagem automática de exercícios; técnicas avançadas de economia temporal não são padrão para iniciantes.
- **QF03 — Teixeira et al. (2012).** [Exercise, physical activity, and self-determination theory: a systematic review](https://pubmed.ncbi.nlm.nih.gov/22726453/). DOI: `10.1186/1479-5868-9-78`. 66 estudos empíricos, incluindo estudos observacionais e experimentais. Formas mais autônomas de motivação e percepção de competência foram associadas à participação e adesão. Limite: Maioria de estudos descritivos; não demonstra efeito de uma interface específica ou de sete blocos.
- **QF04 — Garstang et al. (2024).** [What Effect Do Goal Setting Interventions Have on Physical Activity and Psychological Outcomes in Insufficiently Active Adults? A Systematic Review and Meta-Analysis](https://pubmed.ncbi.nlm.nih.gov/38560998/). DOI: `10.1123/jpah.2023-0340`. 13 estudos, 1208 adultos insuficientemente ativos, intervenções 3–24 semanas. Metas específicas associadas a maior atividade física (g=1,11; IC95% 0,74–1,47) e efeito menor em desfechos psicológicos (g=0,25; IC95% 0,10–0,40). Limite: Não prova que metas de peso/prazo impostas melhoram resultados; população insuficientemente ativa, não atletas.
- **QF05 — Binmahfoz et al. (2025).** [Effect of resistance exercise on body composition, muscle strength and cardiometabolic health during dietary weight loss in people living with overweight or obesity: a systematic review and meta-analysis](https://pubmed.ncbi.nlm.nih.gov/40909191/). DOI: `10.1136/bmjsem-2024-002363`. 25 ensaios randomizados em adultos de 18–65 anos com IMC ≥25 kg/m²; dieta mais treino resistido versus dieta isolada.. Sem efeito claro adicional no peso total (diferença média −0,32 kg, p=0,35); atenuação de perda de massa livre de gordura (SMD 0,40; certeza moderada) e aumento da perda de gordura (SMD −0,36; certeza alta). Limite: Massa livre de gordura não é exclusivamente músculo; sem extrapolação automática a adultos magros, nem déficit ou dose ideal por nível. GRADE conforme autores.

Reutilizar referências da pesquisa anterior e `schumann-2022-concurrent` do registro canônico. Cinco novas candidatas não coincidem por DOI/PMID com os 21 registros canônicos nem os 17 registros da frente anterior; não significa inéditas na pesquisa paralela. O Consensus voltou a retornar bloqueio de cota; consulta de fontes originais via web. O catálogo científico da frente paralela ainda não foi localizado em arquivo versionado; não afirmar integração integral. Referências da outra frente deverão ser reconciliadas por DOI/PMID, com afirmações, populações e limites preservados.

## Teste computacional reproduzível

- [Consulta SQL executada](onboarding-v0.1-bigquery.sql), recuperada da configuração do job original, sem identificadores internos.
- [Contrato candidato, referências e resultados completos](onboarding-v0.1.json).
- 20 cenários dirigidos, 20/20 PASS.
- Grade cartesiana: 699840 combinações de valores sintéticos enumerados; 0 violações dos invariantes testados.
- 0 bytes processados e 0 faturados pelo job (consulta SELECT-only, sem tabelas reais).
- Casos dirigidos: início em casa, experiente com 2 dias, retorno, objetivo indefinido, dor/restrição/urgência, idade desconhecida/menor, tempo/equipamento ausente, um dia, atividade concorrente intensa/desconhecida, histórico ausente, técnica em aprendizagem, zero dias.
- Não confundir contagem de combinações com participantes ou validação clínica. Os rótulos e cortes 2/3 dias são heurísticas candidatas; os testes verificam coerência do modelo SQL, não geração real de fichas, esforço, adesão ou desfechos de saúde. Flags de não aplicação são constantes do modelo. O protótipo não cobre todas as respostas múltiplas, enums inválidos ou tempo por exercício.

## Critérios para a próxima etapa

1. Cruzar as duas frentes bibliográficas por DOI/PMID, avaliar qualidade e revisar afirmações de acordo com SCIENCE_POLICY.
2. Normalizar campos e tratar respostas contraditórias/ausentes (especialmente triagem), permitir correção e não reclassificar por histórico incompleto.
3. Revisar a experiência com UX/SIMPLIFICAÇÃO, arquitetura e mobile quando houver implementação visual; validar fluxo de novo usuário e usuário com histórico, contagem real de perguntas/cliques e legibilidade.
4. Integrar uma proposta editável aos módulos existentes (goal-planner.js, engine.js, catálogo e atividade), sem duplicar estado; preservar identidade dos exercícios, dados locais e ficha atual. Nenhuma alteração de runtime sem aprovação da regra.
5. Validar orçamento por sessão, equipamentos disponíveis, restrições, métricas de objetivos, regressões e histórico; revisão profissional da triagem e do conteúdo antes de recomendar treinos automaticamente.
6. Após revisão científica, integrar entradas ao registro canônico e regenerar snapshot pelo script existente. Não editar `evidence-library.js` independentemente.

## Registro

Contexto: base do produto b3a861d, branch de pesquisa 6334ae8dadea8298efe15414d385f851a0e91946; Central EDU Dev Agent 69dc88f. Consulta a AGENTS, SCIENCE_POLICY, AI_WORKFLOW e módulos pertinentes. Alterações somente documentos de pesquisa (JSON/MD/SQL), nenhuma mudança de interface, ficha, fonte canônica, CI, banco persistente, main, APK ou publicação. Sem PR nesta etapa: evita CI integral prematura enquanto a pesquisa está em reconciliação.
