const test=require('node:test');
const assert=require('node:assert/strict');
const F=require('../flex.js');
const data=require('../data.js');
const S=require('../exercise-search.js');
const U=require('../unilateral-sets.js');
const exercises=F.options(data.exercises);
const find=query=>S.search({exercises,query});
const terms=`Agachamento no hack|agachamento-hack
Stiff barra reta|stiff
Búlgaro|bulgaro
Afundo|afundo-estatico
Coice na polia|gluteo-cabo
Cadeira abdutora (tronco inclinado)|abdutora-inclinada
Mesa flexora|flexora-c
Panturrilha no hack|panturrilha-hack
Supra com carga|abdominal-solo
Puxada no estribo|puxada-estribo
Desenvolvimento de ombro halteres|desenvolvimento-halter
Tríceps na polia barra W|triceps-polia-w
Voador frontal|voador
Remada curvada pegada pronada barra|remada-curvada-pronada
Pulldown|pullover-polia
Elevação lateral|elevacao-lateral
Remada baixa triângulo|remada-baixa-triangulo
Rosca direta|rosca-w
Elevação frontal na polia|elevacao-frontal-polia
Prancha|prancha-frontal
Agachamento livre|agachamento-livre
Avanço|avanco-halteres
Cadeira extensora uni|extensora-unilateral
Agachamento taça|agachamento-goblet
Leg press|leg-press
Agachamento sumô|agachamento-sumo-halter
Abs infra|abdominal-inverso
Adução|cadeira-adutora
Panturrilha|panturrilha-em-pe`.split('\n');

test('29 catalog terms resolve to the intended movement without accent sensitivity',()=>{
  assert.equal(terms.length,29);
  for(const line of terms){
    const [name,id]=line.split('|');
    // The generic calf query does not specify an apparatus. Keep all choices.
    if(name==='Panturrilha'){
      const ids=find(name).map(r=>r.exercise.id);
      for(const option of [id,'panturrilha-leg','panturrilha-hack','panturrilha-sentada-maquina'])assert.ok(ids.includes(option));
      assert.ok(ids[0].startsWith('panturrilha-'));
      continue;
    }
    assert.equal(find(name)[0]?.exercise.id,id,name);
    assert.equal(find(S.norm(name))[0]?.exercise.id,id,name);
    assert.ok(F.options(data.exercises,null,name).some(ex=>ex.id===id),name);
  }
});
test('spelling corrections respect filters and specific variations',()=>{
  assert.deepEqual(find('supnio').map(r=>r.exercise.id),find('supino').map(r=>r.exercise.id));
  assert.equal(find('supnio').length,6);
  assert.equal(find('supino inclnado com halteres')[0].exercise.id,'supino-inclinado');
  assert.equal(find('panturilha')[0].corrected,'panturrilha');
  assert.equal(find('agaxamento')[0].corrected,'agachamento');
  assert.equal(find('supino')[0].corrected,undefined);
  assert.deepEqual(S.search({exercises,query:'supnio',region:'calves'}),[]);
  assert.deepEqual(find('zzzzzzzzzz'),[]);
});
test('new catalog entries remain opt-in and split stance exercises support side records',()=>{
  for(const id of ["afundo-estatico","avanco-halteres","panturrilha-hack","abdutora-inclinada","puxada-estribo","triceps-polia-w","remada-curvada-pronada","remada-baixa-triangulo"]){
    const row=F.prepareCatalog(id,data.exercises);
    assert.equal(row.isNew,true);
    assert.equal(row.exercise.active,false);
    assert.equal(row.exercise.example,undefined);
  }
  for(const id of ['afundo-estatico','avanco-halteres'])assert.equal(U.classification(id),'limb');
});
