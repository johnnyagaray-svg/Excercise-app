ALTER TABLE peptide_protocols
  ADD COLUMN IF NOT EXISTS sections JSONB NOT NULL
    DEFAULT '{"dosing":{"es":"","en":""},"phases":{"es":"","en":""},"reconstitution":{"es":"","en":""}}'::jsonb;
