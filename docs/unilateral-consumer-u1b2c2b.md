# U1B.2C.2B — Progressão e volume: consumidores tradicionais

Data: 14/12/2026. Base `476786d0714d0bb5780dcc148fd27205814e8025`; candidata isolada `feat/forja-unilateral-contract`.
Não altera o esquema persistido, ficha, permissões ou versão instalada.

## Escopo e decisões
- Engine: qualquer histórico por lado para o mesmo exercício suspende comparações, prévias escalares de última carga, e1RM, radar e aumento escalar. O histórico bruto permanece intacto. A restrição é conservadora, inclusive para registro por lado antigo ou incompatível; as comparações por lado serão próprias, por identidade, unidade, variante e contexto.
- Rotação mantém a semântica anterior: sessão salva com trabalho confirmado (inclusive parcial) registra atividade do bloco, não a conclusão de todos os exercícios. Aquecimento e pendência não contam. Layout lateral inválido, identidade duplicada ou conflito com exercício retirado suspende a escolha automática do próximo bloco. `sideReviewRequired` exige mensagem de revisão, não de descanso clínico, no consumidor de UI.
- Volume: pares completos contam uma vez na estimativa simétrica; parciais têm contador separado, nunca são convertidos em dose anatômica de ambos os lados. Cobertura desconhecida quando há parcial, invalidez, duplicidade de sessão ou edição lateral em andamento. A edição lateral não é uma segunda sessão. O modelo preserva a regra descritiva de participação auxiliar 0,5 já existente; não há nova prescrição científica.
- Séries extras: bloquear proposta escalar do exercício com histórico por lado, e qualquer proposta de acréscimo quando a cobertura lateral da janela estiver incompleta. Candidatos bilaterais não relacionados permanecem sob as condições anteriores quando a cobertura é completa. Nenhuma dose é acrescentada automaticamente.

## Evidências
Foram reconstruídos os arquivos completos originais de engine.js e dose.js e confrontados com os blobs Git da base. Node 22.16.0: `node --check` nos dois módulos e na suíte; `node --test tests/unilateral-engine-dose.test.cjs`: 21/21 PASS, 0 falhas, 0 skips (264,19 ms no ambiente local). Dependências reais de training-sets.js, unilateral-sets.js e unilateral-entry.js, dados sintéticos. Não foram executadas as suítes integrais do catálogo ou navegador; nenhuma implantação ou teste físico.

Reprodução focal na base, antes da correção: duas sessões escalares e execução parcial por lado recente produziam recomendação antiga de 32,5 kg, fila ignorava atividade parcial, volume dizia não haver evidência de sessão. A suíte cobre esses casos e regressões escalares, incompatibilidades, edição e ausência de adaptador em contexto browser simulado.

| Arquivo | Blob Git executado |
|---|---|
| engine.js | d249bc46fecd78cf53d1b568521955e4149bb85a |
| dose.js | 2593670a8c7385be5162a83a21da4b0a6c0b4f95 |
| tests/unilateral-engine-dose.test.cjs | 17c987c6f7dbaa6a0f55e3dec72ab6b96f69a4fa |
| training-sets.js | 8ccdaaab2001e8eb66e8aa7397506517850f0055 |
| unilateral-sets.js | 02ad74b23928901da14460532a6325a50916756e |
| unilateral-entry.js | be627b4f553912d16bdd86ccd0833c67e1b63d3f |

Referências preservadas: ACSM 2026, DOI 10.1249/MSS.0000000000003897; Pelland et al., DOI 10.1007/s40279-025-02344-w; Robinson et al., PMID 38970765. A alteração é de compatibilidade e proteção de contexto, não validação biológica de uma regra unilateral. Mantém-se distinção entre estimativa, execução e orientação conservadora.

## Próximo gate
U1B.2C.2C: renderer muscle-map.js (cobertura parcial, comparação escalar incompatível e destaque do histórico lateral sem inventar anatomia por lado). Revisar consumidores de engine.historyOf/workSets em app.js e alertas de joelho, prévias de carga, resumo e fila (estado de revisão distinto de descanso), antes de ativar lançamento. CP4 confirmação real, U1C interface e persistência/backup/QA seguem pendentes. Integração final exige adaptador carregado no navegador, invariantes de persistência, validação proporcional ao risco e CI integral antes de publicação. H1B/C, N1 e S1 preservados.