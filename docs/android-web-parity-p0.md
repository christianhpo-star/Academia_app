# P0 — Paridade Android 1.0.2 / Web, antes de U1C.2

14/12/2026. Decisão do responsável: conferir e preservar identidade e módulos avançados do aplicativo, usar o Android como referência e atualizar a base web para representar o app antes de incorporar melhorias. Preparação documental isolada, sem autorizar release, instalação, merge ou deploy. Central 69dc88f37f35a20b38a892d618ee086b8a5d94ea; AGENTS/AI_WORKFLOW consultados. PROJECT/STATUS ausentes no FORJA; issue #100 é checkpoint.

## P0.1 — Identificação e diagnóstico

- Relatório de compilação [#100/7694467730](https://github.com/christianhpo-star/Academia_app/issues/100#issuecomment-7694467730): Android 1.0.2 versionCode 3, applicationId br.com.forja.app, SHA-256 do APK eda27c78870dd91464c03ae89c5830335247f4e2cc579babc2968a4daaee8cf9. Relatório de instalação [#100/7694830408](https://github.com/christianhpo-star/Academia_app/issues/100#issuecomment-7694830408) confirma atualização física in-place, preservação dos rascunhos, T1, C5 e offline; CP4 e concessão/leitura efetiva HC2/HC3 não executadas no aparelho. Não presumir acesso ao aparelho neste chat. Último APK homologado é 1.0.2, não 1.0.1.
- Fonte compartilhada reportada: `aa01d9071be9edec7e87c3a5f5b8578e367c59ec` (feat/forja-integrated). CI 49209526792 success no SHA exato reconfirmada via API. Main b3a861df9f6be2a3ec5181eb0f77233f89d85b6c é ancestral, 50 commits atrás; comparação retorna 131 arquivos. Não presumir que o site atualmente implantado corresponde a main sem verificar. Base nativa de preparação `d0e566933fe477e18f18b9e511740b923d757db0` e plugin HC3 77c09d69b6c903924f8953ef2b1bb72d62b5e041. O styles.css da branch de preparação nativa isoladamente ainda tem tema azul/verde legado: ela não é a fonte web final do APK. Usar pins do build, não o nome da branch Android.
- Identidade aprovada em docs/forja-brand-mobile.md (blob ae5ecb6386a58b27b402c38124923d56e2a6d44d): grafite #171717, vermelho #A61E22, marfim #F3EDE3, logo F com seta SVG blob 713381460b53d10a3b1a767925d05d3329bf0e86. styles.css da fonte compartilhada (blob 921d12776530a5c7387aefd347c60f2e0ba0e4d6) possui declaração posterior de marca na linha 2799 e regras de ação, seleção, navegação, ajustes, treino e alimentação. Verde #8BD6A5 é estado/progresso, não marca primária; vermelho claro #F2797D e seleção #3C2021. A prévia U1C.1 copiou tokens iniciais e criou CSS próprio verde, sem a cascata final e sem a marca real. Prévia rejeitada como referência de identidade; preservar lógica/testes do editor, revisar encaixe na tela T1 real. Nenhuma mudança de marca.
- Inventário estático da fonte: 68 caminhos únicos declarados em APP_FILES/VISUAL_FILES de sw.js + próprio sw.js; todos blobs regulares presentes, referências HTML e ícones do manifesto cobertas. Relatório Android afirma 72 arquivos em assets/public. A diferença é compatível em quantidade com as quatro pontes JS (forja-native, forja-health, forja-health-metrics, forja-health-sessions); isso é hipótese até comparar os bytes do bundle final. O arquivo expected-final.json citado não está nas árvores versionadas inspecionadas. Não usar manifesto de bundle ec8d139 (58 assets) como prova da candidata integrada.
- Verificação estática de âncoras do patches.json legado de d0e5669 contra aa01d90: 20/22 substituições únicas possíveis em sequência por arquivo (app 13/13, nutrition-ui 3/3, nutrition-photo-ui 2/2, styles 1/1, index 1/3; as duas restantes incluem versões antigas de scripts). Não aplicar overlay antigo cegamente, não declarar equivalência pelo número de arquivos. Não houve extração do APK, reconstrução nativa, leitura de dados, validação visual física ou nova CI.

## P0.2 — Recuperação da referência exata (bloqueia integração)

Executor local Antigravity/Codex: localizar o APK assinado já homologado e expected-final.json/recibo do build, sem nova compilação. Conferir SHA-256, versionCode e identidade. Extrair somente assets/public do APK para diretório isolado (não extrair banco/armazenamento de usuário, não capturar dados pessoais). Conferir caminhos, tamanho e SHA-256 contra manifesto final e fonte compartilhada; classificar diferença em conteúdo comum, overlay legítimo, ponte exclusiva e desvio não explicado. Registrar recibo sanitizado e hashes no GitHub, e reconciliar fonte/patches reais faltantes somente se necessários; não enviar APK, chaves, arquivos de nutrição pessoais ou backup. Se o hash não corresponder, interromper e localizar a versão realmente homologada. Reaproveitar CI aprovada para aa01d90, não reconstruir APK nem reinstalar para essa auditoria.

## P0.3 — Base web representativa

Esta branch parte da árvore comum do APK reportado; os 68 assets permanecem byte a byte iguais a aa01d90. Só este documento é novo. Ainda não é uma sincronização final do APK nem publicação da web. Consolidar uma única fonte comum de layout, estilos, módulos e contratos; manter adaptadores nativos explícitos, não copiar Java/Capacitor ou exigir APIs Android no navegador. Web deve mostrar os mesmos fluxos e estados, com fallback honesto para Health Connect, foto, permissões, notificações, exportação SAF e compartilhamento nativo; mocks de teste somente com dados sintéticos e identificação explícita, sem falso sucesso. Preservar safe areas, Voltar, rascunhos, cache/offline, chaves e política de backup. Comparar o overlay final com a fonte e resolver somente divergências justificadas, nunca reintroduzir tema antigo. Renderizar o shell real e conferir Início, Treinos (T1, focado/completo, seleção, mapas, RIR, + Série, salvar/mais opções), Alimentação (busca/foto/registro), Corpo C5, Histórico, Evolução e Ajustes. Conferir CP4 e HC3 presentes sem presumir autorização de leitura; navegação original e identidade mantidas. Testar com fixture sintética em 320/390/430 px, estados sucessivos e capturas equivalentes à versão homologada, incluindo o APK em ambiente autorizado apenas sem alterações/dados reais. Sem acesso físico, registrar pendência em vez de inventar correspondência. Validação de runtime e visual antes de considerar a base fiel; atualizar web implantada só por aprovação específica.

## P0.4 — Retomar U1/H1/N1/S1 apenas após paridade

Preservar branch unilateral `5fd7b0f61978ce421f3359c593e98f4b8ad2dff3`, semanal `22c8725e60f938ffc6e2424891d14755c21cba9b` e catálogo N1 Brasa `a793012bea3747bedd63c9a4ccdc2f00d57037de` (mensagens/lema aprovados, arte pendente). Não descartar, sobrescrever ou repetir testes por rotina. Reconciliar módulos/consumidores por diff e conflitos explícitos sobre a base verificada; editor unilateral usa cartão T1 e classes/tokens reais, sem outro shell, rodapé ou CSS de identidade paralelo. Revalidar scripts/FOCUS/persistência/backup/rollback e CP4 confirmado antes de ativar escrita. H1 reutiliza HC3, N1/S1 usam adaptadores nativos com fallback web; novas permissões dependem de autorização. Testes focais existentes são evidências de seus artefatos, não homologação integrada. CI integral somente na nova candidata reconciliada, gate de atualização in-place e assinatura permanente em versão posterior à 1.0.2, sem mudança no app atual ou publicação sem autorização. A branch main e a instalada são preservadas.

## Inventário estático de referência (68 assets web, não manifesto do APK)

Blobs Git e tamanhos obtidos na árvore de `aa01d9071be9edec7e87c3a5f5b8578e367c59ec`; não são hashes SHA-256 extraídos do APK. O logo SVG de fonte não aparece como recurso externo da lista do service worker; conferir a sua integração no cabeçalho e recursos nativos sem adicioná-lo automaticamente.

| Caminho | Blob Git | Bytes |
|---|---|---:|
| `activity.js` | `ae16626115ac28da0fdcd4cd7ad3d1fd18c97c96` | 9455 |
| `app.js` | `5e6eaf71522994ee426f40d859e4e701d1094214` | 304306 |
| `assets/muay/adductors-end.webp` | `cdae5a5ca3e5a10e6dcf3f05f10a07493e685220` | 16448 |
| `assets/muay/adductors-start.webp` | `31028be65602ce6fc99a51e67c62b1b53d3b1704` | 18172 |
| `assets/muay/leg-raise-end.webp` | `cfa7324d564a85ef6917e5061f2a03e2b0915924` | 21690 |
| `assets/muay/leg-raise-start.webp` | `585f9a946c1c76e59ce5375588570f95254678f4` | 22776 |
| `assets/muay/reverse-lunge-end.webp` | `3e0f2552e26b989ef1847e0bb3d5a9bbc3a9e6cd` | 31234 |
| `assets/muay/reverse-lunge-start.webp` | `3979c15db94a4de20b6354feb47c0ae0ab20f6e7` | 29482 |
| `assets/muay/rope-march-end.webp` | `a4840c3cb5fc948e6f306495da26237541524993` | 23054 |
| `assets/muay/rope-march-start.webp` | `d00778325ef0f2a3e40cf7fb44cab0bcbdeebf03` | 23588 |
| `assets/muay/thoracic-end.webp` | `4b634b8e11193ad63ba321c171a9e25548c067f8` | 24530 |
| `assets/muay/thoracic-start.webp` | `6a3f0476a45d0bfb5854152388a226543722575c` | 22972 |
| `body-measures.js` | `a9879d3786c764912c2201ec5a1c324758b67e39` | 18693 |
| `calendar.js` | `126c56a421b0533c7f8c834c60d674ac8f6996eb` | 10071 |
| `cardio.js` | `cd3836f4b84d750a956549f9d51d1a2095f99ffe` | 8771 |
| `catalog-advice.js` | `dbb290901359c200959b250879995cffaf94e2a8` | 9952 |
| `catalog-recommendations.js` | `a5489b74a38b83e0a9e163ef79ac281a2f5dc78f` | 23163 |
| `catalog-session.js` | `3d6ff77291f0febe6de77983e9122f059c288864` | 4204 |
| `consultive-coverage.js` | `e6fb27f2ba8b3a0282f7c9ea1aa45336b8276883` | 10596 |
| `consultive-onboarding.js` | `d5ccecb62aaadbc31482774769971b3e1aab3923` | 10554 |
| `consultive-planner.js` | `bd649e66808386f5309a86600be42aaa9810c862` | 9346 |
| `consultive-prescription.js` | `c6f4a9de726a631226d95400c10e76330a1e8fac` | 10684 |
| `consultive-ui.js` | `93d1329a8ac8449d734717294af16bb9c7fbe736` | 9933 |
| `daily-routine.js` | `ae828ec84f691f5cd30c3428ccfb3dc7658430fb` | 6501 |
| `data.js` | `611cc1b7fb751c2988ca7f046d64e14529a1abab` | 8252 |
| `dose.js` | `80b6e8fe7ac712cb64088b786cd9de54e9fa8781` | 19219 |
| `engine.js` | `283620a9eca0f690ff8fda03fae00db0c86453c5` | 16131 |
| `evidence-library.js` | `9dbd90710fc01c303f9fa65acdf577269a3f0c8f` | 75598 |
| `evolution-dashboard.js` | `28adac393217c7359d41d1784680c4d3398430e2` | 49766 |
| `exercise-anatomy.js` | `6d1db028dc2b7bfcea186a1fdc575ee02c291c9d` | 32108 |
| `flex.js` | `b0ace95ddc050591662c7bff9e065b14634315b4` | 28794 |
| `focus.js` | `2be8768d1e765807e2e66348f17b4027d1a88575` | 4302 |
| `free-workout.js` | `df84ae2d6aeb1de7b1f9ee679eb57959ab6ff988` | 8595 |
| `goal-planner.js` | `233f8d6e2aabb2add60b214cf490e6e7ba870a78` | 10440 |
| `health-import.js` | `e64b2d4433517ed315599c0e1a46892727db236a` | 13636 |
| `health-session-archive.js` | `c8685275ef37a52e5896113e99d9dd98fbb2b11a` | 9056 |
| `health-session-review.js` | `4cd26a65a756f97c008532041b5016c71462f58b` | 7917 |
| `health-session-runtime.js` | `f15756e398835ff275e5a3aa6636e56bc716b774` | 5362 |
| `health-session-store.js` | `7b5e8e86cb5bb9472628e8988ef08db82fb38cbb` | 12205 |
| `health-sessions.js` | `a3b551654ad02b1c1dd9ac88fad19cad0a57bcc0` | 7872 |
| `icons/icon-192.png` | `a1fef12a8f6043c69c816233406baed4cb617b0b` | 1361 |
| `icons/icon-512.png` | `42dfbe11d9efab0c1fb5894bcfb106b9047e7354` | 3466 |
| `index.html` | `6fec0a3babf3af77dbbb29e141682cf20ac114f7` | 8157 |
| `manifest.webmanifest` | `59ed8f605e4e4611515ab006fa994a92dff81a37` | 601 |
| `muay-visuals.js` | `fb03e8056902d2b5a4eb541eff2a29d757a2694c` | 6489 |
| `muay.js` | `8d76387b55856ed88c3056811123ddc62e84ed2c` | 60924 |
| `muscle-body.js` | `1822ae5137568ad8b5a1c8c4a91fb0611276c921` | 20182 |
| `muscle-history.js` | `e96eed7e3a7b9578c5c0f245539fd129864ea81a` | 9968 |
| `muscle-map.js` | `46396627d2d74ccd62fb002fe596c0d99923cc1b` | 20582 |
| `nutrition-balance.js` | `94da3ab7d7260edd7b765281c73ab37e62c56479` | 12123 |
| `nutrition-catalog.js` | `1520225b1ecee8f9ed659eb2b8c27b8a8d71d8ee` | 61425 |
| `nutrition-goals.js` | `5c02c5d7eb71b9dea70c3f061895c68a48d1bb76` | 8015 |
| `nutrition-photo-ui.js` | `92646f0cbfc2f62ae3c3a635deb485edee960540` | 11863 |
| `nutrition-photo.js` | `aaf4142f6bfa8204908ae0029a63f8311b9d75d6` | 2983 |
| `nutrition-plan-contract.js` | `ffb8fea72f3da00daaa836bf426a79a5c0f5412b` | 3864 |
| `nutrition-prescription-data.js` | `3d46b64d41cf81296567f506fca8c643e6b7fadb` | 526 |
| `nutrition-prescription.json` | `b7e0b8fdb76701da96c2eccec6a0700ac1eac3db` | 40 |
| `nutrition-presets.js` | `223dfae0d1c9008bbd9cd057cbe93bab7be28b19` | 5376 |
| `nutrition-ui.js` | `b189f29abb0718cae223e1caa9f11d394d23e805` | 119813 |
| `nutrition.js` | `f64687eeef288a5b48ead0f44a22accb8e7ea5cc` | 17215 |
| `performance-trends.js` | `c0414d7c9fefad1d1e4659090acddefe8a8c158c` | 6038 |
| `reminders.js` | `3e63e714625ab489a655c48a770f46bd6e32ea84` | 10302 |
| `share-sticker.js` | `5cab227c8952e0101f89fe1814ceb66982c8f26a` | 7595 |
| `share-summary.js` | `a484ef7d02051bd8aee38c821fda8fe8f0723a0a` | 5823 |
| `styles.css` | `921d12776530a5c7387aefd347c60f2e0ba0e4d6` | 276481 |
| `sw.js` | `2edad925795e8c2d8f4dacea838bf74bc3d7cd36` | 5598 |
| `training-balance.js` | `8c525436db5dfa9bfa5a6550a985858ac8f3808f` | 7204 |
| `training-sets.js` | `8ccdaaab2001e8eb66e8aa7397506517850f0055` | 2232 |
