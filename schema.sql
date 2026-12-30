-- معلم‌یار — Schema v1 (طبق SPEC v1.1)
-- اجرا در SQL Editor پروژه Supabase

-- پروفایل معلم: 1:1 با auth.users
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  phone text not null,
  is_paying boolean default false,
  created_at timestamptz default now()
);

create table students (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references profiles(id) on delete cascade,
  full_name text not null,
  grade text,
  study_field text check (study_field in ('math', 'science', 'humanities')),
  subject text,
  parent_phone text,
  session_rate bigint,
  notes text,
  is_active boolean default true,
  created_at timestamptz default now()
);

create table sessions (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references profiles(id) on delete cascade,
  student_id uuid not null references students(id) on delete cascade,
  starts_at timestamptz not null,
  duration_minutes int default 60,
  location text,
  status text default 'scheduled',
  topics_covered text,
  created_at timestamptz default now()
);

create table payments (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references profiles(id) on delete cascade,
  student_id uuid not null references students(id) on delete cascade,
  amount bigint not null,
  paid_at date not null,
  covers_sessions int,
  method text,
  note text
);

create table subscriptions (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references profiles(id) on delete cascade,
  plan text default 'monthly',
  starts_at date not null,
  expires_at date not null,
  status text default 'active',
  zarinpal_ref text
);

-- ایندکس‌های ضروری
create index on sessions (teacher_id, starts_at);
create index on students (teacher_id);
create index on payments (teacher_id, student_id);

-- ============ امنیت: RLS از روز اول (قانون SPEC بخش ۳) ============
alter table profiles enable row level security;
alter table students enable row level security;
alter table sessions enable row level security;
alter table payments enable row level security;
alter table subscriptions enable row level security;

create policy "own profile" on profiles
  for all using (id = auth.uid());

create policy "own students" on students
  for all using (teacher_id = auth.uid());

create policy "own sessions" on sessions
  for all using (teacher_id = auth.uid());

create policy "own payments" on payments
  for all using (teacher_id = auth.uid());

create policy "own subscriptions" on subscriptions
  for all using (teacher_id = auth.uid());

-- تابع محاسبه مانده هر دانش‌آموز: جلسات پرداخت‌شده − جلسات برگزارشده
-- (منطق مشتق‌شده طبق SPEC: مانده = مجموع covers_sessions − جلسات با وضعیت done/no_show)
create or replace function student_balance(p_student_id uuid)
returns int language sql security definer stable as $$
  select
    coalesce((select sum(covers_sessions) from payments
              where student_id = p_student_id), 0)
    - coalesce((select count(*) from sessions
                where student_id = p_student_id
                  and status in ('done','no_show')), 0);
$$;

-- محدودیت پلن رایگان: بیش از ۵ دانش‌آموز فعال نیاز به اشتراک دارد
create or replace function can_add_student(p_teacher_id uuid)
returns boolean language sql security definer stable as $$
  select
    (select count(*) from students
     where teacher_id = p_teacher_id and is_active) < 5
    or exists (
      select 1 from subscriptions
      where teacher_id = p_teacher_id
        and status = 'active'
        and expires_at >= current_date
    );
$$;


-- Group classes (phase 4)
-- Additive migration: preserve every existing private session and payment.
-- Run on the existing moallemyar database AFTER migration 003.
BEGIN;

CREATE TABLE IF NOT EXISTS public.classes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 120),
  subject text,
  session_rate bigint NOT NULL CHECK (session_rate > 0 AND session_rate % 50000 = 0),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS classes_teacher_id_unique
  ON public.classes(id, teacher_id);
CREATE UNIQUE INDEX IF NOT EXISTS students_teacher_id_unique
  ON public.students(id, teacher_id);
CREATE UNIQUE INDEX IF NOT EXISTS sessions_teacher_id_unique
  ON public.sessions(id, teacher_id);

CREATE TABLE IF NOT EXISTS public.class_students (
  class_id uuid NOT NULL,
  student_id uuid NOT NULL,
  teacher_id uuid NOT NULL,
  PRIMARY KEY (class_id, student_id),
  FOREIGN KEY (class_id, teacher_id) REFERENCES public.classes(id, teacher_id) ON DELETE CASCADE,
  FOREIGN KEY (student_id, teacher_id) REFERENCES public.students(id, teacher_id) ON DELETE CASCADE
);
ALTER TABLE public.sessions ADD COLUMN IF NOT EXISTS class_id uuid;
ALTER TABLE public.sessions ALTER COLUMN student_id DROP NOT NULL;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS class_id uuid;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='sessions_class_teacher_fk' AND conrelid='public.sessions'::regclass) THEN
    ALTER TABLE public.sessions ADD CONSTRAINT sessions_class_teacher_fk
      FOREIGN KEY (class_id, teacher_id) REFERENCES public.classes(id, teacher_id) ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='sessions_one_target' AND conrelid='public.sessions'::regclass) THEN
    ALTER TABLE public.sessions ADD CONSTRAINT sessions_one_target
      CHECK ((student_id IS NOT NULL AND class_id IS NULL) OR (student_id IS NULL AND class_id IS NOT NULL));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname='payments_class_teacher_fk' AND conrelid='public.payments'::regclass) THEN
    ALTER TABLE public.payments ADD CONSTRAINT payments_class_teacher_fk
      FOREIGN KEY (class_id, teacher_id) REFERENCES public.classes(id, teacher_id);
  END IF;
