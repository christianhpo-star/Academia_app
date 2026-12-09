# FORJA Android — handoff de entrega privada

## Evidência e escopo

CI Maven 48217229868, tooling 09c54b2acc58e354cbdd7882eb5153ba2062ed77: 5 testes aprovados, 50 coordenadas Maven consultadas, zero alertas OSV. Artefato 16243787787, SHA-256 81684d8c1c3ce199bbbf2e1f93ecc9da7c61f12dec6714ee6fa142934aa0d874. Não é auditoria de toda a plataforma nem validação da variante release.

Fonte web atual: PR #103, `2a292950af94b8956da440c3aa0b3f8051417e2c`, CI integral 48226978094 concluída com sucesso. Prova experimental da nova identidade: run 48227951620, tentativa 2, tooling `5f8d43422bd9700b459c097b901383da7c8d66f2`, conclusão success. 29 testes de preparação, 58 assets web conferidos, npm audit de 94 dependências sem alertas, APK debug com 4.798.894 bytes, SHA-256 da1f7c4d274cff5d66e39b3921d11ad71c996629e9370a9a3464812d50c884f8. Recursos de launcher e splash confirmados na tabela compilada; fundo #171717. Permissões limitadas a INTERNET e receiver não exportado específico do app. Backup e tráfego cleartext desativados. Assinatura debug efêmera, sem distribuição ou teste físico.

Relatório técnico novo: artifact 16249805109, ZIP SHA-256 d9cf256c8ae2ecf1e9bec02488f833c6f11594f63fca4677e4092cc540dcb046; `bundle-manifest.json` SHA-256 7e0474b4b286ed588b6b0470154e07adfc9ff5f74b497137ca0ee39deb93a10e. ZIP baixado e verificado, retenção de um dia no GitHub; preservar cópia independente antes de assinar. Lock npm idêntico byte a byte à prova anterior, SHA-256 8a958fb8a0e3f552430c1455630cace2223781d0cf633e7f3c6337c1cca1df6c. Inventário debugRuntimeClasspath também idêntico byte a byte, SHA-256 5dbf0a8036af8988913a176cbbadc1a71fbb1f10c1fe2d2432456dfeb8d6161e. Reaproveitar a auditoria Maven anterior para essas coordenadas; comparar variante release antes de autorizar instalação. Os hashes da prova web antiga não devem ser usados para esta entrega. Etapas 1 e 2 (build debug e inspeção estática) concluídas. Próximos gates: ID definitivo, chave sob controle do proprietário, release local, teste físico e migração autorizada.

## Execução local pelo Codex/Antigravity

Identificação aprovada pelo responsável em 09/12/2026, na conversa: br.com.forja.app, nome FORJA, versão 1.0 e distribuição privada. Preparação segura da assinatura autorizada; instalação, transferência e migração continuam separadas. versionCode 1 condicionado à confirmação de primeira instalação. Confirmar inexistência de instalação anterior com esse ID; se houver, verificar assinatura e versionCode reais antes de escolher. Não alterar a main nem remover o PWA. Não copiar segredos ou backups para o Git. Não usar o certificado debug efêmero.

1. No clone autorizado, checkout separado do tooling desta branch, verificar status e SHA. Preparar pasta externa inexistente com scripts/prepare_android_locked.py e o SHA web aprovado; usar o ID experimental exigido pelo gerador somente na preparação. Antes de cap add, executar `python3 scripts/prepare_android_release.py identity --work CAMINHO_WORKSPACE --bundle CAMINHO_BUNDLE --first-install-confirmed` somente após verificar ausência de instalação anterior. O helper exige os hashes independentes da prova, os 58 assets e o lock revisado; mantém a origem WebView. Não modificar os arquivos web.
2. Reaproveitar lock npm revisado. npm ci --ignore-scripts --no-audit --no-fund; cap add android e cap sync android. Verificar os hashes do lock e do bundle. Ajustar versionCode e versionName do Gradle; manter target 36. Aplicar os recursos nativos com `git show 2a292950af94b8956da440c3aa0b3f8051417e2c:icons/forja-mark.svg` em arquivo temporário e `python3 scripts/apply_android_brand.py --work CAMINHO_WORKSPACE --mark CAMINHO_SVG --report CAMINHO_RELATORIO`. O helper verifica o blob aprovado. Conferir ícones adaptativos e tema de abertura compilados e revisar licenças/avisos. Não incorporar nenhuma permissão de saúde, câmera direta, notificações ou SDK de IA nesta versão.
3. Executar `python3 scripts/prepare_android_release.py harden --work CAMINHO_WORKSPACE --bundle CAMINHO_BUNDLE` após cap sync e antes de aplicar a marca. Manifesto release: allowBackup=false, fullBackupContent=false, usesCleartextTraffic=false; adicionar dataExtractionRules apontando para XML local, com exclusões de todos os domínios root, file, database, sharedpref, external, device_root, device_file, device_database e device_sharedpref para cloud-backup e device-transfer. Revisar regras compiladas e comportamento Samsung; não presumir que allowBackup=false sozinho bloqueia todo tipo de transferência. Referência: https://developer.android.com/identity/data/autobackup.
4. Compilar assembleRelease sem segredos, conferir árvore releaseRuntimeClasspath em relação ao inventário anterior. Se mudar, repetir auditoria das coordenadas alteradas; revisar dependências do build e licenças. Assinar localmente pelo Android Studio ou zipalign seguido de apksigner, conforme https://developer.android.com/build/building-cmdline. Guardar keystore e senha em local seguro sob controle do proprietário; nunca transmitir ao chat, commits, logs ou CI pública. Não gerar nova chave se já houver uma permanente. Registrar somente fingerprint público SHA-256 do certificado a partir da chave do proprietário, independentemente do APK.
5. Executar o verificador local antes de distribuir:

