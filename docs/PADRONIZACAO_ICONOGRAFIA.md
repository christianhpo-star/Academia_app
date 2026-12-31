# Padronização de Iconografia e Elementos Visuais — FORJA

> Registro vivo do mapeamento oficial de ícones, badges e cores semânticas usados em cada contexto do FORJA.
> **Regra:** antes de criar um ícone novo, confira este mapa, `FI_PATHS` em `app.js` e a biblioteca `christianhpo-star/contrapelo-edulab` (`assets/forja/svg/`).

## 1. Paleta Semântica (Dark & Light)

| Papel | Dark (`:root`) | Light (`html[data-theme="light"]`) | Onde usar |
| --- | --- | --- | --- |
| **Marca (primária)** | `--brand: #A61E22` / `--brand-light: #F2797D` | `--brand: #A61E22` / `--brand-light: #A61E22` | CTAs, aba ativa, série em edição, eyebrow, recomendação, botão ativo da barra rápida |
| **Superfície / borda da marca** | `--brand-tint: #3C2021` / `--brand-border: #B95255` | `rgba(166,30,34,.1)` / `#B95255` | Fundos de badge ativo e destaque suave |
| **Concluído / sucesso** | `--lime: #8BD6A5` | `--lime: #1E7A46` | Séries concluídas (`S1`…`S5`), dias ativos de musculação no calendário |
| **Aquecimento / atenção** | `--orange: #F2C36B` | `--orange: #9E6200` | Séries de aquecimento (`W`), cardio no calendário |
| **Muay Thai** | `--blue: #9BD0FF` | `--blue: #A61E22` (calendário) / `#1D5FA8` (geral) | Sessões de Muay Thai no calendário e detalhes |
| **Neutro / pendente** | `--muted: #C7BEB7` | `--muted: #554D45` | Séries pendentes, labels secundários |

## 2. Mapeamento por Contexto / Situação

