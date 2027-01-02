# FORJA · Lote 2 · Compatibilidade de equipamentos

Base de revisão 6c6f6a9 com artes locais · 27/12/2026 · Gerar com `node scripts/audit_equipment.cjs --markdown`.

Fontes locais: data.js, flex.js, exercise-anatomy.js, exercise-visuals.js e docs/evidence-register.json. Regras de produto em training-equipment.js. A auditoria não altera registro, histórico, carga, execução ou elegibilidade clínica.

## Como ler o mapa

- 133 IDs, 81 recursos, 152 combinações. 17 exercícios têm mais de uma montagem. 30 IDs sem rótulo de equipamento ganharam requisitos separados do cadastro original.
- Dentro de uma montagem, todos os itens indicados por + são obrigatórios. OU separa alternativas completas. Recursos diferentes podem cumprir o mesmo ID em locais distintos. Uma montagem não pode combinar recursos de locais diferentes.
- Um par de halteres atende à necessidade de um halter, e dois estribos atendem à de um. As demais funções precisam ser confirmadas. Um banco regulável pode ter várias posições. Uma estação multifuncional pode oferecer várias capacidades. Registrar somente as efetivamente disponíveis.
- Máquina, Smith ou estação pressupõe configuração completa, carga utilizável e acessórios integrados. Pegadores removíveis e equipamentos livres são discriminados. Barra com anilhas representa a configuração carregável. Não fixa a carga inicial. Solo indica espaço livre adequado. O colchonete não é obrigatório.
- As montagens são hipóteses operacionais conservadoras. Confirmar a variante por exercício. Exemplo: em panturrilha-banco, validar se a execução é sentada ou em pé. Para exercícios com cabo, conferir pegador e altura. Carga opcional na ponte de glúteos não é exigida. A ausência de rótulo legado não implica peso corporal.
- As etiquetas da v4 são categorias de navegação. Máquinas não libera todas as máquinas. Barras não libera suportes ou polias. Banco não confirma todas as inclinações. Não substituir halter por kettlebell sem variante cadastrada. Equipamento não informa prontidão, domínio técnico ou restrição médica.

## Contrato para o próximo lote

1. Usar assess(id, items) para obter uma montagem atendida ou os grupos de itens faltantes. Não apresentar um grupo incompleto como alternativa válida.
2. Usar shortlist(location, sites, excludeIds) para sugerir IDs a confirmar. Locais aceitos: gym, home_equipment, home_none e mixed. Cada objeto gym ou home requer confirmed=true e items com chaves do dicionário. unavailableIds bloqueia um ID no local. excludeIds bloqueia globalmente, inclusive nas substituições.
3. Depois da confirmação por exercício ou lote visível, preencher confirmedIds por local. forPlanner revalida o inventário e devolve answers somente com status confirmed. Mesclar estes campos por último sobre as respostas de triagem vigentes. Passar todas as exclusões existentes na chamada. Nunca reutilizar uma autorização após mudança de local, equipamento ou restrição sem reconferência.
4. Em home_none, manter apenas a interseção com a lista de solo de consultive-onboarding.js. Enviar também excludeIds, pois o adaptador legado de solo não lê exerciseIds. Uma ficha parcial continua parcial. Nunca ativar automaticamente.

## Simulação com confirmação sintética

A terceira coluna mede os IDs autorizados após o filtro de acesso. A quarta conta candidatos e alternativas retornados pela simulação do Lote 1, com prioridade de panturrilha. Nenhuma coluna representa a quantidade prescrita.

| Cenário | Montagem atendida | Acesso | Candidatos CP2A | Resultado |
|---|---:|---:|---:|---|
| Somente solo | 9 | 7 | 5 | partial_draft |
| Solo e um halter | 12 | 12 | 10 | partial_draft |
| Solo e par de halteres | 21 | 21 | 15 | partial_draft |
| Solo, par e banco plano | 28 | 28 | 19 | review_draft |
| Solo, elástico e ancoragem | 12 | 12 | 7 | partial_draft |
| Todos os recursos | 133 | 133 | 65 | review_draft |

IDs de solo fora da lista atual de home_none: bird-dog, ponte-gluteo. Rever em conjunto com cobertura muscular antes de ampliar a lista.

## Matriz por exercício

