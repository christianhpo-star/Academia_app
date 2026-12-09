# FORJA Android — preparação segura dos recursos web

Plano mestre #100; esta branch é somente ferramenta de preparação, não o projeto Android nem a release. Base de referência Science13 b3a861d. PRs #97/#99 permanecem independentes e sem alteração. Não iniciar o runtime nativo antes de conferir o gate de estabilidade.

## Pré-requisitos propostos

- Capacitor 8, Node >=22, Android Studio >=2025.2.1 e SDK de compilação/target 36, confirmar versão exata/lockfile e aparelho antes de instalar dependências. JDK 21 candidato; confirmar compatibilidade com o Gradle/AGP efetivamente gerado. Não assumir que o mínimo de plataforma do Capacitor garante compatibilidade com Health Connect ou com todas as APIs web do FORJA.
- Referências oficiais: https://capacitorjs.com/docs/v8/getting-started/environment-setup ; https://capacitorjs.com/docs/v8/android/setting-target-sdk ; https://capacitorjs.com/docs/v8/android.
- Na sessão atual, Node 22.16.0 e Java 21 disponíveis; sem clone local, Android SDK, Gradle ou adb no PATH e sem aparelho acessível. Não foram instaladas dependências.

## Ferramenta criada

`scripts/stage_android_web.py` lê exclusivamente blobs regulares de um commit Git, cruza listas literais APP_FILES/VISUAL_FILES do service worker com referências do HTML e ícones do manifesto, e aplica allowlist explícita de paths. Não executa JS do repositório. Exclui backups, docs, testes, diretórios privados, arquivos não rastreados e alterações não commitadas. Falha se houver referência não autorizada, recurso ausente ou destino existente. Não é scanner de segredos dentro de arquivos autorizados; revisar conteúdo e licenças dos assets antes de distribuição. Gera `www/` e relatório de hashes separado do bundle, sem alterar fontes.

Comandos (no clone autorizado, após confirmar o SHA):

```sh
python3 -m unittest discover -s tests -p test_stage_android_web.py -v
python3 scripts/stage_android_web.py --repo . --ref SHA_VALIDADO --out /caminho/novo/forja-stage
```

Validação local em seis testes sintéticos: exclusão de backup/docs/arquivo não rastreado, uso do blob commitado e hashes, proteção de destino existente, path não autorizado, asset ausente, lista não literal, cobertura de referência e symlink. Todos passaram. A prova não substitui execução contra o clone real, regressão web ou build Gradle.

## Próximo passo após os gates de #97/#99

1. Consolidar candidato estável, executar staging no SHA integrado e conferir integridade da lista de arquivos. Revisar nova allowlist se surgir asset legítimo.
2. Definir applicationId e origem local estáveis, sem servidor remoto/cleartext. Proposta de ID de teste a confirmar: br.com.forja.app.debug (não fixar identidade de produção sem decisão). Manter assinatura e origem após primeira instalação real. Separar debug e release.
3. No runtime nativo, impedir registro/update/reload do service worker (app.js contém fluxo atual); assets embarcados substituem cache PWA no APK. Preservar integralmente o fluxo web. Não apagar localStorage, cache ou dados do PWA. Verificar navegação Voltar, câmera/galeria, arquivos, exportação/importação, safe areas e offline.
4. Criar package.json/lockfile e projeto Capacitor só após validar versões e aprovar as dependências; build debug com dados sintéticos, sem credenciais/SDK de IA/Health Connect/novas permissões por enquanto. Depois notificações e integração de saúde por fases do plano mestre.
5. Documentar assinatura e backup/importação; sem deploy, merge, APK distribuído ou migração real sem autorização específica.