| Situação | Ícone / Badge oficial | Origem | Cor semântica | Estado |
| --- | --- | --- | --- | --- |
| **Bloco de treino (A–E)** | Badge quadrado arredondado `A`–`E` (`skewX(-12)`) | `svgs-forja/bloco-a.svg`–`bloco-e.svg` (`blockIcon`) | `--brand` / `--lime` (calendário) | ✅ Aplicado |
| **Série efetiva (`S1`–`S5`, `S6`+)** | Badge quadrado arredondado `S1`–`S5` (`skewX(-12)`) | `svgs-forja/serie-s1.svg`–`serie-s5.svg` (`seriesBadge`) | Ativa: `--brand-light` · Concluída: `--lime` · Pendente: `--muted` | ✅ Aplicado |
| **Série de aquecimento** | Badge quadrado arredondado `W` (`skewX(-12)`) | `seriesBadge(i, true)` | `--orange` | ✅ Aplicado |
| **Registro de série (SVG + CSS puro)** | `.forja-set-live` (`is-executing` ↔ `is-logged`) | AI Studio `forjaMicroInteractions.ts` (`serie-execucao-registro`) | Ativa: `--brand-light`/`#A61E22` · Registrada: `#8BD6A5`/`#247A4B` | ✅ Aplicado |
| **Carga / Peso (`kg`)** | `FI_PATHS.carga` | AI Studio `forjaIcons.ts` (`carga-exercicio`) | `--brand-light` | ✅ Aplicado |
| **Repetições (`reps`)** | `FI_PATHS.repeat` | AI Studio `forjaIcons.ts` (`repeticoes-exercicio`) | `--brand-light` | ✅ Aplicado |
| **Drop set (`+ Drop` / `Drop N`)** | `FI_PATHS.drop` | AI Studio `forjaIcons.ts` (`serie-dropset`) | `--brand-light` | ✅ Aplicado |
| **Biset** | `FI_PATHS.biset` | AI Studio `forjaIcons.ts` (`superset-elo`) | `--brand-light` | ✅ Aplicado |
| **Meta de séries (`X séries`) / ícone oficial de série** | Badge quadrado arredondado `S` itálico (`FI_PATHS.seriesFeitas` / `MUAY_ICONS.seriesFeitas`, mesma geometria de `seriesBadge()`) | Padrão oficial confirmado pelo usuário (26/12/2026) | `--brand` (claro) / `--brand-light` (escuro) | ✅ Obrigatório em **todo** lugar que represente série (nunca usar lista de barras genérica nem texto sem ícone) |
| **Barra rápida · Histórico** | `FI_PATHS.graficoEx` | AI Studio `forjaIcons.ts` (`grafico-exercicio`) | Ativo: `--brand-light` | ✅ Aplicado |
| **Barra rápida · Anilhas** | `FI_PATHS.anilhas` | AI Studio `forjaIcons.ts` (`calculadora-anilhas`) | Ativo: `--brand-light` | ✅ Aplicado |
| **Barra rápida · Ajuste fixo** | `FI_PATHS.pinNota` | AI Studio `forjaIcons.ts` (`pin-nota`) | Ativo: `--brand-light` | ✅ Aplicado |
| **Subir carga (recomendação)** | `FI_PATHS.progressoCarga` + botão `Usar X kg` | AI Studio `forjaIcons.ts` (`ui-progresso-carga`) | `--brand` / `--brand-light` | ✅ Aplicado |
| **Como executar (demonstração 3D)** | `FI_PATHS.duvidaExec` | AI Studio `forjaIcons.ts` (`duvida-execucao`) | `--brand-light` | ✅ Aplicado |
| **Referência anterior · Carga** | `FI_PATHS.histCarga` | AI Studio `forjaIcons.ts` (`historico-carga`) | `--brand-light` | ✅ Aplicado |
| **Referência anterior · Reps** | `FI_PATHS.histReps` | AI Studio `forjaIcons.ts` (`historico-repeticoes`) | `--brand-light` | ✅ Aplicado |
| **Referência anterior · RIR** | `FI_PATHS.rirGauge` | `app.js` (Lucide 24×24) | `--brand-light` | ✅ Aplicado |
| **Expandir / recolher seção** | `FI_PATHS.expandSec` | AI Studio `forjaIcons.ts` (`expandir-secao`) | Ativo: `--brand-light` · Inativo: `--muted` | ✅ Aplicado |
| **Expandir card / tela cheia** | `FI_PATHS.expandCard` | AI Studio `forjaIcons.ts` (`expandir-card`) | `--brand-light` | ✅ Disponível |
| **Série bloqueada (sequencial)** | `FI_PATHS.lock` | `app.js` (Lucide 24×24) | `--muted` | ✅ Aplicado |
| **Substituir exercícios** | `FI_PATHS.swapEx` | Fornecido pelo usuário (SVG 24×24) | `--brand-light` | ✅ Aplicado |
| **Adicionar séries** | `FI_PATHS.addSet` | Fornecido pelo usuário (SVG 24×24) | `--brand-light` | ✅ Aplicado |
| **Retirar última série** | `FI_PATHS.removeSet` | Padrão B Duotone (par de `addSet`) | `--brand-light` | ✅ Aplicado |
| **Retirar exercício** | `FI_PATHS.removeEx` | Fornecido pelo usuário (SVG 24×24) | `--brand-light` | ✅ Aplicado |
| **Ajustar treino** | `FI_PATHS.adjustTrain` | Fornecido pelo usuário (SVG 24×24) | `--brand-light` | ✅ Aplicado |
| **Ordenar treino** | `FI_PATHS.sortTrain` | Fornecido pelo usuário (SVG 24×24) | `--brand-light` | ✅ Aplicado |
| **Adicionar exercício** | `FI_PATHS.addEx` | Fornecido pelo usuário (SVG 24×24) | `--brand-light` | ✅ Aplicado |
| **Adicionar DropSet (D+)** | `FI_PATHS.addDrop` | FORJA LAB (`adicionar-dropset`) | `--brand-light` | ✅ Aplicado (botão `+ Drop`) |
| **Próximo** | `FI_PATHS.next` | FORJA LAB (`proximo`) | `--brand-light` | 📦 Na biblioteca |
| **Próximo (botão retangular)** | `FI_PATHS.nextBtn` | FORJA LAB (`proximo-botao`) | `--brand-light` | 📦 Na biblioteca |
| **Anterior** | `FI_PATHS.prev` | FORJA LAB (`anterior`) | `--brand-light` | 📦 Na biblioteca |
| **Anterior (botão retangular)** | `FI_PATHS.prevBtn` | FORJA LAB (`anterior-botao`) | `--brand-light` | 📦 Na biblioteca |
| **Adicionar Cardio** | `FI_PATHS.addCardio` | FORJA LAB (`adicionar-cardio`) | `--brand-light` | ✅ Aplicado (`focus-cardio` e `cardio-add`) |
| **Iniciar treino** | `FI_PATHS.startTrain` | FORJA LAB (`iniciar-treino`) | `--text` / branco no CTA | ✅ Aplicado (Home e Treinos) |
| **Pausar** | `FI_PATHS.pauseTrain` | FORJA LAB (`pausar-treino`) | `--brand-light` | 📦 Na biblioteca |
| **Alerta · Duas variantes na sessão** | `FI_PATHS.variantAlert` | FORJA LAB (`alerta-variantes-exercicio`) | `--orange` | 📦 Na biblioteca |
| **Outros blocos (aptos)** | `FI_PATHS.otherBlocks` | FORJA LAB (`outros-blocos`) | `--brand-light` | 📦 Na biblioteca |
| **Treino livre (sem ficha)** | `FI_PATHS.freeTrain` | FORJA LAB (`treino-livre`) | `--brand-light` | 📦 Na biblioteca |
| **Continuar Muay Thai** | `FI_PATHS.resumeMuay` | FORJA LAB (`continuar-muay`) | `--blue` / `--brand-light` | 📦 Na biblioteca |
| **Todos os treinos (resumo)** | `FI_PATHS.allWorkouts` | FORJA LAB (`todos-os-treinos`) | `--brand-light` | 📦 Na biblioteca |
| **Registrar peso** | `FI_PATHS.logWeight` | FORJA LAB (`registrar-peso`) | `--brand-light` | 📦 Na biblioteca |
| **Evolução na esteira** | `FI_PATHS.treadmillEvo` | FORJA LAB (`evolucao-esteira`) | `--brand-light` | 📦 Na biblioteca |
| **Constância e volume** | `FI_PATHS.consistencyVol` | FORJA LAB (`constancia-volume`) | `--brand-light` | 📦 Na biblioteca |
| **Escolher ou criar** | `FI_PATHS.chooseOrCreate` | FORJA LAB (`escolher-ou-criar`) | `--brand-light` | 📦 Na biblioteca |
| **Calendário · Musculação** | Badge `A`–`E` (`blockSvg`) | `calendar.js` | `--lime` | ✅ Aplicado |
| **Calendário · Treino livre** | `freeSvg` (haltere) | `calendar.js` | `--lime` | ✅ Aplicado |
| **Calendário · Muay Thai** | `muaySvg` (luva) | `calendar.js` | `--blue` (dark) / `#A61E22` (light) | ✅ Aplicado |
| **Ampliar mapa muscular (abrir ↔ fechar)** | `.forja-map-toggle` (SVG + CSS puro) | FORJA LAB (`ampliar-mapa-muscular`) | Aberto: `--brand` / `--brand-light` | ✅ Aplicado (barra visual do exercício) |
| **Ampliar execução (abrir ↔ fechar)** | `.forja-exec-toggle` (SVG + CSS puro) | FORJA LAB (`ampliar-execucao-exercicio`) | Aberto: `#2563EB` / `#9BD0FF` | ✅ Aplicado (barra visual do exercício) |
| **Calendário · Cardio** | `cardioSvg` (pulso) | `calendar.js` | `#f6b96c` (dark) / `#9A5B00` (light) | ✅ Aplicado |
| **Refeição · Café da manhã** | `MEAL_SYMBOLS.breakfast` | AI Studio `forjaIcons.ts` (`cafe-da-manha`) | `currentColor` | ✅ Aplicado (Início e Alimentação) |
| **Refeição · Almoço** | `MEAL_SYMBOLS.lunch` | AI Studio `forjaIcons.ts` (`almoco`) | `currentColor` | ✅ Aplicado (Início e Alimentação) |
| **Refeição · Lanche** | `MEAL_SYMBOLS.snack` | AI Studio `forjaIcons.ts` (`lanche`) | `currentColor` | ✅ Aplicado (Início e Alimentação) |
| **Refeição · Jantar** | `MEAL_SYMBOLS.dinner` | AI Studio `forjaIcons.ts` (`jantar`) | `currentColor` | ✅ Aplicado (Início e Alimentação) |
| **Refeição · Ceia** | `MEAL_SYMBOLS.supper` | AI Studio `forjaIcons.ts` (`ceia`) | `currentColor` | ✅ Aplicado (Alimentação) |
| **Muay Thai · Golpes (9 ícones)** | `STRIKE_MEDIA` (`muay-jab`, `muay-direto`, `muay-cruzado`, `muay-upper`, `muay-teep`, `muay-chute`, `muay-joelho`, `muay-cotovelo`, `muay-bloqueio`) | Prancha 3×3 FORJA LAB (`assets/muay/strikes/*.webp`, transparentes 256×256; cópias PNG em `svgs-forja/muay-golpes-png/`) | Paleta `#F3EDE3` / `#9BD0FF` / `#A61E22` (`is-mirror` para `E`) | ✅ Aplicado (`muay.js`) |

