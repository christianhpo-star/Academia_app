# FORJA LAB · Roadmap de experiência de treino inspirado no Hevy

Criado em 24/12/2026 · Revisado em 28/12/2026 · **1.0.31 · APK v16**

Referência da revisão — [conteúdo web b0a6519](https://github.com/christianhpo-star/Academia_app/commit/b0a6519) e [receita Android 87d3c4c](https://github.com/christianhpo-star/Academia_app/commit/87d3c4c). A comparação usa os objetivos definidos em dezembro para o FORJA. As mudanças locais posteriores à v16 ficam fora deste retrato.

**Prioridade atual — validar a experiência de uma pessoa nova durante sete dias.** O [beta fechado #127](https://github.com/christianhpo-star/Academia_app/issues/127) concentra os critérios de entrada e o acompanhamento. Uma funcionalidade implementada pode ainda precisar de validação no aparelho.

## 1. Implementado na v16

| Frente original | O que o usuário já consegue fazer |
|---|---|
| 1 · Execução do treino | Registrar carga, repetições ou tempo e RIR opcional, reaproveitar a carga anterior e concluir a série. Acompanhar duração, volume e séries. Usar descanso automático opcional, ajustar 15 segundos ou pular. |
| 1 · Séries e Biset | Alternar trabalho e aquecimento, registrar drops, treinar por lado e agrupar exercícios em Biset. Retomar um rascunho e repetir um treino pelo Histórico. |
| 2 · Recordes e evolução | Consultar PRs por exercício, estimativa de 1RM por Epley, tendência de força e volume semanal. Distinguir a carga de uma série do volume total do treino. |
| 2 · Compartilhamento | Preparar card ou figurinha transparente de musculação e Muay Thai, escolher o Hero ou omiti-lo e exportar PNG. |
| 3 · Biblioteca visual | Consultar miniaturas, instruções de execução, mapas musculares e imagens de início e fim nos exercícios já ilustrados. Usar ícones e Heroes nos dois temas. |
| 4 · Primeiro acesso e fichas | Revisar respostas, informar equipamentos e restrições, gerar e editar uma proposta de ficha e gerenciar cópias em Minhas fichas. |
| 4 · Personal | Vincular treinador e aluno, consultar a ficha recebida e escolher sua aplicação. A habilitação de treinador continua administrativa. |

**Escolha de produto.** Manter o editor compacto de série do FORJA. A referência anterior fica acessível sob demanda. A tabela literal do Hevy não é um requisito de aceite.

**Recursos próprios a preservar.** O diário alimentar, a recuperação acompanhada pelo Hero e a rotina de musculação, Muay Thai e cardio compartilham o histórico. O painel de 7, 28 e 90 dias diferencia frequência, volume e carga percebida. As comparações entre quinzenas e os relatos do dia seguinte dão contexto à recuperação.

## 2. Parcial ou aguardando validação

Os testes de uso estão nos [critérios consolidados da #127](https://github.com/christianhpo-star/Academia_app/issues/127#issuecomment-8157717857). Registrar os resultados ali para evitar checklists concorrentes.

| Frente | O que falta para concluir | Destino |
|---|---|---|
| Execução e descanso | Conferir Biset, séries por lado, interrupção e retomada, troca de equipamento e alarmes com tela bloqueada ou permissão negada. Verificar se algum diálogo nativo ainda interrompe a execução. | #127 |
| Histórico e evolução | Conferir repetição, comparação de sessões equivalentes e clareza dos PRs. Validar contraste, texto ampliado, toque e movimento reduzido. | #127 |
| Compartilhamento | Aplicar o PNG transparente sobre fotos claras e escuras no Instagram real, conferindo legibilidade e privacidade sem publicar. | #127 |
| Artes de musculação | Substituir as imagens provisórias de `rosca-w` e `crucifixo-inverso-polia`. Conferir equipamento, fases do movimento, temas e disponibilidade offline. | Pendência visual P2 |
| Primeiro acesso e Personal | Testar perfil limpo, uso sem relógio, convite, revogação, reenvio sem duplicação e aplicação recuperável de ficha com contas fictícias. | #127 |
| Metas e continuidade | Confirmar que a exclusão intencional de todas as metas sobrevive à sincronização. A correção em andamento não integra a v16. | [#17](https://github.com/christianhpo-star/Academia_app/issues/17) |

## 3. Depois do beta

Propostas para reavaliar com os relatos do piloto, sem compromisso de lançamento.

| Ordem | Decisão | Evidência para priorizar |
|---|---|---|
| 1 | Refinar execução, reordenação, supersets além do Biset e comparação de sessões. | Passos repetidos, erros de registro ou dificuldade de comparar treinos durante o piloto. |
| 2 | Aprofundar progressão por nível, objetivo e recuperação na [frente científica #109](https://github.com/christianhpo-star/Academia_app/issues/109). | Revisão das regras e evidências antes de propor mudanças automáticas de ficha. |
| 3 | Avaliar painel ampliado do Personal e gestão de vários alunos. | Limitações observadas após validar o vínculo básico e as permissões. |
| 4 | Avaliar execução pelo relógio em Wear OS no [plano mestre #100](https://github.com/christianhpo-star/Academia_app/issues/100). | Demanda por registrar séries e controlar descanso no pulso. Health Connect já atende à leitura de dados compatíveis. |

Ao encerrar o piloto, classificar cada relato por frequência, impacto e possibilidade de reprodução. Abrir trabalho separado apenas para lacunas confirmadas. Falhas de privacidade ou perda de dados interrompem o piloto e têm prioridade imediata.
