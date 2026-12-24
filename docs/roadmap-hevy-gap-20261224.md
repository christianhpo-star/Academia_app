# FORJA LAB — Plano Estratégico Comparativo (FORJA LAB vs. Hevy)

Data: 2026-12-24
Escopo: Análise de paridade competitiva em musculação, UX de execução e prioridades de evolução pós-1.0.24.

---

## 1. Diagnóstico Comparativo (FORJA LAB vs. Hevy)

### Onde estamos devendo em relação ao Hevy

1. **Execução da série (Workout Player):**
   - *Hevy:* tabela direta (`Anterior · kg · Reps · ✓`); um toque em `✓` conclui a série e dispara o descanso com barra fixa visível no topo/rodapé.
   - *FORJA LAB:* ainda exige etapas intermediárias (`Conferir e avançar`), acordeões abertos e diálogos nativos `prompt()` do navegador (ex.: seleção de variante/equipamento no Búlgaro).
2. **Visual dos exercícios de musculação:**
   - *Hevy:* ilustrações/animações limpas por exercício, músculo primário/secundário e instruções rápidas.
   - *FORJA LAB:* já possui ilustrações de Muay Thai e mapa muscular no resumo, mas musculação ainda é majoritariamente textual.
3. **Recordes Pessoais (PRs) e 1RM:**
   - *Hevy:* calcula 1RM estimado, Maior Carga, Maior Volume de Série e Maior Volume da Sessão automaticamente, com destaque imediato pós-treino e gráfico por exercício.
   - *FORJA LAB:* possui histórico e tendências gerais, mas ainda não destaca/celebra PRs automaticamente por exercício.
4. **Tipos de série avançados e Bisets/Supersets:**
   - *Hevy:* alternância rápida de tipo de série (`W` aquecimento, `D` drop-set, `F` falha) com 1 toque e agrupamento visual de supersets.
   - *FORJA LAB:* suporta aquecimento/trabalho e séries unilaterais, mas sem agrupamento visual de biset/superset nem troca de tipo com 1 toque.
5. **Card de compartilhamento pós-treino:**
   - *Hevy:* gera card visual pronto para redes/WhatsApp com volume total, duração, PRs e mapa muscular.
   - *FORJA LAB:* possui base em `share-summary.js` / `share-sticker.js`, aguardando identidade visual unificada com os novos SVGs e mascote.
6. **Relógio (Wear OS) e Painel Coach:**
   - *Hevy:* app nativo no relógio + plataforma Hevy Coach para treinadores.
   - *FORJA LAB:* integração via Health Connect pós-treino e base `role: 'student'` preparada no Firestore (`forja-lab-app`) para futuro módulo Personal/Treinador.
7. **Polimento de Login e Estados Vazios:**
   - *Hevy:* login/onboarding enxutos, iconografia proprietária consistente e estados vazios com CTA claro.
   - *FORJA LAB:* tela de login/conta em evolução e alguns estados vazios ainda técnicos.

### Onde o FORJA LAB já vai além do Hevy
- **Alimentação integrada** no mesmo ecossistema (diário, metas, foto e catálogo).
- **Musculação + Muay Thai + Cardio** na mesma rotina semanal e no mesmo balanço calórico/carga.
- **Prescrição consultiva e recuperação** (análise de volume semanal, fadiga/dor articular e sugestão de bloco).

---

## 2. Ondas de Execução

| Onda | Objetivo | Entregas principais | Status |
|---|---|---|---|
| **Onda 1** | **Player de Treino Fluido** | Eliminar `prompt()` nativos (ex.: modal/seletor inline de variante/equipamento), simplificar tabela de série (`Anterior · kg · Reps · ✓`) e fixar barra compacta de descanso durante a sessão. | Em início |
| **Onda 2** | **Motor de PRs, 1RM & Card Pós-Treino** | Cálculo automático de 1RM (Epley/Brzycki), detecção de PRs ao concluir série/sessão e card visual compartilhável com identidade FORJA LAB + mascote. | Planejada |
| **Onda 3** | **Biblioteca Visual & Novos Ícones/Mascote** | Integrar novos ícones, SVGs e mascote seguindo a prancha oficial (`#A61E22`, `#F2797D`, `#171717`, `#F3EDE3`) e adicionar ilustrações aos exercícios principais. | Planejada |
| **Onda 4** | **Login Polido & Módulo Personal/Coach** | Refinar UX de login/onboarding e habilitar vínculo treinador → aluno no Firestore (`forja-lab-app`). | Planejada |