## 3. Regras de Densidade e Memória Associativa
1. **Reúso obrigatório entre abas:** sempre que outra aba (Home, Treinos, Ficha completa, Histórico, Evolução, Muay Thai) representar o mesmo conceito, **reutilize o mesmo ícone de `FI_PATHS`** (`startTrain` para iniciar, `addCardio` para cardio, `seriesFeitas` + `repeat` para metadados `séries × reps`, `addSet`/`removeSet` para ajustar séries, `swapEx` para substituir, `removeEx` para retirar).
2. Recomendações (`Subir carga`, `Manter`, etc.) iniciam **recolhidas por padrão** no modo focado, com ação rápida **`Usar X kg`** na própria linha quando `increase`. O alerta `Confirme mais uma sessão` (`reco.level === 'confirm'`) fica oculto na UI.
3. Painéis auxiliares (`Histórico`, `Anilhas`, `Ajuste`, `Mapa muscular`, carrossel de substituição inline) são **limpos ao iniciar, cancelar, finalizar ou resetar** uma sessão.
4. O drawer de histórico do exercício mostra **no máximo as últimas 3 sessões** + link para a aba **Histórico** (histórico completo).
5. Não repetir métricas já visíveis em outra região (ex.: contagem de séries em `session-live-kpis` vs `focus-progress-label`, ou *"Última sessão"* dentro da recomendação quando já está na referência de cada série).