| ID | Exercício | Rótulo original | Montagens completas | Padrão na simulação CP2A |
|---|---|---|---|---|
| abdominal-bicicleta | Abdominal bicicleta alternado | Solo / colchonete | Espaço livre no solo | — |
| abdominal-inclinado | Abdominal inclinado no banco | Banco abdominal inclinado | Banco abdominal inclinado | trunk |
| abdominal-inverso | Abdominal inverso | Solo / colchonete | Espaço livre no solo | trunk |
| abdominal-maquina | Abdominal na máquina | Máquina | Abdominal na máquina | trunk |
| abdominal-polia | Abdominal na polia | Polia alta / corda | Polia alta + Corda para polia + Espaço livre no solo | trunk |
| abdominal-solo | Abdominal no solo (crunch) | Solo / colchonete | Espaço livre no solo | trunk |
| abducao-polia | Abdução de quadril na polia | Polia | Polia baixa + Tornozeleira para polia | — |
| abdutora | Cadeira abdutora | Sem rótulo | Cadeira abdutora | — |
| abdutora-inclinada | Cadeira abdutora com tronco inclinado | Máquina | Cadeira abdutora | — |
| aducao-polia | Adução de quadril na polia | Polia | Polia baixa + Tornozeleira para polia | — |
| afundo-estatico | Afundo estático com halteres | Halteres | Par de halteres | knee |
| agachamento-goblet | Agachamento goblet | Halter | Um halter | knee |
| agachamento-hack | Agachamento hack / máquina | Sem rótulo | Hack squat | knee |
| agachamento-livre | Agachamento livre | Sem rótulo | Barra reta + Suporte de barra compatível com o movimento + Anilhas compatíveis | knee |
| agachamento-pendulo | Agachamento pêndulo | Máquina pêndulo | Máquina de agachamento pêndulo | knee |
| agachamento-smith | Agachamento no Smith | Máquina / barra guiada | Smith | knee |
| agachamento-sumo-halter | Agachamento sumô com halter | Halter | Um halter | knee |
| avanco-halteres | Avanço com halteres | Halteres | Par de halteres | knee |
| belt-squat | Belt squat (agachamento no cinto) | Máquina belt squat | Máquina belt squat | knee |
| bird-dog | Bird dog (quatro apoios) | Solo / colchonete | Espaço livre no solo | trunk |
| bulgaro | Búlgaro com halteres | Sem rótulo | Par de halteres + Banco plano **OU** Par de halteres + Degrau baixo estável | knee |
| cadeira-adutora | Cadeira adutora | Máquina | Cadeira adutora | — |
| crossover-polia | Crossover na polia alta | Polia | Duas polias altas opostas + Par de estribos | — |
| crucifixo-cabo | Crucifixo no cabo | Polia | Duas polias opostas à altura do peito + Par de estribos | — |
| crucifixo-inclinado-halter | Crucifixo inclinado com halteres | Halteres / banco inclinado | Banco inclinado + Par de halteres | — |
| crucifixo-inverso-banco | Crucifixo inverso no banco inclinado | Banco / halteres | Banco inclinado + Par de halteres | — |
| crucifixo-inverso-elastico | Crucifixo inverso com elástico | Elástico / casa | Elástico | — |
| crucifixo-inverso-halter | Crucifixo inverso com halteres | Halteres / banco | Banco plano + Par de halteres **OU** Banco inclinado + Par de halteres | — |
| crucifixo-inverso-polia | Crucifixo inverso na polia | Polia | Duas polias opostas à altura do peito + Par de estribos | — |
| dead-bug | Dead bug alternado | Solo / colchonete | Espaço livre no solo | trunk |
| desenvolvimento-barra | Desenvolvimento de ombros com barra | Barra / banco | Banco com encosto + Barra reta + Anilhas compatíveis + Suporte de barra compatível com o movimento | push |
| desenvolvimento-halter | Desenvolvimento com halteres | Halteres | Par de halteres | push |
| desenvolvimento-halter-sentado | Desenvolvimento sentado com halteres | Banco com encosto / halteres | Banco com encosto + Par de halteres | push |
| desenvolvimento-maquina | Desenvolvimento de ombros na máquina | Máquina | Desenvolvimento na máquina | push |
| desenvolvimento-maquina-neutro | Desenvolvimento de ombros na máquina · pegada neutra | Máquina | Desenvolvimento com pegada neutra na máquina | push |
| elevacao-frontal-halteres | Elevação frontal com halteres | Halteres | Par de halteres | — |
| elevacao-frontal-polia | Elevação frontal na polia | Polia | Polia baixa + Estribo | — |
| elevacao-joelhos-suspenso | Elevação de joelhos suspenso | Barra / apoio | Barra fixa **OU** Apoios suspensos para elevação de joelhos | trunk |
| elevacao-lateral | Elevação lateral | Sem rótulo | Par de halteres | — |
| elevacao-lateral-maquina | Elevação lateral na máquina | Máquina | Máquina de elevação lateral | — |
| elevacao-lateral-polia | Elevação lateral unilateral na polia | Polia | Polia baixa + Estribo | — |
| elevacao-lateral-sentado | Elevação lateral sentada com halteres | Banco / halteres | Banco plano + Par de halteres **OU** Banco com encosto + Par de halteres | — |
| elevacao-lateral-unilateral-polia | Elevação lateral unilateral na polia | Polia baixa | Polia baixa + Estribo | — |
| elevacao-pelvica | Elevação pélvica | Sem rótulo | Banco plano + Barra reta + Anilhas compatíveis | hip |
| elevacao-y-elastico | Elevação em Y com elástico | Elástico / casa | Elástico | — |
| elevacao-y-inclinada | Elevação em Y no banco inclinado | Banco inclinado / halteres | Banco inclinado + Par de halteres | — |
| encolhimento-barra | Encolhimento de ombros com barra | Barra | Barra reta + Anilhas compatíveis | — |
| encolhimento-halteres | Encolhimento de ombros com halteres | Halteres | Par de halteres | — |
| encolhimento-polia | Encolhimento de ombros na polia | Polia baixa | Polia baixa + Barra reta de polia | — |
| encolhimento-smith | Encolhimento de ombros no Smith | Barra guiada | Smith | — |
| extensao-lombar-45 | Extensão de quadril no banco 45° | Banco 45° | Banco de extensão 45° | — |
| extensao-lombar-horizontal | Extensão lombar no banco romano horizontal | Banco romano horizontal / mesa extensora | Banco romano horizontal | — |
| extensao-lombar-maquina | Extensão lombar na máquina | Máquina | Máquina de extensão lombar | — |
| extensora | Cadeira extensora | Sem rótulo | Cadeira extensora | — |
| extensora-d | Cadeira extensora (alternativa) | Sem rótulo | Cadeira extensora | — |
| extensora-unilateral | Cadeira extensora unilateral | Máquina | Extensora com configuração unilateral | — |
| face-pull | Face pull | Polia | Polia à altura do rosto + Corda para polia | — |
| face-pull-alto | Face pull com cotovelos altos | Polia / corda | Polia à altura do rosto + Corda para polia | — |
| face-pull-elastico | Face pull com elástico | Elástico / casa | Elástico + Ancoragem para elástico na altura necessária | — |
| flexao-lateral-polia | Flexão lateral do tronco na polia | Polia | Polia baixa + Estribo | — |
| flexora-c | Mesa flexora | Sem rótulo | Mesa flexora | — |
| flexora-d | Mesa ou cadeira flexora | Sem rótulo | Mesa flexora **OU** Cadeira flexora | — |
| flexora-em-pe | Flexora em pé na máquina | Máquina | Flexora em pé | — |
| flexora-sentada | Cadeira flexora sentada | Máquina | Cadeira flexora | — |
| flexora-unilateral | Mesa flexora unilateral | Máquina | Mesa flexora com configuração unilateral | — |
| gluteo-cabo | Extensão de quadril na polia | Polia | Polia baixa + Tornozeleira para polia | — |
| gluteo-coice-maquina | Glúteo coice na máquina | Máquina | Máquina de glúteo coice | — |
| graviton-barra | Graviton · barra fixa assistida | Graviton / barra assistida | Graviton para barra fixa | pull |
| graviton-paralelas | Graviton · paralelas assistidas | Graviton / paralelas | Graviton para paralelas | — |
| hip-thrust-maquina | Elevação pélvica na máquina | Máquina | Máquina de elevação pélvica | hip |
| leg-press | Leg press | Sem rótulo | Leg press inclinado | knee |
| leg-press-horizontal | Leg press horizontal | Máquina | Leg press horizontal | knee |
| mergulho-maquina | Tríceps mergulho na máquina | Máquina | Máquina de mergulho sentado | — |
| pallof-press | Pallof press na polia | Polia | Polia à altura do peito + Estribo | — |
| panturrilha-banco | Panturrilha sentada/em pé | Sem rótulo | Banco plano + Um halter **OU** Par de halteres + Degrau baixo estável | calf |
| panturrilha-em-pe | Panturrilha em pé | Máquina | Panturrilha em pé na máquina | calf |
| panturrilha-hack | Panturrilha no hack | Máquina hack | Hack habilitado para panturrilha | calf |
| panturrilha-leg | Panturrilha no leg press | Sem rótulo | Leg press habilitado para panturrilha | calf |
| panturrilha-sentada-maquina | Panturrilha sentada na máquina | Máquina | Panturrilha sentada na máquina | calf |
| panturrilha-smith | Panturrilha em pé no Smith | Barra guiada | Smith + Degrau baixo estável | calf |
| panturrilha-unilateral-pe | Panturrilha unilateral em pé | Halter / apoio | Um halter + Apoio fixo | calf |
| passada-lateral-halter | Passada lateral com halter | Halteres | Um halter | knee |
| passada-reversa | Passada reversa | Halteres | Par de halteres | knee |
| ponte-gluteo | Ponte de glúteos | Solo / peso | Espaço livre no solo | hip |
| prancha-frontal | Prancha abdominal (antebraços) | Solo / colchonete | Espaço livre no solo | trunk |
| prancha-joelhos | Prancha abdominal com joelhos apoiados | Solo / colchonete | Espaço livre no solo | trunk |
| prancha-lateral | Prancha lateral | Solo / colchonete | Espaço livre no solo | — |
| pull-through-polia | Pull-through na polia | Polia | Polia baixa + Corda para polia | hip |
| pulley-aberto | Pulley frente · pegada aberta | Sem rótulo | Estação de puxada alta com contenção das coxas + Barra longa de puxada | pull |
| pulley-fechado | Pulley frente · pegada fechada | Sem rótulo | Estação de puxada alta com contenção das coxas + Triângulo **OU** Estação de puxada alta com contenção das coxas + Barra reta de polia | pull |
| pullover-maquina | Pullover na máquina | Máquina | Pullover na máquina | — |
| pullover-polia | Pullover na polia | Polia | Polia alta + Barra reta de polia **OU** Polia alta + Corda para polia | — |
| puxada-articulada | Puxada alta na máquina articulada | Máquina articulada | Puxada alta na máquina articulada | pull |
| puxada-estribo | Puxada alta com estribo | Polia alta / estribo | Estação de puxada alta com contenção das coxas + Estribo | pull |
| puxada-neutra | Puxada alta · pegada neutra | Polia | Estação de puxada alta com contenção das coxas + Pegador neutro de puxada **OU** Estação de puxada alta com contenção das coxas + Triângulo | pull |
| puxada-unilateral-polia | Puxada unilateral na polia alta | Polia | Polia alta + Estribo | pull |
| remada-alta | Remada alta | Sem rótulo | Barra W + Anilhas compatíveis **OU** Barra reta + Anilhas compatíveis | — |
| remada-alta-polia | Remada alta na polia com corda | Polia | Polia baixa + Corda para polia | — |
| remada-articulada | Remada articulada | Máquina | Remada articulada | pull |
| remada-baixa | Remada baixa | Sem rótulo | Remada baixa com apoio dos pés + Triângulo **OU** Remada baixa com apoio dos pés + Barra reta de polia | pull |
| remada-baixa-triangulo | Remada baixa com triângulo | Polia baixa / triângulo | Remada baixa com apoio dos pés + Triângulo | pull |
| remada-cavalinho | Remada cavalinho | Sem rótulo | Estação de remada cavalinho **OU** Ancoragem de barra T + Barra reta + Anilhas compatíveis + Pegador da barra T | pull |
| remada-curvada-pronada | Remada curvada com barra · pegada pronada | Barra reta | Barra reta + Anilhas compatíveis | pull |
| remada-peito-apoiado | Remada com peito apoiado | Banco inclinado / halteres | Banco inclinado + Par de halteres | pull |
| remada-unilateral-halter | Remada unilateral com halter | Halteres | Banco plano + Um halter | pull |
| rosca-inclinada-halter | Rosca inclinada com halteres | Halteres / banco inclinado | Banco inclinado + Par de halteres | — |
| rosca-inversa | Rosca inversa | Sem rótulo | Barra W + Anilhas compatíveis **OU** Barra reta + Anilhas compatíveis | — |
| rosca-maquina | Rosca bíceps na máquina | Máquina | Rosca bíceps na máquina | — |
| rosca-martelo | Rosca martelo | Sem rótulo | Par de halteres | — |
| rosca-polia-baixa | Rosca direta na polia baixa | Polia | Polia baixa + Barra reta de polia **OU** Polia baixa + Barra W de polia | — |
| rosca-scott | Rosca Scott | Máquina / barra | Máquina Scott **OU** Banco Scott + Barra W + Anilhas compatíveis **OU** Banco Scott + Barra reta + Anilhas compatíveis | — |
| rosca-w | Rosca direta · barra W | Sem rótulo | Barra W + Anilhas compatíveis | — |
| step-up-baixo | Subida em degrau baixo | Banco / degrau | Degrau baixo estável | knee |
| stiff | Stiff / terra romeno | Sem rótulo | Barra reta + Anilhas compatíveis | hip |
| sumo-maquina | Sumô na máquina | Sem rótulo | Máquina de agachamento sumô | knee |
| supino-barra | Supino reto com barra | Sem rótulo | Banco plano + Suporte de barra compatível com o movimento + Barra reta + Anilhas compatíveis | push |
| supino-canadense | Supino canadense (declinado) com barra | Barra / banco declinado | Banco declinado com fixação + Suporte de barra compatível com o movimento + Barra reta + Anilhas compatíveis | push |
| supino-declinado-maquina | Supino declinado na máquina | Máquina | Supino declinado na máquina | push |
| supino-halteres | Supino reto com halteres | Sem rótulo | Banco plano + Par de halteres | push |
| supino-inclinado | Supino inclinado com halteres | Sem rótulo | Banco inclinado + Par de halteres | push |
| supino-inclinado-maquina | Supino inclinado na máquina | Máquina | Supino inclinado na máquina | push |
| supino-maquina | Supino na máquina | Máquina | Supino reto na máquina | push |
| terra-romeno-halter | Levantamento romeno com halteres | Halteres | Par de halteres | hip |
| triceps-coice-halter | Tríceps coice com halter | Halteres | Banco plano + Um halter | — |
| triceps-corda | Tríceps corda | Sem rótulo | Polia alta + Corda para polia | — |
| triceps-frances | Tríceps francês na polia | Polia | Polia alta + Corda para polia **OU** Polia baixa + Corda para polia | — |
| triceps-maquina | Tríceps na máquina | Sem rótulo | Máquina de tríceps | — |
| triceps-polia-w | Tríceps na polia com barra W | Polia alta / barra W | Polia alta + Barra W de polia | — |
| triceps-testa | Tríceps testa na polia | Sem rótulo | Polia baixa + Barra W de polia **OU** Polia baixa + Corda para polia **OU** Banco plano + Polia baixa + Barra reta de polia | — |
| triceps-unilateral-polia | Tríceps unilateral na polia | Polia | Polia alta + Estribo | — |
| voador | Voador (peck deck) | Sem rótulo | Peck deck frontal | — |
| voador-inverso | Voador inverso (peck deck) | Máquina | Peck deck inverso | — |
| woodchop-polia | Woodchop na polia (diagonal) | Polia | Polia alta + Estribo | — |

