# FORJA LAB · Auditoria de ícones

26/12/2026 · Codex · versão de trabalho da 1.0.31 · base Git `3e00719` com edições locais · branch `feat/forja-1031-treino-evolucao`

**Decisão recomendada** — corrigir primeiro os símbolos que podem fazer a pessoa entender outra atividade, medida ou ação. A mesma figura em várias telas é desejável se mantiver o significado. Antes de desenhar qualquer peça, consultar a biblioteca do FORJA e do Contrapelo.

Esta auditoria complementa a padronização oficial em `docs/PADRONIZACAO_ICONOGRAFIA.md`. Não altera o padrão vigente. A [galeria pesquisável](GALERIA_AUDITORIA_ICONES.html) mostra os desenhos nos dois fundos e permite filtrar pela função, família, classe e arquivo.

## Como ler o inventário

A unidade de contagem é uma entrada identificada pela família e pela chave. Um SVG duplicado em dois módulos conta duas vezes. Um ícone com vários usos tem uma classificação principal, priorizando o conflito de maior impacto. Exemplo — a chama continua correta para calorias mesmo que sua entrada esteja em C por abrir Muay Thai. O número de entradas não mede frequência de exposição, desenhos únicos ou sucesso de compreensão.

| Classe | Entradas | Critério |
|---|---:|---|
| A · Bem associado | 193 | Função coerente com o desenho ou convenção já estabelecida. Preservar. |
| B · Quebra-galho | 15 | Serve como alternativa genérica, mistura domínios ou depende demais do texto. Delimitar seu uso. |
| C · Mal posicionado | 7 | Em pelo menos um contexto o desenho sugere outra medida, ação ou modalidade. Substituir nesse ponto. |
| R · Reserva ou uso incerto | 33 | Existe definição, mas não foi confirmado uso próprio no fluxo atual. Verificar chamadas dinâmicas e alternativas antes de reaproveitar ou remover. |

**Método e limites** — leitura estática dos módulos da interface, controles, decisões condicionais e recursos locais, com comparação visual na galeria. Avaliação de UX, sem teste de reconhecimento com participantes. As fontes referem-se ao estado local de 26/12, incluindo Histórico em edição. Reencontrar pelo identificador se a linha mudar. O inventário cobre os conjuntos nomeados e controles locais selecionados. Gráficos, anatomia, ilustrações de demonstração, produtos, mascotes e todos os glifos de texto não foram contados individualmente. A miniatura da galeria isola a forma, com escala e tinta padronizadas. Não reproduz necessariamente os estilos de cada tela.

## 1 · Associações a preservar

| Conceito | Assinatura visual | Onde conferir e como aplicar |
|---|---|---|
| Bloco | Letra inclinada dentro do quadrado | `app.js` blockIcon e `calendar.js` blockSvg. Manter letras para fichas identificadas. |
| Série | S no total, S1…Sn na execução, W no aquecimento | `app.js` seriesCountIcon e seriesBadge. Ao lado do número, dispensar “séries” quando o contexto for inequívoco. Fornecer nome acessível. |
| Trabalho realizado | carga, repeat, rirGauge | `app.js` linhas 2673, 3386–3387 e 4105. Peso com unidade, repetições com contador, reserva com RIR. Tempo em segundos usa relógio. |
| Resultado | prRecorde e variacaoDelta | Troféu para recorde e seta para variação. Explicar o período de comparação. Queda de volume sozinha não é falha. |
| Energia e movimento | flame, footprints, clock | `app.js` 1326–1331 e 1372–1374. Manter kcal, min ou s. Ausência de leitura é “—”. |
| Atividades e treino livre | Halter, luvas, tênis, halter com brilho | `app.js` 1448–1450 e 1495–1497. Semana com até dois espaços. Em três ou mais modalidades usar primeiro símbolo e +, com lista completa acessível. |
| Nutrição | Talheres, ícones de refeição e macros | `nutrition-ui.js` 71–75 e 263–273. Separar energia ingerida da gasta com contexto e rótulo quando necessário. |
| Joelho, descanso e fadiga | joelhoAlerta, sonoRec e fadigaPernas | `app.js` 1509–1515 e `muay.js` 336–337. Diferenciar joelho clínico de joelhada e manter as escalas específicas. |
| Navegação e edição | Casa, halter, tigela, barras e histórico. Lápis, + e lixeira | `index.html` 111–125 e `muay.js` 807–809. Conservar legendas das abas, ação de destino e confirmação de exclusão. |

## 2 · Quebra-galhos — 15 entradas

