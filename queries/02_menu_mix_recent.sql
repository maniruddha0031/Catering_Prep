-- 02_menu_mix_recent.sql  ->  save as 02_menu_mix_recent.csv
SELECT mi.idenno        AS menu_pos_id,
       m.busidate       AS busi_date,
       sum(d.qnt)       AS qty_sold,
       sum(d.ttlamount) AS ttl_amount,
       max(d.price)     AS price
FROM eofshdetail d
JOIN eofshmain       m   ON m.primarykey = d.eofshmainid
JOIN eositefoodgroup sfg ON sfg.primarykey = m.eositefoodgroupid
JOIN eositemain      sm  ON sm.primarykey = sfg.eositemainid
JOIN eocustfoodgroup cfg ON cfg.primarykey = sfg.eocustfoodgroupid
JOIN eocustconcept   cc  ON cc.primarykey = cfg.eocustconceptid
JOIN eocustomer      c   ON c.primarykey = cc.eocustomerid
JOIN eositemenuitem  smi ON smi.primarykey = d.eositemenuitemid
JOIN eocustmenuitem  mi  ON mi.primarykey = smi.eocustmenuitemid
WHERE lower(c.emailid) = '<customer-login-email>'
  AND sm.textdescription ILIKE '%<site-name>%'
  AND m.busidate >= current_date - 56
  AND d.isdeleted = false
  AND d.qnt <> 0
GROUP BY mi.idenno, m.busidate
ORDER BY m.busidate, mi.idenno;
