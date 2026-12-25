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
| **Meta de séries (`X séries`)** | `FI_PATHS.seriesFeitas` | AI Studio `forjaIcons.ts` (`series-feitas`) | `--brand-light` | ✅ Aplicado |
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
| **Retirar exercício** | `FI_PATHS.removeEx` | Fornecido pelo usuário (SVG 24×24) | `--brand-light` | ✅ Aplicado |
| **Ajustar treino** | `FI_PATHS.adjustTrain` | Fornecido pelo usuário (SVG 24×24) | `--brand-light` | ✅ Aplicado |
| **Ordenar treino** | `FI_PATHS.sortTrain` | Fornecido pelo usuário (SVG 24×24) | `--brand-light` | ✅ Aplicado |
| **Adicionar exercício** | `FI_PATHS.addEx` | Fornecido pelo usuário (SVG 24×24) | `--brand-light` | ✅ Aplicado |
| **Calendário · Musculação** | Badge `A`–`E` (`blockSvg`) | `calendar.js` | `--lime` | ✅ Aplicado |
| **Calendário · Treino livre** | `freeSvg` (haltere) | `calendar.js` | `--lime` | ✅ Aplicado |
| **Calendário · Muay Thai** | `muaySvg` (luva) | `calendar.js` | `--blue` (dark) / `#A61E22` (light) | ✅ Aplicado |
| **Calendário · Cardio** | `cardioSvg` (pulso) | `calendar.js` | `#f6b96c` (dark) / `#9A5B00` (light) | ✅ Aplicado |

## 3. Regras de Densidade no Modo Focado
1. Recomendações (`Subir carga`, `Manter`, etc.) iniciam **recolhidas por padrão** no modo focado, com ação rápida **`Usar X kg`** na própria linha quando `increase`.
2. Painéis auxiliares (`Histórico`, `Anilhas`, `Ajuste`, `Mapa muscular`) são **limpos ao iniciar, cancelar, finalizar ou resetar** uma sessão.
3. O drawer de histórico do exercício mostra **no máximo as últimas 3 sessões** + link para a aba **Histórico** (histórico completo).
4. Não repetir métricas já visíveis em outra região (ex.: contagem de séries em `session-live-kpis` vs `focus-progress-label`, ou *"Última sessão"* dentro da recomendação quando já está na referência de cada série).
