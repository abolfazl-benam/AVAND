-- OPTIONAL: run ONLY after applying migration 004, on local demo DB in pgAdmin.
-- Uses synthetic records and ALWAYS rolls them back. Requires an existing teacher profile.
BEGIN;
DO $$
DECLARE
  teacher uuid; first_student uuid; second_student uuid; group_id uuid; group_session uuid;
  b int; debt bigint;
BEGIN
  SELECT id INTO teacher FROM public.profiles LIMIT 1;
  IF teacher IS NULL THEN RAISE EXCEPTION 'Create a local demo teacher before testing'; END IF;
  INSERT INTO public.students(teacher_id,full_name,session_rate)
    VALUES(teacher,'Phase4 smoke A',500000) RETURNING id INTO first_student;
  INSERT INTO public.students(teacher_id,full_name,session_rate)
    VALUES(teacher,'Phase4 smoke B',500000) RETURNING id INTO second_student;
  INSERT INTO public.payments(teacher_id,student_id,amount,paid_at,covers_sessions)
    VALUES(teacher,first_student,500000,current_date,1);
  INSERT INTO public.classes(teacher_id,name,subject,session_rate)
    VALUES(teacher,'Phase4 smoke group','Test',250000) RETURNING id INTO group_id;
  INSERT INTO public.class_students(class_id,student_id,teacher_id)
    VALUES(group_id,first_student,teacher),(group_id,second_student,teacher);
  INSERT INTO public.sessions(teacher_id,class_id,starts_at,status)
    VALUES(teacher,group_id,now(),'done') RETURNING id INTO group_session;
  INSERT INTO public.class_session_students(session_id,student_id,teacher_id,attendance)
    VALUES(group_session,first_student,teacher,'present'),(group_session,second_student,teacher,'excused');
  IF public.student_balance(first_student) <> 1 THEN RAISE EXCEPTION 'Private credit changed'; END IF;
  IF public.class_student_balance(group_id,first_student) <> -1 THEN RAISE EXCEPTION 'Incorrect group debit'; END IF;
  IF public.class_student_balance(group_id,second_student) <> 0 THEN RAISE EXCEPTION 'Excused absence charged'; END IF;
  SELECT debt_amount INTO debt FROM public.student_finance_summary WHERE student_id=first_student;
  IF debt <> 250000 THEN RAISE EXCEPTION 'Debt offset or rate incorrect'; END IF;
  UPDATE public.class_session_students SET attendance='absent' WHERE session_id=group_session AND student_id=second_student;
  IF public.class_student_balance(group_id,second_student) <> -1 THEN RAISE EXCEPTION 'Chargeable absence not debited'; END IF;
  DELETE FROM public.class_students WHERE class_id=group_id AND student_id=first_student;
  IF NOT EXISTS(SELECT 1 FROM public.student_class_accounts WHERE class_id=group_id AND student_id=first_student AND NOT is_member AND balance=-1) THEN
    RAISE EXCEPTION 'Former membership history lost';
  END IF;
  INSERT INTO public.payments(teacher_id,student_id,class_id,amount,paid_at,covers_sessions)
    VALUES(teacher,first_student,group_id,250000,current_date,1);
  IF public.class_student_balance(group_id,first_student) <> 0 OR public.student_balance(first_student) <> 1 THEN
    RAISE EXCEPTION 'Payment applied to wrong account';
  END IF;
  UPDATE public.sessions SET status='scheduled' WHERE id=group_session;
  IF public.class_student_balance(group_id,first_student) <> 1 OR public.class_student_balance(group_id,second_student) <> 0 THEN
    RAISE EXCEPTION 'Restoring session did not reverse debit';
  END IF;
  RAISE NOTICE 'Group class smoke checks passed; rolling back all synthetic data.';
END $$;
ROLLBACK;
