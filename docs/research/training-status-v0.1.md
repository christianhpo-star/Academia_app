# FORJA — Classificação e prescrição por experiência (repertório candidato v0.1)

**Pesquisa:** 13/12/2026. **Estado:** PRELIMINAR / NÃO HOMOLOGADO. **Base:** `b3a861df9f6be2a3ec5181eb0f77233f89d85b6c`.

Esta frente complementa os levantamentos de hipertrofia, emagrecimento, força, recuperação e composição corporal. O arquivo [training-status-v0.1.json](training-status-v0.1.json) é um pacote de pesquisa, não uma nova fonte canônica de produção nem um classificador validado. Reúne 17 publicações, 10 regras candidatas, faixas ilustrativas e 12 cenários sintéticos. A consulta ao Consensus foi bloqueada por cota e não retornou resultados; o BigQuery foi utilizado somente para consultas sintéticas. A busca prévia foi bibliográfica direcionada (não revisão sistemática); metadados e extração precisam de revisão antes de promover fontes.

## Deduplicação e vínculo

A fonte canônica existente continua [../evidence-register.json](../evidence-register.json); conforme [../SCIENCE_POLICY.md](../SCIENCE_POLICY.md), seu snapshot `evidence-library.js` é gerado, não editado de forma independente. A base contém 21 registros. Comparação dos identificadores DOI/PMID encontrou RT01 = `currier-2026-acsm` e RT06 = `pelland-2026-dose`; 15 fontes são candidatas adicionais nessa base, não necessariamente inéditas nas frentes paralelas. Cruzar DOI normalizado, depois PMID; manter IDs canônicos e anexar novas afirmações somente após conferir a fonte. Não sobrescrever revisão anterior nem atualizar datas de artigos que não foram revistos.

## Referências e dados levantados

