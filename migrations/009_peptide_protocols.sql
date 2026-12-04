CREATE TABLE IF NOT EXISTS peptide_protocols (
  peptide_id INTEGER PRIMARY KEY CHECK (peptide_id > 0),
  text_es TEXT NOT NULL CHECK (char_length(text_es) <= 12000),
  text_en TEXT NOT NULL CHECK (char_length(text_en) <= 12000),
  revision INTEGER NOT NULL CHECK (revision > 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