END $$;

-- Snapshot every learner enrolled when the session is scheduled.
CREATE TABLE IF NOT EXISTS public.class_session_students (
  session_id uuid NOT NULL,
  student_id uuid NOT NULL,
  teacher_id uuid NOT NULL,
  attendance text NOT NULL DEFAULT 'pending'
    CHECK (attendance IN ('pending','present','absent','excused')),
  PRIMARY KEY (session_id, student_id),
  FOREIGN KEY (session_id, teacher_id) REFERENCES public.sessions(id, teacher_id) ON DELETE CASCADE,
  FOREIGN KEY (student_id, teacher_id) REFERENCES public.students(id, teacher_id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS class_students_student_idx ON public.class_students(student_id);
CREATE INDEX IF NOT EXISTS class_session_students_student_idx ON public.class_session_students(student_id);
CREATE INDEX IF NOT EXISTS sessions_class_idx ON public.sessions(class_id, starts_at);
CREATE INDEX IF NOT EXISTS payments_class_student_idx ON public.payments(class_id, student_id);
CREATE INDEX IF NOT EXISTS classes_teacher_idx ON public.classes(teacher_id, is_active);

ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.class_students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.class_session_students ENABLE ROW LEVEL SECURITY;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='classes' AND policyname='own classes') THEN
    CREATE POLICY "own classes" ON public.classes FOR ALL USING (teacher_id = auth.uid()) WITH CHECK (teacher_id = auth.uid());
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='class_students' AND policyname='own class students') THEN
    CREATE POLICY "own class students" ON public.class_students FOR ALL USING (teacher_id = auth.uid()) WITH CHECK (teacher_id = auth.uid());
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='class_session_students' AND policyname='own class attendance') THEN
    CREATE POLICY "own class attendance" ON public.class_session_students FOR ALL USING (teacher_id = auth.uid()) WITH CHECK (teacher_id = auth.uid());
  END IF;
END $$;

-- Existing credits stay private. Every group has its own credit ledger.
CREATE OR REPLACE FUNCTION public.student_balance(p_student_id uuid)
RETURNS int LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public, pg_temp AS $$
  SELECT (coalesce((SELECT sum(p.covers_sessions) FROM public.payments p
                   WHERE p.student_id=p_student_id AND p.class_id IS NULL),0)
         -coalesce((SELECT count(*) FROM public.sessions s
                    WHERE s.student_id=p_student_id AND s.class_id IS NULL
                    AND s.status IN ('done','no_show')),0))::int;
$$;

CREATE OR REPLACE FUNCTION public.class_student_balance(p_class_id uuid, p_student_id uuid)
RETURNS int LANGUAGE sql STABLE SET search_path = public, pg_temp AS $$
  SELECT (coalesce((SELECT sum(p.covers_sessions) FROM public.payments p
                    WHERE p.class_id=p_class_id AND p.student_id=p_student_id),0)
        - coalesce((SELECT count(*) FROM public.class_session_students a
                    JOIN public.sessions s ON s.id=a.session_id AND s.teacher_id=a.teacher_id
                    WHERE s.class_id=p_class_id AND a.student_id=p_student_id
                    AND s.status='done' AND a.attendance IN ('present','absent')),0))::int;
$$;

-- Include former members who still have a payment or attendance history.
CREATE OR REPLACE VIEW public.student_class_accounts WITH (security_invoker=true) AS
SELECT c.teacher_id, c.id AS class_id, c.name AS class_name, c.session_rate, k.student_id,
       public.class_student_balance(c.id,k.student_id) AS balance,
       EXISTS (SELECT 1 FROM public.class_students m WHERE m.class_id=c.id AND m.student_id=k.student_id) AS is_member
FROM (
  SELECT class_id, student_id FROM public.class_students
  UNION
  SELECT s.class_id, a.student_id
  FROM public.class_session_students a JOIN public.sessions s ON s.id=a.session_id AND s.teacher_id=a.teacher_id
  WHERE s.class_id IS NOT NULL
  UNION
  SELECT class_id, student_id FROM public.payments WHERE class_id IS NOT NULL
) k
JOIN public.classes c ON c.id=k.class_id
JOIN public.students st ON st.id=k.student_id AND st.teacher_id=c.teacher_id;

-- Do not net a credit in one class against debt in another.
CREATE OR REPLACE VIEW public.student_finance_summary WITH (security_invoker=true) AS
SELECT s.teacher_id, s.id AS student_id,
       public.student_balance(s.id) AS private_balance,
       coalesce(g.debt_sessions,0)::bigint AS group_debt_sessions,
       coalesce(g.debt_amount,0)::bigint AS group_debt_amount,
       coalesce(g.credit_sessions,0)::bigint AS group_credit_sessions,
       (greatest(0,-public.student_balance(s.id)) + coalesce(g.debt_sessions,0))::bigint AS debt_sessions,
       (greatest(0,-public.student_balance(s.id))*coalesce(s.session_rate,0) + coalesce(g.debt_amount,0))::bigint AS debt_amount
FROM public.students s
LEFT JOIN LATERAL (
  SELECT sum(greatest(0,-a.balance)) AS debt_sessions,
         sum(greatest(0,-a.balance)*a.session_rate) AS debt_amount,
         sum(greatest(0,a.balance)) AS credit_sessions
  FROM public.student_class_accounts a WHERE a.student_id=s.id AND a.teacher_id=s.teacher_id
) g ON true;
COMMIT;
