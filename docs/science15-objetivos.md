# FORJA - Science15 | Evidências por objetivo

## Escopo e método
Solicitação do responsável em 13/12/2026: ampliar a base científica com Consensus e BigQuery, priorizando emagrecimento, recomposição corporal e ganho muscular, antes da etapa nativa. Base web T1 `ec8d139efa3263e25e3bec53f6ba0eb68da8afbf` (CI 49191458394 PASS); candidata Android C5+T1 `d0e566933fe477e18f18b9e511740b923d757db0` permanece intacta. Método Contrapelo `69dc88f37f35a20b38a892d618ee086b8a5d94ea`. Respeitar SCIENCE_POLICY.md, AGENTS.md e AI_WORKFLOW.md.

- Consensus: uma busca de síntese aplicada, concluída, com 19 itens bibliográficos individualizados no retorno; o texto narrativo menciona 20, portanto a contagem adotada é a dos registros efetivamente recuperados. [Relatório no Consensus](https://consensus.app/search/produza-uma-sintese-cientifica-aplicada-a-ampliaca/mD1KN6oHQJevXfR7eozvRg/). Documento integral preservado em página privada, sem copiar artigos para o repositório.
- Sete publicações complementares verificadas por fontes bibliográficas e resumos (PubMed/editor). Triagem dirigida e não revisão sistemática exaustiva; não realizar nova meta-análise somando populações sobrepostas. Não confundir metadados verificados e resumos com leitura integral ou avaliação GRADE independente.
- BigQuery: SELECT com dados bibliográficos públicos em arrays inline, após dry-run de 0 bytes. Consulta concluída, `totalBytesProcessed=0` e `totalBytesBilled=0`, sem tabelas persistentes, novo projeto, dados pessoais ou integração de nuvem no app. Não havia dataset FORJA identificado. O SQL foi usado para agrupar por tema, normalizar DOI e verificar coincidência com DOIs disponíveis na fonte canônica. Referências anteriores sem DOI foram conferidas por título/PMID na seleção. BigQuery não valida qualidade científica.

## Resultado da triagem
| Tema | DOIs distintos | Já no registro por DOI |
|---|---:|---:|
| Adesão | 1 | 0 |
| Métodos avançados | 1 | 0 |
| Aeróbico | 1 | 0 |
| Condicionamento | 1 | 0 |
| Esforço/RIR | 2 | 0 |
| Déficit energético | 1 | 0 |
| Excedente energético | 1 | 0 |
| Perda de gordura | 4 | 0 |
| Frequência | 1 | 0 |
| População específica | 1 | 0 |
| Prescrição de treino | 2 | 0 |
| Recomposição | 3 | 0 |
| Descanso | 1 | 0 |
| Divisão | 2 | 0 |
| Volume | 4 | 1 |
| Total | 26 | 1 |

Dos 26 DOIs, 19 vieram do Consensus e sete da complementação; 13 publicações foram indexadas com ano 2024 ou posterior na consulta. O ACSM 2026 já consta como `currier-2026-acsm` e foi reutilizado, não duplicado. Foram admitidas 12 novas fontes com metadados, resumos em português, população/método, limites, escopo e data; total geral passa de 21 para 33. Os 13 candidatos restantes não são rejeitados em caráter definitivo.

### Admissão inicial
| Fonte | Papel |
|---|---|
| López 2022 ([DOI](https://doi.org/10.1111/obr.13428)) | Musculação, perda de gordura e preservação de massa magra. |
| Wewege 2022 ([DOI](https://doi.org/10.1007/s40279-021-01562-2)) | Musculação e adiposidade em adultos saudáveis. Online em 2021. |
| Currier 2023 ([DOI](https://doi.org/10.1136/bjsports-2023-106807)) | Carga, séries e frequência; flexibilidade de prescrição. |
| Refalo 2024 ([DOI](https://doi.org/10.1080/02640414.2024.2321021)) | Proximidade da falha em praticantes treinados. |
| Naddafha 2026 ([DOI](https://doi.org/10.1080/15502783.2026.2743880)) | Revisão narrativa de recomposição; publicada online em 10/11/2026. |
| Robinson 2024 ([DOI](https://doi.org/10.1007/s40279-024-02069-2)) | Meta-regressão exploratória de RIR. |
| Singer 2024 ([DOI](https://doi.org/10.3389/fspor.2024.1429789)) | Descanso entre séries. |
| Ramos-Campo 2024 ([DOI](https://doi.org/10.1519/JSC.0000000000004774)) | Divisão versus full body; volume equiparado. |
| Murphy e Koehler 2022 ([DOI](https://doi.org/10.1111/sms.14075)) | Déficit energético e adaptação de massa magra. |
| Jayedi 2024 ([DOI](https://doi.org/10.1001/jamanetworkopen.2024.52185)) | Dose de aeróbico e adiposidade, sem previsão individual. |
| Helms 2023 ([DOI](https://doi.org/10.1186/s40798-023-00651-y)) | Excedente, ganho de peso e dobras cutâneas; evidência limitada. |
| Longland 2016 ([DOI](https://doi.org/10.3945/ajcn.115.119339)) | Ensaio controlado de proteína e treino em déficit; não replicar protocolo extremo. |

### Fila de leitura complementar
| DOI | Motivo de manter em revisão |
|---|---|
| 10.1080/02640414.2016.1210197 | Relação volume/hipertrofia; reconciliar com revisões recentes, evitar dupla contagem. |
| 10.3389/fspor.2022.949021 | Overview; sobreposição com fontes já admitidas. |
| 10.2478/hukin-2022-0017 | Volume em população específica; não impor faixa universal. |
| 10.1080/02640414.2018.1555906 | Frequência, integrar com dose e divisão. |
| 10.3390/jfmk11010080 | Métodos avançados; etapa posterior, verificar comparadores. |
| 10.3389/fendo.2025.1725500 | Coorte com autosseleção; não inferir causalidade. |
| 10.12775/jehs.2025.79.59391 | Revisão complementar; conferir método e sobreposição. |
| 10.3390/biology10050377 | Circuitos resistidos; não converter em regra de descanso curto. |
| 10.1002/ejsc.12104 | Ensaio pequeno de perda de gordura; não universalizar full body. |
| 10.3390/sports10010007 | HIFT, protocolo específico; separar de musculação tradicional. |
| 10.1519/jsc.0000000000005216 | Adesão ao app; pertinente à UX, não dose fisiológica. |
| 10.1007/s40279-024-02123-z | Adultos idosos; não extrapolar para jovens recreativos. |
| 10.1016/j.jshs.2023.06.005 | Overview; reconciliar sobreposição com ACSM. |

## Conhecimento estruturado, sem nova prescrição
A fonte única continua `docs/evidence-register.json`. A nova propriedade `goalEvidence` (FORJA_GOAL_EVIDENCE_V1) associa os três objetivos a prioridades, fontes, indicadores, sugestões candidatas e limites; cinco eixos transversais mapeiam consumidores potenciais reais. `status=reference-only` e `activation=review-required`: a presença no registro não ativa nenhuma regra. O snapshot `evidence-library.js` é regenerado pelo script existente, preservando o acesso offline e a consulta opcional em Ajustes. Nenhuma nova tela ou texto de literatura no fluxo cotidiano de treino. Não foi adicionado acesso ao BigQuery em runtime ou envio de saúde para IA.

## Próximos lotes (não implementados)
1. S15.2: matriz de rastreabilidade dos limiares atuais em engine/dose/training-balance/goal-planner/nutrition-goals/catalog-recommendations. Comparar regra atual, fonte e extrapolação; não trocar a ficha, carga, volume ou metas por padrão. Auditar distinção volume executado/planejado, direta/auxiliar, RIR e repetições reais; não impor 10 séries semanais a todos por leitura do ACSM.
2. S15.3: rotinas adaptativas em modo consultivo. Disponibilidade semanal, distribuição full body/dividida, treino concorrente, pausas, preferências e recuperação. Evidência direta de Muay Thai, ordem/espaçamento, sono, intervalado vs. contínuo e confiabilidade de bioimpedância de relógios exige aprofundamento. Não classificar luta como séries de hipertrofia, não inferir músculo por carga/peso, não usar biotipos.
3. S15.4: avaliação longitudinal de qualidade dos dados (sintéticos primeiro): mesmas unidades/origens, cobertura, janelas de observação, adesão e sinais de risco. Sugestões explicáveis de manter/rever/reduzir/progredir, com dados insuficientes e bloqueios explícitos. Limiares são hipóteses de produto, não prescrição validada. Alterar motores apenas após validação específica. Preservar metas manuais, cautelas, rascunhos, privacidade e confirmação.

## Evidência de implementação S15.1
Fonte canônica original reconstruída a partir do snapshot local e conferida com blob Git `338d8a2c784c971734a0cd2e376dd1bbbb57cd86`. Gerador original conferido (`099cf2ea19e49c932c71b9c7eee2c8de35f5a7e1`) e executado por Node. Preservados todas as 21 entradas anteriores, inventário, famílias, heurísticas e datas de revisão originais. Teste novo verifica referências, deduplicação, vínculos aos módulos e estado não prescritivo. 8/8 testes focais de evidence-library PASS; sintaxe dos JS afetados PASS. Cache sincronizado em cinco arquivos com 20261213-science15. CI integral exigida pelo diff de dados/JS, ainda não homologada. Candidata Android anterior permanece intacta; reconciliar inventário apenas depois de CI PASS. Sem merge, publicação, assinatura, instalação ou migração.
