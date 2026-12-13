# FORJA Android 1.0.1 — HC2 (13/12/2026)

Autorização do proprietário: “Autorizo o lote”. Escopo: leitura de passos, peso, percentual de gordura, metabolismo basal e sono pelo Health Connect. Sem merge, publicação, instalação, migração, leitura real no aparelho ou custo autorizado.

## Referências e gates
- Web: PR #105, 938ecf2743c56e8d357d9e216f619dad105bde10, base HC1 f549833d2918727a1f5bf88cb58f16dbb4296204 (CI anterior 49169430564 aprovada; não equivale a aprovação HC2).
- Overlay nativo: prep/android-1.0.1-health-metrics. Preservar prep/android-1.0.1-health-connect e APK instalado.
- Relatório independente de 58 assets-base: SHA-256 8f0bf8949d4b7796af7434f51d0c40cb7e215c6326c7603ced379f267edc0d54. Derivar pelo script versionado do relatório original verificado. Esperado no pacote: 61 assets (3 JS nativos adicionados).
- Identidade e certificado da versão instalada inalterados; versionCode 2, versionName 1.0.1. Backup: 18 exclusões e alias protegido de privacidade.
- Não gerar APK candidato antes da CI web HC2 aprovada no SHA fixado. Verificação focal do bridge, manifesto e permissões; compilação Java/Gradle ainda não executada. Usar procedimento de preparação e assinatura anterior com as referências deste lote, e verificador com --health-metrics (não combinar com --health-steps).

## Semântica e UX
- Cinco permissões de leitura: READ_STEPS, READ_WEIGHT, READ_BODY_FAT, READ_BASAL_METABOLIC_RATE, READ_SLEEP. Nenhuma escrita, leitura em segundo plano ou histórico ampliado. Permissões independentes e consentimento explícito no aparelho.
- Leitura por tipo nos últimos 28 dias, limitada e com timeout; sincronização em primeiro plano/retomada, sem reconstruir formulários ativos. Peso por observação diária mais recente, preservando pesagem manual conflitante; correção no editor existente. Gordura e basal como observações independentes; sem inferir massa magra, músculo ou água. Sono: sessão principal por data de despertar; não somar intervalos sobrepostos; estágios incompletos não viram horas efetivamente dormidas. Nenhuma mudança automática de metas ou treino.
- Histórico local e backup incluem dados novos opcionais com origem. Não enviar dados reais ao GitHub ou IA. Não importar backup HC2 em PWA antiga sem atualização compatível.

## Evidência e restante
7 casos de contrato e 4 de bridge executados com harness V8; não são CI Node/browser nem teste Java. 22 âncoras conferidas, sintaxe JS analisada. Teste de navegador adicionado na PR #105; aguardar resultado e corrigir regressões antes do build. Homologar no Samsung: recusa parcial, revogação, ausência de dado, divergência manual, restauração/backup e quatro correções originais do APK. Só comparar registros reais após autorização específica do usuário; nenhuma instalação ou migração automática.

Handoff ao Codex somente quando a etapa web estiver pronta: build, assinatura com certificado existente e testes dependentes do Android SDK/dispositivo. Os documentos HC1 são históricos; prevalecem os pins e o escopo deste documento.