| Chave | Evidência no fluxo | Tratamento proposto |
|---|---|---|
| FI · heartPulse | Saúde e bpm, mas também padrão residual em `app.js:3685` | Remover o padrão residual. Em seção desconhecida usar título sem pictograma. |
| FI · dumbbell | Exercícios, treinos, imagem ausente e dias ativos em `app.js:1329, 3738, 4114, 4151` | Manter para força e exercício. Calendário para dias ativos. Nunca ocultar a identificação da linha sem imagem. |
| FI · layers | Exercícios, outros blocos, séries e mapa em `app.js:1303, 2323–2324, 2414, 3270, 3685` | Reservar para coleções. S para séries, halter para exercícios e silhueta para mapa. |
| FI · database | Conta e dados locais em `app.js:989, 996` | Reusar a nuvem de `auth-ui.js:15` para conta. Manter banco em Dados e Backup. |
| FI · activity | Sincronização, histórico e músculos em `app.js:995, 1747, 1787` | Recuperar refresh de Saúde, graficoEx e silhueta, respectivamente. |
| FI · search | Botão Catálogo em `app.js:1604` | Reservar lupa ao campo de pesquisa. Experimentar catalog de Muay no destino, mantendo a legenda. |
| FI · seriesFeitas | Séries previstas em `app.js:3482, 3508` | O visto sugere conclusão. Propor S para o número e visto só para conclusão. Atualizar regra oficial após validação. |
| FI · pesoMeta | Peso observado em `app.js:1433` e objetivo em `evolution-dashboard.js:85` | Usar scale para medida atual e pesoMeta para a meta. |
| FI · addCardio | Emblema alternativo em `app.js:3182` | Manter + somente para adicionar. Usar inicioCardio para modalidade sem arte específica. |
| FI · pinNota | Ajuste fixo em `app.js:3527` e anotação da sessão em `app.js:4126` | Pino para ajuste persistente. Nota para comentário pontual. |
| Muay · endurance | BPM em `muay.js:322`, resistência e híbrido em 793 | Reservar para resistência. Usar heartPulse em BPM e combinação de modalidades para híbrido. |
| Muay · repeat | Repetições e rounds em `muay.js:533, 539, 1375` | Diferenciar round por rótulo ou marcador R, preservando número e duração. |
| Alimentação · food | Alternativa sem categoria em `nutrition-ui.js:218–220` | Alternativa aceitável se o nome estiver visível. Não inventar ingrediente. |
| Calendário · cardioSvg | Coração no mês em `calendar.js:38, 42` e tênis na semana em `app.js:1450` | Alinhar a metáfora de cardio. Testar a silhueta do tênis em tamanho pequeno. |
| Ficha · rest | Pausa junto a segundos de descanso em `app.js:2415` | Distinguir duração prevista de botão de pausa com relógio e unidade s. |

## 3 · Mal posicionados — sete correções localizadas

P1 significa risco de interpretar ação ou dado errado. P2 significa inconsistência com apoio de texto. A prioridade é de design, sem diagnóstico de falha funcional.

| Prioridade | Uso a corrigir | Evidência | Troca mínima e verificação |
|---|---|---|---|
| P1 | Escada como elíptico ou outro cardio | `cardio.js:5–10`, `app.js:143, 4171` | cardioEmblemKey cobre três tipos. Na ausência de emblema, usar inicioCardio e o nome real. Exercitar os cinco tipos no Histórico. |
| P1 | Chama para abrir Muay Thai | `app.js:1603` versus 1327 e 1374 | Usar glove ou guardaCruzada. Chama fica para kcal. Conferir Início, Treinos e Histórico lado a lado. |
| P1 | Repetições como ação de repetir o treino | `app.js:4123, 4165` | Preservar repeat na métrica. No rodapé usar seta de retorno sobre ficha e manter Repetir. Confirmar destino antes de iniciar. |
| P1 | Séries como quantidade de exercícios no Muay | `muay.js:323` usa items.length e 528 usa row.sets | Para exercícios usar lista de atividades. Reservar S às séries. Conferir uma sessão com três exercícios e números distintos de séries. |
| P1 | Mesmo traçado para calorias e gordura corporal | `health-session-ui.js:27, 126, 139–146, 168` | Chama na energia, silhueta com % para composição corporal. Não usar a gota de gordura alimentar para composição corporal. |
| P1 | Bloco desconhecido aparece como treino livre | `calendar.js:43–47` | Exibir símbolo de livre só para FREE. Em ID desconhecido usar musculação neutra e preservar o nome. Verificar importação antiga. |
| P2 | Seta de link externo para compartilhar | `app.js:4184` | Usar símbolo Android de três pontos conectados, mantendo Compartilhar. Conferir distinção do menu de reticências e do indicador de tendência. |

