# FORJA — validação proporcional ao risco

Decisão aprovada pelo responsável do projeto na conversa de 06/12/2026 ("Gostei, vamos fazer isso"), em resposta à proposta de reduzir testes repetitivos. Aplica-se aos próximos incrementos, sem alterar os critérios da correção da Central do Dia em andamento (PR #91).

## Fluxo de trabalho
- Agrupar mudanças relacionadas antes de enviar ao GitHub. Trabalhar localmente quando o código estiver disponível.
- Antes de subir: revisar o diff, verificar sintaxe e executar apenas os testes diretamente afetados. Alterações visuais exigem conferência de legibilidade e ações essenciais; para escopo visual de baixo risco, a revisão real em tela estreita pode ser feita pelo responsável durante o uso, conforme a decisão de 07/12/2026. Não confundir mockup com aplicativo renderizado.
- Cores, espaçamento, tamanho, ícones e rótulos: revisão visual e testes focalizados conforme o impacto. Novos alimentos e exercícios: validar dados, unidades, fontes e cálculo/cadastro afetado. Novas funções: testar o fluxo e regressões específicas.
- Dados persistidos, cálculos nutricionais, prescrição, motor de treino, recomendações, importação/exportação, cache comportamental, migrações, contratos e alterações estruturais: preservar os testes de regressão completos. Também executar a bateria integral em grandes versões.
- Não corrigir teste apenas para fazê-lo passar; reproduzir a causa. Não repetir resultados atribuídos a outro SHA. Não publicar se a validação exigida falhou.
- Autorização de merge/publicação continua específica para a versão. Não apagar dados para testar atualização.

## CI automatizada
O workflow Validate FORJA usa o diff Git verificado, não o título da PR ou um rótulo.
1. docs: somente README.md e arquivos Markdown em docs/. Executa a checagem rápida da política; não inicia o navegador.
2. visual: somente styles.css existente, opcionalmente com as cinco alterações de versão de cache sincronizadas e byte a byte equivalentes (sem alteração da época principal da cache). Sintaxe, integridade de assets e somente um smoke representativo (smoke_ui_system.py). Os outros seis scripts continuam disponíveis em validações completas ou direcionadas.
3. full: qualquer outro arquivo de lógica, dados, teste, configuração, arquivo novo/excluído do runtime, comparação indisponível ou incerteza. Mantém todos os testes unitários existentes e todos os smoke_*.py. O disparo manual em Actions > Validate FORJA > Run workflow também é sempre completo, para versões importantes.

A política não permite rebaixar alteração de JavaScript por ser chamada de visual. Mudança de layout em app.js pode envolver regras; por ora entra na bateria completa quando enviada à CI. Desenvolver essas melhorias em lotes reduz repetições. Não há nova dependência, cobrança ou runner. Não alterar as asserções de testes existentes para encurtar a execução.

## Evidência
O seletor foi testado localmente em sete casos de unittest (incluindo repositório Git temporário, CSS, documentação, cache, alteração adicional de lógica e falha fechada). A primeira alteração do próprio workflow é de risco estrutural e exige a CI completa uma única vez. A política só passa a reger a main após integração autorizada.

## Simplificação aprovada em 07/12/2026
O responsável informa que o FORJA é exclusivamente pessoal e aceita testar funcionalidades mais visuais durante o uso. Para mudanças de baixo risco classificadas como visual, executar um smoke em vez de sete (redução de aproximadamente 86%); conferir ações essenciais e revisão de código antes de publicar. A verificação visual em aparelho real pode ser feita pelo responsável após a publicação autorizada, registrando pendências e correções, sem confundi-la com QA já executado. Ajustes que possam ocultar ações essenciais ou causar perda de acesso merecem teste direcionado. Nova funcionalidade deve ser testada no fluxo afetado; código, dados, persistência, cálculos, prescrição, recomendações, migrações, contratos, offline e mudanças de política continuam sujeitos ao escopo conservador full na CI. Não enfraquecer o seletor nem excluir testes. A mudança do próprio workflow precisa de validação integral inicial. Reusar resultados do mesmo commit quando houver evidência, evitar reexecuções sem mudança ou causa concreta.
