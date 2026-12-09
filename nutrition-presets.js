/* Prescription quick check-in derives every meal and alternative from the reviewed JSON.
   The JSON has no identifying patient details; food catalogue sources are separate. */
(function installMealPresets(root) {
  'use strict';
  const N = root.ForjaNutrition || (typeof require === 'function' ? require('./nutrition.js') : null);
  const CAT = root.ForjaNutritionCatalog || (typeof require === 'function' ? require('./nutrition-catalog.js') : null);
  const DATA = root.ForjaPrescription || (typeof require === 'function' ? require('./nutrition-prescription-data.js') : null);
  // The local import contract accepts only the meal-options projection of v2.
  // Full original documents, metadata, prescriptions and profiles stay outside
  // public source. This function has no storage, network or automatic activation.
  const LOCAL_MEALS=['breakfast','lunch','snack','dinner','supper','other'];
  const LOCAL_UNITS=['g','ml','unit','spoon','ladle','portion'];
  const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
  const idOk=value=>typeof value==='string'&&/^[A-Za-z0-9][A-Za-z0-9._:-]{0,99}$/.test(value);
  const textOk=(value,max)=>typeof value==='string'&&value.trim().length>0&&value.length<=max&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value);
  const validQty=value=>value===null||(typeof value==='number'&&Number.isFinite(value)&&value>=0&&value<=10000);
  const freeze=value=>{
    if(value&&typeof value==='object'&&!Object.isFrozen(value)){
      Object.values(value).forEach(freeze);Object.freeze(value);
    }
    return value;
  };
  const invalid=()=>{throw Error('Plano alimentar local incompatível.');};
  function notes(value){
    if(value===undefined)return [];
    if(!Array.isArray(value)||value.length>30||!value.every(x=>textOk(x,600)))invalid();
    return value.slice();
  }
  function parseLocalPlan(json){
    if(typeof json!=='string'||json.length===0||json.length>524288)invalid();
    let input;
    try{input=JSON.parse(json);}catch{invalid();}
    if(!object(input)||input.schemaVersion!==2||!object(input.meals))invalid();
    const result={schemaVersion:2,meals:{}},ids=new Set();
    let optionCount=0,choiceCount=0;
    for(const [mealType,options] of Object.entries(input.meals)){
      if(!LOCAL_MEALS.includes(mealType)||!Array.isArray(options)||options.length>30)invalid();
      result.meals[mealType]=options.map(option=>{
        if(!object(option)||!idOk(option.id)||ids.has(option.id)||!textOk(option.label,120)||
          !(option.page==null||(Number.isInteger(option.page)&&option.page>=1&&option.page<=10000))||
          !Array.isArray(option.groups)||!option.groups.length||option.groups.length>15||++optionCount>100)invalid();
        ids.add(option.id);
        const groups=option.groups.map(group=>{
          if(!object(group)||!textOk(group.label,120)||!Array.isArray(group.choices)||!group.choices.length||group.choices.length>100||
            (group.optional!==undefined&&typeof group.optional!=='boolean'))invalid();
          const choices=group.choices.map(choice=>{
            if(!object(choice)||!textOk(choice.name,120)||!validQty(choice.qty)||!LOCAL_UNITS.includes(choice.unit)||
              (choice.foodId!=null&&!idOk(choice.foodId))||++choiceCount>5000)invalid();
            const row={name:choice.name,qty:choice.qty,unit:choice.unit};
            if(choice.foodId!=null)row.foodId=choice.foodId;
            return row;
          });
          const row={label:group.label,choices,notes:notes(group.notes)};
          if(group.optional!==undefined)row.optional=group.optional;
          return row;
        });
        const row={id:option.id,label:option.label,page:option.page??null,groups,notes:notes(option.notes)};
        if(option.recipeRef!==undefined){
          if(!idOk(option.recipeRef))invalid();
          row.recipeRef=option.recipeRef;
        }
        return row;
      });
    }
    if(!optionCount)invalid();
    return freeze(result);
  }

  function createPresets(DATA){
    const recipes = Object.entries(DATA?.meals || {}).flatMap(([mealType,options]) =>
      options.map(option => ({
        id:option.id,mealType,title:option.label,page:option.page,groups:option.groups,
        notes:option.notes||[],
        ingredients:option.groups.map(group=>({
          ...group.choices[0],label:group.choices[0].name,
          amount:(group.choices[0].qty==null?'Quantidade a informar':group.choices[0].qty+' '+group.choices[0].unit),
          unknown:!group.choices[0].foodId,
        })).filter(i=>i.qty!==0),
      }))
    );
    const forMeal = mealType => recipes.filter(recipe => recipe.mealType === mealType);
    const find = id => recipes.find(recipe => recipe.id === id) || null;
    const choicesFor = (recipe, selections=[]) => recipe.groups.map((group,i)=>group.choices[Number(selections[i]??0)]||group.choices[0]);
    const withQuantities=(recipe,selections=[],quantities=[])=>choicesFor(recipe,selections).map((item,i)=>{
      const raw=quantities[i];if(raw===undefined||raw===null||String(raw).trim()==='')return {...item};
      const qty=Number(String(raw).replace(',','.'));
      return {...item,qty:Number.isFinite(qty)?qty:null};
    });
    const needsQuantity = (recipe,selections=[],quantities=[]) => withQuantities(recipe,selections,quantities).some(choice => choice.qty==null);
    const hasMissing = (recipe,selections=[]) => choicesFor(recipe,selections).some(choice=>choice.qty==null || (!choice.foodId && choice.qty!==0));
    function snapshot(choice,makeId){
      if(choice.qty===0)return null;
      const amount=Number(choice.qty);
      if(!Number.isFinite(amount)||amount<=0 || amount>10000)return undefined;
      if(choice.foodId && CAT && (choice.unit==='g'||choice.unit==='ml')){
        const actual=CAT.makeItem(choice.foodId,choice.unit==='ml'?'customMl':'custom',amount,makeId);
        if(actual){
          // Store the selected label, never substitute a different preparation silently.
          // Equivalent mass labels are recorded as catalogue references, not official food prescriptions.
          actual.label=choice.name;
          return actual;
        }
      }
      const unit=['g','ml','unit','spoon','ladle','portion'].includes(choice.unit)?choice.unit:'portion';
      return {id:makeId('item'),foodId:null,label:choice.name,
        quantity:amount,unit,grams:unit==='g'?amount:null,
        nutrientsPer100g:{energyKcal:null,proteinG:null,carbsG:null,fatG:null,fiberG:null},
        source:null};
    }
    function makeEntry(recipeId,day,makeId,selections=[],quantities=[]) {
      const recipe=find(recipeId);
      if(!recipe||!N||!N.dateOk(day)||typeof makeId!=='function'||needsQuantity(recipe,selections,quantities))return null;
      const items=withQuantities(recipe,selections,quantities).map(choice=>snapshot(choice,makeId)).filter(item=>item!==null);
      if(!items.length || items.some(i=>i===undefined))return null;
      const entry={id:makeId('meal'),date:day,mealType:recipe.mealType,time:null,
        notes:'Opção da prescrição: '+recipe.title,items};
      return N.validEntry(entry)?entry:null;
    }
    const api={VERSION:2,recipes,forMeal,find,choicesFor,withQuantities,needsQuantity,hasMissing,makeEntry,data:DATA};
    return api;
  }
  const api=createPresets(DATA);
  // Local plans are independent; calling this never changes the active legacy plan.
  api.parseLocalPlan=parseLocalPlan;
  api.fromLocalPlan=json=>freeze(createPresets(parseLocalPlan(json)));
  root.ForjaMealPresets=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
