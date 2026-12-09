# FORJA Android — resultado da prova e gate de instalação

## Evidência preservada em 08/12/2026 (horário de Brasília)

- Workflow Android [48201810013](https://github.com/christianhpo-star/Academia_app/actions/runs/48201810013) / job 147955738415: sucesso no SHA 1cb28c6e3720de3c3ff12d0621ff2c120c53fbeb. Fonte web f734fe8311595cf2c7e7901bd869907cef495cfd, validada na PR #101. Não houve merge/deploy.
- 18 testes de preparação aprovados (6 + 7 + 5). Staging real de 57 recursos, 98 entradas de dependências, Gradle BUILD SUCCESSFUL em 1m27s. Inspeção do APK e assinatura passou. APK de 4.797.339 bytes; SHA-256 2bd1f5bcf65b79b90854482229d57a2292a36d14a72a21319fee9ed7fb29e526. ID br.com.forja.app.debug, Capacitor 8.6.3, target SDK 36. Permissões compiladas: INTERNET e br.com.forja.app.debug.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION. allowBackup=false; cleartext=false. Não há permissão de saúde/notificações. Nenhuma homologação em aparelho.
- Artefato técnico 16237141751 (forja-android-debug-build-report; retenção de 1 dia) recuperado e inspecionado. Contém build-info.json, signature.txt, bundle-manifest.json, package-lock.json. NÃO contém APK, chave privada ou registros pessoais. Certificado efêmero SHA-256 36706cfce70a976a849d45b5648f428521d4d4381bba6ea9dc321e0870ed9421. Não usar como identidade definitiva.
- Lock original 42.807 bytes; SHA-256 ece0d2932e7fc31faa32def983f1ada6f6cd79d58a0f64156bc080405f5ca960; Git blob esperado a213423faecc8efccabfd141f0f8588d0e17ff2d. 98 pacotes, todos com metadado de licença (MIT, ISC, 0BSD, Apache-2.0, BlueOak-1.0.0, Unlicense), nenhum hasInstallScript registrado. Isso é inspeção de metadados, não aprovação jurídica ou auditoria de vulnerabilidades. Tentativa local de npm audit --package-lock-only falhou por DNS EAI_AGAIN registry.npmjs.org; não houve resultado de vulnerabilidades. Não declarar dependências seguras ou ausência de CVEs.

## Reutilização do lock original

O ZIP original e o lock exato extraído foram disponibilizados ao responsável como arquivos na conversa, para preservar a evidência após expiração do artefato. Ainda não foram gravados os bytes completos do lock em Git. O script scripts/recover_android_lock.py copia apenas a entrada esperada, verifica a origem, o hash exato e a estrutura, e recusa sobrescrita. Cinco testes sintéticos locais passaram e a recuperação do artefato real confirmou o hash. Os scripts de compilação anteriores permanecem inalterados, evitando novo disparo da CI.

Em workspace gerado de teste, com o ZIP preservado:
```sh
python3 scripts/recover_android_lock.py --report /caminho/forja-android-debug-build-report.zip --out /caminho/workspace/package-lock.json
python3 scripts/android_debug_ci.py check-lock --work /caminho/workspace
```
Executar npm audit --package-lock-only --json em ambiente autorizado com rede, revisar resultados/licenças e adoção do lock no Git antes de disponibilizar instalador. Não fazer npm audit fix --force nem atualizar dependências automaticamente. Se houver correção, gerar novo lock revisado e novo SHA de prova; nunca substituir a evidência histórica. Para repetir com este lock, usar npm ci (não npm install). Revisar também dependências Gradle/Android; npm audit não as cobre.

## Próximo gate: disponibilização experimental

A compilação anterior descartou o APK e a chave de depuração no runner. Não há instalador disponível para download. A autorização de distribuição deve ser específica, especialmente por se tratar de repositório público. Preferência: compilação local com chave de teste persistida em ambiente privado do proprietário; avaliar mecanismo autorizado de entrega privada, sem upload a release pública. Se o responsável preferir um APK de teste por artifact público, confirmar explicitamente visibilidade, dados embutidos e licenças; usar dados sintéticos e deixar clara a assinatura efêmera. Não reutilizar chave de debug pública. Não pedir ao responsável que envie chave privada ou senha pelo chat, GitHub ou logs.

Antes de colocar dados reais:
1. Revisar ID de produção, certificado/assinatura estável, retenção/backup do Android e regras dataExtractionRules, incluindo transferência entre aparelhos. Não prometer que allowBackup=false sozinho bloqueia tudo em todos os fabricantes.
2. Verificar conteúdo dos assets permitidos, inclusive ausência de dados personalizados/sensíveis pré-embutidos e licença. Revisar ícone nativo, configurações do WebView e dependências.
3. Gerar pacote de teste verificado e registrar SHA/assinatura. Instalar apenas após autorização, com nome/ID debug separado do PWA.
4. QA no Samsung com dados sintéticos: iniciar offline, navegar e voltar, salvar/reabrir treino/refeição, câmera/galeria, exportar/importar backup sintético, reabrir após reinício e atualizar com a mesma chave. Se falhar, preservar logs sem dados pessoais e corrigir causa.
5. Não remover PWA, não migrar histórico real até teste de importação e recuperação. Firebase/Gemini, notificações e Health Connect continuam desativados nesta prova.

Próxima ação concreta: revisar o lock e escolher o canal de disponibilização/assinatura de teste com o responsável. Não repetir o build já aprovado sem mudança ou necessidade de recuperar o binário descartado.
