CREATE TABLE IF NOT EXISTS admin_report_exports (
  id SERIAL PRIMARY KEY,
  admin_user_id TEXT REFERENCES "user"("id") ON DELETE SET NULL,
  report_type TEXT NOT NULL,
  lang TEXT NOT NULL CHECK (lang IN ('en', 'es')),
  row_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS admin_report_exports_created_at_idx
  ON admin_report_exports (created_at DESC, id DESC);
