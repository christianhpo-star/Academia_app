# FORJA 1.0.22 · QA de 24/12/2026

Atualização de teste instalada no Samsung SM-S938B com Android 17. Este relatório substitui as pendências de compilação e instalação de ANTIGRAVITY.md para esta candidata. Não houve publicação.

## Identidade e atualização

- Fonte web e pontes do produto em `e9cc4afc4a4b9e3fc111f60e4c6aba60b40c4204`. Receita scripts/android_candidate.py atualizada neste lote. Pacote br.com.forja.app de 1.0.21 (21) para 1.0.22 (22).
- Gradle assembleRelease passou. Alinhamento de 4 bytes e verificação do APK assinado passaram, com 91 arquivos, 18 exclusões de backup e 12 leituras de saúde. O titular assinou localmente. Certificado compatível com a versão instalada.
- SHA-256 do APK assinado `19001b6bcde01d30ecced3c470ad7272b6cf08dcc66e40a7749282bcbabc64f4`.
- SHA-256 do recibo `1fc5fc689d0bab917db36c0c8182d4738c01fa0af1f0a6a90c3205a55f3a70e8`.
- Backup JSON prévio lido em memória, formato e seções principais conferidos. Não se restaurou o backup pessoal. Instalação com adb install -r, primeira instalação mantida e permissões de exercícios, passos e notificações preservadas. Inicialização a frio em 2334 ms. Nenhum erro fatal ou exceção JavaScript nos trechos do log do processo consultados.

## Aparelho

Ajustes → Health Connect → Sincronizar agora atualizou a tentativa. Expansão das categorias confirmou retornos de passos, sono e gasto total. Treinos e alimentação receberam dados sem confirmação de cobertura integral. Peso, gordura corporal e metabolismo basal sem novos dados. Navegação por Alimentação, Histórico, Evolução e retorno ao Início. Não foram criados treinos ou refeições fictícios no aparelho.

## Testes reproduzíveis

No checkout integrado passaram os 10 scripts Python abaixo com py -3.14, PYTHONUTF8=1 e CHROMIUM_PATH apontando para Chrome. Dados sintéticos e ponte simulada onde aplicável. Nenhum arquivo de produção da interface mudou neste lote.

- Health: smoke_health, smoke_health_metrics, smoke_health_recovery, smoke_health_session_ui, smoke_health_session_shell. Este último foi executado sem o modo diagnóstico. Ajustes de navegação, painéis recolhidos, reconsideração explícita após desvincular e normalização CRLF antes da conferência do blob da ponte.
- Outros fluxos: smoke_reminders, smoke_navigation, smoke_mobile_ergonomics, smoke_focus_compact e smoke_persistence. Os seletores agora seguem a série aberta e a conferência final. O teste de persistência verifica o histórico do cartão e a integridade dos registros ao mudar o aquecimento. O cartão flexível não apresenta as antigas mensagens por série de ganho de repetições e tipo diferente. Essas mensagens não foram validadas.
- Evidências anteriores da mesma fonte: 961 testes Node, dos quais 223 de Health, validação de assets e smoke_habitual.cjs a 320/390/430 px.

## Limites

Não há comparação exaustiva de todos os registros pessoais antes e depois. Permissão negada e recuperação de falha foram simuladas. Faltam prova física do alarme de descanso com tela bloqueada, câmera/galeria, restauração em perfil isolado e teste offline prolongado. Na automação de treino foi preciso sair do campo numérico antes de clicar em conferir. Reproduzir com teclado físico/virtual antes de concluir que o primeiro toque sempre funciona.