```sh
PYTHONPATH=scripts python3 -m unittest discover -s tests -p test_verify_android_release.py -v
python3 scripts/verify_android_release.py \
  --apk CAMINHO_APK_ASSINADO \
  --bundle CAMINHO_BUNDLE_MANIFEST_DA_PROVA \
  --build-tools CAMINHO_BUILD_TOOLS_36 \
  --app-id ID_CONFIRMADO --version-code CODIGO_NOVO --previous-version-code CODIGO_ANTERIOR \
  --certificate-sha256 FINGERPRINT_PREVIAMENTE_CONFERIDO \
  --web-sha 2a292950af94b8956da440c3aa0b3f8051417e2c \
  --bundle-sha256 7e0474b4b286ed588b6b0470154e07adfc9ff5f74b497137ca0ee39deb93a10e
```

O código anterior é 0 apenas na primeira instalação. O gate exige identidade não debug, código crescente, assinatura verificada por apksigner com um único certificado esperado, permissões limitadas, atributos de segurança do manifesto, inventário web independente e origem WebView invariável. Cinco testes sintéticos locais aprovados. Ainda não testado em APK release real; a validação automatizada da presença de dataExtractionRules não certifica o conteúdo dessas regras. Inspecionar XML compilado e não interpretar o relatório como autorização para instalar. Em caso de incompatibilidade com saídas reais do aapt, corrigir a causa com evidência e não desativar as verificações.

6. Instalar somente após autorização, com dados sintéticos: abrir offline, registrar sessão e refeição, reiniciar, exportar JSON para arquivo legível e reimportar, câmera/galeria, Voltar, atualizar sem desinstalar usando a mesma assinatura. Se exportar por blob falhar no WebView, implementar ponte de exportação nativa antes de migrar. Confirmar contagens e rascunhos. Não testar com dados pessoais em CI. A instalação, assinatura permanente, backup real, migração e distribuição são atos separados.

## Limitações desta etapa
O ambiente atual possui Java, mas não Android SDK, Gradle, adb, clone local autorizado nem chave do proprietário. Nenhum APK release foi gerado/assinado, nenhum repositório privado modificado, nenhuma CI de release iniciada. A prova experimental pública foi acionada separadamente, sem envio de APK ou chave. O verificador é preparação local, não publicação.

## Preparação de release 1.0

Scripts `scripts/prepare_android_release.py` e `tests/test_prepare_android_release.py`: sete testes locais sintéticos aprovados na preparação anterior, arquivos recuperados e hashes Git conferidos. Validação contra o projeto Android efetivamente gerado e compilação release ainda pendentes. Nenhuma chave gerada ou recebida; não armazenar senhas no Git ou no chat. O relatório técnico independente foi recuperado e seu ZIP e bundle conferidos novamente. Não usar flag de primeira instalação sem verificar o aparelho.


## Gate complementar: conteúdo da política de backup compilada

09/12/2026. O verificador anterior valida a presença do atributo de política, mas não seu conteúdo. Acrescentado `scripts/verify_android_backup.py`, exclusivamente para inspeção local de release, sem alterar fonte web, manifesto gerado, lock, identidade ou o registro da prova Android. Usa aapt para identificar o recurso efetivamente vinculado no manifesto e a única configuração padrão da tabela de recursos; usa o APK Analyzer oficial do SDK para decodificar o XML compilado. Rejeita recurso ausente/ambíguo, exclusões parciais, domínios faltantes, duplicidade e seções adicionais. Conferir o SHA-256 igual ao relatório de `verify_android_release.py` para o mesmo APK.

```sh
PYTHONPATH=scripts python3 -m unittest discover -s tests -p test_verify_android_backup.py -v
python3 scripts/verify_android_backup.py \
  --apk CAMINHO_APK_ASSINADO \
  --aapt CAMINHO_BUILD_TOOLS_36/aapt \
  --apkanalyzer CAMINHO_SDK/cmdline-tools/VERSAO/bin/apkanalyzer
```

Esperado: 18 exclusões integrais (nove domínios por modo), política compilada verificada, nenhuma alegação de teste físico. Quatro testes sintéticos passaram localmente; não houve execução contra aapt, apkanalyzer ou APK release real. Se o formato real da saída divergir, corrigir o parser com a evidência real sem aceitar política incompleta. O relatório antigo ainda declara `backupRulesContentsReviewed: false`; o complemento deve ser juntado ao resultado antigo, não substituir os demais gates. Referências: https://developer.android.com/identity/data/autobackup e https://developer.android.com/tools/apkanalyzer . Sem novo build ou custo. Não distribuir antes de ambas as verificações e da autorização específica.

A prova técnica 16249805109 foi recuperada novamente em 09/12/2026. ZIP e bundle-manifest.json conferidos byte a byte pelos hashes fixados acima; o ZIP contém somente oito relatórios técnicos e nenhum APK ou chave privada. Guardar a cópia do arquivo forja-android-proof-48227951620.zip antes da expiração do artifact no GitHub. O ambiente atual continua sem clone, SDK Android e Gradle; a assinatura permanente e a preparação do release real exigem o ambiente local autorizado. Não incluir senhas/keystore no Git.
