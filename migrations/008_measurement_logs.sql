ALTER TABLE user_progress
  ADD COLUMN IF NOT EXISTS measurement_logs JSONB NOT NULL DEFAULT '[]'::jsonb;

