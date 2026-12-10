ALTER TABLE budget_contracts ADD COLUMN support_basis TEXT NOT NULL DEFAULT 'amount' CHECK(support_basis IN ('amount','hours'));
ALTER TABLE budget_contracts ADD COLUMN support_monthly_minutes INTEGER CHECK(support_monthly_minutes IS NULL OR support_monthly_minutes>=0);
ALTER TABLE budget_contracts ADD COLUMN support_rate_kind TEXT NOT NULL DEFAULT 'remote' CHECK(support_rate_kind IN ('remote','onsite'));
