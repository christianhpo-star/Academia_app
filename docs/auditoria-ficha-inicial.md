# FORJA · Ficha personalizada · Auditoria de entrada

27/12/2026 · Base 7fd8759 e v4 local. A simulação usa exclusivamente as definições distribuídas pelo projeto. Não lê backups ou perfis.

## Decisão de produto

Criar uma proposta independente, acessível no primeiro acesso e em Minhas fichas. Exibir prévia, permitir trocar exercícios, salvar como nova ficha e oferecer ativação separada. Impedir ativação durante treino ativo. Preservar a ficha habitual, a temporária, as recebidas do Personal, cargas, metas, histórico e preferência do Hero. Sexo e Hero não entram na classificação esportiva.

## Pesquisa recuperada

- [Questionário original Q01–Q07](https://github.com/christianhpo-star/Academia_app/blob/a7341658b868bf1d81be13b59cfd7b673abca4d5/docs/research/onboarding-v0.1.md) e [experiência e continuidade](https://github.com/christianhpo-star/Academia_app/blob/a7341658b868bf1d81be13b59cfd7b673abca4d5/docs/research/training-status-v0.1.md), consultados com git show a7341658. A pesquisa de 13/12 descreve 17 publicações, 10 regras candidatas e 12 cenários. Continua preliminar. Os documentos originais não estavam na árvore atual.
- [Revisão histórica](exercise-science-audit.md) de 07/12 com 114 IDs. A fonte estruturada atual é [evidence-register.json](evidence-register.json). Preservar a auditoria antiga como fotografia daquela revisão.
- [ACSM, atualização de 2026](https://acsm.org/resistance-training-guidelines-update-2026/) aborda adultos saudáveis, individualização, diferentes meios de resistência e adaptação aos objetivos. Não valida os pesos de ranqueamento, limites de dias, tempos por exercício ou decisões clínicas do app. Não apresentar o questionário como liberação médica.
- As estimativas de duração em consultive-planner.js servem ao orçamento da sessão. Não convertê-las em doses. Revisar separadamente séries, repetições, descanso e RIR antes de ativar qualquer regra. Não presumir carga nem impor falha ou técnicas avançadas.

## Auditoria reproduzível

Rodar `node scripts/audit_training_catalog.cjs` e `node --test tests/training-catalog.test.cjs`. A opção `--markdown` emite o [inventário detalhado](inventario-ficha-inicial.md). A opção `--json` inclui o resultado por ID. O teste consulta o planejador real com IDs sintéticos de acesso sobre o catálogo de fábrica, em ordem alfabética por ID.

| Verificação | Achado | Consequência |
|---|---|---|
| data.js + flex.js | 35 + 91 registros, três sobreposições, 123 únicos | Unir por ID, jamais por título ou posição |
| Anatomia, revisão e famílias | 123 coincidências por nome e ID, 32 famílias, uma por exercício | Aproveitar o trabalho existente, sem inferir tolerância a partir do mapa muscular |
| Equipamento | 34 rótulos, 30 IDs sem campo explícito nas duas fontes | Não traduzir ausência como peso corporal |
| CP2A | 60 candidatos ou alternativas para seis padrões, 16 sem equipamento explícito | Os outros 63 continuam no catálogo. Não habilitar exercícios auxiliares indiscriminadamente |
| Casa sem equipamento | Sete IDs aceitos, cinco candidatos, todos de tronco | Proposta parcial. Não oferecer como ficha completa |
| V4 | first-access.js usa host.blocks em sequência, enquanto consultive-ui.js assume adulto, prontidão, regularidade e ausência de concorrência | Remover pressupostos antes de conectar a geração |

## Casos reproduzidos

1. Cenário sintético padrão de audit_training_catalog.cjs, três dias, 60 minutos, disponibilidade de solo, sem aparelhos. O planejador devolveu abdominal-inverso três vezes e registrou lacunas de empurrar, puxar, joelho, quadril e panturrilha. Priorizar revisão de opções de peso corporal, sem inventar substituições ou ocultar lacunas.
2. Com acesso confirmado a todos os IDs, força e hipertrofia devolveram a mesma seleção no cenário padrão. A escolha atual usa o primeiro candidato de cada padrão. A ordem do catálogo influencia o resultado. A diferença de objetivo pode aparecer na dose, desde que exista uma regra revisada. Não forçar variação arbitrária.
3. O planejamento aceita dias disponíveis além dos dias que efetivamente monta. Mostrar ambos e pedir confirmação da distribuição. Diferenciar dias de Muay e dias mistos, preservar a marcação do calendário e sinalizar sobreposição.
4. Os 2.520 cenários variam seis objetivos da v4, cinco combinações de experiência/continuidade/técnica, quatro durações, sete frequências e três conjuntos de acesso. Há 2.100 rascunhos completos ou parciais e 420 encaminhamentos para revisão de modalidade. O teste confere exclusões, acesso inclusive misto, repetição dentro da sessão e duração modelada. Não mede resultados de treinamento.

## Ordem de integração e critérios de aceite

1. **P0 · Respostas explícitas.** Usar consultive-onboarding.prepare e recommend com respostas atuais. Solicitar escopo adulto, prontidão atual, restrições e atividade concorrente com esforço. Não transformar pergunta pulada em autorização. Separar exercícios evitados de sintomas. Não persistir sintomas no perfil. Quando houver restrição ou revisão pendente, manter navegação e edição manual, sem prescrição automática.
2. **P0 · Acesso real.** Criar requisitos por ID, com combinações obrigatórias e alternativas. Supino com halteres requer halteres e banco. Distinguir polia, cabo, pegadores, Smith, apoio, banco inclinado, superfície e peso corporal. Confirmar aparelhos específicos por local. Não deduzir acesso por academia, exercício ativo ou sexo. Em locais mistos usar a interseção até haver agenda por local. Tratar desconhecidos como pendentes. Bloquear também substituições incompatíveis.
3. **P1 · Seleção.** Incorporar preferência muscular com anatomia principal, experiência técnica por movimento, tempo, equilíbrio e disponibilidade. Diferenciar prioridade em peito e ombro, hoje agrupados como empurrar. Aplicar desempate estável, independente da ordem de entrada. Manter justificativa por escolha. Exibir lacunas e pedir ajuste de equipamento ou dias quando necessário.
4. **P1 · Ciclo da ficha.** Resumo por dia com tempo estimado, motivos e trocas, confirmação para salvar cópia e outra para ativar. Testar reversão, idempotência, backup, vínculo com treinador, retomada de rascunho e acesso offline. Conferir os dois temas no Edge e no Samsung.
5. **Integração compartilhada.** app.js contém alterações da Home e do primeiro acesso. Separar os trechos em commits coordenados, conferir o diff preparado e validar cada estado isoladamente. nutrition-ui.js e styles.css pertencem à frente de metas nesta rodada. O gerador continua fora da interface de produção nesta etapa de auditoria.
