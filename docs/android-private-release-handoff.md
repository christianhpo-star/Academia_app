# FORJA Android — handoff de entrega privada

## Evidência e escopo

CI Maven 48217229868, tooling 09c54b2acc58e354cbdd7882eb5153ba2062ed77: 5 testes aprovados, 50 coordenadas Maven consultadas, zero alertas OSV. Artefato 16243787787, SHA-256 81684d8c1c3ce199bbbf2e1f93ecc9da7c61f12dec6714ee6fa142934aa0d874. Não é auditoria de toda a plataforma nem validação da variante release.

Reaproveitar fonte web 045f5397e535e52f74a1af09d5ace77bc177e44b, CI 48215115600, build experimental 48216307820. Não repetir testes aprovados da mesma revisão sem motivo. Preservar o ZIP técnico 16243831631, SHA-256 c8e5e9be0b6eb4eb845242772ace753e355b440654631937744b35e113406dbd (retenção de um dia). Dentro dele, bundle-manifest.json tem SHA-256 ffafb1a7dca39e685399eff3a74f7638e7f66daadae73448e3e00f5b501dd734. Usar esta cópia independente para comparar os assets da futura entrega, não um inventário calculado pelo próprio APK.

## Execução local pelo Codex/Antigravity

Somente após aprovação do ID definitivo e autorização específica da entrega. Proposta: br.com.forja.app, versão inicial 1, nome FORJA. Confirmar inexistência de instalação anterior com esse ID; se houver, verificar assinatura e versionCode reais antes de escolher. Não alterar a main nem remover o PWA. Não copiar segredos ou backups para o Git. Não usar o certificado debug efêmero.

1. No clone autorizado, checkout separado do tooling desta branch, verificar status e SHA. Preparar pasta externa inexistente com scripts/prepare_android_locked.py e o SHA web aprovado; usar o ID experimental exigido pelo gerador somente na preparação. Antes de cap add, alterar appId no capacitor.config.json para o ID confirmado e appName para FORJA, mantendo webDir, servidor localhost HTTPS, allowNavigation vazio e mixed content falso. Não modificar os arquivos web.
2. Reaproveitar lock npm revisado. npm ci --ignore-scripts --no-audit --no-fund; cap add android e cap sync android. Verificar os hashes do lock e do bundle. Ajustar versionCode e versionName do Gradle; manter target 36. Configurar ícone nativo e revisar licenças/avisos. Não incorporar nenhuma permissão de saúde, câmera direta, notificações ou SDK de IA nesta versão.
3. Manifesto release: allowBackup=false, fullBackupContent=false, usesCleartextTraffic=false; adicionar dataExtractionRules apontando para XML local, com exclusões de todos os domínios root, file, database, sharedpref, external, device_root, device_file, device_database e device_sharedpref para cloud-backup e device-transfer. Revisar regras compiladas e comportamento Samsung; não presumir que allowBackup=false sozinho bloqueia todo tipo de transferência. Referência: https://developer.android.com/identity/data/autobackup.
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
  --web-sha 045f5397e535e52f74a1af09d5ace77bc177e44b \
  --bundle-sha256 ffafb1a7dca39e685399eff3a74f7638e7f66daadae73448e3e00f5b501dd734
```

O código anterior é 0 apenas na primeira instalação. O gate exige identidade não debug, código crescente, assinatura verificada por apksigner com um único certificado esperado, permissões limitadas, atributos de segurança do manifesto, inventário web independente e origem WebView invariável. Cinco testes sintéticos locais aprovados. Ainda não testado em APK release real; a validação automatizada da presença de dataExtractionRules não certifica o conteúdo dessas regras. Inspecionar XML compilado e não interpretar o relatório como autorização para instalar. Em caso de incompatibilidade com saídas reais do aapt, corrigir a causa com evidência e não desativar as verificações.

6. Instalar somente após autorização, com dados sintéticos: abrir offline, registrar sessão e refeição, reiniciar, exportar JSON para arquivo legível e reimportar, câmera/galeria, Voltar, atualizar sem desinstalar usando a mesma assinatura. Se exportar por blob falhar no WebView, implementar ponte de exportação nativa antes de migrar. Confirmar contagens e rascunhos. Não testar com dados pessoais em CI. A instalação, assinatura permanente, backup real, migração e distribuição são atos separados.

## Limitações desta etapa
O ambiente atual possui Java, mas não Android SDK, Gradle, adb, clone local autorizado nem chave do proprietário. Nenhum APK release foi gerado/assinado, nenhum repositório privado modificado, nenhuma CI adicional iniciada. O verificador é preparação local, não publicação.
