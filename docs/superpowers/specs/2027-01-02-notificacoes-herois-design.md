# Notificações do FORJA com heróis (APK Android)

**Data:** 02/01/2027 · **Base examinada:** `feat/forja-1031-treino-evolucao` @ `564e424`, com alterações locais de outros lotes · **Estado:** desenho conversado e aprovado nas linhas gerais; documento aguardando revisão do responsável. Nada implementado.

## Intenção

O FORJA no celular deve avisar na hora certa, mesmo fechado, com som e vibração próprios e com a voz de um herói: refeição por registrar, fim do descanso, recuperação e rotina pessoal. A leitura de que o objetivo é não depender de abrir o app para lembrar é do executor e não foi contestada.

## Objetivos

- Avisos agendados que funcionem no APK com o app fechado e depois de reiniciar o celular.
- Som e vibração distinguíveis por tipo de aviso.
- 12 heróis, cada um com perfil e mensagens próprias, sérias ou cômicas.
- Cada pessoa escolhe um herói favorito ou **Surpresa** (alterna entre os 12).
- Controle por tipo de aviso, com horários e teste.

## Fora do escopo

- Notificações na versão web/PWA e push por servidor.
- Textos redigidos pela própria pessoa.
- Leitura do Health Connect com o app fechado.
- Avisos de round do Muay Thai com o app fechado, e o modo Squad (ainda no laboratório).
- Agendar as sugestões de revisão existentes (peso, medidas, bioimpedância, passos, perfil). Continuam como hoje, ao abrir o app.

## O que faria o resultado falhar

- Aviso de refeição já registrada neste aparelho.
- Sintoma, dado de saúde ou nome de medicamento no texto de uma notificação.
- Piada que cobre ou julgue alimentação ou corpo.
- Cobrança de dose perdida ou repetição insistente do mesmo aviso.
- Ligar o tom de um herói à sua aparência.

## Como está hoje

- Existe ponte Android própria (`native/android-notifications/`). O descanso já é agendado (até 180 s), com som padrão, vibração e canal de prioridade alta.
- Os lembretes contextuais só são emitidos ao abrir o app.
- A rotina pessoal tem horários, mas não notifica, e a tela afirma que não há notificações em segundo plano.
- O lembrete de joelho nunca dispara: `reminders.js` filtra `date` e `knee`, e as sessões gravam `day` sem `knee`.
- O APK exige um conjunto exato de permissões sem `VIBRATE`; por isso "Vibrar na troca de fase" (Muay Thai) provavelmente não funciona. Não testado em aparelho.
- As imagens dos heróis não são empacotadas no APK.

## Abordagens consideradas

| Caminho | Troca | Decisão |
| --- | --- | --- |
| **Ampliar a ponte Android do FORJA** | Mais código nativo próprio; sem dependência nova e reaproveita o alarme do descanso | **Escolhido** |
| Plugin de terceiros de notificações locais | Menos código; nova dependência no pacote travado e duas pontes convivendo | Não |
| Notificações do navegador | Não atende o APK com o app fechado | Não |

Quem fala: **favorito + Surpresa** (escolhido) em vez de um herói por assunto, no qual a maioria quase não apareceria.

## Comportamento

### Tipos de aviso

Os quatro tipos são ligados separadamente e não dependem do botão "Lembretes no app" (sugestões internas). Refeições, Recuperação e Rotina começam desligados. Descanso continua como hoje: ativo quando há permissão.

| Tipo | Quando | Não dispara se | Ao tocar, abre |
| --- | --- | --- | --- |
| Descanso | Fim do cronômetro | Parado, pulado ou reiniciado | O treino |
| Refeições | Horário escolhido para cada refeição | Já há registro daquele tipo na data | O registro daquela refeição |
| Recuperação | 24 h após o treino com joelho sem resposta | Resposta já registrada | A pergunta do joelho no histórico |
| Rotina pessoal | Horário de cada item | Item sem horário, inativo, já confirmado, ou rotina desativada | A rotina |

