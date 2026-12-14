# U1B.2B — CP3 usa o leitor de histórico unilateral

14/12/2026. Base 8a1286118eaee3d2fbdedc805f783c6bb89196dd; EDU Dev Agent 69dc88f37f35a20b38a892d618ee086b8a5d94ea. Candidata isolada feat/forja-unilateral-contract. H1A permanece na branch própria 22c8725e. Nenhuma mudança de dados persistidos, fichas, metas, interface ou permissões.

## Contrato
CP3 delega sumarização a consultive-history.js, que usa training-sets e U1 reais. Preservado executedSets = séries legadas válidas + pares completos; parciais, slots lógicos, contagem por lado e entradas sem comparabilidade separados. Não inventar carga, dose muscular ou kcal a partir do tempo. DOSE_TABLE mantida.
Exigir contextConfirmed true e valores enumerados de contexto; futura UI deve obter confirmação real, não fabricar a flag. Progressão escalar exige contexto atual confirmado (progressionContext.confirmed, asOfDay, byExercise[id] com confirmed/unit/variant/execution bilateral), exercício ativo e unidade correspondente, prontidão, técnica, continuidade, tendência e atividade concorrente adequadas, duas observações comparáveis recentes e RIR explícito. Janela de 28 dias é heurística operacional conservadora, não regra fisiológica. Troca recente de variante, dados incompatíveis, lateralidade, dor, assistência, peso corporal e isometria não liberam incremento escalar. Nenhuma autoaplicação. Módulo sem dependências retorna history_adapter_pending; não volta ao leitor antigo.
CP4 ainda tem pressupostos fixos; adequação ao questionário e revisão de estados pendentes, ordem de scripts e cache são gates obrigatórios antes de ativar. Falta revisão de outros consumidores e migração/backup/recuperação v2; não tratar o módulo como integração funcional do app.

## Evidência
Node 22.16.0, sintaxe dos dois arquivos PASS; 14/14 testes PASS, zero skips (4 casos anteriores adaptados às novas confirmações e 10 novos). Dependências reais CP1, history, training-sets, unilateral-sets e unilateral-entry conferidas por hash. Teste local usa os oito IDs bibliográficos necessários conferidos no registro canônico, não o JSON completo; teste versionado lê o registro completo no checkout. Dados sintéticos. CP3 blob c392206a0add1aa8b440116fdb95f18e691a0f0f; testes ff2dd1ed28b73e30364cd20bcb4e5dd6a7115d2d. VM verifica ausência de dependências, não UI real. Sem CI integral ou aparelho.

## Próximo gate
U1B.2C: CP4 e confirmação verdadeira; scripts/cache, demais consumidores, dose/mapa/engine/flex/histórico/exportação/share, proteção de versão e backup. U1C lançamento mobile. H1B/C cobertura e painel semanal, N1 e S1 mantidos. Não repetir evidência do mesmo artefato por rotina. Sem merge, instalação, publicação ou acesso a dados reais.
