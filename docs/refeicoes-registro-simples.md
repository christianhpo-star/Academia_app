# Alimentação: registro simples

## Problema

O diário exigia atravessar painéis grandes e formulários da prescrição antes de registrar uma refeição. Mesmo sem lançamentos, cada refeição podia exibir várias opções, substituições, quantidades e ações. Essa organização tornava a página extensa e o registro cansativo.

O objetivo desta alteração é recuperar o uso cotidiano: registrar o que foi consumido, revisar quantidades e salvar, mantendo a dieta disponível por escolha do usuário.

## Decisões de interface

| Área | Comportamento |
| --- | --- |
| Data | Aparece antes do resumo e permanece acessível durante a rolagem. |
| Resumo | Calorias registradas / meta vigente; nutrientes em detalhe recolhido. |
| Dia vazio | “Sem registros hoje” ou “Sem registros neste dia”; ausência de lançamentos não equivale a consumo zero. |
| Refeições | Cinco cartões compactos, sem formulário de prescrição aberto. Alimentos registrados ficam recolhidos. |
| Adicionar | O botão da refeição abre um único editor com data e refeição selecionadas. |
| Busca | No topo do editor, com Recentes, Favoritos e Minha dieta. |
| Quantidades | Editáveis na lista; unidade explícita, decimais com ponto ou vírgula. |
| Repetição | Copia para revisão os registros da última data anterior da mesma refeição. Não presume que a prescrição foi consumida. |
| Dieta | Consulta opcional; escolher uma opção preenche o editor. O consumo só é registrado em Salvar refeição. |
| Ações menos frequentes | Frutas, porções, cadastro manual, horário e observações ficam sob demanda. |
| Metas | Reúne origem da meta, metabolismo e equilíbrio opcional, sem ocupar o diário. |

## Fluxos

### Alimento recente

1. Adicionar na refeição.
2. Selecionar um recente cuja quantidade anterior aparece na lista.
3. Salvar refeição, ajustando a quantidade antes se necessário.

### Vários alimentos

Buscar, ajustar e adicionar itens no mesmo editor; salvar a refeição uma única vez. Não há um segundo diálogo para cada alimento.

### Consultar a dieta

Minha dieta abre uma biblioteca recolhida sem criar lançamento. “Usar esta opção” carrega os alimentos para revisão. Opções e substituições continuam disponíveis, sem aparecer por padrão no diário.

## Dados e persistência

- Nenhuma migração de schema ou troca de chave de armazenamento.
- Nenhuma alteração das metas existentes por causa do redesenho.
- Histórico, favoritos, alimentos personalizados, prescrição e quantidades originais são preservados.
- Fechar o editor mantém um rascunho válido; o rascunho não entra nos totais de consumo.
- Quantidade vazia, zero ou inválida não salva silenciosamente a quantidade anterior.
- Uma escolha ainda em edição exige adicionar ou cancelar antes do salvamento.
- O mesmo ID de refeição não é inserido duas vezes por submissão repetida.
- O total continua a distinguir composição conhecida, estimativa e valor desconhecido.

## Verificação

- Testes de lógica: 341 passaram na verificação local.
- Sintaxe JavaScript e integridade dos recursos offline: passaram.
- `tests/smoke_nutrition.py`: regressões de registro, edição, favoritos, rascunho, catálogo, whey com leite, porções, metas e equilíbrio.
- `tests/smoke_nutrition_simple.py`: diário compacto, dieta opcional, três ações para recente, repetição com revisão, valores fracionados, bloqueio de quantidade inválida, persistência e larguras móveis.
- O workflow `Validate FORJA` executa todos os testes independentes de navegador e produz capturas para revisão visual. A execução e seu resultado ficam vinculados ao pull request.

## Situação da entrega

A alteração é revisada na branch `feat/refeicoes-registro-simples`. A integração à `main` e a publicação dependem de aprovação dos testes de lógica, recursos offline e interação no navegador, além da revisão das capturas móveis. O pull request registra a validação e a versão integrada.

O pedido ao UX Pilot retornou restrição de acesso nesta sessão; este redesenho foi implementado diretamente no código, sem atribuir ao serviço uma avaliação ou geração que não ocorreu.

## Recursos offline

Versão `20261130-meals-simple1`, cache `v84`. A atualização troca apenas arquivos do aplicativo; não limpa o armazenamento dos registros.
