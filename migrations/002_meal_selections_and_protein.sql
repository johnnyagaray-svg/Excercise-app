ALTER TABLE user_progress
  ADD COLUMN IF NOT EXISTS meal_selections JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS protein_goal TEXT NOT NULL DEFAULT 'recomp';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'user_progress_protein_goal_check'
      AND conrelid = 'user_progress'::regclass
  ) THEN
    ALTER TABLE user_progress
      ADD CONSTRAINT user_progress_protein_goal_check
      CHECK (protein_goal IN ('fat-loss', 'recomp', 'muscle-gain', 'maintenance'));
  END IF;
END $$;
