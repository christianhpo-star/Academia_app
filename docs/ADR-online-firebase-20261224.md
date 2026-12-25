# ADR — Versão Online FORJA (Firebase Auth + Cloud Firestore)

- **Data:** 2026-12-24
- **Status:** Aprovado para implementação em lote (Lote 1 Web/PWA; Lote 2 Android)
- **Branch:** `feat/forja-online-firebase`

## 1. Decisão
Adotar **Firebase Authentication** (Google + E-mail/Senha) e **Cloud Firestore** (plano gratuito Spark) sobre o modelo **offline-first** existente no FORJA, sem remover o armazenamento local (`localStorage`) nem os backups JSON.

## 2. Separação de papéis e privacidade (futuro Personal/Treinador)
- `users/{uid}`: perfil do usuário (`role: 'student'` por padrão; elevação para `'trainer'` protegida contra auto-promoção no cliente).
- `users/{uid}/sync/state`: estado pessoal sincronizado (treinos, séries, cargas, Muay Thai, medidas, alimentação, fichas e metas). **Acesso estrito ao próprio `uid`** — nunca exposto a treinadores.
- `relationships/{trainerUid}_{studentUid}`: vínculo explícito entre treinador e aluno (`pending` → `active` apenas com consentimento do aluno; revogável por ambos).
- `users/{studentUid}/assignedPlans/{planId}`: fichas prescritas por treinador com vínculo `active`, sem leitura automática de diário alimentar, peso ou Health Connect.
- Dados brutos do **Health Connect** permanecem restritos ao aparelho.

## 3. Regras de sincronização conservadora
1. Toda alteração continua gravando localmente primeiro (funcionamento offline garantido na academia).
2. No primeiro login com nuvem vazia, o cliente gera cópia local de segurança e envia o estado validado.
3. Na mesclagem entre nuvem e aparelho:
   - Sessões de musculação e Muay Thai são unidas por `id` (sem duplicar nem apagar sessões existentes).
   - Pesos, medidas e registros alimentares são unidos por `id` / `date`, preservando o mais recente em conflito.
   - Rascunhos de treino em andamento no aparelho atual nunca são sobrescritos silenciosamente pela nuvem.

## 4. Habilitação administrativa do Personal

O primeiro acesso cria o perfil com `role: 'student'`. O cliente não pode alterar esse campo. Não há painel de promoção nem Cloud Function de administração neste repositório.

1. O administrador confirma a identidade e o UID da conta que já fez login.
2. No projeto correto do Firebase, abre o Firestore e localiza `users/{uid}`. Altera apenas o campo de texto `role` para `trainer`. Uma operação administrativa equivalente pode ser feita pelo Admin SDK em ambiente autorizado.
3. A pessoa abre **Ajustes → Conta e nuvem** e toca em **Atualizar**. O aplicativo consulta o perfil no servidor. Somente `trainer` habilita o convite de alunos e o envio de sequências.

Se a consulta falhar, a área de treinador permanece oculta até nova verificação. O aluno continua com acesso às funções de recebimento quando os dados estão disponíveis. O controle visual não substitui as regras do Firestore. Para encerrar um acompanhamento, revogue o vínculo correspondente. A troca do papel por si só não revoga vínculos ativos.
