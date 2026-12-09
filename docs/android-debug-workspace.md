# FORJA Android — gerador de workspace debug

Continuação da #100, na branch isolada prep/android-web-bundle. Não é APK nem projeto Android gerado: prepara a entrada para o Capacitor sem rede ou dependências instaladas. Não modifica a PR #101.

## Decisões e limites
- O plano mestre aprovou Capacitor 8. A versão proposta e fixada no gerador é 8.6.3, release de 25/11/2026, por manter a série 8 e incluir correções de rotas de proxy. Verificar disponibilidade dos três pacotes npm e lockfile antes de incorporar dependências. Não migrar automaticamente para Capacitor 9. Referências: https://github.com/ionic-team/capacitor/releases/tag/8.6.3 ; https://capacitorjs.com/docs/v8/getting-started/environment-setup ; https://capacitorjs.com/docs/v8/config ; https://capacitorjs.com/docs/v8/basics/workflow ; https://developer.android.com/build/building-cmdline.
- Android Studio 2025.2.1 ou posterior, Node >=22, SDK 36. Confirmar versões Java/Gradle/AGP geradas e aparelho. O ambiente consultado tem Node 22.16.0, npm 10.9.2 e Java 21; não tem SDK/Gradle/adb nem clone acessível. Nenhuma instalação efetuada.
- O gerador exige SHA integral de uma revisão previamente validada pelo operador e applicationId explicitamente informado terminado em .debug (exemplo não definitivo: br.com.forja.app.debug). Não fixa a identidade de produção. A saída deve ser nova e fora do repo. HTTPS localhost, recursos embarcados, sem URL remota/cleartext/mixed content; a segurança e a navegação nativas ainda precisam de QA.
- Desabilita apenas no app.js gerado o bloco de registro do service worker PWA; confere âncora única e única chamada de registro, recusa alterações inesperadas. O código PWA permanece byte a byte intacto. Confirmação estática da âncora na PR #101 f734fe8. Não apaga armazenamento/cache nem manipula registros.
- Reutiliza staging allowlist. Gera package.json privado com versões diretas exatas, capacitor.config.json, www/, .gitignore e bundle-manifest.json com SHA256 de origem e destino. Não gera lockfile, android/, APK, credenciais, permissões de saúde ou SDK Firebase. Lockfile e template Android devem ser gerados/revisados posteriormente.

## Testes efetivos
Sete testes locais em repositórios sintéticos: isolamento e config, hash de cada arquivo, fonte intacta, ausência de backup/node_modules/android, SHA explícito, recusa de ID de release, destino existente ou interno ao repo, âncora alterada ou múltiplos registros, e uso de conteúdo commitado. Todos passaram (Python unittest). Não substituem QA em WebView ou compilação Gradle. Os seis testes anteriores do staging continuam válidos para o script inalterado.

## Handoff para execução no clone autorizado (depois do gate da #101 e da confirmação do ID de teste)
1. Usar os scripts desta branch e o objeto Git do candidato validado. Não trocar branch que contenha trabalho local; preferir caminho externo/isolado. Conferir CI, arquivos e licenças, inclusive qualquer conteúdo pessoal em arquivo permitido.
2. Executar os comandos a seguir no clone; o destino deve ser novo e possuir diretório pai existente. Substituir SHA_VALIDADO e confirmar o ID de teste. Não usar registros reais nesta instalação.
```sh
python3 -m unittest discover -s tests -p test_prepare_android_debug.py -v
python3 scripts/prepare_android_debug.py --repo . --ref SHA_VALIDADO --out ../forja-debug --app-id br.com.forja.app.debug
```
3. Após autorização de instalação de dependências, abrir a pasta gerada e criar/revisar o package-lock.json (integridade, versões transitivas e licenças) antes de npm ci. Guardar o lockfile e os fontes nativos revisados no branch Android futuro, não o bundle duplicado nem node_modules.
```sh
npm install --package-lock-only
npm ci
npm run android:doctor
npm run android:add
npm run android:sync
```
4. Conferir configurações do Android Studio/SDK, AndroidManifest, allowBackup, armazenamento, origem, signing debug, versão, WebView e ícone. Desativar backup remoto de dados de saúde antes de usar dados reais. Verificar que nenhum segredo/arquivo pessoal entra no pacote. Somente depois, executar na pasta android/ o Gradle wrapper com assembleDebug (gradlew.bat no Windows; ./gradlew no Linux). Registrar checksum e SHA do APK produzido. Não instalar nem publicar automaticamente.
5. Homologar com dados sintéticos: primeira abertura sem rede, navegação, teclado, Voltar, gravação local e reabertura, import/export sintético, câmera/galeria, atualização in-place. Somente depois planejar notificações e Health Connect. A IA continua simulada. Instalação real, release, migração e envio de dados exigem autorização específica.

## Estado
Não houve geração efetiva do projeto no clone real, download de SDK, instalação de npm, lockfile, build, assinatura ou execução Android. PR #101 deve concluir a validação antes de adotar sua revisão. Esta preparação é separada e não dispara CI adicional.
