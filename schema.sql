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
