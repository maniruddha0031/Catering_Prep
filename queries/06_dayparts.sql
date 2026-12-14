-- 06_dayparts.sql  ->  save as 06_dayparts.csv   (times = 15-min index, 0 = 12:00a)
SELECT dp.daypartid        AS daypart_id,
       dp.daypartname      AS daypart_name,
       dp.daypartstarttime AS daypart_start_idx,
       dp.daypartendtime   AS daypart_end_idx,
       dp.prepstarttime    AS prep_start_idx,
       dp.prependtime      AS prep_end_idx,
       dp.isactive         AS is_active,
       dp.isdefault        AS is_default
FROM eocustprepdaypart dp
JOIN eocustfoodgroup cfg ON cfg.primarykey = dp.eocustfoodgroupid
JOIN eocustconcept   cc  ON cc.primarykey = cfg.eocustconceptid
JOIN eocustomer      c   ON c.primarykey = cc.eocustomerid
WHERE lower(c.emailid) = '<customer-login-email>'
ORDER BY dp.daypartid;
