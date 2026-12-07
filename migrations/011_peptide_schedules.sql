CREATE TABLE IF NOT EXISTS peptide_schedules (
  user_id TEXT NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  id UUID NOT NULL,
  plan JSONB NOT NULL,
  PRIMARY KEY (user_id, id)
);

CREATE TABLE IF NOT EXISTS peptide_reminders (
  user_id TEXT NOT NULL,
  plan_id UUID NOT NULL,
  event_date DATE NOT NULL,
  due_at TIMESTAMPTZ NOT NULL,
  phone TEXT,
  status TEXT NOT NULL CHECK (status IN ('pending', 'sending', 'accepted', 'failed', 'unknown')),
  PRIMARY KEY (user_id, plan_id, event_date),
  FOREIGN KEY (user_id, plan_id) REFERENCES peptide_schedules(user_id, id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS peptide_reminders_due ON peptide_reminders(due_at) WHERE status = 'pending';
