# P0.3A — referência Web real e delimitação da camada Android

14/12/2026. Continuidade de [P0.2A](android-web-parity-p0-2a.md) e [P0](android-web-parity-p0.md). Decisão do responsável: Android homologado é a referência; a Web deve representar o app antes de incorporar U1/H1/N1/S1. Central `69dc88f37f35a20b38a892d618ee086b8a5d94ea`, produto `0f31f43ca82d2d89016c1de98e2205fbc3e6278b`. AGENTS, AI_WORKFLOW e checkpoint #100 conferidos; PROJECT/STATUS/MODULE_MAP ausentes no produto. Web Mobile prioritário, Arquitetura e Design consultados; identidade FORJA própria, sem adoção de outra marca.

## 1. P0.2A — resultado reportado e confirmado no registro

[Relatório do executor local #100/7699424815](https://github.com/christianhpo-star/Academia_app/issues/100#issuecomment-7699424815): APK 1.0.2 SHA-256 eda27c78870dd91464c03ae89c5830335247f4e2cc579babc2968a4daaee8cf9, recibo de 72 assets para aa01d9071be9edec7e87c3a5f5b8578e367c59ec. 63 comuns idênticos, 4 pontes idênticas, 5 overlays correspondentes ao recibo, zero ausências, duplicidades e divergências inexplicadas; 2 shims Cordova identificados pelo executor, plano embarcado vazio. Estado review_required legítimo. Inventário/recibo: PASS reportado; não reexecutar. Bytes do APK e recibo não disponíveis aqui, portanto não declarar reconciliação semântica independente. visualParityValidated/nativeRuntimeValidated continuam false no relatório. Não equivale a falha da homologação física anterior.

## 2. Evidência Web reaproveitada — P0.3A

CI [49209526792](https://github.com/christianhpo-star/Academia_app/actions/runs/49209526792), SHA aa01d90, SUCCESS já verificado. Recuperado e inspecionado o ZIP real [forja-visual-qa, artefato 16716118565](https://github.com/christianhpo-star/Academia_app/actions/runs/49209526792/artifacts/16716118565): SHA-256 515ab61a9aabcc4a1ead1f5a58fe0cc9f3060c5461694f1542ea9409ff6aafda, 145 entradas PNG, ZIP íntegro (testzip sem erro). Não rerodada CI. Conferência humana de recortes das capturas existentes, não novo render/navegação nem comparação com APK:

| Região | Capturas inspecionadas | Observação |
| --- | --- | --- |
| Início | home-simplificacao-390/430.png | Marca grafite/vermelho, prioridade do treino, barra inferior; registro manual de passos na Web. Android tem Movimento diário com integração. |
| Sessão | focus-320/390.png, anatomy-legs-session-c-flexora-c-back-390.png | Ações Salvar treino/Mais opções e ficha compacta; mapa T1 em fixture de flexora; fixture de foco mostra mapa indisponível para outro exercício, não assumir cobertura completa. Toast de teste sobre botão em recorte; verificar duração/posição em percurso real antes de corrigir. |
| Alimentação | nutrition-simplificacao-320/390.png, nutrition-photo-review-390.png | Ações foto e adição, lista compacta; revisão sintética com reconhecimento não conectado. Não simular seleção nativa ou IA. |
| Corpo/evolução | body-explorer-composition-390.png, evolution-weight-390.png, navigation-training-390.png | C5, composição, medidas e mapa de volume. Azul/verde são semânticos, não nova marca. |
| Histórico | navigation-history-390.png | Calendário, filtros e navegação originais. |

Capturas são de testes, com dados sintéticos e alguns componentes isolados; não provam todos os estados nem paridade de viewport Android. Sem captura de Ajustes/CP4 correspondente selecionada para esta revisão; CI/relato físico anteriores continuam distintos. Lema antigo visível é esperado na 1.0.2; não aplicar Brasa/lema novo antes do gate. Composição Web observada: referência válida para o shell comum; QA visual Android x Web e localização/distribuição/continuidade ponta a ponta permanecem pendentes.

## 3. Revisão estática dos cinco overlays e fronteiras

Consultadas as 22 substituições do `d0e5669:native/android-1.0.1/patches.json` contra os arquivos integrais aa01d90. Reproduzidas em memória, sem gravar runtime: app 13/13, nutrition-ui 3/3, nutrition-photo-ui 2/2, styles 1/1 e index 1/3 = 20/22 âncoras únicas. As duas faltantes usam query antiga `20261213-treino1`; a fonte integrada usa `20261214-hc3-cp4`. A ponte HC3 `77c09d6:native/android-hc3/forja-health-sessions.js` é quarta ponte, distinta da receita antiga que injeta três. Isso não invalida o APK conferido pelo executor, mas impede declarar a receita antiga reprodução exata sem ver o overlay final aplicado. Não rebaixar cache ou aplicar substituições aproximadas.

| Arquivo | Responsabilidade do overlay antigo | Decisão P0.3 |
| --- | --- | --- |
| index.html | viewport, ordem de carregamento das pontes | Manter shell compartilhado e scripts/versionamento do SHA integrado; manter carregamento nativo e política de safe areas específicos da plataforma. Confirmar ordem da quarta ponte no resultado real. |
| app.js | SAF com confirmação, Back Android, widgets/ações de Health Connect, atualização em foco/retomada | Preservar motor, armazenamento, fluxo e guardas comuns; adaptadores nativos exclusivos; Web nunca simula gravação SAF nem leitura de saúde. |
| nutrition-ui.js | exportação SAF e redução de duplicidade de passos quando ponte presente | Mesmos destinos da alimentação; preservar alternativa manual na Web; não ocultar dados se a ponte não existe. |
| nutrition-photo-ui.js | camera/galeria nativas com epoch/cancelamento/erro | Mesma revisão e registro manual; seletor Web real continua; sem sucesso fictício. |
| styles.css | acréscimo HC1 para widget de passos, com tokens existentes | Reusar identidade comum já correta; somente estilo compartilhável necessário após conferir delta real. Não copiar tema antigo nem CSS paralelo. |

HC3: index da Web carrega health-sessions, review, archive, store, runtime antes de app; ponte exclusiva retorna unavailable fora de Capacitor. Isso comprova presença de módulos, não concessão, leitura, renderização de sessão ou integração H1. Preservar limites de privacidade. A branch P0 continua tendo a árvore de runtime comum da versão instalada; a main/publicação Web são outras etapas. Não substituir os 68 assets apenas para copiar nomes de arquivos do APK. O build já usa fonte comum; concentrar alterações futuras em diferenças comprovadas e fallback explícito.

## 4. Próximo gate P0.3B — um único executor local, sem rebuild

Reusar o APK, expected-final.json e parity-1.0.2.json já existentes; não refazer auditoria de 72 assets. No checkout da branch P0 atualizado, confirmar o HEAD e a ausência de concorrência. Recuperar a receita efetiva do build (se existente no diretório de staging), ou produzir diffs de leitura dos cinco arquivos públicos do APK contra `git show aa01d90:<path>`, sem extrair dados do aparelho. Conferir hashes finais dos cinco com o recibo, identificar ajuste das duas âncoras de index e posição da quarta ponte, explicar alterações adicionais se existirem. Registrar somente receita/diffs públicos sanitizados e hashes conhecidos; não enviar APK, chaves, backups, planos ou histórico pessoal. Não gerar uma nova receita baseada em hipóteses; se os bytes divergirem, investigar antes de alterar a base.

Em seguida comparar Web do SHA aa01d90 (ou candidata P0 se houver alteração justificada) com os registros/capturas da 1.0.2 homologada; reutilizar evidências físicas anteriores para T1/C5/offline. Se faltarem capturas comparáveis, usar telas vazias/sintéticas ou evidência já sanitizada, sem abrir/exportar dados reais nem conceder permissões; se não houver condições, manter gate pendente. Conferir no navegador 320/390/430, largura útil, header/nav, Início, treino focado/completo, T1, CP4 com fixture sem rascunho, nutrição/foto, Corpo/C5, Evolução, Histórico, Ajustes, exportação/retorno/offline e fallback Health Connect. Reaproveitar resultados CI para o mesmo SHA; testar apenas lacunas de paridade e mudanças comprovadas. Registrar visual e runtime por plataforma separadamente, com capturas/estado equivalentes; sem destruir rascunho ou disparar novo build para obter captura.

Aceite P0.3 exige receita efetiva reprodutível ou delta confirmado, diferenças justificadas, referência visual e funcional comum comprovada, fallback seguro, e ausência de regressão. P0.4 só depois: integrar U1C.2, H1B/C, N1 (Brasa componente 1430c6d, 12 PNGs pendentes de importação) e S1 sobre esta base, preservando os trabalhos isolados. Sem novo CI, APK, reinstalação, merge, publicação, dados reais, permissões ou mudanças de runtime nesta etapa.
