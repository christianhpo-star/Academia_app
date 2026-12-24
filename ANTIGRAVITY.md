# FORJA | Passagem para o Antigravity · 24/12/2026

**Atualização de 24/12** — A 1.0.22 já foi instalada. Consulte [resultados e limites](docs/qa-android-1.0.22.md) antes de repetir qualquer etapa. O roteiro abaixo descreve a preparação original.

Continue nesta pasta e na branch `qa/antigravity-20261224`. Finalize os testes, corrija regressões, gere e verifique o APK, faça a atualização no aparelho de teste do responsável preservando dados e entregue o relatório. Sem merge na main, publicação ou envio externo do APK. Leia AGENTS.md, docs/AI_WORKFLOW.md e docs/android-web-baseline-approved.md.

## Origem e código

- Base `forja/execucao-conferencia` em `e05dbf8`. O checkpoint `e9cc4afc4a4b9e3fc111f60e4c6aba60b40c4204` inclui os 38 arquivos da frente local paralela, inclusive os três novos arquivos de modelos e testes. Foi removida uma linha em branco final de plan-templates.js. O checkout original em ../app continua com o trabalho em andamento. Não use git add global nele.
- A passagem reúne alterações verificáveis nos arquivos. A conversa paralela não foi consultada diretamente. Confira `git diff --stat e05dbf8 e9cc4af`, `git -C ../app status -sb` e `git -C ../app diff e9cc4af --stat` se o checkout existir. Compare arquivos ainda não rastreados à parte. Confira avanços remotos antes de incorporar qualquer diferença. Não reaplique o mesmo lote.
- A receita scripts/android_candidate.py nesta branch lê blobs Git no SHA WEB, inclusive Java e pontes. Corrigido o pin antigo dca621a6 e os limites de 85/90 para 86/91. O SHA WEB é o checkpoint, anterior ao commit de roteiro/teste/receita. Se corrigir código do produto, faça commit primeiro, depois fixe WEB no novo SHA em commit separado. Confira manifestos, hashes, âncoras e inclusões antes de mudar contagens. Nunca ignore as verificações.

## Evidências locais e pendências

No checkpoint passaram 961 testes Node e tests/check_assets.py. Staging e prepare_locked produziram 86 arquivos. Aplicação isolada da receita nativa produziu 91 entradas, incluindo plan-templates.js, quatro pontes e notificações. Teste novo tests/smoke_habitual.cjs passou em Chrome com dados sintéticos em 320/390/430 px. Nenhum desses resultados comprova compilação, assinatura, instalação, funcionamento nativo ou CI. A rotina Android de validate.yml filtra branches e não é automática nesta branch.

1. Confirme git status, git rev-parse HEAD, JDK 21, Node, npm, Python, SDK Android, build-tools 36.0.0, cmdline-tools/latest e platform-tools. Nesta sessão adb não estava no PATH e o Python local consultado não tinha Playwright. Use o ambiente Android do executor. Acesso a Git e dependências pode ser necessário. Não copie credenciais.
2. Execute os testes faltantes conforme .github/workflows/validate.yml. Use Playwright Python e Chromium para os smoke_*.py. Priorize smoke_navigation, smoke_persistence, smoke_mobile_ergonomics, smoke_simplificacao, smoke_unilateral_card, smoke_catalog, smoke_free_workout, smoke_reminders, smoke_health_session_ui, smoke_nutrition_simple, smoke_nutrition_photo e smoke_nutrition_close_day. Para o teste novo use Playwright **Node**, não o pacote Python. Comandos PowerShell para reproduzir após mudanças, da raiz desta branch.

```powershell
node --test tests/*.test.cjs
python tests/check_assets.py
# Neste Windows, se os runtimes locais estiverem disponíveis
$env:NODE_PATH = "$HOME\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\node_modules"
$env:CHROMIUM_PATH = "C:\Program Files\Google\Chrome\Application\chrome.exe"
node tests/smoke_habitual.cjs
python tests/smoke_nutrition_simple.py
```

3. Use dados sintéticos em navegador isolado. Nunca semeie o armazenamento do usuário. Confira persistência de rascunhos, teclado, acessibilidade, offline, Voltar e telas estreitas. scripts/compare_android_web_views.py está fixado na referência histórica 1.0.2. Não trate o relatório histórico como prova da candidata nova.

## Compilação e instalação de teste