## 4 · Cobertura complementar e pendências

- **Divergência da norma.** O documento anterior descreve nove golpes. `muay.js:14–30` já declara 15 chaves que apontam para 11 arquivos, incluindo soco e agachamento. Existem aliases e espelhamento. Não encomendar 15 artes.
- **Calendário.** A semana do Início resume modalidades. O mês em `calendar.js:117–118` resume sessões com dois ícones e contador extra. Decidir se a unidade deve permanecer diferente e nomeá-la na acessibilidade.
- **Treino.** `app.js:1078, 2404, 2907, 3564–3565` inclui estado ao vivo, sequência, anel de descanso e controles de expansão desenhados diretamente. Conferir na ação real, inclusive movimento reduzido. A calculadora em `plate-calculator.js:59` é um diagrama.
- **Saúde.** Os cinco símbolos de estado em `health-session-ui.js:148–169` precisam do texto de status. Verificar especialmente ícones claros no tema claro. Leitura por etapa não confirma sincronização integral.
- **Personal e acesso.** Em `coach-ui.js:40` e `auth-ui.js:30` o mascote de convite é uma ilustração contextual. Manter ações explícitas para convidar, vincular e aplicar ficha. Preservar marca Google no login.
- **Android.** As duas chamadas setSmallIcon em `native/android-notifications/ForjaNotificationsPlugin.java` usam o ícone do aplicativo. Conferir a silhueta na barra de status antes de solicitar variante monocromática.
- **Fora da contagem.** `exercise-anatomy.js`, `exercise-visuals.js`, `muay-visuals.js`, `muscle-body.js`, `muscle-map.js`, `plan-templates.js` e as fotos de alimentação têm mapeamento próprio. Não substituir mídia de exercício por um ícone de ação. Gráficos de evolução, sticker e desenhos de dados ficam em revisão específica.

### Próximo lote sugerido

1. Reaproveitar luva, S, nuvem, atualizar, tênis, relógio e balança simples. Revisar a escolha por palavras do título em `app.js:3681–3685` e preferir uma chave explícita para cada seção.
2. Antes de encomendar artes, procurar equivalentes em outras bibliotecas autorizadas. Lacunas candidatas — repetir sessão, compartilhar Android, composição corporal, nota da sessão, elíptico e lista de atividades. Uma opção neutra com texto resolve o caso raro enquanto não houver arte.
3. Testar nos dois temas, em 320, 390 e 768 px, com alvo de toque de 44 px como meta do projeto. Validar ícones de 16 a 24 px, números longos, TalkBack, foco e nomes acessíveis. Não usar cor como única pista.
4. No beta fechado, pedir ao participante que explique o símbolo antes do toque e observe o resultado. Registrar acerto, hesitação ou erro por contexto. Manter legendas onde a tarefa for ambígua ou destrutiva. Só então promover a mudança ao padrão oficial.

## 5 · Inventário por família

A primeira linha de fonte aponta para a definição ou referência. Depois do ponto médio aparecem linhas de referência selecionadas do mesmo arquivo, inclusive referências indiretas. Uma ocorrência textual não prova que o controle esteja visível. A galeria apresenta as mesmas chaves.

### FI_PATHS · 83

