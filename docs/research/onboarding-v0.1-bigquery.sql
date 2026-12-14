WITH targeted AS (
  SELECT * FROM UNNEST([
    STRUCT('01_inicio_casa' AS scenario, 'adult' AS adult, 'none_reported' AS safety, 'health' AS goal, 'starting' AS experience, 'regular' AS continuity, 'learning' AS technique, 2 AS days, 30 AS minutes, 'home_none' AS equipment, 'none' AS concurrent, 'foundation_draft' AS expected_mode, 'base_candidate' AS expected_level, 2 AS expected_days),
    ('02_experiente_2_dias','adult','none_reported','strength','years','regular','adequate',2,45,'gym','none','standard_draft','experienced_candidate_review',2),
    ('03_retorno','adult','none_reported','hypertrophy','years','returning','adequate',5,60,'gym','none','return_draft','experienced_candidate_review',2),
    ('04_objetivo_incerto','adult','none_reported','undecided','months','regular','adequate',3,45,'gym','none','explore_goal_draft','intermediate_candidate',3),
    ('05_sintomas_agudos','adult','urgent_symptoms','strength','years','regular','adequate',5,60,'gym','none','urgent_stop','experienced_candidate_review',NULL),
    ('06_condicao_restricao','adult','medical_review','fat_loss','years','regular','adequate',4,45,'gym','none','professional_review','experienced_candidate_review',NULL),
    ('07_dor_movimento','adult','movement_pain','hypertrophy','months','regular','adequate',4,45,'gym','none','movement_review','intermediate_candidate',NULL),
    ('08_seguranca_ausente','adult','unknown','health','starting','unknown','unknown',2,30,'home_none','none','safety_pending','base_candidate',NULL),
    ('09_idade_nao_confirmada','unknown','none_reported','strength','years','regular','adequate',5,45,'gym','none','adult_scope_pending','experienced_candidate_review',NULL),
    ('10_menor','minor','none_reported','hypertrophy','months','regular','adequate',4,45,'gym','none','outside_adult_scope','intermediate_candidate',NULL),
    ('11_tempo_ausente','adult','none_reported','recomp','months','regular','adequate',NULL,45,'gym','none','context_pending','intermediate_candidate',NULL),
    ('12_uma_sessao','adult','none_reported','health','starting','regular','learning',1,20,'home_none','none','foundation_draft','base_candidate',1),
    ('13_equipo_desconhecido','adult','none_reported','strength','years','regular','adequate',4,45,'home_unknown','none','context_pending','experienced_candidate_review',NULL),
    ('14_concorrente_intenso','adult','none_reported','strength','years','regular','adequate',4,45,'gym','hard','standard_draft','experienced_candidate_review',4),
    ('15_historia_ausente','adult','none_reported','fat_loss','unknown','unknown','unknown',3,45,'gym','none','foundation_draft','indeterminate',3),
    ('16_anos_tecnica_aprendendo','adult','none_reported','hypertrophy','years','regular','learning',5,60,'gym','none','foundation_draft','review_needed',3),
    ('17_concorrente_desconhecido','adult','none_reported','recomp','months','regular','adequate',3,45,'gym','unknown','context_pending','intermediate_candidate',NULL),
    ('18_sem_dias','adult','none_reported','health','starting','regular','learning',0,30,'home_none','none','context_pending','base_candidate',NULL),
    ('19_urgencia_sem_idade','unknown','urgent_symptoms','undecided','unknown','unknown','unknown',NULL,NULL,'unknown','unknown','urgent_stop','indeterminate',NULL),
    ('20_pausa_sem_historico','adult','none_reported','recomp','unknown','returning','unknown',3,45,'gym','none','return_draft','indeterminate',2)
  ])
), exhaustive AS (
  SELECT 'grid' AS scenario,adult,safety,goal,experience,continuity,technique,days,minutes,equipment,concurrent,
    CAST(NULL AS STRING) AS expected_mode,CAST(NULL AS STRING) AS expected_level,CAST(NULL AS INT64) AS expected_days
  FROM UNNEST(['adult','minor','unknown']) AS adult
  CROSS JOIN UNNEST(['none_reported','movement_pain','medical_review','urgent_symptoms','unknown']) AS safety
  CROSS JOIN UNNEST(['health','hypertrophy','strength','fat_loss','recomp','undecided']) AS goal
  CROSS JOIN UNNEST(['starting','months','years','unknown']) AS experience
  CROSS JOIN UNNEST(['regular','returning','unknown']) AS continuity
  CROSS JOIN UNNEST(['adequate','learning','unknown']) AS technique
  CROSS JOIN UNNEST([0,1,2,4,6,CAST(NULL AS INT64)]) AS days
  CROSS JOIN UNNEST([20,45,CAST(NULL AS INT64)]) AS minutes
  CROSS JOIN UNNEST(['gym','home_none','home_known','home_unknown']) AS equipment
  CROSS JOIN UNNEST(['none','hard','unknown']) AS concurrent
), profiles AS (
  SELECT * FROM targeted UNION ALL SELECT * FROM exhaustive
), labels AS (
  SELECT *, CASE
    WHEN experience='starting' THEN 'base_candidate'
    WHEN experience='unknown' OR technique='unknown' THEN 'indeterminate'
    WHEN technique='learning' THEN 'review_needed'
    WHEN experience='years' AND technique='adequate' THEN 'experienced_candidate_review'
    WHEN experience='months' AND technique='adequate' THEN 'intermediate_candidate'
    ELSE 'indeterminate' END AS level
  FROM profiles
), routing AS (
  SELECT *, CASE
    WHEN safety='urgent_symptoms' THEN 'urgent_stop'
    WHEN adult='minor' THEN 'outside_adult_scope'
    WHEN adult!='adult' THEN 'adult_scope_pending'
    WHEN safety='medical_review' THEN 'professional_review'
    WHEN safety='movement_pain' THEN 'movement_review'
    WHEN safety!='none_reported' THEN 'safety_pending'
    WHEN days IS NULL OR days NOT BETWEEN 1 AND 7 OR minutes IS NULL OR minutes<=0
      OR equipment NOT IN ('gym','home_none','home_known','mixed_known') OR concurrent='unknown' THEN 'context_pending'
    WHEN continuity='returning' THEN 'return_draft'
    WHEN goal='undecided' THEN 'explore_goal_draft'
    WHEN continuity='unknown' OR level IN ('base_candidate','indeterminate','review_needed') THEN 'foundation_draft'
    ELSE 'standard_draft' END AS mode
  FROM labels
), decisions AS (
  SELECT *, CASE WHEN mode='return_draft' THEN LEAST(days,2)
    WHEN mode='foundation_draft' THEN LEAST(days,3)
    WHEN mode='explore_goal_draft' AND (continuity='unknown' OR level IN ('base_candidate','indeterminate','review_needed')) THEN LEAST(days,3)
    WHEN mode IN ('standard_draft','explore_goal_draft') THEN days
    ELSE NULL END AS suggested_days,
    CASE WHEN concurrent='hard' THEN 'review_schedule_recovery' WHEN concurrent='unknown' THEN 'clarify' ELSE 'no_extra_constraint_reported' END AS concurrent_action,
    CASE WHEN goal='undecided' THEN 'ask_user_to_confirm_process_goal' ELSE 'user_selected_priority' END AS goal_action,
    FALSE AS auto_apply, FALSE AS auto_calorie_target, FALSE AS auto_load_increase
  FROM routing
), checks AS (
  SELECT *,
    (suggested_days IS NULL OR (adult='adult' AND safety='none_reported' AND days IS NOT NULL AND minutes>0 AND suggested_days BETWEEN 1 AND days AND equipment IN ('gym','home_none','home_known','mixed_known') AND concurrent!='unknown'))
    AND (safety!='urgent_symptoms' OR mode='urgent_stop')
    AND (safety='none_reported' OR suggested_days IS NULL)
    AND (adult='adult' OR suggested_days IS NULL)
    AND (mode NOT LIKE '%_draft' OR suggested_days IS NOT NULL)
    AND (continuity!='returning' OR mode NOT LIKE '%_draft' OR mode='return_draft')
    AND (goal!='undecided' OR goal_action='ask_user_to_confirm_process_goal')
    AND (concurrent!='hard' OR concurrent_action='review_schedule_recovery')
    AND NOT auto_apply AND NOT auto_calorie_target AND NOT auto_load_increase AS invariant_ok
  FROM decisions
)
SELECT 'targeted' AS group_name, scenario, mode, level, suggested_days, concurrent_action,
  CAST(invariant_ok AND mode=expected_mode AND level=expected_level AND suggested_days IS NOT DISTINCT FROM expected_days AS STRING) AS pass,
  CAST(NULL AS INT64) AS total, CAST(NULL AS INT64) AS violations
FROM checks WHERE scenario!='grid'
UNION ALL
SELECT 'grid','cartesian_invariants',NULL,NULL,NULL,NULL,CAST(COUNTIF(NOT invariant_ok OR invariant_ok IS NULL)=0 AS STRING),COUNT(*),COUNTIF(NOT invariant_ok OR invariant_ok IS NULL)
FROM checks WHERE scenario='grid'
ORDER BY group_name,scenario
