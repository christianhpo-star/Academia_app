const test = require('node:test');
const assert = require('node:assert/strict');
const PR = require('../pr-engine.js');

test('weekly chart separates missing weeks and unweighted activity, excluding future sets',()=>{
  const session=(day,load)=>({day,entries:[{id:'x',sets:[{load:99,reps:2,warmup:true},{load,reps:8}]}]});
  const rows=[session('2026-12-20',10),session('2026-12-21',0),session('2026-12-26',20)];
  const saved=JSON.stringify(rows);
  const weeks=PR.weeklyVolume(rows,[],'2026-12-25');
  assert.equal(weeks.length,6);
  assert.deepEqual(weeks.slice(-3),[
    {start:'2026-12-07',sessions:0,volume:0},
    {start:'2026-12-14',sessions:1,volume:80},
    {start:'2026-12-21',sessions:1,volume:0}
  ]);
  assert.equal(JSON.stringify(rows),saved);
});

test('1RM chart excludes top loads without a valid estimate',()=>{
  const recent=[{topLoad:999,best1RM:null},{best1RM:88}];
  assert.equal(PR.renderHistoryChart(recent,'kg'),'');
  const chart=PR.renderHistoryChart([...recent,{best1RM:77}],'kg');
  assert.match(chart,/88 kg/);
  assert.doesNotMatch(chart,/999/);
});

test('estimated1RM computes Epley 1RM for valid strength sets and rejects invalid/timed', () => {
  assert.equal(PR.estimated1RM(100, 1), 100);
  assert.equal(PR.estimated1RM(80, 6), 96);
  assert.equal(PR.estimated1RM(0, 10), null);
  assert.equal(PR.estimated1RM(20, 25), null);
});

test('detectSessionPRs ignores first session and warmups, detects load/1rm/volume PRs strictly', () => {
  const exercises = [
    { id: 'supino', name: 'Supino reto', unit: 'kg', timed: false },
    { id: 'remada', name: 'Remada baixa', unit: 'kg', timed: false }
  ];
  const sessions = [
    {
      id: 's1',
      day: '2026-12-10',
      timestamp: '2026-12-10T18:00:00.000Z',
      entries: [
        { id: 'supino', sets: [{ load: 40, reps: 10, warmup: true }, { load: 60, reps: 8, warmup: false }] },
        { id: 'remada', sets: [{ load: 50, reps: 10, warmup: false }] }
      ]
    },
    {
      id: 's2',
      day: '2026-12-17',
      timestamp: '2026-12-17T18:00:00.000Z',
      blockTiming: { elapsed: 2400 },
      entries: [
        { id: 'supino', sets: [{ load: 90, reps: 3, warmup: true }, { load: 65, reps: 8, warmup: false }] },
        { id: 'remada', sets: [{ load: 50, reps: 12, warmup: false }] }
      ]
    }
  ];

  const first = PR.detectSessionPRs(sessions, 's1', exercises);
  assert.equal(first.prs.length, 0);
  assert.equal(first.totalSets, 2);

  const second = PR.detectSessionPRs(sessions, 's2', exercises);
  assert.equal(second.durationSec, 2400);
  assert.equal(second.prs.length, 2);
  assert.equal(second.prs[0].exerciseId, 'supino');
  assert.equal(second.prs[0].kind, 'load');
  assert.equal(second.prs[0].value, 65);
  assert.equal(second.prs[1].exerciseId, 'remada');
  assert.equal(second.prs[1].kind, '1rm');
});

test('renderCelebrationCard renders KPIs and PR badges safely', () => {
  const html = PR.renderCelebrationCard({
    sessionId: 's2',
    totalVolume: 1120,
    totalSets: 6,
    totalReps: 54,
    durationSec: 2700,
    prs: [{ exerciseId: 'supino', exerciseName: 'Supino <Reto>', kind: 'load', value: 65, previous: 60, unit: 'kg' }]
  }, 'Treino A', s => String(s).replace(/</g, '&lt;').replace(/>/g, '&gt;'));

  assert.match(html, /Novo recorde pessoal/);
  assert.match(html, /45 min/);
  assert.match(html, /Supino &lt;Reto&gt;/);
  assert.match(html, /Compartilhar resumo/);
});

