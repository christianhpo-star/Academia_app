/* FORJA meal-photo preparation, local and read-only. No model, image storage or network.
 * Candidate rows must be reviewed and mapped to explicit catalogue IDs before use.
 * The quantity is visual/estimated; known composition never implies measured intake.
 */
(function installNutritionPhoto(root){
  'use strict';
  const node=typeof module!=='undefined'&&module.exports;
  const N=root.ForjaNutrition||(node?require('./nutrition.js'):null);
  const CAT=root.ForjaNutritionCatalog||(node?require('./nutrition-catalog.js'):null);
  const empty=()=>Object.fromEntries(N.NUTRIENTS.map(k=>[k,null]));
  const number=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
  const textOk=(v,max)=>typeof v==='string'&&v.trim().length>0&&v.length<=max;

  // Input: reviewed candidate labels, edible grams and a user-selected catalogue ID.
  // Unknown/mixed dishes remain unresolved. Never invent composition or a range.
  function prepare(rows,makeId){
    if(!Array.isArray(rows)||!rows.length||rows.length>30||typeof makeId!=='function')return null;
    const items=[],unresolved=[];
    for(const [index,row] of rows.entries()){
      if(!row||!textOk(row.label,120)||!number(row.grams,0.001,10000)){
        unresolved.push({index,reason:'Revise alimento e peso em gramas.'});continue;
      }
      const food=typeof row.catalogId==='string'&&row.catalogId.length<=100?CAT.find(row.catalogId):null;
      if(!food||food.estimate||food.nutrientsPerMl||!N.validFood(food)){
        unresolved.push({index,reason:'Escolha uma composição por 100 g rastreável e compatível com o preparo.'});continue;
      }
      const central=Object.fromEntries(N.NUTRIENTS.map(k=>[k,food.nutrientsPer100g[k]==null?null:food.nutrientsPer100g[k]/100]));
      if(central.energyKcal===null&&central.proteinG===null){
        unresolved.push({index,reason:'Calorias e proteínas indisponíveis na referência.'});continue;
      }
      const item={
        id:makeId('item'),foodId:food.id,label:food.name,
        quantity:row.grams,unit:'g',grams:null,
        nutrientsPer100g:{...empty(),fiberG:null},source:{...food.source},
        estimate:{
          confidence:'low',servingLabel:'1 g da porção estimada pela foto',
          assumptions:'Composição do catálogo: '+food.id+'. Peso estimado visualmente; preparo e ingredientes podem variar. Sem faixa quantificada.',
          low:empty(),central,high:empty()
        }
      };
      if(!N.validEntry({id:'photo-validation',date:'2026-12-08',mealType:'other',items:[item]})){
        unresolved.push({index,reason:'Referência ou quantidade incompatível.'});continue;
      }
      items.push(item);
    }
    if(items.length&&!N.validEntry({id:'photo-preview',date:'2026-12-08',mealType:'other',items}))return null;
    return {items,unresolved};
  }
  const api=Object.freeze({VERSION:1,prepare});
  root.ForjaNutritionPhoto=api;
  if(node)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
