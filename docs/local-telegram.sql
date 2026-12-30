-- MoallemYar: run after schema.sql on a local database.
-- Additive, no existing data is removed.
BEGIN;

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS telegram_chat_id text,
  ADD COLUMN IF NOT EXISTS telegram_link_code text,
  ADD COLUMN IF NOT EXISTS telegram_code_expires timestamptz;

ALTER TABLE public.sessions
  ADD COLUMN IF NOT EXISTS reminded_at timestamptz;

COMMIT;
