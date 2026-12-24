# MoallemYar (معلم‌یار) — Engineering Specification v1.0

## 1. Overview
A lightweight, RTL-first, mobile-first PWA for independent private tutors in Iran to manage students, sessions, tuition, and parent reminders. Single maintainer. Built with AI assistance. Zero-budget infrastructure.

**Stack (decided):**
- Next.js 15 (App Router) + TypeScript, Tailwind CSS + shadcn/ui (RTL), PWA-enabled
- Supabase (Postgres + Auth + RLS) — free tier
- Telegram Bot API for reminders (free) — SMS gateway later, behind an adapter interface
- Zarinpal payment gateway (subscription) — later phase
- Host: Vercel free tier initially; migrate to Iranian host (Arvan/Liara) when needed

**Non-goals (v1):** no multi-tenant academies, no payroll for multiple teachers, no video calls, no AI features, no SMS. These are roadmap items.

## 2. Data Model (5 tables)

```sql
-- profiles: 1:1 with auth.users
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  phone text not null,          -- teacher's phone
  is_paying boolean default false,
  created_at timestamptz default now()
);

create table students (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references profiles(id) on delete cascade,
  full_name text not null,
  grade text,                    -- e.g. "دهم", "کنکور"
  subject text,                  -- e.g. "ریاضی"
  parent_phone text,
  session_rate bigint,           -- toman per session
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
  location text,                 -- 'home' | 'online' | 'student_home' | custom
  status text default 'scheduled',  -- scheduled | done | canceled | no_show
  topics_covered text,
  created_at timestamptz default now()
);

create table payments (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references profiles(id) on delete cascade,
  student_id uuid not null references students(id) on delete cascade,
  amount bigint not null,        -- toman
  paid_at date not null,
  covers_sessions int,           -- how many sessions this payment covers (package model)
  method text,                   -- cash | card | transfer
  note text
);

create table subscriptions (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references profiles(id) on delete cascade,
  plan text default 'monthly',
  starts_at date not null,
  expires_at date not null,
  status text default 'active',  -- active | expired | trial
  zarinpal_ref text
);
```

**Derived logic (no extra tables):** a student's balance = Σ payments.covers_sessions − Σ sessions where status in ('done','no_show'). Debt report = negative balances.

## 3. Row Level Security (mandatory from day 1)

```sql
alter table students enable row level security;
create policy "own students" on students
  for all using (teacher_id = auth.uid());
-- repeat identical policy for sessions, payments, subscriptions
```

## 4. Pages / Routes

| Route | Purpose | Priority |
|---|---|---|
| `/` | Dashboard: today's sessions, this week's schedule, unpaid-debt summary | P0 |
| `/login` | Phone-OTP login (Supabase Auth) | P0 |
| `/students` | List + search; add/edit/deactivate student | P0 |
| `/students/[id]` | Profile: session history, payment history, balance, notes | P0 |
| `/calendar` | Weekly view (Jalali), create/edit session, conflict warning on overlap | P0 |
| `/finance` | Per-student balance table; record payment; monthly summary | P0 |
| `/settings` | Profile, Telegram reminder toggle + bot linking, reminder timing | P1 |
| `/pricing` | Plans + Zarinpal checkout | P2 (after interviews) |

## 5. Key Behaviors

1. **Conflict detection:** on session create/edit, query overlapping sessions for the same teacher (starts_at < other.ends_at AND ends_at > other.starts_at). Show confirm dialog: «جلسه با [name] تداخل دارد — ثبت کنم؟»
2. **Jalali calendar:** use `jalaali-js` or equivalent for all date display/input. Store all timestamps as UTC; render as Asia/Tehran. Weekly view starts Saturday (شنبه).
3. **Reminder flow:** a daily cron (Vercel cron or Supabase pg_cron) checks sessions starting within N hours (default 12), and sends a Telegram message to the linked teacher: «فردا ساعت ۱۶:۰۰ جلسه با [student] (مبحث: ...)». Parent-facing reminders: v1.1.
4. **Free tier gating:** teachers with > 5 active students must have an active subscription to add more (checked in a DB function, friendly upsell page).
5. **Session completion flow:** one tap marks a session «done», prompts «مبحث امروز چه بود؟» (topics_covered) — this field feeds the future AI progress-report feature.

## 6. Architecture Notes

- Single Next.js app, App Router, server components for data reads, server actions for mutations. No separate API layer.
- All money in toman as integer (bigint). Never float.
- Persian UI only in v1; strings in a single `fa.ts` dictionary file for future i18n.
- No dependency may be added unless it is actively maintained and the maintainer could replace it by hand if needed (single-maintainer rule).

## 7. Build Order (each step = one AI-assisted session)

1. Repo + Next.js + Tailwind + RTL setup + Supabase client + Auth (phone OTP) — verify login on mobile
2. Schema migration + RLS + seed script with fake data for local dev
3. Students CRUD + list
4. Sessions: create/edit on a weekly Jalali grid + conflict check
5. Payments + balance calculation + finance page
6. Dashboard (aggregates of 3–5)
7. Telegram bot + cron reminder
8. PWA manifest + icons + install prompt
9. Pricing page + Zarinpal + subscription gate
10. Extract shared Jalali/scheduling logic into `packages/moallemyar-core` (future standalone open-source package)

## 8. Testing & Quality Bar

- Manual test checklist per page (auth, CRUD, RLS isolation between two test accounts, RTL on mobile Safari + Chrome)
- One Supabase integration test: teacher A must never read teacher B rows
- Lighthouse mobile: performance ≥ 85, RTL layout without horizontal scroll
- Persian copy review by the maintainer (no half-translated UI)

## 9. Definition of Done (v1.0)

A tutor can: log in with phone → add 10 students → schedule a week of sessions with conflict warnings → mark sessions done with topics → record payments → see who owes what → receive Telegram reminders for tomorrow's sessions. All on their phone, in Persian.
