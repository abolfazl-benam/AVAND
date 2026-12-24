-- داده آزمایشی برای توسعه محلی (بعد از ساخت حساب معلم تست در Auth)
-- teacher_uuid را با id واقعی کاربر تست از auth.users جایگزین کنید.

-- replace :teacher_uuid with the real test user id
-- insert into students (teacher_id, full_name, grade, subject, parent_phone, session_rate) values
--   (':teacher_uuid', 'سارا محمدی', 'دهم', 'ریاضی', '09121110001', 250000),
--   (':teacher_uuid', 'امیر رضایی', 'کنکور', 'فیزیک', '09121110002', 400000),
--   (':teacher_uuid', 'نرگس کریمی', 'یازدهم', 'شیمی', '09121110003', 300000);

-- insert into sessions (teacher_id, student_id, starts_at, duration_minutes, location, status, topics_covered) values
--   (':teacher_uuid', (select id from students where full_name='سارا محمدی'), now() + interval '1 day' + interval '10 hours', 60, 'home', 'scheduled', null),
--   (':teacher_uuid', (select id from students where full_name='امیر رضایی'), now() + interval '1 day' + interval '17 hours', 90, 'online', 'scheduled', null),
--   (':teacher_uuid', (select id from students where full_name='نرگس کریمی'), now() - interval '3 day' + interval '16 hours', 60, 'student_home', 'done', 'مشتق');

-- insert into payments (teacher_id, student_id, amount, paid_at, covers_sessions, method) values
--   (':teacher_uuid', (select id from students where full_name='سارا محمدی'), 1000000, current_date - 15, 4, 'cash'),
--   (':teacher_uuid', (select id from students where full_name='امیر رضایی'), 1600000, current_date - 10, 4, 'transfer');
