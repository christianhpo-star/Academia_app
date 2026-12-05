# FORJA v89 — experiência de treino (incremento 1)

Base: v88 `2dac96ec3364029b3c460175855f1184beb80e7f`. A validação da base ainda está em execução; esta proposta é uma branch dependente, não uma publicação.

## Escopo
- Modo focado: número do exercício junto à alternância de modo; navegação anterior/próximo e cardio na mesma faixa. Lista completa recolhida.
- Priorizar nome do movimento, recomendações e séries; consulta anatômica após o editor apenas no modo focado.
- Série identifica posição e total no resumo; RIR continua opcional, com explicação, campo e validação visíveis em arranjo compacto.
- Preservar regras, carga zero, alertas de segurança, histórico, rascunhos e modo completo. Não alterar execução do cronômetro, catálogo, Muay Thai ou fluxo de finalização nesta primeira fatia.
- Referência: foco/continuidade da revisão Contrapelo `665efc9fb515cf5b96b253c5638403ef639e6612`, sem importar ativos ou aplicar marca.

## Verificação
Novo smoke de toolbar responsiva com 320/360/390/412/768 px, navegação e rascunho preservado. Rodar os smokes existentes de foco, carga zero, anatomia, diário e PWA. Captura focus-v89-compact.png para revisão real posterior. Não declarar aprovação enquanto o CI e a inspeção visual não forem concluídos.

## Pendências
Muay Thai e refinamentos de registro serão incrementos separados. Os PRs antigos de histórico e Android precisam conciliação. Não mesclar/publicar sem autorização específica.

## Incremento 2 — 05/12/2026
Run 47567764364 falhou exclusivamente em smoke_focus_compact.py: cardio 8px abaixo dos outros botões na largura 320px. A regra anterior de margem tinha maior especificidade; corrigida no CSS e mantida a asserção de alinhamento. Ações secundárias recolhidas apenas no modo focado, com estado temporário por exercício. + Série e avaliação de dor permanecem visíveis; não se alteram regras de persistência. Testes cobrem abrir/fechar e copiar cargas sem perder o rascunho. Cache compact2 sincronizado. Nova execução e inspeção visual ainda necessárias; sem merge/publicação. Cronômetro e Muay Thai permanecem pendentes.

## Incremento 3 — cronômetro de descanso opcional
Presets de 60/90/120/180 segundos, 90s como escolha inicial de interface (não prescrição). Uma linha na barra do modo focado. Início/parada manuais, aviso de conclusão, sem iniciar automaticamente após a série, sem som, vibração ou bloqueio. Prazo absoluto evita contar apenas ticks quando o navegador suspende a página; atualiza ao retornar. Estado somente em memória, preservado durante a navegação interna da sessão; não sobrevive a recarga/fechamento completo nem é notificação em segundo plano. Finalização/limpeza da sessão reinicia o cronômetro. Nenhuma alteração no histórico, cargas, repetições, RIR ou rascunho; sem novas dependências. Testes de relógio e smoke verificam contagem, expiração, navegação e ausência de alteração nos dados. Cache focus-rest1 sincronizado. Validação ainda necessária; sem merge ou publicação.

## Incremento 4 — aula de Muay Thai
Mantém o mesmo editor e contrato de blocos, sem novas telas ou dados. Exaustão separa movimento, lado e repetições, com seletores em grades compactas. Sequência mostra duração antes da combinação e reduz altura da lista de golpes; mantém ordem e repetição de golpes. Sparring preserva troca, técnicas permitidas, rounds, duração e contato opcional. Contador de blocos atualizado, confirmação somente após salvamento bem-sucedido. Preserva painéis abertos e restaura foco/posição durante escolhas no editor. CSS usa os tokens da v88; não importa componentes da biblioteca. Treino em casa, histórico, mapa e recomendações não mudam. Smoke existente estendido para testar contato, foco, contador, persistência e ordem. Cache muay-compact1. Validação e revisão visual pendentes; sem merge/publicação.
