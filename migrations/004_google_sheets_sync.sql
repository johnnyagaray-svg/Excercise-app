ALTER TABLE custom_exercises
  ADD COLUMN IF NOT EXISTS sheet_row_number INTEGER;

ALTER TABLE custom_exercises
  DROP CONSTRAINT IF EXISTS custom_exercises_source_check;

ALTER TABLE custom_exercises
  ADD CONSTRAINT custom_exercises_source_check
  CHECK (source IN ('app', 'notion', 'sheets'));

ALTER TABLE custom_meals
  ADD COLUMN IF NOT EXISTS sheet_row_number INTEGER;

ALTER TABLE custom_meals
  DROP CONSTRAINT IF EXISTS custom_meals_source_check;

ALTER TABLE custom_meals
  ADD CONSTRAINT custom_meals_source_check
  CHECK (source IN ('app', 'notion', 'sheets'));

CREATE TABLE IF NOT EXISTS sheets_user_sync (
  user_id TEXT PRIMARY KEY REFERENCES "user"("id") ON DELETE CASCADE,
  sheet_row_number INTEGER,
  sync_status TEXT NOT NULL DEFAULT 'pending' CHECK (
    sync_status IN ('pending', 'synced', 'error', 'skipped')
  ),
  last_synced_at TIMESTAMPTZ,
  last_error TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sheets_sync_logs (
  id SERIAL PRIMARY KEY,
  entity_type TEXT NOT NULL CHECK (
    entity_type IN ('user', 'exercise', 'meal', 'catalog', 'bootstrap')
  ),
  entity_id TEXT,
  direction TEXT NOT NULL CHECK (
    direction IN ('push', 'pull', 'bidirectional', 'setup')
  ),
  status TEXT NOT NULL CHECK (status IN ('success', 'error', 'skipped')),
  message TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS sheets_sync_logs_created_at_idx
  ON sheets_sync_logs (created_at DESC, id DESC);