## 4. Atualizações Oficiais — Fechamento 1.0.31 (26/12/2026)

### 4.1 Ícones Opção B de Interface (`assets/brand/ui-*.webp`, 13/13)
WebP `128×128` com fundo transparente (limiar recalibrado para tema claro/escuro), `26,4 + 10,3 KB`.

| Situação | Arquivo | Onde é usado | Estado |
| --- | --- | --- | --- |
| **Movimento diário** | `ui-movimento-diario.webp` | Faixa de passos (Hoje) + card recolhido e título expandido (Evolução) | ✅ Aplicado |
| **Meu corpo** | `ui-meu-corpo.webp` | Card recolhido e título expandido (Evolução) | ✅ Aplicado |
| **Mapa muscular** | `ui-mapa-muscular.webp` | Card recolhido e título expandido (Evolução) | ✅ Aplicado |
| **Força por exercício** | `ui-forca-exercicio.webp` | Card recolhido e título expandido (Evolução) | ✅ Aplicado |
| **Calorias vs. meta (kcal)** | `ui-calorias-metas.webp` | Card recolhido e título expandido (Evolução) | ✅ Aplicado |
| **Conta e nuvem** | `ui-conta-nuvem.webp` | Ajustes → Pessoal | ✅ Aplicado |
| **Perfil e objetivos** | `ui-perfil-objetivos.webp` | Ajustes → Pessoal | ✅ Aplicado |
| **Lembretes / Notificações** | `ui-lembretes.webp` | Ajustes → Pessoal | ✅ Aplicado |
| **Rotina diária** | `ui-rotina-diaria.webp` | Ajustes → Pessoal | ✅ Aplicado |
| **Health Connect** | `ui-health-connect.webp` | Ajustes → Saúde | ✅ Aplicado |
| **Sincronização automática** | `ui-sincronizacao-automatica.webp` | Ajustes → Saúde | ✅ Aplicado |
| **Base científica** | `ui-base-cientifica.webp` | Ajustes → Aplicativo | ✅ Aplicado |
| **Sobre e Privacidade** | `ui-sobre-privacidade.webp` | Ajustes → Aplicativo | ✅ Aplicado |

