# FORJA · código e dados de teste

O código de referência está em `origin` (Academia_app). A versão integrada está em `origin/main`. Uma candidata em revisão tem sua própria branch e SHA. O espelho de código em `privado` (Forja_privado) deve ter o mesmo nome de branch e o mesmo SHA. O espelho não recebe desenvolvimento independente.

## Rotina para Codex e Antigravity

1. Confira `git worktree list`, `git status -sb` e `git remote -v`. Para a 1.0.31 use a pasta Forja-Antigravity. A pasta app é um checkout histórico com alterações locais. Não use staging antigo como fonte.
2. Em cada clone confiável com os dois remotos, rode `python scripts/forja_sync.py install`. Reinstale quando o script mudar. O pre-push fica na pasta comum do Git e atende a todos os worktrees. Use Python 3.10 ou mais recente.
3. Trabalhe em branch pública com exemplos sintéticos. Revise `git diff --cached`, envie a branch a origin e abra PR. A main exige o check verify do GitHub Actions. Não use push forçado.
4. Após o push e após cada integração autorizada, execute `python scripts/forja_sync.py mirror`. Ele copia somente commits já públicos da main e da branch corrente para o privado por avanço direto. Não modifica arquivos, não faz merge e não envia dados ao público. Havendo divergência, interrompa e confira o histórico. Atualize a main local com avanço direto quando necessário.
5. Antes de testar e empacotar, rode `python scripts/forja_sync.py check`. Ele compara os dois remotos e referências locais e sinaliza árvore suja. Registre SHA web, receita, versão e versionCode. O valor WEB da receita precisa corresponder ao commit de conteúdo escolhido. A cópia local não substitui essa conferência.

## Dados isolados

Mantenha o Actions desligado em Forja_privado. Reserve branches órfãs `dados-privados/<teste>` em checkout separado exclusivamente para arquivos de teste em `dados-privados/`. Crie o checkout sem arquivos de código. Defina o remoto de envio explicitamente como privado. Nunca derive branches públicas dessas branches, nem use merge, cherry-pick, exportação de histórico ou artefatos privados em PR público.

Use dados mínimos e desidentificados. Não versionar senhas, chaves, backups pessoais, tokens ou credenciais em nenhum remoto. Arquivos de teste reais ficam fora do bundle, dos logs, das capturas e dos artefatos públicos. O hook verifica caminhos conhecidos e não classifica conteúdo. Revise o diff antes do envio. Outros clones e edições pelo site não executam o hook local.
