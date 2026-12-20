# HC5 — importação nutricional e HC4.4 — complementação de treino

Decisão do proprietário, 20/12/2026 (Issue #100): ler alimentação do Samsung Health quando disponível, perguntar qual versão utilizar em caso de conflito; conciliar treinos do FORJA para completar duração, calorias e batimentos registrados.

## Contrato

- Uma única ação em Configurações/Health Connect. Autorizações explícitas por tipo; somente leitura de nutrição, exercício, frequência cardíaca e calorias ativas. Não solicitar escrita, acesso prolongado ao histórico, dados em segundo plano, GPS ou outros tipos sem decisão específica.
- Leitor nativo: NutritionRecord, HeartRateRecord e ActiveCaloriesBurnedRecord, paginação limitada, revalidação de permissão e ciclo de vida; estado indisponível/negado/parcial separado por tipo. Métricas do treino restritas ao intervalo e à origem da sessão vinculada; nenhum intervalo ou energia presumidos. Calorias ativas são observações do sensor/serviço, não diagnóstico nem ajuste automático de metas.
- Observações nutricionais com identidade origem + ID e revisão; nomes e nutrientes ausentes permanecem desconhecidos; não inferir massa, unidade, alimento ou macro. Uma refeição sem conflito entra no diário efetivo; se houver conflito a versão manual permanece efetiva até revisão. Não alterar o histórico original nem apagar registros se uma leitura vier vazia. Cada escolha é reversível; edição manual ou revisão externa invalida escolha antiga.
- Quando várias observações externas podem representar alimentos distintos ou duplicidade, ou vários registros locais competem, manter pendências e construir revisão coletiva explícita. Não somar até esclarecer. Dados de refeições totais ficam separados da composição por 100 g/porção.
- Treino local mantém séries, cargas, repetições, modalidade e demais dados. Na ligação confirmada e atual, exibir duração registrada, batimentos mínimo/máximo e média das amostras, calorias ativas registradas. Se houver métricas manuais, manter origem e tratar divergência campo a campo antes de substituir. Sem vínculo, dados externos continuam separados. Calorias com lacunas são subtotal registrado, nunca gasto total confirmado.
- Futuras métricas: distância, ritmo/velocidade, cadência — somente após demonstrar disponibilidade, pertinência e autorização de leitura própria. Não usar calorias do treino para alterar metas alimentares automaticamente.
- Busca alimentar recupera nomes identificáveis dos registros importados; não criar composição nutricional por porção sem evidência. Lote de busca personalizado já separado em fix/nutrition-personal-food-search.

## Sequência CI First

1. Contrato puro e fixtures sintéticas (este lote); não altera app instalado nem manifesto. 
2. Finalizar HC4.1–HC4.3 e validar smokes corrigidos em candidato isolado. 
3. Leitores nativos paginados, compile-only e prova de limites/revogação/duplicação. 
4. Persistência transacional com arquivo de observações e backup/restore separados ou extensão validada, preservação do estado de rascunho, revalidação antes de commit, readback e recuperação. 
5. Integrar projeção nutricional efetiva aos totais e pesquisa, conciliação de conflitos na interface (inclusive múltiplos candidatos), detalhe de treino por vínculo, estados de origem e histórico preservado. 
6. Smokes sintéticos 320/390/430px, offline, retorno de segundo plano, dados faltantes, concorrência e rollback. Suítes completas apenas para SHA novo de lógica conforme política.
7. Candidato Android e homologação física com autorização específica, backup privado e contagens comparadas; sem merge/publicação/instalação automática. N2 após estabilizar HC4/HC5.

Referências oficiais:
- https://developer.samsung.com/health/blog/en/accessing-samsung-health-data-through-health-connect
- https://developer.android.com/health-and-fitness/health-connect/experiences/workouts
- https://developer.android.com/health-and-fitness/health-connect/data-types