1. Identifique o aparelho correto com `adb devices -l`. Use o serial explicitamente em todos os comandos. Consulte `adb -s SERIAL shell dumpsys package br.com.forja.app` para versão real. A receita ainda contém **1.0.21 / código 21 / anterior 20**. Não suponha que seja a próxima versão. Confira todos os literais de versão, regex de badging, Gradle e check_identity e ajuste juntos para uma versão crescente conforme o aparelho e releases existentes. Preserve br.com.forja.app, https://localhost, certificado permanente CERT, regras de backup, permissões e pacote sem dieta pessoal.
2. Confirme backup recuperável dos dados locais e rascunhos antes de atualizar. Faça as provas que alteram dados em perfil de teste isolado. Não desinstale, não limpe dados, não force downgrade, não troque chave e não conceda permissões pelo ADB. Se faltar assinatura compatível, autorização física do aparelho ou backup seguro, conclua o restante e registre o bloqueio antes de instalar.
3. Com versão e WEB conferidos, execute os comandos abaixo separadamente. Pare em qualquer falha. A saída precisa ser externa e inédita.

```powershell
$out = Join-Path $env:TEMP ("forja-rc-" + [guid]::NewGuid())
python scripts/android_candidate.py --out $out
$unsigned = Join-Path $out 'project/android/app/build/outputs/apk/release/app-release-unsigned.apk'
$receipt = (Get-FileHash "$out/expected-final.json" -Algorithm SHA256).Hash.ToLowerInvariant()
```

4. Guarde o recibo original e seu hash em local confiável antes de assinar. Assine com o fluxo seguro já existente do responsável. Nunca registre senhas ou chaves. Defina $signed como caminho do APK assinado, $serial como serial confirmado, e use o hash original de confiança. Valide certificado contra CERT e a instalação existente. Confirme que cada etapa passou antes da próxima.

```powershell
python scripts/android_candidate.py --out $out --verify-signed $signed --receipt-sha256 $receipt
Get-FileHash $signed -Algorithm SHA256
adb -s $serial install -r $signed
```

## Aceite físico no Samsung

| Área | Verificação esperada |
| --- | --- |
| Atualização | Comparar antes/depois sem expor valores pessoais. Abrir com e sem rede, encerrar e reabrir. Histórico, fichas, metas, rascunhos, configurações e navegação preservados. |
| Treino | Buscar com erro de digitação, deslizar variações, expandir músculos e recomendação. Alternar bilateral/unilateral sem misturar carga, lados ou progressão. Testar drop, notas opcionais, modos completo/focado, conferência, esforço e joelho no final de pernas. |
| Modelos e descanso | Verificar modelos opcionais, métricas, mapa muscular, tempo de bloco e descanso. Testar tela bloqueada, segundo plano, retomada, cancelar/reiniciar, permissão negada e alarme sem duplicidade. Conferir RestReceiver não exportado. Não substituir a ficha pessoal. |
| Ajustes e saúde | Menu, Voltar, alternâncias, formulários durante atualização, Health Connect indisponível, negado e permitido com consentimento. Checar sincronização, deduplicação, desconhecido versus zero, totais e horários. |
| Alimentação | Busca, foto/galeria, porção, rótulo, observação, rascunho, repetição e desfazer. Sem campo de horário. Quatro dias consistentes ensinam período, três repetições com porções predominantes permitem o atalho. Verificar manhã registrada de noite, fim de semana e ausência de sugestão com histórico insuficiente. |
| Quadro habitual | Registrar uma vez, inclusive com toque duplo. Testar 85,5 g, ×, restaurar, retirar todos, valor inválido, edição imediata após salvar com mesmo ID e recálculo, desfazer. Atalho de edição pós-registro e desfazer são da sessão. Confirmar fonte preservada, divisórias, ícones e teclado sem corte. |
| Pontes nativas | Voltar, áreas seguras, SAF, câmera/galeria, notificações e Health Connect com permissões reais. Não confundir presença de arquivo com integração operacional. |

## Entrega

Relate SHA WEB e da receita, versão anterior e nova, modelo/Android sem serial, caminho local do APK assinado, SHA-256, recibo, resultado de assinatura, instalação e preservação dos dados. Para cada caso marque passou, falhou ou não executado com motivo. Separe navegador e aparelho. Em falha registre passos, esperado, observado e evidência anonimizada. Corrija, refixe WEB se necessário, recompile e reteste o afetado. Sincronize commits de trabalho em origin e privado, sem forçar referências. Não inclua APK, keystore, backups, dados de saúde ou capturas pessoais no Git.
