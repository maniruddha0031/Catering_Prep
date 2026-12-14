-- 00_check_sites.sql  ->  save as 00_check_sites.csv
SELECT sm.textdescription                                     AS site_name,
       sm.isactive                                            AS site_is_active,
       sm.textdescription ILIKE '%<site-name>%' AS matches_site
FROM eocustomer c
JOIN eocustconcept   cc  ON cc.eocustomerid = c.primarykey
JOIN eocustfoodgroup cfg ON cfg.eocustconceptid = cc.primarykey
JOIN eositefoodgroup sfg ON sfg.eocustfoodgroupid = cfg.primarykey
JOIN eositemain      sm  ON sm.primarykey = sfg.eositemainid
WHERE lower(c.emailid) = '<customer-login-email>'
ORDER BY matches_site DESC, sm.textdescription;
