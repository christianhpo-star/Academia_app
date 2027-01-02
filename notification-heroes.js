/* FORJA: vozes dos heróis nos avisos.
 * Nenhum texto cita sintoma, dado de saúde, remédio ou item de rotina:
 * a mensagem pode aparecer na tela bloqueada.
 */
(function(root){
  'use strict';
  const SURPRISE='surprise';
  const MEALS={
    breakfast:{Refeicao:'Café da manhã',a_refeicao:'o café da manhã',da_refeicao:'do café da manhã'},
    lunch:{Refeicao:'Almoço',a_refeicao:'o almoço',da_refeicao:'do almoço'},
    snack:{Refeicao:'Lanche',a_refeicao:'o lanche',da_refeicao:'do lanche'},
    dinner:{Refeicao:'Jantar',a_refeicao:'o jantar',da_refeicao:'do jantar'},
    supper:{Refeicao:'Ceia',a_refeicao:'a ceia',da_refeicao:'da ceia'}
  };
  const hero=(id,file,name,profile,tone,rest,meal,recovery,routine)=>
    ({id,file,name,profile,tone,messages:{rest,meal,recovery,routine}});
  const HEROES=[
    hero('caua','indigena_m','Cauã','Piadista do cronômetro','cômico',
      'Descanso acabou! O banco não paga aluguel, libera ele.',
      '{Refeicao} sem registro. Comeu escondido até de mim?',
      'Check-in de recuperação. Prometo não fazer piada. Talvez uma.',
      'Plim! Seu lembrete chegou antes que a memória falhasse.'),
    hero('freya','ruiva_f','Freya','Chef dramática','cômico',
      'O descanso terminou. A barra chora a sua ausência!',
      '{Refeicao} sumiu do diário! Um mistério digno de novela.',
      'O próximo capítulo pede um check-in de recuperação.',
      'Atenção, elenco: é a hora do seu lembrete!'),
    hero('dante','negro_dante_m','Dante','Narrador esportivo','cômico',
      'ACABOU O INTERVALO! Lá vem a próxima série, torcida!',
      'E o registro {da_refeicao}? Está no banco de reservas!',
      'Direto do vestiário: hora do check-in de recuperação.',
      'Apita o juiz! É o seu lembrete em campo.'),
    hero('rafael','pardo_rafael_m','Rafael','Mestre de RPG','cômico',
      'Sua energia voltou. Nova série apareceu! Enfrentar?',
      'Missão aberta: registrar {a_refeicao}. Recompensa: diário em dia.',
      'Acampamento montado. Faça o check-in de recuperação.',
      'Um pergaminho chegou: é o seu lembrete.'),
    hero('kenji','asiatico_m','Kenji','Tranquilo irônico','humor seco',
      'Fim do descanso. O peso continua o mesmo, conferi.',
      '{Refeicao} ainda sem registro. Só comentando.',
      'Check-in de recuperação. Leva menos que desbloquear o celular.',
      'Seu lembrete. Na hora, como combinado.'),
    hero('hana','asiatica_f','Hana','Rival amistosa','desafiador',
      'Tempo! Aposto que essa série sai mais caprichada.',
      'Diário 1 x 0 você. Registre {a_refeicao} e empate.',
      'Campeonato também se ganha no check-in de recuperação.',
      'Valendo! Seu lembrete de agora.'),
    hero('luana','parda_luana_f','Luana','Torcida particular','animado',
      'Bora, bora! Próxima série, eu tô na torcida!',
      'Hora de anotar {a_refeicao}. Você consegue num minutinho!',
      'Passando pra saber de você: tem check-in esperando!',
      'Oi! Lembrete seu, com carinho e confete.'),
    hero('maya','afro_f','Maya','Cuidadora','calmo',
      'Respire fundo. A próxima série pode começar.',
      'Quando puder, registre {a_refeicao}. Sem pressa.',
      'Como seu corpo está hoje? Seu check-in espera por você.',
      'Um toque gentil: chegou a hora do seu lembrete.'),
    hero('kael','afro_m','Kael','Foco no treino','sério',
      'Descanso encerrado. Postura, respiração, execução.',
      '{Refeicao} pendente. Registre para manter o controle.',
      'Recuperação faz parte do treino. Faça o check-in.',
      'Horário do seu lembrete. Cumpra o combinado.'),
    hero('zuri','negra_zuri_f','Zuri','Analista','sério',
      'Intervalo concluído. Registre a série ao terminar.',
      '{Refeicao} sem dados. Sem registro, o resumo do dia fica incompleto.',
      'Um check-in agora melhora a leitura da sua semana.',
      'Lembrete programado para este horário.'),
    hero('amara','negra_amara_f','Amara','Mentora','inspirador',
      'A pausa fez a parte dela. Agora faça a sua.',
      'Anotar {a_refeicao} é um passo pequeno que sustenta o plano.',
      'Escutar o corpo também é disciplina. Faça o check-in.',
      'Constância se constrói assim. Seu lembrete chegou.'),
    hero('thiago','pardo_thiago_m','Thiago','Sem enrolação','direto',
      'Tempo. Próxima série.',
      '{Refeicao}: falta registrar.',
      'Check-in de recuperação pendente.',
      'Hora do lembrete.')
  ];
  const byId=id=>HEROES.find(h=>h.id===id)||null;
  function render(heroId,kind,mealType){
    const h=byId(heroId)||HEROES[0],forms=MEALS[mealType]||MEALS.lunch;
    const body=String(h.messages[kind]||h.messages.routine).replace(/\{(\w+)\}/g,(m,k)=>forms[k]||m);
    return {title:h.name,body};
  }
  // FNV-1a: o mesmo aviso recebe o mesmo herói a cada recálculo.
  const hash=text=>{
    let h=2166136261;
    for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,16777619);}
    return h>>>0;
  };
  function pick(pref,key,previousId){
    if(byId(pref))return pref;
    const pool=HEROES.filter(h=>h.id!==previousId);
    return pool[hash(String(key))%pool.length].id;
  }
  const api={HEROES,SURPRISE,byId,render,pick};
  root.ForjaNotificationHeroes=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