## Dicionário de recursos

| Chave | Capacidade confirmada |
|---|---|
| floor | Espaço livre no solo |
| step | Degrau baixo estável |
| support | Apoio fixo |
| bench | Banco plano |
| incline | Banco inclinado |
| seated | Banco com encosto |
| decline | Banco declinado com fixação |
| absBench | Banco abdominal inclinado |
| roman45 | Banco de extensão 45° |
| roman | Banco romano horizontal |
| scottBench | Banco Scott |
| dumbbell | Um halter |
| pair | Par de halteres |
| bar | Barra reta |
| ez | Barra W |
| plates | Anilhas compatíveis |
| rack | Suporte de barra compatível com o movimento |
| landmine | Ancoragem de barra T |
| tHandle | Pegador da barra T |
| band | Elástico |
| anchor | Ancoragem para elástico na altura necessária |
| low | Polia baixa |
| high | Polia alta |
| mid | Polia à altura do peito |
| face | Polia à altura do rosto |
| twinHigh | Duas polias altas opostas |
| twinMid | Duas polias opostas à altura do peito |
| rope | Corda para polia |
| ankle | Tornozeleira para polia |
| handle | Estribo |
| handles | Par de estribos |
| triangle | Triângulo |
| cableBar | Barra reta de polia |
| cableEZ | Barra W de polia |
| wide | Barra longa de puxada |
| neutral | Pegador neutro de puxada |
| lat | Estação de puxada alta com contenção das coxas |
| row | Remada baixa com apoio dos pés |
| hang | Barra fixa |
| captain | Apoios suspensos para elevação de joelhos |
| smith | Smith |
| hack | Hack squat |
| hackCalf | Hack habilitado para panturrilha |
| leg | Leg press inclinado |
| legHorizontal | Leg press horizontal |
| legCalf | Leg press habilitado para panturrilha |
| abductor | Cadeira abdutora |
| adductor | Cadeira adutora |
| sumo | Máquina de agachamento sumô |
| ext | Cadeira extensora |
| extOne | Extensora com configuração unilateral |
| prone | Mesa flexora |
| proneOne | Mesa flexora com configuração unilateral |
| flexSeated | Cadeira flexora |
| flexStanding | Flexora em pé |
| calfStanding | Panturrilha em pé na máquina |
| calfSeated | Panturrilha sentada na máquina |
| hip | Máquina de elevação pélvica |
| press | Supino reto na máquina |
| inclinePress | Supino inclinado na máquina |
| shoulder | Desenvolvimento na máquina |
| neutralShoulder | Desenvolvimento com pegada neutra na máquina |
| lateral | Máquina de elevação lateral |
| pec | Peck deck frontal |
| rear | Peck deck inverso |
| assistedPull | Graviton para barra fixa |
| assistedDip | Graviton para paralelas |
| leverRow | Remada articulada |
| tRow | Estação de remada cavalinho |
| scott | Máquina Scott |
| triceps | Máquina de tríceps |
| leverPulldown | Puxada alta na máquina articulada |
| pulloverMachine | Pullover na máquina |
| abMachine | Abdominal na máquina |
| curlMachine | Rosca bíceps na máquina |
| declinePress | Supino declinado na máquina |
| dipMachine | Máquina de mergulho sentado |
| pendulum | Máquina de agachamento pêndulo |
| beltSquat | Máquina belt squat |
| gluteKickMachine | Máquina de glúteo coice |
| lumbarMachine | Máquina de extensão lombar |

