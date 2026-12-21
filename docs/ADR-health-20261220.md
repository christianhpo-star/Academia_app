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
