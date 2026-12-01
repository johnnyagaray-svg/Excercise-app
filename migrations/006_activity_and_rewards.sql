ALTER TABLE user_progress
  ADD COLUMN IF NOT EXISTS rewards JSONB NOT NULL DEFAULT '{"points":0,"claimedDates":[],"unlockedBadges":[],"currentStreak":0,"bestStreak":0}'::jsonb;

CREATE TABLE IF NOT EXISTS user_activity (
  user_id TEXT PRIMARY KEY REFERENCES "user"("id") ON DELETE CASCADE,
  last_login_at TIMESTAMPTZ,
  previous_login_at TIMESTAMPTZ,
  last_activity_at TIMESTAMPTZ,
  login_count INTEGER NOT NULL DEFAULT 0 CHECK (login_count >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
