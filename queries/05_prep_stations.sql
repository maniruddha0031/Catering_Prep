-- 05_prep_stations.sql  ->  save as 05_prep_stations.csv
SELECT st.name         AS prep_station,
       st.displayorder AS display_order,
       st.isactive     AS is_active
FROM eocustprepstation st
JOIN eocustfoodgroup cfg ON cfg.primarykey = st.eocustfoodgroupid
JOIN eocustconcept   cc  ON cc.primarykey = cfg.eocustconceptid
JOIN eocustomer      c   ON c.primarykey = cc.eocustomerid
WHERE lower(c.emailid) = '<customer-login-email>'
ORDER BY st.displayorder;