| Identificador | Classe | Associação e orientação | Fonte |
|---|---|---|---|
| `pie` | A | Distribuição e divisão em Evolução | app.js:41 · 3681 |
| `bars` | A | Comparação de médias e macros | app.js:42 · 3681 |
| `glove` | A | Muay Thai em Evolução. Usar também no seletor de modalidade | app.js:43 · 3681 |
| `footprints` | A | Passos. Em Evolução validar a regra por título para não capturar todo “diário” | app.js:44 · 1372, 3682 |
| `heartPulse` | B | Saúde e frequência cardíaca. Retirar do padrão residual de Evolução | app.js:45 · 994, 1304, 1503, 3682, 3685 |
| `utensils` | A | Alimentação e consumo. Diferenciar ingestão de gasto | app.js:46 · 1422, 3682 |
| `scale` | A | Peso observado. Reservar a balança com alvo à meta | app.js:47 · 3683 |
| `dumbbell` | B | Musculação e número de exercícios. Usado também para dias ativos, retomar e imagem ausente | app.js:48 · 1301, 1329, 1343, 1448, 1491, 1602… |
| `flame` | C | Correto em kcal. No seletor Muay Thai trocar pela luva | app.js:49 · 1305, 1327, 1374, 1603 |
| `layers` | B | Fichas, séries, exercícios, variações e mapa corporal. Manter para coleção de fichas | app.js:50 · 1303, 2323, 2324, 2396, 2414, 2445… |
| `sliders` | A | Ajuste ou especificação do exercício | app.js:51 · 2325 |
| `info` | A | Explicação contextual. Manter nome acessível com o assunto | app.js:52 · 997, 1117, 1354, 1374, 1499, 1648… |
| `alert` | A | Alerta de revisão, cautela ou possível duplicidade | app.js:53 · 1641, 1647, 2322, 2398 |
| `bell` | A | Lembretes e notificações | app.js:54 · 991, 992, 2911 |
| `clock` | A | Duração, descanso e horários. Manter min ou s | app.js:55 · 993, 1302, 1326, 2412, 2912, 3056… |
| `target` | A | Objetivos e metas | app.js:56 · 990, 1636, 1653, 3684, 4266 |
| `database` | B | Dados locais e backup. Usar nuvem na conta e sincronização | app.js:57 · 989, 996, 4197, 4257, 4275 |
| `shield` | A | Privacidade e proteção. Evitar indicar garantia de segurança | app.js:58 · 997, 4282 |
| `download` | A | Salvar cópia local. Manter o verbo Criar backup | app.js:59 · 4270 |
| `upload` | A | Importar cópia. Manter Restaurar e confirmar antes da substituição | app.js:60 · 4253, 4271 |
| `activity` | B | Cardio, movimento, sincronização, músculos e histórico. Especializar conforme o destino | app.js:61 · 995, 1303, 1318, 1328, 1347, 1747… |
| `search` | B | Abre o Catálogo inteiro. Lupa funciona em busca, preferir catálogo ou grade no destino | app.js:62 · 1604 |
| `calendar` | A | Calendário, constância e agenda | app.js:63 · 2022, 2421, 3685 |
| `edit` | A | Editar ou corrigir | app.js:64 · 2347, 2430, 3682 |
| `carga` | A | Carga em kg e volume acumulado. Preservar o ⓘ do volume | app.js:65 · 1354, 2637, 2673, 3056, 3376, 3386… |
| `repeat` | C | Repetições válidas. Em Repetir treino usar ação de refazer sessão distinta | app.js:66 · 2637, 2673, 3376, 3387, 3421, 3483… |
| `seriesFeitas` | B | Contagem prevista na ficha e troca. Unificar com S, diferenciando planejado de realizado | app.js:67 · 3482, 3508 |
| `drop` | A | Identificar queda de carga dentro da série | app.js:68 · 2625, 2639 |
| `warmup` | A | Aquecimento. Alinhar à marca W nos detalhes | app.js:69 · 2665, 3053, 3448 |
| `expandCard` | R | Ampliar card | app.js:70 |
| `expandSec` | A | Abrir ou recolher seção. Estado deve acompanhar a orientação | app.js:71 · 2022, 2430, 2445, 2667, 3583, 3720… |
| `histCarga` | A | Carga de referência anterior | app.js:72 · 2664 |
| `histReps` | A | Repetições anteriores | app.js:73 · 2664 |
| `lock` | A | Bloqueio sequencial da série | app.js:74 · 2666 |
| `rirGauge` | A | Reserva de repetições. Manter RIR e explicação acessível | app.js:75 · 2664, 2673, 4105 |
| `rirReserva` | R | Alternativa ao medidor RIR | app.js:76 |
| `macroProteina` | A | Proteína em gramas no Início | app.js:77 · 1411 |
| `macroCarbo` | R | Carboidratos. Ver carbsG em Alimentação | app.js:78 |
| `macroGordura` | R | Gordura alimentar. Ver fatG | app.js:79 |
| `macroFibra` | R | Fibras. Ver fiberG | app.js:80 |
| `prRecorde` | A | Recorde pessoal. Troféu reservado para PR | app.js:81 · 1331, 3637, 3739, 4094 |
| `sonoRec` | A | Sono e recuperação | app.js:82 · 1117, 1509, 4392 |
| `joelhoAlerta` | A | Avaliação do joelho. Mostrar escala e separar pendência de registro | app.js:83 · 1359, 1515, 4127, 4175, 4180 |
| `escadaCardio` | C | Correto na escada. No Histórico, elíptico e Outro cardio precisam de símbolo próprio ou neutro | app.js:84 · 3193, 4171 |
| `velPace` | A | Velocidade e ritmo. Preservar unidade | app.js:85 · 3189 |
| `distRota` | A | Distância percorrida | app.js:86 · 3186 |
| `pesoMeta` | B | Peso atual no Início e meta em Evolução. Diferenciar medida de objetivo | app.js:87 · 1433 |
| `fadigaPernas` | R | Fadiga. Existe implementação própria no Muay Thai | app.js:88 |
| `variacaoDelta` | A | Variação semanal. Manter direção inclusive sem cor | app.js:89 · 3740 |
| `swapEx` | A | Substituir exercício | app.js:90 · 3081, 3475, 3580 |
| `addSet` | A | Adicionar série | app.js:91 · 3580, 3581 |
| `removeSet` | A | Retirar série | app.js:92 · 3580, 3581 |
| `removeEx` | A | Retirar exercício | app.js:93 · 3584 |
| `adjustTrain` | A | Ajustes da sessão | app.js:94 · 3073 |
| `sortTrain` | A | Alterar ordem do treino | app.js:95 · 3018 |
| `addEx` | A | Adicionar exercício | app.js:96 · 3082 |
| `addDrop` | A | Adicionar drop | app.js:97 · 2626 |
| `next` | R | Avançar. A chave next de estado do bloco não comprova uso deste desenho | app.js:98 |
| `nextBtn` | R | Botão avançar | app.js:99 |
| `prev` | R | Voltar | app.js:100 |
| `prevBtn` | R | Botão voltar | app.js:101 |
| `addCardio` | B | Adicionar cardio. Evitar o sinal de adição como imagem de uma modalidade já registrada | app.js:102 · 3046, 3064, 3182, 3203 |
| `startTrain` | A | Iniciar sessão | app.js:103 · 1492, 2420 |
| `pauseTrain` | R | Pausar sessão | app.js:104 |
| `variantAlert` | R | Alerta de variante | app.js:105 |
| `otherBlocks` | A | Escolher outro bloco | app.js:106 · 1495 |
| `freeTrain` | R | Alternativa ao emblema treinoLivre | app.js:107 |
| `resumeMuay` | R | Retomar Muay Thai | app.js:108 |
| `allWorkouts` | R | Todos os treinos | app.js:109 |
| `logWeight` | R | Registrar peso | app.js:110 |
| `treadmillEvo` | R | Evolução na esteira | app.js:111 |
| `consistencyVol` | R | Constância e volume | app.js:112 |
| `chooseOrCreate` | R | Escolher ou criar. Ver cópia em Muay | app.js:113 |
| `biset` | A | Vincular exercícios em biset | app.js:114 · 3528 |
| `anilhas` | A | Calculadora de anilhas | app.js:115 · 3526 |
| `pinNota` | B | Ajuste fixo no treino e observação livre no Histórico. Distinguir persistência de anotação pontual | app.js:116 · 701, 3527, 4126 |
| `graficoEx` | A | Histórico e tendência do exercício | app.js:117 · 3525 |
| `progressoCarga` | A | Progressão de carga | app.js:118 · 3552 |
| `duvidaExec` | A | Instrução de execução. Preservar rótulo | app.js:119 · 3529 |
| `link` | R | Vínculo. Ver iconPaths em Saúde | app.js:120 |
| `arrowDown` | R | Seta para baixo | app.js:121 |
| `arrowUpRight` | C | Compartilhar sessão. A seta diagonal sugere abrir link externo | app.js:122 · 4184 |
| `playCircle` | R | Reproduzir demonstração | app.js:123 |

