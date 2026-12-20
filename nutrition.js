/* FORJA nutrition contract v1. No user meals or prescribed targets in source. */
(function installNutrition(root) {
  'use strict';

  const VERSION = 1;
  const PLAN=root.ForjaMealPlanContract||(typeof require==='function'?require('./nutrition-plan-contract.js'):null);
  const GOALS = root.ForjaNutritionGoals || (typeof require==='function' ? require('./nutrition-goals.js') : null);
  const NUTRIENTS = ['energyKcal', 'proteinG', 'carbsG', 'fatG'];
  const ALL_NUTRIENTS = [...NUTRIENTS, 'fiberG'];
  const MEALS = ['breakfast', 'lunch', 'snack', 'dinner', 'supper', 'other'];
  const UNITS = ['g', 'ml', 'unit', 'spoon', 'ladle', 'portion'];
  const PREPARATIONS = ['raw', 'cooked', 'other'];
  const MODES = ['simple', 'detailed'];
  const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  const textOk = (value, max = 120, min = 1) =>
    typeof value === 'string' && value.trim().length >= min && value.length <= max;
  const idOk = value => typeof value === 'string' &&
    /^[A-Za-z0-9][A-Za-z0-9._:-]{0,99}$/.test(value);
  const numberOk = (value, min, max) =>
    typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;

  function dateOk(day) {
    if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
    const parsed = new Date(day + 'T12:00:00Z');
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === day;
  }

  const optionalString = (value, max) =>
    value === undefined || value === null || (typeof value === 'string' && value.length <= max);
  const optionalNumber = (value, min, max) =>
    value === undefined || value === null || numberOk(value, min, max);
  const uniqueIds = values => new Set(values.map(value => value.id)).size === values.length;
  const archive = () => ({
    schemaVersion: VERSION, foods: [], mealTemplates: [], entries: [],
    settings: { mode: 'simple' },
  });

  function nutrientsOk(value) {
    if (!isObject(value) || !optionalNumber(value.fiberG,0,100)) return false;
    return NUTRIENTS.every(key =>
      Object.hasOwn(value, key) &&
      (value[key] === null || numberOk(value[key], 0, key === 'energyKcal' ? 1200 : 100))
    );
  }


  // Estimates may contain only known nutrients and may have no defensible range.
  // Preserve the legacy full-range format; explicit null never means zero.
  function validEstimate(estimate) {
    if (!isObject(estimate) || estimate.confidence !== 'low' ||
        !textOk(estimate.servingLabel, 120) ||
        !textOk(estimate.assumptions, 500)) return false;
    for (const group of ['low', 'central', 'high']) {
      if (!isObject(estimate[group]) || !NUTRIENTS.every(key =>
        Object.hasOwn(estimate[group], key) &&
        (estimate[group][key] === null ||
          numberOk(estimate[group][key], 0, key === 'energyKcal' ? 5000 : 1000)))) return false;
    }
    return NUTRIENTS.some(key => estimate.central[key] !== null) &&
      NUTRIENTS.every(key => {
        const lo=estimate.low[key], mid=estimate.central[key], hi=estimate.high[key];
        if (mid===null) return lo===null && hi===null;
        if (lo===null || hi===null) return lo===null && hi===null;
        return lo<=mid && mid<=hi;
      });
  }
  function sourceOk(value) {
    return isObject(value) && textOk(value.name, 80) &&
      optionalString(value.reference, 200) && optionalString(value.license, 100);
  }

  function validFood(food) {
    return isObject(food) && idOk(food.id) && textOk(food.name) &&
      (food.preparation === null || food.preparation === undefined ||
        PREPARATIONS.includes(food.preparation)) &&
      nutrientsOk(food.nutrientsPer100g) &&
      (food.nutrientsPerMl === undefined || nutrientsOk(food.nutrientsPerMl)) && sourceOk(food.source) &&
      (food.estimate === undefined || validEstimate(food.estimate));
  }

  function validPortion(item, withSnapshot) {
    if (!isObject(item) || !idOk(item.id) ||
        !numberOk(item.quantity, 0.001, 10000) || !UNITS.includes(item.unit) ||
        !optionalNumber(item.grams, 0.001, 10000)) return false;

    if (item.nutrientsPerServing !== undefined && !nutrientsOk(item.nutrientsPerServing)) return false;
    if (item.nutrientsPerMl !== undefined && (!nutrientsOk(item.nutrientsPerMl)||item.unit!=='ml')) return false;
    if (item.estimate !== undefined && !validEstimate(item.estimate)) return false;
    if (!withSnapshot) return idOk(item.foodId);
    if (!textOk(item.label) ||
        !(item.foodId === undefined || item.foodId === null || idOk(item.foodId)) ||
        !nutrientsOk(item.nutrientsPer100g) ||
        !(item.source === null || sourceOk(item.source))) return false;

    // A numeric nutrient without a traceable source must not enter calculations.
    return item.source !== null ||
      ALL_NUTRIENTS.every(key => item.nutrientsPer100g[key] == null) && (!item.nutrientsPerServing || ALL_NUTRIENTS.every(key=>item.nutrientsPerServing[key]==null));
  }

  function validTemplate(template) {
    return isObject(template) && idOk(template.id) && textOk(template.name) &&
      Array.isArray(template.items) && template.items.length > 0 &&
      template.items.length <= 30 && uniqueIds(template.items) &&
      template.items.every(item => validPortion(item, false));
  }

  function validEntry(entry) {
    return isObject(entry) && idOk(entry.id) && dateOk(entry.date) &&
      MEALS.includes(entry.mealType) &&
      optionalString(entry.notes, 500) &&
      (entry.time === null || entry.time === undefined ||
        (typeof entry.time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(entry.time))) &&
      Array.isArray(entry.items) && entry.items.length > 0 &&
      entry.items.length <= 30 && uniqueIds(entry.items) &&
      entry.items.every(item => validPortion(item, true));
  }

  function validDraft(d) {
    return isObject(d) && (d.pending===undefined || (isObject(d.pending)&&Object.keys(d.pending).length<=15&&Object.entries(d.pending).every(([k,v])=>k.length<=40&&typeof v==='string'&&v.length<=500))) && (d.editId==null || idOk(d.editId)) && isObject(d.entry) && Array.isArray(d.entry.items) &&
      (d.entry.items.length ? validEntry(d.entry) : validEntry({...d.entry,items:[{id:'draft-placeholder',label:'Rascunho',quantity:1,unit:'portion',grams:null,nutrientsPer100g:{energyKcal:null,proteinG:null,carbsG:null,fatG:null},source:null}]}));
  }

  function validBalance(b) {
    if (!isObject(b) || !Array.isArray(b.reviewedDays) || b.reviewedDays.length > 1000 ||
        !uniqueIds(b.reviewedDays.map(x=>({id:x.date}))) ||
        !b.reviewedDays.every(r=>isObject(r)&&dateOk(r.date)&&dateOk(r.reviewedAt)&&
          r.reviewedAt>=r.date&&typeof r.fingerprint==='string'&&/^[a-f0-9]{8}-[0-9]{1,9}$/.test(r.fingerprint))) return false;
    if (b.ignoredUntil !== undefined && (b.ignoredUntil !== null && !dateOk(b.ignoredUntil))) return false;
    if (b.plan === undefined || b.plan === null) return true;
    const p=b.plan;
    return isObject(p)&&idOk(p.id)&&dateOk(p.acceptedAt)&&idOk(p.targetId)&&
      GOALS.validProfile(p.profile)&&
      Array.isArray(p.baseValues)&&p.baseValues.length===5 &&
      p.baseValues.every((n,i)=>numberOk(n,1,i===0?10000:1000))&&
      Array.isArray(p.sources)&&p.sources.length>=3&&p.sources.length<=7&&
      new Set(p.sources.map(x=>x.date)).size===p.sources.length&&
      p.sources.every(x=>isObject(x)&&dateOk(x.date)&&x.date<p.acceptedAt&&
        typeof x.fingerprint==='string'&&/^[a-f0-9]{8}-[0-9]{1,9}$/.test(x.fingerprint))&&
      Array.isArray(p.days)&&p.days.length>=1&&p.days.length<=5&&
      new Set(p.days.map(x=>x.date)).size===p.days.length&&
      p.days.every(x=>isObject(x)&&dateOk(x.date)&&x.date>=p.acceptedAt&&
        x.date<=new Date(Date.parse(p.acceptedAt+'T12:00:00Z')+7*86400000).toISOString().slice(0,10)&&
        numberOk(x.reductionKcal,40,200));
  }

  function validArchive(value) {
    if (value === undefined) return true; // Pre-nutrition FORJA v1 backups.
    return isObject(value) && value.schemaVersion === VERSION &&
      isObject(value.settings) && MODES.includes(value.settings.mode) && GOALS.validSettings(value.settings) &&
      (value.localMealPlan===undefined || PLAN?.validDocument(value.localMealPlan)===true) &&
      (value.balance===undefined || validBalance(value.balance)) &&
      (value.draft==null || validDraft(value.draft)) &&
      Array.isArray(value.foods) && value.foods.length <= 500 &&
      Array.isArray(value.mealTemplates) && value.mealTemplates.length <= 300 &&
      Array.isArray(value.entries) && value.entries.length <= 10000 &&
      uniqueIds(value.foods) && uniqueIds(value.mealTemplates) && uniqueIds(value.entries) &&
      value.foods.every(validFood) &&
      value.mealTemplates.every(validTemplate) &&
      value.entries.every(validEntry);
  }

  function ensureArchive(state) {
    if (!isObject(state)) throw new Error('Estado incompatível.');
    if (state.nutrition !== undefined) return false;
    state.nutrition = archive();
    return true;
  }

  function mergeBalance(current, backup) {
    // Local choices always win. Only import dated reviews absent locally;
    // an accepted local plan or local pause cannot be overwritten by a backup.
    if (!current && !backup) return {reviewedDays:[],plan:null};
    if (!current) return {...backup,reviewedDays:backup.reviewedDays.slice()};
    if (!backup) return {...current,reviewedDays:current.reviewedDays.slice()};
    const own=current;
    const restored=backup;
    const reviews=own.reviewedDays.slice(), present=new Set(reviews.map(x=>x.date));
    for(const x of restored.reviewedDays){if(!present.has(x.date)){reviews.push(x);present.add(x.date);}}
    return {...restored,...own,reviewedDays:reviews};
  }

  function merge(current, incoming) {
    if (!validArchive(current) || !validArchive(incoming))
      throw new Error('Histórico alimentar inválido.');
    const a = current === undefined ? archive() : current;
    const b = incoming === undefined ? archive() : incoming;
    const union = (own, restored) => {
      const result = own.slice(), ids = new Set(own.map(row => row.id));
      for (const row of restored) {
        if (!ids.has(row.id)) { result.push(row); ids.add(row.id); }
      }
      return result;
    };
    const merged = {
      schemaVersion: VERSION,
      foods: union(a.foods, b.foods),
      mealTemplates: union(a.mealTemplates, b.mealTemplates),
      entries: union(a.entries, b.entries),
      settings: { ...b.settings, ...a.settings },
      // The selected plan is an independent document, never a union of recipes.
      // Existing local selection wins; old backups without this field remain valid.
      ...(a.localMealPlan!==undefined?{localMealPlan:a.localMealPlan}:
        b.localMealPlan!==undefined?{localMealPlan:b.localMealPlan}:{}),
      ...(a.draft||b.draft?{draft:a.draft||b.draft}:{}),
      ...(a.balance||b.balance?{balance:mergeBalance(a.balance,b.balance)}:{}),
    };
    if(a.settings.targets||b.settings.targets) merged.settings.targets=union(a.settings.targets||[],b.settings.targets||[]).filter((t,i,all)=>all.findIndex(x=>x.from===t.from)===i);
    if (!validArchive(merged)) throw new Error('Mesclagem alimentar inválida.');
    return merged;
  }

  function observedTotals(entries, date) {
    if (!dateOk(date) || !Array.isArray(entries) || !entries.every(validEntry))
      throw new Error('Período ou refeições inválidos.');
    const daily = entries.filter(entry => entry.date === date);
    const items = daily.flatMap(entry => entry.items);
    const totals = Object.fromEntries(ALL_NUTRIENTS.map(key => [key, null]));
    const known = Object.fromEntries(ALL_NUTRIENTS.map(key => [key, 0]));
    if (items.length) {
      for (const key of ALL_NUTRIENTS) {
        let total = 0, complete = true;
        for (const item of items) {
          // Even a known composition does not make an estimated portion observed.
          if (item.estimate) { complete=false; break; }
          // Volume-labelled items use per-mL composition, never an mL→g assumption.
          if (item.nutrientsPerMl) {
            const nutrient=item.nutrientsPerMl[key];
            if(nutrient==null||item.unit!=='ml'){complete=false;break;}
            total+=nutrient*item.quantity;
            continue;
          }
          // Verified per-package facts work for liquids without assuming millilitres equal grams.
          if (item.nutrientsPerServing) {
            const nutrient = item.nutrientsPerServing[key];
            if (nutrient == null || item.unit !== 'portion') { complete = false; break; }
            total += nutrient * item.quantity;
            continue;
          }
          const grams = item.unit === 'g' ? item.quantity : item.grams;
          const nutrient = item.nutrientsPer100g[key];
          if (grams == null || nutrient == null) { complete = false; break; }
          total += nutrient * grams / 100;
        }
        if (complete) {
          totals[key] = Math.round((total + Number.EPSILON) * 100) / 100;
          known[key] = items.length;
        }
      }
    }
    // Observed totals never assert that every meal of the day was recorded.
    return { date, mealsRecorded: daily.length, itemsRecorded: items.length,
      observedOnly: true, totals, knownItems: known };
  }


  // Low-confidence estimates are never combined into the observed/labelled totals above.
  function estimatedTotals(entries,date) {
    if(!dateOk(date)||!Array.isArray(entries)||!entries.every(validEntry))
      throw new Error('Período ou refeições inválidos.');
    const items=entries.filter(entry=>entry.date===date).flatMap(entry=>entry.items);
    const estimated=items.filter(item=>item.estimate);
    const totals=Object.fromEntries(['low','central','high'].map(group=>[group,
      Object.fromEntries(NUTRIENTS.map(key=>[key,
        estimated.some(item=>item.estimate[group][key]===null)?null:
          Math.round(estimated.reduce((sum,item)=>sum+item.estimate[group][key]*item.quantity,0)*10)/10]))]));
    return {date,estimatedItems:estimated.length,confidence:'low',
      excludesOtherItems:estimated.length!==items.length,totals};
  }
  // UI-only view: preserve certified/known values, recipe estimates and missing fields
  // as separate quantities. Never overwrite observedTotals or stored snapshots.
  function recordedBreakdown(entries,date) {
    if(!dateOk(date)||!Array.isArray(entries)||!entries.every(validEntry))
      throw new Error('Período ou refeições inválidos.');
    const daily=entries.filter(entry=>entry.date===date);
    const items=daily.flatMap(entry=>entry.items);
    const totals={},confirmedTotals={},ranges={},counts={};
    const rounded=n=>Math.round((n+Number.EPSILON)*100)/100;
    for(const key of ALL_NUTRIENTS) {
      let confirmed=0,low=0,central=0,high=0,rangeKnown=true;
      const count={confirmed:0,estimated:0,unknown:0};
      for(const item of items) {
        if(item.estimate) {
          if(!NUTRIENTS.includes(key)||item.estimate.central[key]===null){count.unknown++;continue;}
          count.estimated++;
          central+=item.estimate.central[key]*item.quantity;
          if(item.estimate.low[key]===null||item.estimate.high[key]===null)rangeKnown=false;
          else {
            low+=item.estimate.low[key]*item.quantity;
            high+=item.estimate.high[key]*item.quantity;
          }
          continue;
        }
        const perServing=item.nutrientsPerServing,perMl=item.nutrientsPerMl;
        if(perMl){
          if(item.unit!=='ml'||perMl[key]==null){count.unknown++;continue;}
          count.confirmed++;
          confirmed+=perMl[key]*item.quantity;
          continue;
        }
        const grams=item.unit==='g'?item.quantity:item.grams;
        const nutrient=perServing?perServing[key]:item.nutrientsPer100g[key];
        if(nutrient==null||(perServing?item.unit!=='portion':grams==null)) {
          count.unknown++;continue;
        }
        count.confirmed++;
        confirmed+=perServing?nutrient*item.quantity:nutrient*grams/100;
      }
      const hasValue=count.confirmed+count.estimated>0;
      confirmedTotals[key]=count.confirmed?rounded(confirmed):null;
      totals[key]=hasValue?rounded(confirmed+central):null;
      ranges[key]=hasValue?{
        low:rangeKnown&&!count.unknown?rounded(confirmed+low):null,
        central:totals[key],
        high:rangeKnown&&!count.unknown?rounded(confirmed+high):null
      }:null;
      counts[key]=count;
    }
    return {
      date,mealsRecorded:daily.length,itemsRecorded:items.length,
      totals,confirmedTotals,ranges,counts,
      // This is a subtotal of RECORDED items, not a declaration that the day is complete.
      recordedOnly:true,
    };
  }
  const api = {
    VERSION, NUTRIENTS, ALL_NUTRIENTS, validDraft, validBalance, MEALS, UNITS, archive, dateOk, nutrientsOk, validFood,
    validEntry, validTemplate, validArchive, validEstimate, ensureArchive, merge, observedTotals, estimatedTotals, recordedBreakdown,
  };
  root.ForjaNutrition = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
