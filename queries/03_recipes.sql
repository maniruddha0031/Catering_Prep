-- 03_recipes.sql  ->  save as 03_recipes.csv
SELECT CASE WHEN mm.primarykey IS NOT NULL THEN 'MENU'
            WHEN mp.isprep THEN 'PREP' ELSE 'INGREDIENT' END   AS master_type,
       coalesce(mm.idenno, mp.idenno)                           AS master_id,
       coalesce(mm.name,   mp.name)                             AS master_name,
       CASE WHEN cm.primarykey IS NOT NULL THEN 'MENU'
            WHEN cp.isprep THEN 'PREP' ELSE 'INGREDIENT' END   AS child_type,
       coalesce(cm.idenno, cp.idenno)                           AS child_id,
       coalesce(cm.name,   cp.name)                             AS child_name,
       r.qnt                                                    AS qty_base_unit,
       cbu_u.shortdesc                                          AS child_base_unit,
       r.unitstr                                                AS unit_str,
       uom.unitname                                             AS recipe_uom_name,
       uom.numofbaseunit                                        AS recipe_uom_base_qty,
       du_u.shortdesc                                           AS display_unit,
       du.qnt                                                   AS display_unit_global_qty
FROM eocustrecipe r
LEFT JOIN eocustmenuitem mm ON mm.eocustfooditemid = r.eomasterfooditemid
LEFT JOIN eocustingrprep mp ON mp.eocustfooditemid = r.eomasterfooditemid
LEFT JOIN eocustmenuitem cm ON cm.eocustfooditemid = r.eochildfooditemid
LEFT JOIN eocustingrprep cp ON cp.eocustfooditemid = r.eochildfooditemid
JOIN eocustfoodgroup cfg ON cfg.primarykey = coalesce(mm.eocustfoodgroupid, mp.eocustfoodgroupid)
JOIN eocustconcept   cc  ON cc.primarykey = cfg.eocustconceptid
JOIN eocustomer      c   ON c.primarykey = cc.eocustomerid
LEFT JOIN eoglbunitgroupunit cbu   ON cbu.primarykey = cp.eobaseunitid
LEFT JOIN eoglbunit          cbu_u ON cbu_u.primarykey = cbu.eoglbunitid
LEFT JOIN eocustingrprepuom  uom   ON uom.primarykey = r.eorecipeunitid
LEFT JOIN eoglbunitgroupunit du    ON du.primarykey = r.eodisplayunitid
LEFT JOIN eoglbunit          du_u  ON du_u.primarykey = du.eoglbunitid
WHERE lower(c.emailid) = '<customer-login-email>'
  AND coalesce(mm.isactive, mp.isactive) = true
ORDER BY master_type, master_name, child_name;