### EMBLEM_PATHS · 12

| Identificador | Classe | Associação e orientação | Fonte |
|---|---|---|---|
| `esteira` | A | Esteira no cardio e evolução | app.js:129 · 143, 1347, 3182, 4171 |
| `escada` | A | Escada no cardio | app.js:130 · 143, 1347, 3182, 4171 |
| `bicicleta` | A | Bicicleta no cardio | app.js:131 · 143, 1347, 3182, 4171 |
| `ringueSaco` | R | Local de treino. Implementação própria em Muay | app.js:132 |
| `muayCasa` | A | Treino em casa no módulo Muay. Em Evolução revisar se inclui academia | app.js:133 · 3764 |
| `chutesExaustao` | R | Exaustão. Ver exhaustion em Muay | app.js:134 |
| `comboSocos` | R | Combinação. Ver combination em Muay | app.js:135 |
| `guardaCruzada` | A | Muay Thai no atalho e semana do Início | app.js:136 · 1449, 1496 |
| `progressaoCarga` | A | Evolução da força | app.js:137 · 3636, 3638 |
| `inicioCardio` | A | Cardio na semana do Início | app.js:138 · 1450 |
| `tendenciaNutri` | R | Tendência alimentar. Ver EVO_EMBLEMS | app.js:139 |
| `treinoLivre` | A | Treino livre no Início, Treinos e Histórico | app.js:140 · 1318, 1497, 2425 |