## Pendências visuais para o Antigravity

12 imagens iniciais compartilhadas por 37 exercícios. Uso compartilhado não comprova erro. Verificar rosca-w e crucifixo-inverso-polia. As novas artes de triceps-testa mostram polia baixa em pé com barra W ou corda. A alternativa deitada com barra reta permanece sem prévia específica. A imagem não participa da decisão de acesso.

- abdominal-inclinado · abdominal-maquina
- crucifixo-inverso-banco · crucifixo-inverso-halter
- desenvolvimento-barra · desenvolvimento-halter · desenvolvimento-halter-sentado · desenvolvimento-maquina · desenvolvimento-maquina-neutro
- elevacao-lateral · elevacao-lateral-maquina · elevacao-lateral-sentado · elevacao-lateral-unilateral-polia
- encolhimento-barra · encolhimento-halteres · encolhimento-polia · encolhimento-smith
- extensora · extensora-d · extensora-unilateral
- face-pull · face-pull-alto · face-pull-elastico
- flexora-c · flexora-d
- panturrilha-em-pe · panturrilha-hack · panturrilha-leg · panturrilha-smith
- pulley-aberto · pulley-fechado · puxada-estribo · puxada-neutra
- remada-baixa · remada-baixa-triangulo
- triceps-corda · triceps-polia-w

## Verificação

Executar `node --test tests/training-equipment.test.cjs tests/training-catalog.test.cjs`. Consultar `node scripts/audit_equipment.cjs --json` para a matriz estruturada.