### 4.2 Categorias de Alimentos 3D (`assets/foods/cat-*.webp`, 12/12)
WebP `160×160` (`15,7 KB` no total), aplicados em `nutrition-ui.js` (`foodCategoryImage()`) **apenas quando o alimento não possui foto real verificada (`food.image`)**:
`cat-bebidas`, `cat-carboidratos`, `cat-doces`, `cat-frutas`, `cat-gorduras`, `cat-laticinios`, `cat-paes-massas`, `cat-peixes`, `cat-proteinas`, `cat-refeicoes`, `cat-suplementos`, `cat-vegetais`.

### 4.3 Correções da Auditoria de Ícones (`AUDITORIA_ICONES.md` · 7 conflitos + 3 quebra-galhos)

| Conflito corrigido | Escolha oficial aplicada | Arquivo |
| --- | --- | --- |
| `flame` abrindo Muay Thai | `FI_PATHS.glove` (`flame` fica exclusivo para `kcal`) | `app.js` |
| `escadaCardio` em elíptico / outro cardio | `EMBLEM_PATHS.inicioCardio` quando não há emblema específico | `app.js` |
| `repeat` em **Repetir treino** | `FI_PATHS.replay` (`repeat` fica exclusivo para repetições) | `app.js` |
| `arrowUpRight` em **Compartilhar** | `FI_PATHS.shareNodes` (3 pontos conectados) | `app.js` |
| `pesoMeta` no **Peso atual** (Hoje) | `FI_PATHS.scale` (`pesoMeta` fica para metas) | `app.js` |
| `MUAY_ICONS.endurance` em **BPM** | `MUAY_ICONS.heartPulse` | `muay.js` |
| `MUAY_ICONS.seriesFeitas` em **nº de exercícios** | `MUAY_ICONS.list` (`seriesFeitas`/`S` ficam exclusivos para séries) | `muay.js` |
| Bloco desconhecido como **treino livre** | `FREE` separado de IDs desconhecidos/legados (`calendar-svg--neutral`) | `calendar.js` |
| Gota/atividade em **Calorias** e **`bodyFat`** | `flame` para Calorias e `body` (silhueta) para `bodyFat` | `health-session-ui.js` |
| Atalho **Backup e exportação** redundante no Histórico | Removido de `renderHistory()` (mantido em Ajustes → Dados e Backup) | `app.js` |

### 4.4 Cobertura de Guias 3D (`assets/exercises/*.webp`)
- **Musculação:** `123 / 123` (100% — Blocos A: `41`, B: `39`, C: `21`, D: `22`) em `exercise-visuals.js`.
- **Muay em casa:** `44 / 44` (100%) em `muay-visuals.js`.
- **Compartilhamento Muay ↔ Musculação:** `MUAY_SHARED_EXERCISES` (`plank`, `side-plank`, `dead-bug`, `bird-dog`, `bridge`, `calf`, `reverse-lunge → passada-reversa`) em `muscle-map.js`, sem dupla contagem no mesmo dia.

### 4.5 Regra Oficial de Lados do Corpo e Séries (Obrigatório em todo o app)

