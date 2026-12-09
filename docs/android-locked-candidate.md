# FORJA Android — snapshot npm corrigido

Plano #100. Branch de tooling isolada, não é fonte web de distribuição. Pai 7068e9649733611a3e0ece8a34efad2567eb16c9. Não utilizar os assets web antigos desta branch. O candidato web atual está na PR #102, SHA 85e4a2c4c9fce61a98a2bc18b2c803c2474d2271, sujeito à conclusão da CI integral. O operador deve conferir a revisão aprovada; não substituir por HEAD.

- Reuso dos blobs exatos package.json c9d8a7b55e1fbeef9552837d5682765f5fd850c6 e package-lock.json 780dc38dabfda599b0df4fd48a52342369ffb4e1, provenientes de 5dbbcb7, CI de compatibilidade 48205777736. Lock SHA256 8a958fb8a0e3f552430c1455630cace2223781d0cf633e7f3c6337c1cca1df6c, 94 dependências, tar 8.1.3, Capacitor 8.6.3. npm audit zero na prova sintética; não equivale a ausência futura de vulnerabilidades, auditoria Gradle ou build completo.
- Allowlist recebe nutrition-plan-contract.js. prepare_android_locked.py reaproveita o gerador e o verificador existentes; valida bytes, root package, override e tar, e impede uso de bundle de plano não vazio. O gate é pontual; não substitui inspeção de todos os assets ou histórico. Não instala dependências, assina, compila, envia arquivos ou modifica a origem.
- Sete testes sintéticos passaram localmente para o novo helper (hashes de script e teste conferidos). Não houve teste integrado de staging do candidato nem APK gerado nesta etapa. O teste com o lock real e build deve ocorrer depois da validação web e revisão de privacidade/licenças. A adoção é de preparação, não release.

## Procedimento depois da CI verde e revisão
No clone autorizado, com tooling desta branch e objeto Git do SHA web aprovado, criar destino inexistente fora do clone:
```sh
python3 -m unittest discover -s tests -p 'test_*android*.py' -v
python3 scripts/prepare_android_locked.py --repo . --ref SHA_WEB_APROVADO --out ../forja-locked --app-id br.com.forja.app.debug
```
No workspace gerado: conferir manifesto, executar npm audit com rede e npm ci --ignore-scripts --no-audit --no-fund (não resolver ou corrigir dependências silenciosamente), cap add/sync, harden e inspeção Gradle/Android conforme os gates da prova anterior. Não enviar o APK ou chaves a um artifact público. Revisão de dependências nativas e regras de backup ainda pendentes. A distribuição privada exige assinatura estável, autorização específica e confirmação de cota/limite de gastos; QA com dados sintéticos e exportação do plano original/backup antes de qualquer migração. Chave privada e credenciais nunca em Git, logs ou chat.
