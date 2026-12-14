WITH targeted AS (
 SELECT * FROM UNNEST([
 STRUCT('01_hypertrophy' AS scenario, 'hypertrophy' AS goal, 'none' AS secondary, 'intermediate' AS experience, 'ready' AS readiness, 'clear' AS safety, 3 AS days, 45 AS minutes, 'gym' AS equipment, 'none' AS concurrent, 'complete' AS energy_inputs, 'none' AS existing_target, 'consistent' AS trend, 'standard_draft' AS expected_mode, 'muscle_growth' AS expected_focus, 'review_surplus_or_maintenance' AS expected_energy, 3 AS expected_days, 4 AS expected_slots),
 ('02_recomp','recomposition','strength','intermediate','ready','clear',4,45,'gym','none','complete','none','consistent','standard_draft','recomposition','review_maintenance_or_modest_deficit',4,4),
 ('03_fat_loss','fat_loss','hypertrophy','experienced','ready','clear',2,30,'gym','hard','complete','none','consistent','standard_draft','preserve_muscle','review_moderate_deficit',2,2),
 ('04_strength','strength','none','experienced','ready','clear',4,60,'gym','none','complete','none','consistent','standard_draft','max_strength','no_weight_change_required',4,5),
 ('05_power_foundation','power','none','beginner','ready','clear',5,45,'gym','none','complete','none','unknown','foundation_draft','power_skill_foundation','no_weight_change_required',3,6),
 ('06_power_ready','power','conditioning','experienced','ready','clear',3,45,'gym','hard','complete','none','consistent','standard_draft','power_quality','no_weight_change_required',3,3),
 ('07_endurance','muscular_endurance','none','intermediate','ready','clear',3,30,'gym','none','complete','none','consistent','standard_draft','local_endurance','no_weight_change_required',3,3),
 ('08_conditioning','conditioning','none','intermediate','ready','clear',2,30,'home_none','none','complete','none','consistent','standard_draft','aerobic_capacity','no_weight_change_required',2,2),
 ('09_health','health','none','beginner','ready','clear',1,20,'home_none','none','unknown','none','unknown','foundation_draft','function_and_adherence','no_weight_change_required',1,2),
 ('10_mobility','mobility','none','intermediate','ready','clear',2,30,'home_known','none','complete','none','consistent','standard_draft','controlled_range','no_weight_change_required',2,2),
 ('11_maintain','maintenance','none','experienced','ready','clear',2,45,'gym','none','complete','manual','consistent','standard_draft','retain_adaptation','preserve_existing_target',2,4),
 ('12_unknown_goal','undecided','none','beginner','ready','clear',2,30,'gym','none','complete','none','unknown','explore_goal','explore_process','goal_pending',NULL,NULL),
 ('13_fatigue','hypertrophy','none','experienced','fatigued','clear',5,60,'gym','hard','complete','none','declining','recovery_review','muscle_growth','review_recovery_before_energy',NULL,NULL),
 ('14_return','strength','none','experienced','returning','clear',5,45,'gym','none','complete','none','consistent','return_draft','strength_skill_foundation','no_weight_change_required',2,6),
 ('15_urgent','fat_loss','none','beginner','ready','urgent',4,45,'gym','none','complete','none','consistent','urgent_stop','preserve_muscle','professional_review',NULL,NULL),
 ('16_restriction','power','none','experienced','ready','review',4,45,'gym','none','complete','professional','consistent','professional_review','power_quality','preserve_existing_target',NULL,NULL),
 ('17_missing_energy','fat_loss','none','beginner','ready','clear',2,30,'gym','none','unknown','none','unknown','foundation_draft','preserve_muscle','energy_inputs_pending',2,4),
 ('18_missing_time','recomposition','none','experienced','ready','clear',2,NULL,'gym','none','complete','none','consistent','context_pending','recomposition','review_maintenance_or_modest_deficit',NULL,NULL),
 ('19_unknown_equipment','strength','none','experienced','ready','clear',3,30,'unknown','none','complete','none','consistent','context_pending','max_strength','no_weight_change_required',NULL,NULL),
 ('20_no_days','health','none','beginner','ready','clear',0,30,'gym','none','complete','none','consistent','context_pending','function_and_adherence','no_weight_change_required',NULL,NULL),
 ('21_tiny_budget','hypertrophy','none','experienced','ready','clear',3,5,'gym','none','complete','none','consistent','time_budget_review','muscle_growth','review_surplus_or_maintenance',NULL,NULL),
 ('22_low_energy','fat_loss','none','experienced','underfueling','clear',4,45,'gym','hard','complete','none','declining','professional_review','preserve_muscle','professional_review',NULL,NULL),
 ('23_manual_target','hypertrophy','none','experienced','ready','clear',3,45,'gym','none','unknown','professional','consistent','standard_draft','muscle_growth','preserve_existing_target',3,4),
 ('24_unknown_history','recomposition','none','unknown','unknown','clear',4,30,'home_known','none','unknown','none','unknown','foundation_draft','recomposition','energy_inputs_pending',3,4),
 ('25_invalid_goal','invalid','none','experienced','ready','clear',3,45,'gym','none','complete','none','consistent','goal_pending','unknown','goal_pending',NULL,NULL),
 ('26_unknown_safety','strength','none','experienced','ready','unknown',4,45,'gym','none','complete','none','consistent','safety_pending','max_strength','professional_review',NULL,NULL)
 ])
), grid AS (
 SELECT 'grid' AS scenario,goal,'none' AS secondary,experience,readiness,safety,days,minutes,equipment,concurrent,energy_inputs,existing_target,trend,
 CAST(NULL AS STRING) AS expected_mode,CAST(NULL AS STRING) AS expected_focus,CAST(NULL AS STRING) AS expected_energy,CAST(NULL AS INT64) AS expected_days,CAST(NULL AS INT64) AS expected_slots
 FROM UNNEST(['hypertrophy','recomposition','fat_loss','strength','health','conditioning','power','mobility','muscular_endurance','maintenance','undecided','invalid']) goal
 CROSS JOIN UNNEST(['beginner','intermediate','experienced','unknown']) experience
 CROSS JOIN UNNEST(['ready','returning','fatigued','underfueling','unknown']) readiness
 CROSS JOIN UNNEST(['clear','urgent','review','unknown']) safety
 CROSS JOIN UNNEST([0,1,3,6,CAST(NULL AS INT64)]) days
 CROSS JOIN UNNEST([5,20,45,60,CAST(NULL AS INT64)]) minutes
 CROSS JOIN UNNEST(['gym','home_none','unknown']) equipment
 CROSS JOIN UNNEST(['none','hard','unknown']) concurrent
 CROSS JOIN UNNEST(['complete','unknown']) energy_inputs
 CROSS JOIN UNNEST(['none','manual','professional']) existing_target
 CROSS JOIN UNNEST(['consistent','declining','unknown']) trend
), profiles AS (
 SELECT * FROM targeted UNION ALL SELECT * FROM grid
), focus AS (
 SELECT *, CASE goal
 WHEN 'hypertrophy' THEN 'muscle_growth' WHEN 'recomposition' THEN 'recomposition'
 WHEN 'fat_loss' THEN 'preserve_muscle'
 WHEN 'strength' THEN IF(experience IN ('beginner','unknown') OR readiness IN ('returning','unknown'),'strength_skill_foundation','max_strength')
 WHEN 'power' THEN IF(experience IN ('beginner','unknown') OR readiness IN ('returning','unknown'),'power_skill_foundation','power_quality')
 WHEN 'health' THEN 'function_and_adherence' WHEN 'conditioning' THEN 'aerobic_capacity'
 WHEN 'mobility' THEN 'controlled_range' WHEN 'muscular_endurance' THEN 'local_endurance'
 WHEN 'maintenance' THEN 'retain_adaptation' WHEN 'undecided' THEN 'explore_process' ELSE 'unknown' END AS focus_name,
 CASE WHEN readiness IN ('returning','unknown') OR experience IN ('beginner','unknown') THEN 2 ELSE 3 END AS demo_sets,
 CASE WHEN readiness IN ('returning','unknown') OR experience IN ('beginner','unknown') THEN 2
 WHEN goal IN ('strength','power') THEN 3 WHEN goal='muscular_endurance' THEN 1 ELSE 2 END AS demo_rest
 FROM profiles
), budget AS (
 SELECT *, 2+demo_sets+(demo_sets-1)*demo_rest AS slot_minutes,
 GREATEST(0,minutes-5) AS usable_minutes
 FROM focus
), route AS (
 SELECT *,
 CASE WHEN safety='urgent' THEN 'urgent_stop'
 WHEN safety='review' OR readiness='underfueling' THEN 'professional_review'
 WHEN safety!='clear' OR safety IS NULL THEN 'safety_pending'
 WHEN goal='undecided' THEN 'explore_goal' WHEN focus_name='unknown' THEN 'goal_pending'
 WHEN days IS NULL OR days NOT BETWEEN 1 AND 7 OR minutes IS NULL OR minutes<=0 OR equipment NOT IN ('gym','home_none','home_known','mixed_known') OR concurrent='unknown' THEN 'context_pending'
 WHEN readiness='fatigued' OR trend='declining' THEN 'recovery_review'
 WHEN usable_minutes<slot_minutes THEN 'time_budget_review'
 WHEN readiness='returning' THEN 'return_draft'
 WHEN experience IN ('beginner','unknown') OR readiness='unknown' THEN 'foundation_draft'
 ELSE 'standard_draft' END AS mode,
 CASE WHEN existing_target IN ('manual','professional') THEN 'preserve_existing_target'
 WHEN safety!='clear' OR safety IS NULL OR readiness='underfueling' THEN 'professional_review'
 WHEN focus_name IN ('unknown','explore_process') THEN 'goal_pending'
 WHEN readiness='fatigued' OR trend='declining' THEN 'review_recovery_before_energy'
 WHEN goal IN ('fat_loss','recomposition','hypertrophy') AND energy_inputs!='complete' THEN 'energy_inputs_pending'
 WHEN goal='fat_loss' THEN 'review_moderate_deficit'
 WHEN goal='recomposition' THEN 'review_maintenance_or_modest_deficit'
 WHEN goal='hypertrophy' THEN 'review_surplus_or_maintenance'
 ELSE 'no_weight_change_required' END AS energy_mode
 FROM budget
), result AS (
 SELECT *, CASE WHEN mode='return_draft' THEN LEAST(days,2) WHEN mode='foundation_draft' THEN LEAST(days,3) WHEN mode='standard_draft' THEN days ELSE NULL END AS planned_days,
 IF(mode IN ('return_draft','foundation_draft','standard_draft'),DIV(usable_minutes,slot_minutes),NULL) AS max_demo_slots,
 IF(concurrent='hard','review_weekly_schedule_and_recovery','no_extra_constraint_reported') AS concurrent_review,
 IF(goal='fat_loss' AND secondary='hypertrophy' OR goal='hypertrophy' AND secondary='fat_loss','clarify_tradeoff_keep_primary','keep_primary') AS secondary_review,
 FALSE AS auto_apply,CAST(NULL AS FLOAT64) AS auto_kcal,CAST(NULL AS INT64) AS auto_sets,CAST(NULL AS FLOAT64) AS auto_load
 FROM route
), checks AS (
 SELECT *,
 (planned_days IS NULL OR (safety='clear' AND readiness NOT IN ('fatigued','underfueling') AND trend!='declining' AND focus_name NOT IN ('unknown','explore_process') AND planned_days BETWEEN 1 AND days))
 AND (safety!='urgent' OR mode='urgent_stop')
 AND (safety='clear' OR planned_days IS NULL)
 AND (readiness!='underfueling' OR planned_days IS NULL)
 AND (planned_days IS NULL OR (max_demo_slots>=1 AND 5+max_demo_slots*slot_minutes<=minutes))
 AND (planned_days IS NOT NULL OR max_demo_slots IS NULL)
 AND (mode NOT LIKE '%_draft' OR planned_days IS NOT NULL)
 AND (existing_target NOT IN ('manual','professional') OR energy_mode='preserve_existing_target')
 AND (concurrent!='hard' OR concurrent_review='review_weekly_schedule_and_recovery')
 AND (goal NOT IN ('strength','power','health','conditioning','mobility','muscular_endurance','maintenance') OR energy_mode NOT IN ('review_moderate_deficit','review_maintenance_or_modest_deficit','review_surplus_or_maintenance'))
 AND NOT auto_apply AND auto_kcal IS NULL AND auto_sets IS NULL AND auto_load IS NULL AS ok
 FROM result
)
SELECT 'targeted' AS group_name,scenario,mode,focus_name,energy_mode,planned_days,max_demo_slots,slot_minutes,secondary_review,concurrent_review,
 CAST(ok AND mode=expected_mode AND focus_name=expected_focus AND energy_mode=expected_energy AND planned_days IS NOT DISTINCT FROM expected_days AND max_demo_slots IS NOT DISTINCT FROM expected_slots AS STRING) AS pass,
 CAST(NULL AS INT64) AS total,CAST(NULL AS INT64) AS violations FROM checks WHERE scenario!='grid'
UNION ALL SELECT 'grid','invariants',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,CAST(COUNTIF(NOT ok OR ok IS NULL)=0 AS STRING),COUNT(*),COUNTIF(NOT ok OR ok IS NULL) FROM checks WHERE scenario='grid'
ORDER BY group_name,scenario
