-- Phase 3: safe, additive migration for existing databases.
-- Run once on the same moallemyar database before starting the updated app.
ALTER TABLE public.students
  ADD COLUMN IF NOT EXISTS study_field text
  CHECK (study_field IN ('math', 'science', 'humanities'));