### blockGlyphs · 5

| Identificador | Classe | Associação e orientação | Fonte |
|---|---|---|---|
| `A` | A | Bloco A | app.js:1071 |
| `B` | A | Bloco B | app.js:1072 |
| `C` | A | Bloco C | app.js:1073 |
| `D` | A | Bloco D | app.js:1074 |
| `E` | A | Bloco E | app.js:1075 |

### MUAY_ICONS · 31

| Identificador | Classe | Associação e orientação | Fonte |
|---|---|---|---|
| `home` | R | Casa | muay.js:455 |
| `academy` | R | Academia | muay.js:456 |
| `pin` | A | Outro local | muay.js:457 |
| `mechanics` | A | Mecânica | muay.js:458 |
| `posture` | A | Postura | muay.js:459 |
| `footwork` | A | Deslocamento | muay.js:460 |
| `balance` | A | Equilíbrio | muay.js:461 |
| `endurance` | B | Resistência. Em BPM preferir heartPulse e em treino híbrido indicar composição | muay.js:462 |
| `core` | A | Core | muay.js:464 |
| `mobility` | A | Mobilidade | muay.js:465 |
| `stability` | A | Estabilidade | muay.js:466 |
| `bag` | A | Saco de pancada | muay.js:468 |
| `check` | A | Concluído | muay.js:470 |
| `edit` | A | Editar | muay.js:471 |
| `clock` | A | Tempo e descanso | muay.js:472 |
| `flame` | A | Calorias | muay.js:473 |
| `chevron` | A | Expandir | muay.js:474 |
| `play` | A | Iniciar | muay.js:475 |
| `shield` | A | Proteção e recuperação | muay.js:476 |
| `catalog` | R | Catálogo | muay.js:477 |
| `seriesFeitas` | C | Representa tanto exercícios quanto séries. Separar exercício e S | muay.js:478 |
| `repeat` | B | Repetições e rounds. Nos rounds usar marcador R ou rótulo | muay.js:479 |
| `chooseOrCreate` | A | Montar ficha | muay.js:480 |
| `plus` | A | Adicionar | muay.js:481 |
| `trash` | A | Excluir | muay.js:482 |
| `joelhoAlerta` | A | Joelho | muay.js:483 |
| `fadigaPernas` | A | Fadiga das pernas | muay.js:484 |
| `agachamento` | R | Agachamento | muay.js:485 |
| `limbBoth` | R | Ambos os lados | muay.js:486 |
| `limbLeft` | R | Esquerdo | muay.js:487 |
| `limbRight` | R | Direito | muay.js:488 |

### MUAY_EMBLEMS · 5

| Identificador | Classe | Associação e orientação | Fonte |
|---|---|---|---|
| `ringueSaco` | A | Academia | muay.js:491 |
| `muayCasa` | A | Em casa | muay.js:492 |
| `exhaustion` | A | Exaustão | muay.js:493 |
| `combination` | A | Sequência | muay.js:494 |
| `sparring` | A | Sparring | muay.js:495 |

### SUBTAB_MEDIA · 8

| Identificador | Classe | Associação e orientação | Fonte |
|---|---|---|---|
| `bag` | A | Saco | muay.js:499 |
| `mechanics` | A | Mecânica | muay.js:500 |
| `posture` | A | Postura | muay.js:501 |
| `footwork` | A | Deslocamento | muay.js:502 |
| `balance` | A | Equilíbrio | muay.js:503 |
| `core` | A | Core | muay.js:504 |
| `endurance` | A | Resistência | muay.js:505 |
| `mobility` | A | Mobilidade | muay.js:506 |

### STRIKE_MEDIA · 15