- **RT01 — Currier et al. (ACSM) (2026)**. [Resistance Training Prescription for Muscle Function, Hypertrophy, and Physical Performance in Healthy Adults: An Overview of Reviews](https://pubmed.ncbi.nlm.nih.gov/41843416/). DOI: `10.1249/MSS.0000000000003897`. 137 revisões; mais de 30 mil adultos saudáveis; intervenções de 6 a 52 semanas. **Achado preliminar:** Treino progressivo pelo menos duas vezes por semana envolvendo grandes grupos musculares; força favorecida por cargas ≥80% de 1RM; hipertrofia favorecida por volume semanal mais alto (≥10 séries). **Limite:** Atualiza ACSM 2009; busca até outubro de 2024; não valida classes individuais nem volume obrigatório. Vínculo canônico: `currier-2026-acsm`.
- **RT02 — American College of Sports Medicine (2009)**. [Progression models in resistance training for healthy adults](https://pubmed.ncbi.nlm.nih.gov/19204579/). DOI: `10.1249/MSS.0b013e3181915670`. Adultos saudáveis. **Achado preliminar:** Critérios históricos de experiência e frequências de 2–3, 3–4 e 4–5 dias para diferentes níveis; progressão de carga de 2–10% quando excede a meta de repetições. **Limite:** Substituída pela diretriz ACSM 2026; não tratar frequências nem cortes temporais como requisitos.
- **RT03 — Santos Junior et al. (2021)**. [Classification and Determination Model of Resistance Training Status](https://doi.org/10.1519/SSC.0000000000000627). DOI: `10.1519/SSC.0000000000000627`. Praticantes de treinamento resistido; modelo conceitual. **Achado preliminar:** Propõe cinco dimensões: continuidade, destreinamento, experiência prévia, técnica e força; quatro categorias. **Limite:** Validação prospectiva universal não confirmada; texto integral original não verificado nesta rodada.
- **RT04 — Buckner et al. (2017)**. [What does individual strength say about resistance training status?](https://pubmed.ncbi.nlm.nih.gov/28066901/). DOI: `10.1002/mus.25461`. Discussão conceitual. **Achado preliminar:** Força isolada não diferencia de forma confiável treinados de destreinados; considerar tempo e especificidade. **Limite:** Não é estudo de validação de classificador.
- **RT05 — Currier et al. (2023)**. [Resistance training prescription for muscle strength and hypertrophy in healthy adults](https://pubmed.ncbi.nlm.nih.gov/37414459/). DOI: `10.1136/bjsports-2023-106807`. 178 estudos de força (5097 participantes); 119 de hipertrofia (3364). **Achado preliminar:** Todas as prescrições examinadas superaram controle sem treino; cargas altas favorecem força; múltiplas séries nas prescrições melhor ranqueadas para hipertrofia. **Limite:** Rankings não estabelecem ficha ótima por classe.
- **RT06 — Pelland et al. (2026)**. [The Resistance Training Dose Response: Meta-Regressions Exploring the Effects of Weekly Volume and Frequency on Muscle Hypertrophy and Strength Gains](https://pubmed.ncbi.nlm.nih.gov/41343037/). DOI: `10.1007/s40279-025-02344-w`. 67 estudos; 2058 participantes; 79,1% homens. **Achado preliminar:** Volume associado a ganhos com retornos decrescentes; contagem fracionária (séries indiretas = 0,5) teve maior suporte relativo; frequência com efeito mais identificável para força. **Limite:** Fração 0,5 não é equivalência fisiológica universal; associações agregadas; publicada online em 2025. Vínculo canônico: `pelland-2026-dose`.
- **RT07 — Ramos-Campo et al. (2024)**. [Efficacy of Split Versus Full-Body Resistance Training on Strength and Muscle Growth](https://pubmed.ncbi.nlm.nih.gov/38595233/). DOI: `10.1519/JSC.0000000000004774`. 14 estudos; 392 adultos. **Achado preliminar:** Sem diferença significativa detectada em força e hipertrofia com volume equalizado. **Limite:** Não prova equivalência universal; amostras e protocolos específicos.
- **RT08 — Kompf, Rhodes e Lee (2025)**. [Selecting Resistance Training Exercises for Novices: A Delphi Study with Expert Consensus](https://pubmed.ncbi.nlm.nih.gov/40041305/). DOI: `10.1177/15598276221115662`. 17 especialistas; 77 exercícios inicialmente avaliados. **Achado preliminar:** 41 exercícios considerados adequados para iniciantes; 32 para iniciantes acima de 60 anos. **Limite:** Consenso de especialistas, não ensaio de efetividade; online em 2022, fascículo de 2025.
- **RT09 — Halperin et al. (2022)**. [Accuracy in Predicting Repetitions to Task Failure in Resistance Exercise](https://pubmed.ncbi.nlm.nih.gov/34542869/). DOI: `10.1007/s40279-021-01559-x`. 12 estudos; 414 participantes na meta-análise. **Achado preliminar:** Subestimação média de 0,95 repetição (IC95% 0,17–1,73); experiência não demonstrou moderação clara. **Limite:** Heterogeneidade elevada; RIR não deve classificar experiência sozinho.
- **RT10 — Robinson et al. (2024)**. [Exploring the Dose-Response Relationship Between Estimated Resistance Training Proximity to Failure, Strength Gain, and Muscle Hypertrophy](https://pubmed.ncbi.nlm.nih.gov/38970765/). DOI: `10.1007/s40279-024-02069-2`. Intervenções de treinamento resistido. **Achado preliminar:** Maior proximidade estimada da falha associada a maior hipertrofia; efeito pouco claro sobre força. **Limite:** RIR estimado pelos protocolos; ponto ótimo exato desconhecido.
- **RT11 — Moesgaard et al. (2022)**. [Effects of Periodization on Strength and Muscle Hypertrophy in Volume-Equated Resistance Training Programs](https://pubmed.ncbi.nlm.nih.gov/35044672/). DOI: `10.1007/s40279-021-01636-1`. 35 estudos. **Achado preliminar:** Periodização favoreceu 1RM (ES 0,31; IC95% 0,04–0,57); hipertrofia sem diferença clara; ondulação vs linear mostrou sinal de benefício em treinados para força. **Limite:** Subgrupo treinado com IC limítrofe; não tornar periodização obrigatória.
- **RT12 — Plotkin et al. (2022)**. [Progressive overload without progressing load? The effects of load or repetition progression on muscular adaptations](https://pubmed.ncbi.nlm.nih.gov/36199287/). DOI: `10.7717/peerj.14142`. 43 participantes com ≥1 ano de treino de membros inferiores; 8 semanas. **Achado preliminar:** Progressão por repetições ou carga produziu adaptações, sem diferenças importantes na maioria dos desfechos. **Limite:** Intervenção curta, membros inferiores; não testa regra específica do FORJA.
- **RT13 — Halonen et al. (2024)**. [Does Taking a Break Matter—Adaptations in Muscle Strength and Size Between Continuous and Periodic Resistance Training](https://pubmed.ncbi.nlm.nih.gov/39364857/). DOI: `10.1111/sms.14739`. 55 adultos inicialmente destreinados randomizados; 42 concluíram. **Achado preliminar:** Após 10 semanas de pausa, recuperação rápida no retreinamento e adaptações finais semelhantes entre grupos. **Limite:** Não generalizar a atletas avançados ou retorno após lesões.
- **RT14 — Schoenfeld et al. (IUSCA) (2021)**. [Resistance Training Recommendations to Maximize Muscle Hypertrophy in an Athletic Population](https://doi.org/10.47206/ijsc.v1i1.81). DOI: `10.47206/ijsc.v1i1.81`. População atlética. **Achado preliminar:** Repertório para prescrição de hipertrofia em praticantes experientes; múltiplas zonas de carga são viáveis. **Limite:** Consenso aplicado a atletas; não valida classificação nem dose obrigatória.
- **RT15 — Singer et al. (2024)**. [Give it a rest: a systematic review with Bayesian meta-analysis on the effect of inter-set rest interval duration on muscle hypertrophy](https://pubmed.ncbi.nlm.nih.gov/39205815/). DOI: `10.3389/fspor.2024.1429789`. 9 estudos; 19 medidas. **Achado preliminar:** Ampla sobreposição de estimativas de hipertrofia entre durações de descanso. **Limite:** Não define intervalo ideal por nível.
- **RT16 — Nunes et al. (2021)**. [What influence does resistance exercise order have on muscular strength gains and muscle hypertrophy?](https://pubmed.ncbi.nlm.nih.gov/32077380/). DOI: `10.1080/17461391.2020.1733672`. 11 estudos. **Achado preliminar:** Ganhos de força maiores nos exercícios feitos no início; sem efeito claro da ordem sobre hipertrofia. **Limite:** Ordem depende de objetivo e tolerância.
- **RT17 — Swinton, Schoenfeld e Murphy (2024)**. [Dose-Response Modelling of Resistance Exercise Across Outcome Domains in Strength and Conditioning](https://pubmed.ncbi.nlm.nih.gov/38652410/). DOI: `10.1007/s40279-024-02006-3`. 295 estudos; 6710 participantes; até 26 semanas. **Achado preliminar:** No melhor modelo, incluir status de treinamento ou sexo não melhorou desempenho preditivo. **Limite:** Não implica ausência de diferenças individuais; não é classificador validado.

## Modelo de classificação (candidato)

Separar experiência acumulada (continuidade, interrupções, experiência anterior, técnica geral e desempenho complementar), prontidão atual e domínio por movimento. Força absoluta, composição corporal, aparência, número de dias disponíveis e tempo isolado não definem nível. Ausência de dados não é zero. Praticante experiente em retorno não perde sua experiência; um exercício novo pode exigir aprendizagem independentemente do nível geral.

| Variável | Iniciante | Intermediário | Avançado |
|---|---|---|---|
| Frequência ilustrativa | 2–3 | 3–4 | 4–5 |
| Séries por exercício | 1–3 | 2–4 | Individualizada |
| Séries semanais por músculo | 4–8 inicialmente | 8–14 | 10–20 exploratórias |
| Repetições | 8–15 | 6–15 | 5–20 conforme objetivo |
| RIR | 2–4 | 1–3 | Variável |
| Descanso (min) | 1–3 | 1–3 | 1–5 |
| Falha | Evitar inicialmente | Ocasional e opcional | Estratégica e opcional |
| Periodização | Simples | Opcional | Conforme objetivo |

Faixas do planejamento preliminar, não doses universais, cortes validados ou recomendações prontas. Um praticante avançado pode treinar dois dias; estruturas full body e divididas podem servir a níveis diferentes. As estruturas de 2 a 6 dias estão no JSON. Seleção de exercícios depende de domínio, equipamento, tolerância e preferências; considerar volume real, recuperação, déficit energético, treino concorrente e objetivos.

## Regras candidatas

- **R01** — Separar experiência acumulada, prontidão atual e domínio por exercício. (RT03, RT04, RT13; sintese_e_heuristica). Não usar força absoluta, estética, dias disponíveis ou composição corporal isoladamente.
- **R02** — Usar 6 e 36 meses apenas como pontos de triagem experimental associados a técnica geral; dados insuficientes geram estado indeterminado. (RT02, RT03, RT04; heuristica). Cortes não validados. Nunca promover automaticamente por tempo.
- **R03** — Permitir full body ou treino dividido em qualquer nível, considerando disponibilidade e volume. (RT01, RT05, RT07; evidencia_indireta_aplicada). Dois dias podem organizar uma ficha; nível não exige frequência fixa.
- **R04** — Ajustar volume semanal pelo objetivo e resposta; contabilizar séries diretas e indiretas separadamente. (RT01, RT06, RT14; sintese). 0,5 para indiretas é opção experimental, não equivalência fisiológica universal.
- **R05** — Permitir progressão por carga ou repetições; não aumentar automaticamente com dor, técnica inadequada ou dados insuficientes. (RT12, RT01; sintese_e_regra_de_seguranca). Meta, esforço, consistência e incremento dependem do exercício; dor persistente ou intensa requer avaliação profissional.
- **R06** — Usar RIR como estimativa auxiliar; não exigir falha nem usar RIR como prova de nível. (RT09, RT10, RT01; sintese). Considerar erro de autoestimativa e especificidade do objetivo.
- **R07** — Oferecer retorno gradual após pausa sem apagar experiência acumulada. (RT13, RT03; sintese_e_heuristica). Pausa de quatro semanas no teste SQL é gatilho ilustrativo, não limiar clínico validado.
- **R08** — Periodização opcional, especialmente para força em treinados. (RT11, RT01; sintese). Sem garantia de vantagem para hipertrofia com volume igual.
- **R09** — Priorizar exercícios de interesse no início da sessão; selecionar complexidade conforme domínio. (RT08, RT16, RT01; sintese). Alternativas em máquinas ou pesos livres segundo recursos, conforto e técnica.
- **R10** — Ajustar descansos para manter qualidade das séries. (RT15, RT01; sintese). Não impor descanso fixo por nível.

## Evidência computacional (BigQuery)

O levantamento anterior executou duas consultas read-only com CTEs sintéticas; na segunda, 12/12 cenários corresponderam às expectativas; 0 bytes processados e faturados, nenhum dataset persistido. Os casos, valores de entrada, resultados e expectativas estão no JSON. Identificadores internos de projeto e job omitidos deste repositório público. As regras abaixo reproduzem a lógica conceitual do SQL executado (não são protocolo clínico e não foram incorporadas ao app):

```sql
-- Entradas: total_meses, meses_atuais, pausa_semanas, tecnica_geral,
-- tecnica_movimento, dias, dor. Exemplos completos no JSON.
CASE
  WHEN total_meses IS NULL OR tecnica_geral IS NULL THEN 'indeterminado'
  WHEN total_meses >= 36 AND tecnica_geral='consolidada' THEN 'avancado_candidato'
  WHEN total_meses >= 6 AND tecnica_geral='consolidada' THEN 'intermediario_candidato'
  WHEN total_meses >= 6 THEN 'revisao_necessaria'
  ELSE 'base_candidata'
END AS nivel
-- Em uma segunda CTE, após calcular nivel:
CASE
  WHEN dor THEN 'suspender_progressao_revisar_dor'
  WHEN pausa_semanas >= 4 THEN 'retorno_gradual'
  WHEN pausa_semanas IS NULL OR meses_atuais IS NULL
    OR nivel IN ('indeterminado','revisao_necessaria')
    OR tecnica_movimento IS NULL THEN 'avaliacao_pendente'
  WHEN tecnica_movimento='aprendendo' THEN 'aprender_movimento'
  ELSE 'adaptar_ficha'
END AS acao
-- Estrutura experimental:
IF(dias=2,'full_body_opcao','divisao_flexivel')
```

6 e 36 meses e 4 semanas são apenas parâmetros sintéticos de triagem, não limiares científicos. Teste de lógica não demonstra acurácia do classificador nem segurança/eficácia clínica. Não usar esses resultados para modificar uma ficha automaticamente.

## Handoff para a pesquisa integrada

1. Comparar as fontes novas com a outra frente por DOI/PMID e conferir metadados, resumo/texto original, desfechos, população, risco de viés e aplicabilidade.
2. Relacionar cada afirmação a objetivo, status de treino, dose, unidade, tamanho de efeito e intervalo quando disponível; não inferir benefício individual de associações agregadas.
3. Cruzar hipertrofia, emagrecimento, força, recuperação, disponibilidade, cardio e Muay Thai sem equiparar cardio a séries; separar recomendação geral, heurística e incerteza. O déficit energético e a composição corporal não definem experiência.
4. Depois de revisão e autorização, incorporar somente fontes e afirmações aceitas ao registro canônico, gerar o snapshot por `node scripts/sync-evidence.cjs` e executar os testes pertinentes de integridade e prescrição. Nenhuma alteração de regra ou ficha antes da avaliação; preservar histórico, registros e cache.
5. Nenhum texto longo na interface de treino; eventual orientação curta deriva do motor, com consulta de evidências opcional conforme política existente.

## Registro desta entrega

Revisão de contexto do EDU Dev Agent consultada: main `69dc88f37f35a20b38a892d618ee086b8a5d94ea`. `docs/PROJECT.md` e `docs/STATUS.md` não existem na base do produto consultada; AGENTS, política científica e AI_WORKFLOW orientam a tarefa. Alteração exclusivamente de documentação de pesquisa fora do runtime. Conferência estrutural do JSON, quantidade de referências/regras/casos, unicidade de DOI e integridade dos vínculos. Sem nova consulta BigQuery ou Consensus nesta entrega, sem avaliação científica formal, sem suíte do app, sem instalação, sem merge ou publicação.
