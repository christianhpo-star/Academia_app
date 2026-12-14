WITH cases AS (
SELECT * FROM UNNEST([
STRUCT('01_nova' AS scenario,'granted' AS permission,'upsert' AS event,FALSE AS linked,FALSE AS duplicate_id,'strength' AS imported_kind,'none' AS local_kind,100 AS hs,160 AS he,CAST(NULL AS INT64) AS ls,CAST(NULL AS INT64) AS le,0 AS candidates,'import_observation' AS expected),
('02_mesma_sessao','granted','upsert',FALSE,FALSE,'strength','strength',100,160,102,158,1,'suggest_link'),
('03_ja_vinculada','granted','upsert',TRUE,FALSE,'strength','strength',100,165,102,158,1,'update_observation'),
('04_releitura','granted','upsert',FALSE,TRUE,'strength','none',100,160,NULL,NULL,0,'update_observation'),
('05_legado_sem_inicio','granted','upsert',FALSE,FALSE,'strength','strength',100,160,NULL,160,1,'review_match'),
('06_modalidades_distintas','granted','upsert',FALSE,FALSE,'martial_arts','strength',100,160,100,160,1,'review_overlap'),
('07_ambiguidade','granted','upsert',FALSE,FALSE,'strength','strength',100,160,100,160,2,'review_match'),
('08_treinos_separados','granted','upsert',FALSE,FALSE,'strength','strength',100,160,170,210,1,'import_observation'),
('09_permissao_revogada','denied','upsert',TRUE,FALSE,'strength','strength',100,160,100,160,1,'preserve_no_read'),
('10_delecao_origem','granted','delete',TRUE,FALSE,'strength','strength',NULL,NULL,100,160,1,'mark_source_removed'),
('11_sessao_invalida','granted','upsert',FALSE,FALSE,'strength','none',160,100,NULL,NULL,0,'reject_invalid'),
('12_tipo_generico','granted','upsert',FALSE,FALSE,'other','martial_arts',100,160,100,160,1,'review_overlap'),
('13_muay_provavel','granted','upsert',FALSE,FALSE,'martial_arts','martial_arts',100,160,101,159,1,'suggest_link'),
('14_sessao_parcial','granted','upsert',FALSE,FALSE,'strength','strength',100,160,100,115,1,'review_match'),
('15_vazio_ou_atraso','granted','empty',FALSE,FALSE,'unknown','none',NULL,NULL,NULL,NULL,0,'preserve_no_data'),
('16_meia_noite','granted','upsert',FALSE,FALSE,'strength','strength',1410,1470,1415,1465,1,'suggest_link')
]) 
), intervals AS (
SELECT *, GREATEST(0, LEAST(he,le)-GREATEST(hs,ls)) AS overlap
FROM cases
), decision AS (
SELECT *, CASE WHEN permission!='granted' THEN 'preserve_no_read'
WHEN event='empty' THEN 'preserve_no_data'
WHEN event='delete' THEN 'mark_source_removed'
WHEN hs IS NULL OR he IS NULL OR he<=hs THEN 'reject_invalid'
WHEN linked OR duplicate_id THEN 'update_observation'
WHEN candidates=0 THEN 'import_observation'
WHEN candidates>1 OR ls IS NULL OR le IS NULL OR le<=ls THEN 'review_match'
WHEN overlap=0 THEN 'import_observation'
WHEN imported_kind!=local_kind OR imported_kind IN ('unknown','other') THEN 'review_overlap'
WHEN SAFE_DIVIDE(overlap,he-hs)>=0.8 AND SAFE_DIVIDE(overlap,le-ls)>=0.8 THEN 'suggest_link'
ELSE 'review_match' END AS action,
FALSE AS auto_write_local_sets, FALSE AS auto_apply_nutrition, FALSE AS auto_delete_local
FROM intervals
)
SELECT scenario, action, expected, action=expected AND NOT auto_write_local_sets AND NOT auto_apply_nutrition AND NOT auto_delete_local AS pass FROM decision ORDER BY scenario