| Identificador | Classe | Associação e orientação | Fonte |
|---|---|---|---|
| `jab` | A | Jab | muay.js:15 |
| `direto` | A | Direto | muay.js:16 |
| `cruzado` | A | Cruzado | muay.js:17 |
| `upper` | A | Upper | muay.js:18 |
| `teep` | A | Teep | muay.js:19 |
| `chute_d` | A | Chute direito | muay.js:20 |
| `chute_e` | A | Chute esquerdo | muay.js:21 |
| `joelho_d` | A | Joelho direito | muay.js:22 |
| `joelho_e` | A | Joelho esquerdo | muay.js:23 |
| `cotovelo` | A | Cotovelo | muay.js:24 |
| `soco` | A | Soco | muay.js:25 |
| `agachamento` | A | Agachamento | muay.js:26 |
| `bloqueio` | A | Bloqueio | muay.js:27 |
| `chute` | A | Chute | muay.js:28 |
| `joelho` | A | Joelho | muay.js:29 |

### MEAL_SYMBOLS · 6

| Identificador | Classe | Associação e orientação | Fonte |
|---|---|---|---|
| `breakfast` | A | Café da manhã | nutrition-ui.js:264 |
| `lunch` | A | Almoço | nutrition-ui.js:265 |
| `snack` | A | Lanche | nutrition-ui.js:266 |
| `dinner` | A | Jantar | nutrition-ui.js:267 |
| `supper` | A | Ceia | nutrition-ui.js:268 |
| `other` | A | Outra refeição | nutrition-ui.js:269 |

### FOOD_ICONS · 15

| Identificador | Classe | Associação e orientação | Fonte |
|---|---|---|---|
| `yogurt` | A | Iogurte | nutrition-ui.js:130 |
| `drink` | A | Bebida | nutrition-ui.js:131 |
| `whey` | A | Suplemento proteico | nutrition-ui.js:132 |
| `rice` | A | Arroz | nutrition-ui.js:133 |
| `beans` | A | Feijão | nutrition-ui.js:134 |
| `chicken` | A | Frango | nutrition-ui.js:135 |
| `egg` | A | Ovo | nutrition-ui.js:136 |
| `banana` | A | Banana | nutrition-ui.js:137 |
| `oats` | A | Aveia | nutrition-ui.js:138 |
| `milk` | A | Leite | nutrition-ui.js:139 |
| `dessert` | A | Sobremesa | nutrition-ui.js:140 |
| `burger` | A | Hambúrguer | nutrition-ui.js:141 |
| `topping` | A | Cobertura | nutrition-ui.js:142 |
| `fruit` | A | Fruta | nutrition-ui.js:143 |
| `food` | B | Alimento sem categoria. Usar junto ao nome | nutrition-ui.js:144 |

### MACRO_ICONS · 4

| Identificador | Classe | Associação e orientação | Fonte |
|---|---|---|---|
| `proteinG` | A | Proteína | nutrition-ui.js:72 |
| `carbsG` | A | Carboidrato | nutrition-ui.js:73 |
| `fatG` | A | Gordura | nutrition-ui.js:74 |
| `fiberG` | A | Fibra | nutrition-ui.js:75 |

### EVO_DUO · 9

| Identificador | Classe | Associação e orientação | Fonte |
|---|---|---|---|
| `clock` | A | Tempo | evolution-dashboard.js:10 |
| `distRota` | A | Distância | evolution-dashboard.js:11 |
| `velPace` | A | Ritmo | evolution-dashboard.js:12 |
| `pesoMeta` | A | Peso e objetivo | evolution-dashboard.js:13 |
| `proteinG` | A | Proteína | evolution-dashboard.js:14 |
| `carbsG` | A | Carboidrato | evolution-dashboard.js:15 |
| `fatG` | A | Gordura | evolution-dashboard.js:16 |
| `fiberG` | A | Fibra | evolution-dashboard.js:17 |
| `variacaoDelta` | A | Variação | evolution-dashboard.js:18 |

### EVO_EMBLEMS · 2

| Identificador | Classe | Associação e orientação | Fonte |
|---|---|---|---|
| `inicioCardio` | A | Início do cardio | evolution-dashboard.js:22 |
| `tendenciaNutri` | A | Tendência da alimentação | evolution-dashboard.js:23 |

### iconPaths · 12

| Identificador | Classe | Associação e orientação | Fonte |
|---|---|---|---|
| `clock` | A | Tempo | health-session-ui.js:14 |
| `heartPulse` | A | Frequência cardíaca | health-session-ui.js:15 |
| `footprints` | A | Passos | health-session-ui.js:16 |
| `scale` | A | Peso e medidas | health-session-ui.js:17 |
| `activity` | C | Calorias e gordura corporal compartilham o traçado. Separar as duas fontes | health-session-ui.js:18 |
| `flame` | A | Metabolismo basal | health-session-ui.js:19 |
| `moon` | A | Sono | health-session-ui.js:20 |
| `utensils` | A | Alimentação | health-session-ui.js:21 |
| `dumbbell` | A | Sessões de treino | health-session-ui.js:22 |
| `refresh` | A | Sincronizar agora | health-session-ui.js:23 |
| `link` | A | Vínculos | health-session-ui.js:24 |
| `shield` | A | Permissões | health-session-ui.js:25 |