- **Refeições:** café, almoço, lanche, jantar e ceia. Ao ligar, vêm marcados café 09:00, almoço 13:00 e jantar 20:00; lanche 16:30 e ceia 21:30 ficam desmarcados.
- **Silêncio das 22h às 7h:** vale para Refeições e Recuperação (o seletor não aceita esses horários; a recuperação que cairia nele vai para as 7h). Descanso avisa sempre. **Rotina pessoal respeita o horário que a pessoa definiu**, mesmo nesse intervalo.
- **Recuperação:** um aviso por vez, mesmo com vários treinos pendentes. O sinal de sono curto continua aparecendo só ao abrir o app (o dado só é lido então), agora com a voz do herói quando Recuperação estiver ligada.
- **Rotina:** itens no mesmo horário viram um único aviso.

### Heróis

- Seleção em Ajustes, com as 12 imagens e nomes. Padrão: Surpresa, sem repetir o mesmo herói em avisos seguidos.
- A notificação mostra o nome do herói no título, a mensagem no corpo e o rosto como ícone grande.
- É uma preferência separada da escolha de mascote dos Stories.

### Som e vibração

- Um canal Android por tipo. Descanso: som curto e forte, vibração marcada. Demais: som e vibração suaves.
- Sons originais do projeto, sem material de terceiros. O responsável aprova de ouvido no aparelho.
- Canais não podem ter o som alterado depois de criados: usar identificadores novos e remover os dois antigos.
- Volume de notificação, modo silencioso, Não Perturbe e ajustes de canal feitos pela pessoa no Android prevalecem.
- Ícone pequeno monocromático próprio, no lugar do ícone do app.

### Agendamento

- O app calcula os avisos dos próximos **14 dias**, com textos já escolhidos, e a parte nativa os agenda. **Sem abrir o app por 14 dias, os lembretes param.**
- Recalcular ao abrir o app e a cada mudança relevante: refeição salva ou apagada, item de rotina alterado ou confirmado, treino salvo, joelho respondido, preferência alterada, dados recebidos da nuvem ou backup restaurado.
- Reagendar após reinício do celular, atualização do app e mudança de relógio ou fuso.
- Ao sair da conta ou trocar de titular, cancelar tudo e apagar o plano guardado.
- Refeições, Recuperação e Rotina usam alarme comum e podem atrasar alguns minutos. Só o Descanso usa alarme exato, como hoje.
- Limite conhecido: refeição registrada em outro aparelho só é percebida depois de abrir o app neste.

### Tela de ajustes

Ampliar o painel "Lembretes opcionais": uma linha por tipo (ligar, horários, "Testar aviso") e o seletor de herói. Os itens nativos não aparecem na web.

- Permissão pedida ao ligar o primeiro tipo (Android 13+). Se negada, mostrar o estado e o caminho nos ajustes do Android; o app segue normal.
- Trocar o texto da rotina que promete não haver notificações em segundo plano.
- As preferências são deste celular: não entram em backup nem sincronização, e não mudam o formato dos dados atuais.
- Antes de implementar, mostrar prévia da tela em 320, 390 e 430 px e obter aprovação.

### Correções incluídas

1. Lembrete de joelho passa a usar a mesma regra da tela (`day`, trabalho confirmado em exercício de joelho, 24 h).
2. Permissão `VIBRATE`, para a vibração do Muay Thai.

## Mensagens

Marcadores: `{Refeicao}` = "Almoço"; `{a_refeicao}` = "o almoço" / "a ceia"; `{da_refeicao}` = "do almoço" / "da ceia". A Rotina e a Recuperação nunca citam item, remédio ou sintoma.

