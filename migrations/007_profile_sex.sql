ALTER TABLE user_progress
  ALTER COLUMN profile SET DEFAULT '{"sex":null,"startingWeight":null,"targetWeight":null,"heightCm":null}'::jsonb;

UPDATE user_progress
SET profile = profile || '{"sex":null}'::jsonb
WHERE jsonb_typeof(profile) = 'object'
  AND NOT (profile ? 'sex');