| Conceito / Situação | Ícone oficial | Quando usar | Regra de texto |
| --- | --- | --- | --- |
| **Série (meta / badge / cabeçalho)** | Badge quadrado arredondado com **`S` itálico** (`FI_PATHS.seriesFeitas` / `MUAY_ICONS.seriesFeitas` / `seriesBadge()`) | **Sempre** que representar série (`[S] 4`, `[W]`, `[S1]`, `[S2]`…) | **Não** escrever `"série"`/`"séries"` ao lado do ícone (usar `aria-label` para leitores de tela) |
| **Repetições / tempo** | `FI_PATHS.repeat` | Meta ou resumo de repetições (`[repeat] 12–20`) ou segundos (`[repeat] 20–40s`) | **Não** escrever `"reps"`/`"repetições"` ao lado do ícone (manter `s` apenas para exercícios isométricos/tempo) |
| **Estado da série concluída** | `✓` (`.forja-set-live.is-logged`) + badge `[S1]` / `[W]` | Linhas recolhidas de séries concluídas ou de aquecimento | **Não** exibir texto `"Concluída"`/`"Aquec."` visível (preservar em `.sr-only`) |
| **Ambos os lados (simétrico)** | `assets/muay/subtabs/muay-lado-ambos-{dark,light}.webp` (`ladoIcon('ambos')`) | **Quando peso E repetições forem iguais** nos dois lados em séries unilaterais (ex.: E = 16kg×12 e D = 16kg×12 → 1 chip único `[lado-ambos] [carga] 16 kg [repeat] 12`) e no seletor do Muay | **Não** usar letras soltas `E`/`D` |
| **Lado esquerdo** | `assets/muay/subtabs/muay-lado-esquerdo-{dark,light}.webp` (`ladoIcon('esquerdo')`) | Quando os lados tiverem **peso OU repetições diferentes** (exibir junto ao `lado-direito`) ou quando só o lado esquerdo estiver selecionado | **Não** usar letra `E` solta |
| **Lado direito** | `assets/muay/subtabs/muay-lado-direito-{dark,light}.webp` (`ladoIcon('direito')`) | Quando os lados tiverem **peso OU repetições diferentes** (exibir junto ao `lado-esquerdo`) ou quando só o lado direito estiver selecionado | **Não** usar letra `D` solta |
| **Novos assets 1.0.31 (`ui-*.webp` Opção B)** | `ui-sugestoes-treino`, `ui-troca-exercicio`, `ui-alivio-fadiga`, `ui-equilibrio-muscular`, `ui-cardio` | Pré-treino, Adicionar rápido, pílula `Ajuste hoje`, descanso auto (`ui-alivio-fadiga`) e indicador de cardio | Preferir sempre o PNG/WebP real ao ícone genérico |

### Setas de expansão e movimento

- **Seta simples** (`--fold-art`, 18 px). Abrir e recolher conteúdo no mesmo lugar, como detalhes de um exercício ou uma referência. Aponta para baixo quando fechado e para cima quando aberto. A rotação local de 200 ms apenas sinaliza o estado.
- **Seta de Evolução** (`expandSec`). Reservar para interações que reorganizam a tela, como elevar um painel ou reposicionar cartões. O movimento do conteúdo é o critério, não a rotação do ícone.
- Usar uma única seta por cabeçalho. Manter a mesma função nos dois temas e com movimento reduzido, sem transição nessa preferência. O cabeçalho inteiro continua acionável.

### Treino ativo · ações de série
S+ adiciona uma série e S− retira a última. Cada selo reúne o S e o sinal no mesmo contorno duotone de 32 × 24 px. Ordem da barra quando todas as ações se aplicam — S+, S−, Observação (lápis central), Substituir, Retirar exercício (com confirmação). O seletor S/W precede a seta de movimento. Preservar o índice da série no lado esquerdo.

