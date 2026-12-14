-- 08_catering_settings.sql  ->  save as 08_catering_settings.csv
SELECT c.fctcateringenabled                AS catering_enabled,
       c.cateringpreptimeduration          AS prep_time_duration,
       c.cateringcompletionoffsetduration  AS completion_offset_duration
FROM eocustomer c
WHERE lower(c.emailid) = '<customer-login-email>';
