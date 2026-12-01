ALTER TABLE user_progress
  ADD COLUMN IF NOT EXISTS preferred_lang TEXT NOT NULL DEFAULT 'en';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'user_progress_preferred_lang_check'
      AND conrelid = 'user_progress'::regclass
  ) THEN
    ALTER TABLE user_progress
      ADD CONSTRAINT user_progress_preferred_lang_check
      CHECK (preferred_lang IN ('en', 'es'));
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS custom_exercises (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL CHECK (
    category IN ('chest', 'biceps', 'back', 'triceps', 'legs', 'cardioCalisthenics')
  ),
  name_en TEXT NOT NULL,
  name_es TEXT NOT NULL DEFAULT '',
  equipment TEXT NOT NULL CHECK (
    equipment IN ('Free Weights', 'Machine', 'Cables', 'Calisthenics', 'CrossFit Zone', 'Exercise')
  ),
  note_en TEXT NOT NULL DEFAULT '',
  note_es TEXT NOT NULL DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  source TEXT NOT NULL DEFAULT 'app' CHECK (source IN ('app', 'notion')),
  notion_page_id TEXT UNIQUE,
  created_by TEXT REFERENCES "user"("id") ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS custom_exercises_active_category_idx
  ON custom_exercises (is_active, category, created_at);

CREATE TABLE IF NOT EXISTS custom_meals (
  id TEXT PRIMARY KEY,
  month INTEGER CHECK (month IS NULL OR (month >= 1 AND month <= 6)),
  day_of_week TEXT CHECK (
    day_of_week IS NULL OR
    day_of_week IN ('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday')
  ),
  meal_slot TEXT NOT NULL CHECK (meal_slot IN ('m1', 'm2', 'm3', 'm4', 'm5')),
  title_en TEXT NOT NULL,
  title_es TEXT NOT NULL DEFAULT '',
  food_en TEXT NOT NULL,
  food_es TEXT NOT NULL DEFAULT '',
  p DOUBLE PRECISION NOT NULL CHECK (p >= 0 AND p <= 300),
  c DOUBLE PRECISION NOT NULL CHECK (c >= 0 AND c <= 500),
  f DOUBLE PRECISION NOT NULL CHECK (f >= 0 AND f <= 250),
  kcal INTEGER NOT NULL CHECK (kcal >= 0 AND kcal <= 4000),
  tags JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_cheat BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  source TEXT NOT NULL DEFAULT 'app' CHECK (source IN ('app', 'notion')),
  notion_page_id TEXT UNIQUE,
  created_by TEXT REFERENCES "user"("id") ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS custom_meals_active_slot_idx
  ON custom_meals (is_active, meal_slot, month, day_of_week, created_at);

CREATE TABLE IF NOT EXISTS notion_user_sync (
  user_id TEXT PRIMARY KEY REFERENCES "user"("id") ON DELETE CASCADE,
  notion_page_id TEXT UNIQUE,
  sync_status TEXT NOT NULL DEFAULT 'pending' CHECK (
    sync_status IN ('pending', 'synced', 'error', 'skipped')
  ),
  last_synced_at TIMESTAMPTZ,
  last_error TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notion_sync_logs (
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

CREATE INDEX IF NOT EXISTS notion_sync_logs_created_at_idx
  ON notion_sync_logs (created_at DESC, id DESC);