### Mapa de aplicação das setas
| Comportamento | Onde usar |
| --- | --- |
| Abertura local, seta simples | Ficha completa, lista do modo focado, opções por lado, Ajustes, saúde, histórico e calendário, detalhes de alimentação, explicações do mapa muscular, planos e detalhes locais de Muay Thai. |
| Movimento e reorganização, seta dupla | Séries desbloqueadas, grade de Evolução, ferramentas de Treinos que ocupam a linha, categorias animadas de Muay Thai e grade de ferramentas do editor alimentar. |
| Série bloqueada | Cadeado, sem seta de expansão. |

O estado aberto pertence ao painel imediato. Evitar um segundo indicador via CSS quando o cabeçalho já traz SVG. Não usar os sinais de adicionar e retirar séries como controles de expansão.

### Evolução · variantes por tema
Histórico de peso usa ui-historico-peso.png (balança e linha de tendência). Macros usa ui-macros.png (distribuição e garfo). Peso, desempenho e recuperação usa ui-health-connect.webp. As imagens são decorativas junto ao título. O tema claro reforça os contornos e o escuro realça a luminosidade em .evo-main. Manter os PNGs no cache e na lista de distribuição Android.

### Novos ícones com contorno por tema (`ui-*-{dark,light}.webp`, 19 pares / 38 arquivos · 27/12/2026)
WebP `128×128` RGBA transparente (`151,5 KB` no total). A variante `-dark.webp` (contorno creme `#F3EDE3`) é exibida no tema escuro e a `-light.webp` (contorno escuro `#26211E`) no tema claro via `.ui-pair-ico`.

| Slug | Uso |
| --- | --- |
| `meta-peso` | Perfil e objetivos · resumo da meta e prazo |
| `identidade-visual` | Perfil e objetivos · identidade e visual do hero |
| `perfil-nutricional` | Minhas metas · perfil nutricional e atalho em Perfil e objetivos |
| `referencia-profissional` | Minhas metas · referência profissional salva |
| `ajuste-manual` | Minhas metas · editar metas manualmente |
| `dados-backup` | Menu Ajustes e Dados e Backup |
| `personal-coach` | Conta e nuvem · Personal / Coach |
| `medicamento` | Rotina diária · medicamento |
| `suplemento` | Rotina diária · suplemento |
| `lembrete-personalizado` | Rotina diária · lembretes personalizados |
| `notificacao-push` | Lembretes opcionais · notificações no aparelho |
| `alarme-exato` | Lembretes opcionais · alarme exato |
| `exportar-csv` | Dados e Backup · exportar séries CSV |
| `exportar-ia` | Dados e Backup · exportar JSON para IA |
| `samsung-health-import` | Health Connect · importar arquivo Samsung Health |
| `bioimpedancia` | Medidas corporais · bioimpedância Galaxy Watch |
| `alerta-saude` | Sobre (aviso joelho) e Editar exercício (acompanhamento do joelho) |
| `zona-perigo` | Sobre e Privacidade · apagar registros |
| `guias-visuais` | Muay Thai em casa · Guias visuais disponíveis |

### Ícones anteriores atualizados para pares por tema (`ui-*-{dark,light}.webp`, 18 pares / 36 arquivos · 27/12/2026)
Extraídos sem alteração artística do pacote `zip (10)` (`118,1 KB` dark + `108,4 KB` light, `128×128` RGBA transparente) e ligados via `.ui-pair-ico`:
`base-cientifica`, `calorias-metas`, `forca-exercicio`, `lembretes`, `mapa-muscular`, `meu-corpo`, `movimento-diario`, `rotina-diaria`, `sobre-privacidade`, `conta-nuvem`, `health-connect`, `perfil-objetivos`, `sincronizacao-automatica`, `sugestoes-treino`, `troca-exercicio`, `alivio-fadiga`, `equilibrio-muscular`, `cardio`.

**Fechamento final (2 pares / 4 arquivos · 27/12/2026):** `ui-historico-peso-{dark,light}.webp` e `ui-macros-{dark,light}.webp` gerados a partir dos PNGs originais em supersampling `4×` (`#F3EDE3` no escuro, `#201E1C` no claro, `128×128` RGBA WebP, `23,9 KB` total). **Cobertura: 39/39 ícones Opção B em pares claro/escuro (100%).**

