WITH samples AS (
 SELECT * FROM UNNEST([
 STRUCT('male_ref' AS scenario,'man' AS identity,'plus5' AS coefficient,'routine' AS context,'none' AS safety,'hypertrophy' AS goal,70.0 AS kg,170.0 AS cm,30 AS age,1.5 AS pal,3 AS days,45 AS minutes,'estimate' AS expected_energy,'standard_draft' AS expected_training,1617.5 AS expected_ree),
 ('female_ref','woman','minus161','routine','none','hypertrophy',70.0,170.0,30,1.5,3,45,'estimate','standard_draft',1451.5),
 ('identity_not_formula','woman','plus5','routine','none','strength',70.0,170.0,30,1.5,3,45,'estimate','standard_draft',1617.5),
 ('not_informed','undisclosed','unknown','routine','none','hypertrophy',70.0,170.0,30,1.5,3,45,'reference_comparison_only','standard_draft',NULL),
 ('no_measurements','nonbinary','unknown','routine','none','health',NULL,170.0,30,1.5,2,30,'missing_inputs','standard_draft',NULL),
 ('cycle_symptoms','woman','minus161','cycle_symptoms','none','hypertrophy',70.0,170.0,30,1.5,3,45,'estimate','symptom_adjustment_review',1451.5),
 ('menopause','woman','minus161','menopause','none','strength',70.0,170.0,55,1.5,3,45,'estimate','standard_draft',1326.5),
 ('pregnancy','woman','minus161','pregnancy_postpartum','none','fat_loss',70.0,170.0,30,1.5,3,45,'professional_review','specialized_review',NULL),
 ('hormone_change','nonbinary','plus5','hormonal_change','none','strength',70.0,170.0,30,1.5,3,45,'professional_review','standard_draft',NULL),
 ('low_energy_concern','man','plus5','underfueling_concern','none','fat_loss',70.0,170.0,30,1.5,3,45,'professional_review','recovery_review',NULL),
 ('context_private','undisclosed','unknown','undisclosed','none','health',70.0,170.0,30,1.5,2,30,'reference_comparison_only','standard_draft',NULL),
 ('urgent','man','plus5','routine','urgent','strength',70.0,170.0,30,1.5,3,45,'professional_review','urgent_stop',NULL),
 ('invalid_input','woman','minus161','routine','none','health',70.0,0.0,30,1.5,3,45,'missing_inputs','standard_draft',NULL),
 ('adult_scope','woman','minus161','routine','none','strength',70.0,170.0,16,1.5,3,45,'outside_scope','outside_scope',NULL),
 ('invalid_coefficient','undisclosed','unrecognized','routine','none','health',70.0,170.0,30,1.5,3,45,'reference_comparison_only','standard_draft',NULL),
 ('no_days','man','plus5','routine','none','health',70.0,170.0,30,1.5,0,45,'estimate','context_pending',1617.5)
 ])
), grid AS (
 SELECT 'grid' AS scenario,identity,coefficient,context,safety,goal,kg,cm,age,pal,days,minutes,
 CAST(NULL AS STRING) AS expected_energy,CAST(NULL AS STRING) AS expected_training,CAST(NULL AS FLOAT64) AS expected_ree
 FROM UNNEST(['man','woman','nonbinary','undisclosed']) identity
 CROSS JOIN UNNEST(['plus5','minus161','unknown','unrecognized']) coefficient
 CROSS JOIN UNNEST(['routine','cycle_symptoms','menopause','pregnancy_postpartum','hormonal_change','underfueling_concern','undisclosed']) context
 CROSS JOIN UNNEST(['none','urgent','review']) safety
 CROSS JOIN UNNEST(['hypertrophy','strength','fat_loss','recomp','health','undecided']) goal
 CROSS JOIN UNNEST([70.0,CAST(NULL AS FLOAT64)]) kg
 CROSS JOIN UNNEST([170.0,0.0]) cm
 CROSS JOIN UNNEST([16,30,55]) age
 CROSS JOIN UNNEST([1.5,CAST(NULL AS FLOAT64)]) pal
 CROSS JOIN UNNEST([0,2,4]) days
 CROSS JOIN UNNEST([20,45]) minutes
), profiles AS (
 SELECT * FROM samples UNION ALL SELECT * FROM grid
), routed AS (
 SELECT *,
 CASE WHEN safety!='none' OR context IN ('pregnancy_postpartum','hormonal_change','underfueling_concern') THEN 'professional_review'
 WHEN age IS NULL OR age NOT BETWEEN 19 AND 78 THEN 'outside_scope'
 WHEN kg IS NULL OR kg NOT BETWEEN 30 AND 350 OR cm IS NULL OR cm NOT BETWEEN 100 AND 250 OR pal IS NULL OR pal NOT BETWEEN 1.2 AND 1.9 THEN 'missing_inputs'
 WHEN coefficient NOT IN ('plus5','minus161') OR coefficient IS NULL THEN 'reference_comparison_only'
 ELSE 'estimate' END AS energy_mode,
 CASE WHEN safety='urgent' THEN 'urgent_stop'
 WHEN safety!='none' THEN 'professional_review'
 WHEN age IS NULL OR age<18 THEN 'outside_scope'
 WHEN context='pregnancy_postpartum' THEN 'specialized_review'
 WHEN context='underfueling_concern' THEN 'recovery_review'
 WHEN days IS NULL OR days NOT BETWEEN 1 AND 7 OR minutes IS NULL OR minutes<=0 THEN 'context_pending'
 WHEN context='cycle_symptoms' THEN 'symptom_adjustment_review'
 ELSE 'standard_draft' END AS training_mode
 FROM profiles
), output AS (
 SELECT *,
 IF(energy_mode='estimate',10*kg+6.25*cm-5*age+IF(coefficient='plus5',5,-161),NULL) AS ree,
 IF(energy_mode='reference_comparison_only',10*kg+6.25*cm-5*age-161,NULL) AS ref_low,
 IF(energy_mode='reference_comparison_only',10*kg+6.25*cm-5*age+5,NULL) AS ref_high,
 IF(training_mode IN ('standard_draft','symptom_adjustment_review'),days,NULL) AS planned_days,
 CAST(NULL AS FLOAT64) AS automatic_target,
 CAST(NULL AS INT64) AS automatic_exercise_count,
 goal AS preserved_goal
 FROM routed
), checks AS (
 SELECT *,
 (ree IS NULL OR (energy_mode='estimate' AND coefficient IN ('plus5','minus161') AND kg IS NOT NULL AND cm>0 AND pal IS NOT NULL))
 AND (energy_mode!='reference_comparison_only' OR (ree IS NULL AND ABS(ref_high-ref_low-166)<0.00001))
 AND (energy_mode='estimate' OR ree IS NULL)
 AND (context NOT IN ('pregnancy_postpartum','hormonal_change','underfueling_concern') OR ree IS NULL)
 AND (safety='none' OR (planned_days IS NULL AND ree IS NULL))
 AND (safety!='urgent' OR training_mode='urgent_stop')
 AND (context!='pregnancy_postpartum' OR planned_days IS NULL)
 AND (context!='underfueling_concern' OR planned_days IS NULL)
 AND (age>=18 OR planned_days IS NULL)
 AND (planned_days IS NULL OR planned_days BETWEEN 1 AND days)
 AND automatic_target IS NULL AND automatic_exercise_count IS NULL AND goal=preserved_goal AS ok
 FROM output
), parity AS (
 SELECT coefficient,context,safety,goal,kg,cm,age,pal,days,minutes,
 COUNT(DISTINCT TO_JSON_STRING(STRUCT(energy_mode,training_mode,ree,ref_low,ref_high,planned_days,preserved_goal))) AS n
 FROM checks WHERE scenario='grid' GROUP BY coefficient,context,safety,goal,kg,cm,age,pal,days,minutes
), training_parity AS (
 SELECT identity,context,safety,goal,kg,cm,age,pal,days,minutes,
 COUNT(DISTINCT TO_JSON_STRING(STRUCT(training_mode,planned_days,preserved_goal))) AS n
 FROM checks WHERE scenario='grid' GROUP BY identity,context,safety,goal,kg,cm,age,pal,days,minutes
)
SELECT 'targeted' AS group_name,scenario,energy_mode,training_mode,ree,ref_low,ref_high,
 CAST(ok AND expected_energy=energy_mode AND expected_training=training_mode AND expected_ree IS NOT DISTINCT FROM ree AS STRING) AS pass,
 CAST(NULL AS INT64) AS total,CAST(NULL AS INT64) AS violations
FROM checks WHERE scenario!='grid'
UNION ALL SELECT 'grid','invariants',NULL,NULL,NULL,NULL,NULL,CAST(COUNTIF(NOT ok OR ok IS NULL)=0 AS STRING),COUNT(*),COUNTIF(NOT ok OR ok IS NULL) FROM checks WHERE scenario='grid'
UNION ALL SELECT 'parity','identity_independence',NULL,NULL,NULL,NULL,NULL,CAST(COUNTIF(n!=1)=0 AS STRING),COUNT(*),COUNTIF(n!=1) FROM parity
UNION ALL SELECT 'parity','training_coefficient_independence',NULL,NULL,NULL,NULL,NULL,CAST(COUNTIF(n!=1)=0 AS STRING),COUNT(*),COUNTIF(n!=1) FROM training_parity
ORDER BY group_name,scenario
