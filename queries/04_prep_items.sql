-- 04_prep_items.sql  ->  save as 04_prep_items.csv
SELECT p.idenno               AS prep_id,
       p.name                 AS prep_name,
       st.name                AS prep_station,
       p.ispreppullenabled    AS is_prep_pull_enabled,
       p.prepfreqtype         AS prep_freq_type,
       p.prepfactorvalue      AS prep_factor,
       p.futuredaypartoffset  AS future_daypart_offset,
       p.batchlabel           AS batch_label,
       p.isrecipeunitenabled  AS is_recipe_unit_enabled,
       p.noofrecipeunitsinbatch AS recipe_units_in_batch,  -- batch size = prepBatchQnt(): enabled ? this : 1
       p.rptqnt               AS rpt_qnt,
       p.reportunitqnt        AS report_unit_qnt,
       bu_u.shortdesc         AS base_unit,
       ru_u.shortdesc         AS rpt_unit,
       rcu_u.shortdesc        AS recipe_unit,
       ci.idenno              AS controlling_ingr_id,
       ci.name                AS controlling_ingr_name,
       p.selflifehours        AS shelf_life_hours,
       p.isovernighthold      AS is_overnight_hold
FROM eocustingrprep p
JOIN eocustfoodgroup cfg ON cfg.primarykey = p.eocustfoodgroupid
JOIN eocustconcept   cc  ON cc.primarykey = cfg.eocustconceptid
JOIN eocustomer      c   ON c.primarykey = cc.eocustomerid
LEFT JOIN eocustprepstation  st    ON st.primarykey = p.eocustprepstationid
LEFT JOIN eoglbunitgroupunit bu    ON bu.primarykey = p.eobaseunitid
LEFT JOIN eoglbunit          bu_u  ON bu_u.primarykey = bu.eoglbunitid
LEFT JOIN eoglbunitgroupunit ru    ON ru.primarykey = p.eorptunitid
LEFT JOIN eoglbunit          ru_u  ON ru_u.primarykey = ru.eoglbunitid
LEFT JOIN eoglbunitgroupunit rcu   ON rcu.primarykey = p.eorecipeunitid
LEFT JOIN eoglbunit          rcu_u ON rcu_u.primarykey = rcu.eoglbunitid
LEFT JOIN eocustingrprep     ci    ON ci.primarykey = p.controllingingrid
WHERE lower(c.emailid) = '<customer-login-email>'
  AND p.isprep = true
  AND p.isactive = true
ORDER BY st.name NULLS LAST, p.name;
