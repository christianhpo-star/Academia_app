# FORJA v92 — ajuste de densidade após uso no celular

Base publicada: `6b4ed9fc5ab66a84ae0aa06c10b72783ff77b3bf`. Feedback de 06/12/2026: captura real mostra a Central do Dia ainda alta, com o registro de passos fora da primeira dobra; a ordem dos registros confirma forte compatibilidade com a v92 (versão instalada não verificada diretamente).

Correção localizada: cabeçalho reduzido, treino sugerido compacto com subtítulo no disclosure existente, alerta de joelho em linha sem ocultar a ação ou o prazo, recuperação preservada, alimentação em duas linhas, passos antes da sugestão de fechamento. Sem novos assets, dependências ou alteração de marca, regras, chaves de armazenamento ou dados. Cache `20261206-home-density6`.

Medição Chromium com registros sintéticos e uma avaliação de joelho pendente, 390 x 760: cartão do treino de 228,1 para 172,4 px; aviso de 90,6 para 56 px; campo de passos de y=765,8 para y=568,7 px, botão e campo acima da navegação. 320 x 700: campo também acima da navegação. Sem overflow a 320, 390, 412 e 768 px. Capturas antes/depois inspecionadas em 390 e 320 px. Dados sintéticos, não aparelho físico.

Testes locais executados: sintaxe app.js/sw.js; smoke_home_density.py, smoke_home_day.py, smoke_ui.py aprovados em Chromium do sistema. O pacote parcial de diagnóstico não contém todos os assets; validação integral e offline por CI pendentes. Não publicar sem nova autorização específica.
