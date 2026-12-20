/* Local meal plan contract. No network, storage, legacy data or catalogue dependency. */
(function installPlanContract(root){
  'use strict';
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

  function validDocument(json){try{parseLocalPlan(json);return true;}catch{return false;}}
  const api=Object.freeze({parseLocalPlan,validDocument,freeze});
  root.ForjaMealPlanContract=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
