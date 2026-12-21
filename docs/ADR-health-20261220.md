# Decisão local de 20/12/2026 — leituras do Health Connect

Autor da proposta e implementação local — Codex. Aprovação de Christian nesta conversa em 20/12/2026, “Sim, implementar localmente”, em resposta ao agrupamento dos pedidos escolhidos, separação das kcal diárias e destaque das revisões individuais. Base Academia_app 99e48b5, Android 1.0.13 RC (14).

A tela reúne categorias opcionais sem pré-seleção. A ponte solicita de uma vez somente as selecionadas ainda não autorizadas. O Android decide a apresentação e a concessão. A leitura diária de calorias ativas é restrita ao dia local e à origem Samsung. Métricas vinculadas continuam exigindo acesso às sessões. Ao descartar os dados privados, o app libera uma nova sincronização em primeiro plano se estiver habilitada. Sem mudanças de armazenamento, metas, histórico ou manifesto.

A alternativa de vincular automaticamente sessões semelhantes foi descartada pelo risco de associar treinos diferentes. A revisão em lote preserva confirmação e ações individuais. O resumo detalhado de sincronização fica recolhido.

PASS local — node --test tests/health*test.cjs (213), git diff --check, javac com Android 36 e Capacitor local para HC5. Chrome com ponte simulada, 320/390/430/1280 px. Em 320 px, seleção de passos e kcal, concessão parcial de kcal, atualização, retorno e detalhe de 125 kcal sintéticas. Sem leitura de dados pessoais.

NÃO EXECUTADO — APK integrado, manifesto final, consentimento e retorno no Samsung, assinatura, instalação ou publicação. Conferir as categorias declaradas na montagem do APK, cancelamento, concessão parcial, pausa e retorno em menos de cinco minutos.

## Revisão 1.0.15 — Christian autorizou “Sim, corrigir e atualizar o Samsung” em 20/12/2026

Codex verificou na 1.0.14 que o dispositivo registra calorias ativas com origem própria. A restrição de origem Samsung permanece nas sessões. Para o dia local, usar o total de calorias ativas do Health Connect sem filtrar o aplicativo de origem. Nenhuma permissão nova. O total inclui a atividade, portanto não somar novamente os treinos. Não alterar alimentação, importações ou armazenamento.

## 1.0.17 — totais por exercício, 20/12/2026

Autor Codex. Christian aprovou “Sim, incluir as kcal do treino e atualizar”. O Samsung Health registra energia total em intervalos de exercício. Adicionar READ_TOTAL_CALORIES_BURNED como leitura opcional no seletor, restrita ao dia local, origem Samsung, com acesso a exercícios. Exibir em memória apenas pares únicos com os mesmos limites de tempo (tolerância de representação inferior a um segundo), inclusive treinos genéricos. Sem alteração dos vínculos, metas ou soma ao total ativo. A abertura inicia sincronização quando habilitada mesmo se não receber pageshow.

## 1.0.18 — gasto diário e correspondência por tipo e horário

Autor Codex, 20/12/2026. Christian escolheu “Gasto diário completo, incluindo repouso e treinos, se houver cobertura” e autorizou implementar, assinar e atualizar o S25. Em seguida pediu minimizar ações manuais e definiu os grupos musculação, cardio e Muay Thai. O total estimado do Health Connect usa a permissão existente e o intervalo local de hoje. A soma das sessões é apenas um resumo recolhido. A ficha usa o arquivo de métricas existente com totalKcal opcional, sem alterar séries ou metas. O acesso ao total também é verificado no backup.

O Forja tem a hora de salvamento, sem garantia de término. Para sincronização completa de hoje, usar 15 minutos de tolerância, candidato único em ambos os sentidos, mesma data, tipo compatível e nenhuma sobreposição. O tipo genérico Samsung 58 pode corresponder à musculação. Boxe e artes marciais usam o grupo de luta. Empates, vínculos contestados e ausência de horário não são resolvidos automaticamente. Em até 30 minutos, destacar sugestão se o segundo candidato estiver ao menos cinco minutos mais distante. Desvincular pausa a sugestão até Reconsiderar. Sem concessões novas.
