-- 07_prep_sheet_recent.sql  ->  save as 07_prep_sheet_recent.csv
SELECT dm.busidate      AS busi_date,
       dm.fctsales      AS day_fct_sales,
       dm.actsales      AS day_act_sales,
       cdp.daypartname  AS daypart_name,
       dp.fctsales      AS daypart_fct_sales,
       p.idenno         AS prep_id,
       p.name           AS prep_name,
       i.upd            AS upd,
       i.prepfactor     AS prep_factor,
       i.neededqty      AS needed_qty,
       i.onhandqty      AS onhand_qty,
       i.mgrprepqty     AS mgr_prep_qty,
       i.manualprepqty  AS manual_prep_qty,
       i.avgneededqty   AS avg_needed_qty,
       i.status         AS status,
       i.prepfreqtype   AS prep_freq_type
FROM eoprepdaypartitem i
JOIN eoprepdaypart     dp  ON dp.primarykey = i.eoprepdaypartid
JOIN eoprepdaymain     dm  ON dm.primarykey = dp.eoprepdaymainid
JOIN eositefoodgroup   sfg ON sfg.primarykey = dm.eositefoodgroupid
JOIN eositemain        sm  ON sm.primarykey = sfg.eositemainid
JOIN eocustfoodgroup   cfg ON cfg.primarykey = sfg.eocustfoodgroupid
JOIN eocustconcept     cc  ON cc.primarykey = cfg.eocustconceptid
JOIN eocustomer        c   ON c.primarykey = cc.eocustomerid
JOIN eocustprepdaypart cdp ON cdp.primarykey = dp.eocustprepdaypartid
JOIN eocustingrprep    p   ON p.primarykey = i.eocustingrprepid
WHERE lower(c.emailid) = '<customer-login-email>'
  AND sm.textdescription ILIKE '%<site-name>%'
  AND dm.busidate BETWEEN current_date - 14 AND current_date + 7
  AND i.isactive = true
ORDER BY dm.busidate, cdp.daypartname, p.name;
