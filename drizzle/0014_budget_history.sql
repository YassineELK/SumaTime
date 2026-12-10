-- Explicit project opening policy. A nonzero manually entered balance stays authoritative.
ALTER TABLE budget_projects ADD COLUMN opening_source TEXT NOT NULL DEFAULT 'entries' CHECK(opening_source IN ('entries','amount'));
UPDATE budget_projects SET opening_source='amount' WHERE opening_cents IS NULL OR opening_cents<>0;