test('exerciseStats aggregates bestLoad, best1RM and recent sessions cleanly', () => {
  const exercises = [{ id: 'supino', name: 'Supino', unit: 'kg', timed: false }];
  const sessions = [
    { id: 's1', day: '2026-12-01', entries: [{ id: 'supino', sets: [{ load: 60, reps: 10, warmup: false }] }] },
    { id: 's2', day: '2026-12-08', entries: [{ id: 'supino', sets: [{ load: 70, reps: 8, warmup: false }] }] }
  ];
  const st = PR.exerciseStats(sessions, 'supino', exercises[0]);
  assert.equal(st.bestLoad, 70);
  assert.equal(st.totalSessions, 2);
  assert.equal(st.recent[0].day, '2026-12-08');
  const svg = PR.renderHistoryChart(st.recent, 'kg');
  assert.ok(svg.includes('<svg') && svg.includes('Tendência 1RM est.'));
});

test('ForjaPlateCalculator computes per-side barbell plates accurately', () => {
  const PLATES = require('../plate-calculator.js');
  const res = PLATES.calculatePlates(85, 20);
  assert.equal(res.ok, true);
  assert.equal(res.remainder, 0);
  assert.deepEqual(res.perSide, [
    { weight: 20, count: 1 },
    { weight: 10, count: 1 },
    { weight: 2.5, count: 1 }
  ]);
  const barOnly = PLATES.calculatePlates(20, 20);
  assert.equal(barOnly.ok, true);
  assert.equal(barOnly.perSide.length, 0);
});

test('ForjaMuayTimer transitions cleanly through work -> rest -> next round -> done', () => {
  const MT = require('../muay-timer.js');
  let st = { ...MT.createState('3x3'), phase: 'work', remainingSec: 1, running: true };
  st = MT.tick(st);
  assert.equal(st.phase, 'rest');
  assert.equal(st.remainingSec, 60);
  st = { ...st, remainingSec: 1 };
  st = MT.tick(st);
  assert.equal(st.phase, 'work');
  assert.equal(st.round, 2);
  st = { ...st, round: 3, remainingSec: 1 };
  st = MT.tick(st);
  assert.equal(st.phase, 'done');
  assert.equal(st.running, false);
  assert.equal(MT.formatClock(125), '02:05');
});

test('comparison uses nearest earlier matching block and common loaded entries only',()=>{
  const session=(day,planId,id,load)=>({day,planId,entries:[{id,sets:[{load,reps:8},{load:99,reps:1,warmup:true}]}]});
  const target=session('2026-12-25','B','x',15);
  const history=[target,session('2026-12-24','A','x',16),session('2026-12-24','B','y',22),session('2026-12-22','B','x',10)];
  const catalog=[{id:'x',name:'Supino'},{id:'y',name:'Rosca'}];
  assert.deepEqual(PR.comparableSession(target,history,catalog),{day:'2026-12-22',days:3,names:['Supino'],before:80,after:120});
  assert.equal(PR.comparableSession(target,history.slice(0,3),catalog),null);
});
test('skip preserves paused timer and final round stops without saving',()=>{
  const MT=require('../muay-timer.js');
  const paused={...MT.createState(),phase:'work'};
  assert.equal(MT.skip(paused).running,false);
  assert.equal(MT.skip(MT.skip(paused)).round,2);
  const end=MT.skip({...paused,round:3,running:true});
  assert.equal(end.phase,'done');
  assert.equal(end.running,false);
});

test('weekly progress matches elapsed weekdays and leaves missing days empty',()=>{
  const row=(day,load)=>({id:day,day,entries:[{id:'x',sets:[{load,reps:10}]}]});
  const rows=[row('2026-12-14',10),row('2026-12-20',20),row('2026-12-22',12),row('2026-12-26',13)];
  const [prior,now]=PR.weeklyProgress(rows,[{id:'x',name:'Supino',muscle:'Peito'}],'2026-12-25');
  assert.deepEqual([prior.volume,now.volume,now.count,now.muscles.get('Peito')],[100,120,1,1]);
  assert.equal(PR.weeklyProgress([],[],'2026-12-25')[1].count,0);
});
