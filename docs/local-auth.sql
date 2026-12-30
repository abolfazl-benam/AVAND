-- MoallemYar: fresh local PostgreSQL 15+ database only.
-- Execute before schema.sql. Do not execute on Supabase or an existing database.
-- This is a local compatibility layer, NOT Supabase authentication.
BEGIN;

CREATE SCHEMA auth;

CREATE TABLE auth.users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone text NOT NULL UNIQUE,
  encrypted_password text NOT NULL,
  role text NOT NULL DEFAULT 'authenticated',
  raw_user_meta_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- The app uses its own signed session cookie and explicitly filters teacher_id.
-- The local database owner bypasses RLS; this stub does not establish a DB identity.
CREATE FUNCTION auth.uid()
RETURNS uuid
LANGUAGE sql
STABLE
AS $$
  SELECT NULL::uuid
$$;

COMMIT;
