-- 01_menu_items.sql  ->  save as 01_menu_items.csv
SELECT mi.idenno          AS menu_pos_id,
       mi.name            AS menu_name,
       cat.name           AS category,
       cat.majorcatgry    AS major_category,
       mi.ismodifier      AS is_modifier,
       mi.lastprice       AS global_last_price_raw,
       mi.unitcost        AS unit_cost_raw,
       smi.isactive       AS is_active_at_site,
       smi.lastprice      AS site_last_price_raw,
       smi.lastsalesdate  AS site_last_sales_date,
       smi.upt            AS site_upt   -- upd column not yet on production; upt = qty per $1000 sales
FROM eocustmenuitem mi
JOIN eocustfoodgroup cfg ON cfg.primarykey = mi.eocustfoodgroupid
JOIN eocustconcept   cc  ON cc.primarykey = cfg.eocustconceptid
JOIN eocustomer      c   ON c.primarykey = cc.eocustomerid
JOIN eositefoodgroup sfg ON sfg.eocustfoodgroupid = cfg.primarykey
JOIN eositemain      sm  ON sm.primarykey = sfg.eositemainid
LEFT JOIN eocustmenucatgry cat ON cat.primarykey = mi.eocustmenucatgryid
LEFT JOIN eositemenuitem   smi ON smi.eocustmenuitemid = mi.primarykey
                              AND smi.eositefoodgroupid = sfg.primarykey
WHERE lower(c.emailid) = '<customer-login-email>'
  AND sm.textdescription ILIKE '%<site-name>%'
  AND mi.isactive = true
ORDER BY cat.name NULLS LAST, mi.name;