## 5. Lote Modo SQUAD e Novo Motor Consultivo (31/12/2026)

Ativos extraídos do pacote `forja-lab-—-biblioteca-de-ícones-svg (11).zip` e versionados no repositório **sem** alterar `app.js`, `styles.css`, `sw.js` ou o staging do beta `1.0.31` (prontos para integração no próximo lote de SQUAD/Novo Motor). Masters em resolução cheia (`1024×1024` PNG, pranchas batch4 e referências `.ts`) arquivados localmente em `Forja\svgs-forja\squad-motor\`.

### 5.1 Ícones SVG Duotone (`assets/brand/squad-motor-svg/*.svg` + `fi-paths-snippet.js`, 9 ícones)
Preferência definida pelo usuário: usar os ícones SVG/PNG no lugar de recriar padrões legados. Todos em `viewBox="0 0 24 24"`, Padrão B Duotone (`currentColor`), `stroke-width="1.9"`, zero cores hex fixas:
- **Modo SQUAD:** `modo-squad`, `squad-mesma-estacao`, `squad-lado-a-lado`, `convidado-rapido`, `qr-sala-squad`
- **Novo Motor Consultivo:** `revisao-voluntaria`, `meta-isometria-tempo`, `nivel-elastico-assistencia`, `serie-rest-pause`

### 5.2 Microinterações SVG + CSS puro (`assets/brand/squad-motor-svg/*.{svg,css}`, 2 pares)
- `motor-revisao-pronta` (`.forja-consultive-ready`: neutro → `.is-ready` → `.is-accepted`, sem loop infinito, com `prefers-reduced-motion`).
- `squad-missao-cumprida` (`.forja-squad-mission`: `.is-pending` → `.is-complete` em `240ms`, com `prefers-reduced-motion`).

### 5.3 Pares Temáticos UI (10 pares / 20 arquivos por formato)
- `assets/brand/squad-motor-png/ui-<slug>-{dark,light}.png` (`256×256` RGBA, `1,02 MB` total)
- `assets/brand/ui-<slug>-{dark,light}.webp` (`128×128` RGBA, `92,4 KB` total — padrão dos 39 pares existentes)
- Slugs: `modo-squad`, `modo-squad-f`, `squad-mesma-estacao`, `squad-lado-a-lado`, `convidado-rapido`, `qr-sala-squad`, `revisao-voluntaria`, `meta-isometria-tempo`, `nivel-elastico-assistencia`, `serie-rest-pause`.

### 5.4 Novos Heroes, Trios, Interações e Cenas (`assets/brand/heroes/*.webp`, 33 arquivos / `3,16 MB`)
- **Trios Squad (6):** `forja_mascote_squad_trio`, `forja_mascote_squad_trio_f`, `forja_trio_classicos_caua`, `forja_trio_classicos_hana`, `forja_trio_classicos_kael`, `forja_trio_maya_hana_caua`
- **Interações Dupla/Trio Squad (10):** `forja_inter_caua_freya_fistbump`, `forja_inter_kael_caua_relay`, `forja_inter_kael_hana_fistbump`, `forja_inter_kael_maya_pr`, `forja_inter_kenji_freya_gloves`, `forja_inter_kenji_hana_pr`, `forja_inter_maya_caua_relay`, `forja_inter_maya_freya_highfive`, `forja_inter_maya_hana_gloves`, `forja_inter_squad_trio_global`
- **Heroes Individuais (12):** `forja_hero_afro_f`, `forja_hero_afro_m`, `forja_hero_asiatica_f`, `forja_hero_asiatico_m`, `forja_hero_indigena_m`, `forja_hero_negra_amara_f`, `forja_hero_negra_zuri_f`, `forja_hero_negro_dante_m`, `forja_hero_parda_luana_f`, `forja_hero_pardo_rafael_m`, `forja_hero_pardo_thiago_m`, `forja_hero_ruiva_f`
- **Cenas Individuais (5):** `forja_scene_caua_descanso`, `forja_scene_freya_nutricao`, `forja_scene_kael_muaythai`, `forja_scene_kenji_offline`, `forja_scene_maya_recuperacao`
