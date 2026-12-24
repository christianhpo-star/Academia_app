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

Não há comparação exaustiva de todos os registros pessoais antes e depois. Permissão negada e recuperação de falha foram simuladas. A restauração em um segundo perfil Android e o uso offline por períodos superiores a cinco minutos permanecem sem homologação. Na automação de treino foi preciso sair do campo numérico antes de clicar em conferir. Reproduzir com teclado físico/virtual antes de concluir que o primeiro toque sempre funciona.

## Segunda rodada física · Samsung SM-S938B · 24/12/2026

- Offline por cinco minutos. ADB confirmou ausência de rede padrão, inicialização a frio da 1.0.22, Início, abertura do bloco A, modo focado e temporizador. A navegação até Alimentação e abertura do fluxo de foto também funcionaram. Wi-Fi e dados móveis reativados e rede padrão restabelecida.
- Descanso com tela bloqueada **reprovado em pontualidade**. Início 12:39:56,629, intervalo de 90 s, vencimento esperado 12:41:26,629. O canal forja-rest foi criado e o Android registrou notification_alert para 78241 às 12:42:08,991, cerca de 42 s depois do prazo. O aparelho esteve em Dozing e já aparecia acordado na detecção da notificação. Não se comprovou alerta sonoro durante o bloqueio. Retomada mostrou 00:00 e descanso concluído. O rascunho vazio do teste foi descartado.
- Em native/android-notifications/ForjaNotificationsPlugin.java, o Handler depende do tempo acordado e a alternativa setAndAllowWhileIdle é inexata. O agendamento observado tinha janela de 67.499 ms. O código suprime avisos atrasados em mais de 60 s. Avaliar uma solução de temporizador compatível com repouso e repetir em bateria e tela bloqueada antes de aprovar. Nenhuma permissão foi ampliada.
- Câmera abriu a atividade nativa Samsung e retornou com prévia. Galeria abriu o seletor do Android, aceitou o PNG do ícone do Forja e retornou com prévia após o processamento. Fechar durante a foto pediu Voltar primeiro. Voltar e Fechar encerraram a refeição sem lançamento. Arquivo de teste removido após conferir o hash. Reconhecimento automático de alimentos fora do escopo.

## Origem de “cobertura não confirmada”

A sincronização física retornou leitura recebida para treinos e alimentação. A mensagem é produzida pelo Forja e não identifica uma permissão faltante, perda de dados ou erro devolvido pelo Health Connect.

1. Em native/android-hc4/ForjaHealthSessionsPlugin.java, a conclusão da enumeração permite status ok (linha 194), mas coverage continua unknown (263). A política contabiliza sessões ainda em andamento separadamente. health-weekly-connection.js não emite o recibo de intervalo, revisão e instante exigido por health-weekly-training.js para complete_read.
2. Em native/android-hc5/ForjaHealthEnrichmentPlugin.java, a leitura bem-sucedida também retorna coverage unknown (279). health-enrichment-ui.js valida a origem Samsung e health-enrichment.js incorpora registros por identidade e revisão. Um item ausente da resposta não comprova exclusão.
3. health-session-ui.js (221, 232) converte sucesso das duas fontes em observed. O aviso aparece inclusive quando todas as páginas da consulta foram lidas. Repetir a sincronização não muda esse contrato. Não foi feita comparação item a item com o Samsung Health.
4. Próximo ajuste recomendado: mostrar “Leitura concluída” para a operação bem-sucedida e explicar o período e limites nos detalhes. Preservar estados parcial, erro, negado e desconhecido. Não substituir dados ausentes por zero nem afirmar histórico completo sem evidência.

Passaram 63 testes focais em health-unified-sync, health-weekly-connection, health-weekly-training e health-enrichment. Este lote é documental e não substitui o APK instalado.