### Movimento e lado · 8

| Identificador | Classe | Associação e orientação | Fonte |
|---|---|---|---|
| `soco` | A | Socos | muay.js:1445–1455 |
| `chute` | A | Chutes | muay.js:1445–1455 |
| `agachamento` | A | Agachamentos | muay.js:1445–1455 |
| `joelho` | A | Joelhadas | muay.js:1445–1455 |
| `lado-ambos` | A | Ambos os lados | muay.js:1445–1455 |
| `lado-esquerdo` | A | Lado esquerdo | muay.js:1445–1455 |
| `lado-direito` | A | Lado direito | muay.js:1445–1455 |
| `base-trocada` | A | Inverter a base | muay.js:1367 |

### Navegação · 9

| Identificador | Classe | Associação e orientação | Fonte |
|---|---|---|---|
| `Marca` | A | Marca | index.html:96 |
| `Ativar tema claro` | A | Ativar tema claro | index.html:100 |
| `Ativar tema escuro` | A | Ativar tema escuro | index.html:101 |
| `Configurações` | A | Configurações | index.html:104 |
| `Início` | A | Início | index.html:112 |
| `Treinos` | A | Treinos | index.html:115 |
| `Alimentação` | A | Alimentação | index.html:118 |
| `Evolução` | A | Evolução | index.html:121 |
| `Histórico` | A | Histórico | index.html:124 |

### Treino · 3

| Identificador | Classe | Associação e orientação | Fonte |
|---|---|---|---|
| `S` | A | Contagem de séries efetivas | app.js:1309 |
| `S1` | A | Índice da série | app.js:1080–1084 |
| `W` | A | Aquecimento | app.js:1080–1084 |

### Estado de saúde · 5

| Identificador | Classe | Associação e orientação | Fonte |
|---|---|---|---|
| `received` | A | Recebido · exibir junto ao texto | health-session-ui.js:148–169 |
| `waiting` | A | Aguardando · exibir junto ao texto | health-session-ui.js:148–169 |
| `empty` | A | Vazio · exibir junto ao texto | health-session-ui.js:148–169 |
| `warning` | A | Atenção · exibir junto ao texto | health-session-ui.js:148–169 |
| `failed` | A | Falhou · exibir junto ao texto | health-session-ui.js:148–169 |

### Controles locais · 14

| Identificador | Classe | Associação e orientação | Fonte |
|---|---|---|---|
| `google` | A | Entrar com Google | auth-ui.js:13 |
| `brand` | A | Identidade FORJA | auth-ui.js:14 |
| `cloud` | A | Conta na nuvem | auth-ui.js:15 |
| `camera` | A | Fotografar refeição | nutrition-photo-ui.js:10 |
| `gallery` | A | Selecionar foto | nutrition-photo-ui.js:11 |
| `foodSearch` | A | Pesquisar alimento | nutrition-ui.js:849 |
| `repeat-last` | A | Repetir última refeição | nutrition-ui.js:850 |
| `muaySvg` | A | Muay Thai no calendário mensal | calendar.js:37 |
| `cardioSvg` | B | Cardio no calendário mensal. Diverge do tênis no Início | calendar.js:38 |
| `freeSvg` | C | Treino livre e qualquer bloco sem glifo, inclusive desconhecido | calendar.js:39 |
| `mat-open` | A | Abrir Modo Tatame em tela cheia. Preservar Tatame | app.js:1956 |
| `rest` | B | Duração do descanso no bloco. Pausa estática pode sugerir pausar agora | app.js:2415 |
| `bodyBtnIcon` | A | Filtrar por região corporal | app.js:1823 |
| `EXPAND_CHEVRON` | A | Detalhes de alimentação | nutrition-ui.js:70 |

### Muay Thai · 2

| Identificador | Classe | Associação e orientação | Fonte |
|---|---|---|---|
| `ladder` | A | Progressão de repetições 1 → 10 | muay.js:1432–1437 |
| `ladderDesc` | A | Regressão de repetições 10 → 1 | muay.js:1432–1437 |