| Herói (arquivo `forja_hero_…`) | Perfil · tom | Descanso | Refeição | Recuperação | Rotina |
| --- | --- | --- | --- | --- | --- |
| Cauã (`indigena_m`) | Piadista do cronômetro · cômico | Descanso acabou! O banco não paga aluguel, libera ele. | {Refeicao} sem registro. Comeu escondido até de mim? | Check-in de recuperação. Prometo não fazer piada. Talvez uma. | Plim! Seu lembrete chegou antes que a memória falhasse. |
| Freya (`ruiva_f`) | Chef dramática · cômico | O descanso terminou. A barra chora a sua ausência! | {Refeicao} sumiu do diário! Um mistério digno de novela. | O próximo capítulo pede um check-in de recuperação. | Atenção, elenco: é a hora do seu lembrete! |
| Dante (`negro_dante_m`) | Narrador esportivo · cômico | ACABOU O INTERVALO! Lá vem a próxima série, torcida! | E o registro {da_refeicao}? Está no banco de reservas! | Direto do vestiário: hora do check-in de recuperação. | Apita o juiz! É o seu lembrete em campo. |
| Rafael (`pardo_rafael_m`) | Mestre de RPG · cômico | Sua energia voltou. Nova série apareceu! Enfrentar? | Missão aberta: registrar {a_refeicao}. Recompensa: diário em dia. | Acampamento montado. Faça o check-in de recuperação. | Um pergaminho chegou: é o seu lembrete. |
| Kenji (`asiatico_m`) | Tranquilo irônico · humor seco | Fim do descanso. O peso continua o mesmo, conferi. | {Refeicao} ainda sem registro. Só comentando. | Check-in de recuperação. Leva menos que desbloquear o celular. | Seu lembrete. Na hora, como combinado. |
| Hana (`asiatica_f`) | Rival amistosa · desafiador | Tempo! Aposto que essa série sai mais caprichada. | Diário 1 x 0 você. Registre {a_refeicao} e empate. | Campeonato também se ganha no check-in de recuperação. | Valendo! Seu lembrete de agora. |
| Luana (`parda_luana_f`) | Torcida particular · animado | Bora, bora! Próxima série, eu tô na torcida! | Hora de anotar {a_refeicao}. Você consegue num minutinho! | Passando pra saber de você: tem check-in esperando! | Oi! Lembrete seu, com carinho e confete. |
| Maya (`afro_f`) | Cuidadora · calmo | Respire fundo. A próxima série pode começar. | Quando puder, registre {a_refeicao}. Sem pressa. | Como seu corpo está hoje? Seu check-in espera por você. | Um toque gentil: chegou a hora do seu lembrete. |
| Kael (`afro_m`) | Foco no treino · sério | Descanso encerrado. Postura, respiração, execução. | {Refeicao} pendente. Registre para manter o controle. | Recuperação faz parte do treino. Faça o check-in. | Horário do seu lembrete. Cumpra o combinado. |
| Zuri (`negra_zuri_f`) | Analista · sério | Intervalo concluído. Registre a série ao terminar. | {Refeicao} sem dados. Sem registro, o resumo do dia fica incompleto. | Um check-in agora melhora a leitura da sua semana. | Lembrete programado para este horário. |
| Amara (`negra_amara_f`) | Mentora · inspirador | A pausa fez a parte dela. Agora faça a sua. | Anotar {a_refeicao} é um passo pequeno que sustenta o plano. | Escutar o corpo também é disciplina. Faça o check-in. | Constância se constrói assim. Seu lembrete chegou. |
| Thiago (`pardo_thiago_m`) | Sem enrolação · direto | Tempo. Próxima série. | {Refeicao}: falta registrar. | Check-in de recuperação pendente. | Hora do lembrete. |

Imagens em `assets/brand/heroes/`.

## Restrições

- Seguir `AGENTS.md`: preservar registros, chaves de armazenamento, assinatura e o APK em uso; merge e publicação exigem autorização.
- O APK sai da receita `scripts/android_candidate.py`, que lê um commit fixado. Atualizar junto: commit fixado, lista de permissões (`VIBRATE`, `RECEIVE_BOOT_COMPLETED`), receivers do manifesto, arquivos empacotados e contagens, sons e ícone, versão (a próxima após 1.0.31).
- Há alterações locais de outros lotes na branch. Decidir o que entra **antes** de gerar o APK.
- A nova versão deve instalar por cima da 1.0.31 preservando os dados. Assinatura é do responsável.

## Aceite

- Testes automatizados: cálculo do plano (horários, silêncio, refeição já registrada, rotina confirmada, joelho, troca de conta, 14 dias) e todas as mensagens sem marcador sobrando.
- No Samsung, com o app fechado: um aviso de cada tipo, com som, vibração, herói e toque abrindo a tela certa; tela bloqueada; Doze; reinício; permissão negada e revogada.
- Atualização por cima da 1.0.31 sem perda de dados.

## A cargo de quem construir

Formato do plano guardado, nomes de canais, síntese dos sons, sorteio do modo Surpresa, disposição interna da tela (sujeita à prévia acima).

## Limites desta etapa

A competência UX/DESIGN - WEB MOBILE foi lida do arquivo local (pacote 0.1.12). O catálogo EduLab não foi consultado e a prévia da tela não foi produzida. A revisão "de quem vai construir" foi feita pelo próprio executor, sem agente separado.
