# Forja • Mapa de execução unilateral

Analisei 114 identificadores distintos das fichas A–D em [data.js](https://github.com/christianhpo-star/Academia_app/blob/main/data.js) e [flex.js](https://github.com/christianhpo-star/Academia_app/blob/main/flex.js). Conferi o registro por lado em [unilateral-sets.js](https://github.com/christianhpo-star/Academia_app/blob/main/unilateral-sets.js). Este recorte cobre o catálogo estático. Exercícios personalizados ficam fora da contagem.

O critério é manter movimento, posição, apoio e equipamento. As classificações são propostas para o catálogo. Não houve teste físico das máquinas. Um par indica relação entre exercícios, sem pressupor equivalência de carga, séries ou histórico.

## Pares já cadastrados (3 IDs)

As duas entradas de extensora correspondem a `extensora-unilateral`. A mesa do treino C corresponde a `flexora-unilateral`. Os dois pares dependem de o aparelho admitir uso com uma perna.

- Cadeira extensora — `extensora`
- Cadeira extensora (alternativa) — `extensora-d`
- Mesa flexora — `flexora-c`

## Halteres • candidatos diretos (16 IDs)

Manter o banco, a inclinação e a posição. Exemplo de nome para o primeiro item — Supino reto unilateral com halter. No coice, conferir se o usuário já executa um lado por vez. Na remada apoiada, preservar o apoio do peito, que o cadastro genérico unilateral não especifica.

- Supino reto com halteres — `supino-halteres`
- Supino inclinado com halteres — `supino-inclinado`
- Desenvolvimento com halteres — `desenvolvimento-halter`
- Desenvolvimento sentado com halteres — `desenvolvimento-halter-sentado`
- Elevação lateral — `elevacao-lateral`
- Elevação lateral sentada com halteres — `elevacao-lateral-sentado`
- Elevação frontal com halteres — `elevacao-frontal-halteres`
- Rosca martelo — `rosca-martelo`
- Rosca inclinada com halteres — `rosca-inclinada-halter`
- Encolhimento de ombros com halteres — `encolhimento-halteres`
- Remada com peito apoiado — `remada-peito-apoiado`
- Tríceps coice com halter — `triceps-coice-halter`
- Crucifixo inclinado com halteres — `crucifixo-inclinado-halter`
- Crucifixo inverso com halteres — `crucifixo-inverso-halter`
- Crucifixo inverso no banco inclinado — `crucifixo-inverso-banco`
- Elevação em Y no banco inclinado — `elevacao-y-inclinada`

## Máquinas • confirmar o modelo (18 IDs)

Conferir braços independentes ou suporte do fabricante para uso com um membro. A flexora sentada precisa de variante própria. A panturrilha unilateral cadastrada usa halter e apoio. Na Scott, considerar apenas máquina compatível.

- Remada articulada — `remada-articulada`
- Supino na máquina — `supino-maquina`
- Supino inclinado na máquina — `supino-inclinado-maquina`
- Desenvolvimento de ombros na máquina — `desenvolvimento-maquina`
- Desenvolvimento de ombros na máquina · pegada neutra — `desenvolvimento-maquina-neutro`
- Elevação lateral na máquina — `elevacao-lateral-maquina`
- Voador (peck deck) — `voador`
- Voador inverso (peck deck) — `voador-inverso`
- Tríceps na máquina — `triceps-maquina`
- Rosca Scott — `rosca-scott`
- Leg press — `leg-press`
- Leg press horizontal — `leg-press-horizontal`
- Panturrilha no leg press — `panturrilha-leg`
- Panturrilha em pé — `panturrilha-em-pe`
- Panturrilha sentada na máquina — `panturrilha-sentada-maquina`
- Cadeira flexora sentada — `flexora-sentada`
- Cadeira abdutora — `abdutora`
- Cadeira adutora — `cadeira-adutora`

## Polia • verificar puxador e trajetória (15 IDs)

A estação pode ser a mesma. Conferir se há manopla individual e se a pegada permanece equivalente. Puxada unilateral e tríceps unilateral existentes são referências genéricas. Não vinculá-los automaticamente a todas as pegadas ou posições.

- Pulley frente · pegada aberta — `pulley-aberto`
- Pulley frente · pegada fechada — `pulley-fechado`
- Puxada alta · pegada neutra — `puxada-neutra`
- Remada baixa — `remada-baixa`
- Pullover na polia — `pullover-polia`
- Rosca direta na polia baixa — `rosca-polia-baixa`
- Crucifixo no cabo — `crucifixo-cabo`
- Crossover na polia alta — `crossover-polia`
- Crucifixo inverso na polia — `crucifixo-inverso-polia`
- Tríceps corda — `triceps-corda`
- Tríceps testa na polia — `triceps-testa`
- Tríceps francês na polia — `triceps-frances`
- Elevação frontal na polia — `elevacao-frontal-polia`
- Remada alta na polia com corda — `remada-alta-polia`
- Encolhimento de ombros na polia — `encolhimento-polia`

## Cadastros ambíguos (5 IDs)

Confirmar se a flexora é mesa ou cadeira e se a panturrilha é sentada ou em pé. Nos demais, identificar o implemento antes de decidir.

- Mesa ou cadeira flexora — `flexora-d`
- Panturrilha sentada/em pé — `panturrilha-banco`
- Remada alta — `remada-alta`
- Rosca inversa — `rosca-inversa`
- Remada cavalinho — `remada-cavalinho`

## Já registrados por membro (13 IDs)

Os dois IDs da elevação lateral na polia têm o mesmo nome e já são unilaterais. Preservar ambos os históricos. Búlgaro, passadas, subida e prancha lateral já distinguem lados pela própria execução.

- Remada unilateral com halter — `remada-unilateral-halter`
- Puxada unilateral na polia alta — `puxada-unilateral-polia`
- Elevação lateral unilateral na polia — `elevacao-lateral-polia`
- Elevação lateral unilateral na polia — `elevacao-lateral-unilateral-polia`
- Tríceps unilateral na polia — `triceps-unilateral-polia`
- Cadeira extensora unilateral — `extensora-unilateral`
- Mesa flexora unilateral — `flexora-unilateral`
- Panturrilha unilateral em pé — `panturrilha-unilateral-pe`
- Búlgaro com halteres — `bulgaro`
- Passada reversa — `passada-reversa`
- Subida em degrau baixo — `step-up-baixo`
- Passada lateral com halter — `passada-lateral-halter`
- Prancha lateral — `prancha-lateral`

## Revisar registro por lado (4 IDs)

Possível execução unilateral de origem. Estes IDs não aparecem na lista de membros de unilateral-sets.js. Conferir a execução antes de oferecer troca.

- Adução de quadril na polia — `aducao-polia`
- Abdução de quadril na polia — `abducao-polia`
- Extensão de quadril na polia — `gluteo-cabo`
- Flexora em pé na máquina — `flexora-em-pe`

## Direção ou alternância (5 IDs)

Os três primeiros distinguem direções. Os dois últimos alternam lados dentro da série. Manter separados da troca bilateral para unilateral.

- Pallof press na polia — `pallof-press`
- Flexão lateral do tronco na polia — `flexao-lateral-polia`
- Woodchop na polia (diagonal) — `woodchop-polia`
- Abdominal bicicleta alternado — `abdominal-bicicleta`
- Dead bug alternado — `dead-bug`

## Sem troca direta proposta (35 IDs)

Inclui movimentos com barra compartilhada, mudanças de base ou equilíbrio, exercícios de tronco e variações que exigem rever a técnica. Por exemplo, a ponte com uma perna mantém o solo, mas muda o apoio. A lista indica exclusão desta primeira proposta, sem afirmar impossibilidade de outras variações.

- Rosca direta · barra W — `rosca-w`
- Abdominal no solo (crunch) — `abdominal-solo`
- Supino reto com barra — `supino-barra`
- Abdominal inverso — `abdominal-inverso`
- Prancha abdominal (antebraços) — `prancha-frontal`
- Agachamento hack / máquina — `agachamento-hack`
- Agachamento livre — `agachamento-livre`
- Stiff / terra romeno — `stiff`
- Elevação pélvica — `elevacao-pelvica`
- Sumô na máquina — `sumo-maquina`
- Graviton · barra fixa assistida — `graviton-barra`
- Graviton · paralelas assistidas — `graviton-paralelas`
- Abdominal inclinado no banco — `abdominal-inclinado`
- Face pull — `face-pull`
- Supino canadense (declinado) com barra — `supino-canadense`
- Agachamento goblet — `agachamento-goblet`
- Agachamento no Smith — `agachamento-smith`
- Levantamento romeno com halteres — `terra-romeno-halter`
- Ponte de glúteos — `ponte-gluteo`
- Elevação pélvica na máquina — `hip-thrust-maquina`
- Pull-through na polia — `pull-through-polia`
- Encolhimento de ombros com barra — `encolhimento-barra`
- Encolhimento de ombros no Smith — `encolhimento-smith`
- Face pull com cotovelos altos — `face-pull-alto`
- Desenvolvimento de ombros com barra — `desenvolvimento-barra`
- Crucifixo inverso com elástico — `crucifixo-inverso-elastico`
- Face pull com elástico — `face-pull-elastico`
- Elevação em Y com elástico — `elevacao-y-elastico`
- Abdominal na polia — `abdominal-polia`
- Elevação de joelhos suspenso — `elevacao-joelhos-suspenso`
- Prancha abdominal com joelhos apoiados — `prancha-joelhos`
- Panturrilha em pé no Smith — `panturrilha-smith`
- Agachamento sumô com halter — `agachamento-sumo-halter`
- Extensão lombar no banco romano horizontal — `extensao-lombar-horizontal`
- Extensão de quadril no banco 45° — `extensao-lombar-45`
