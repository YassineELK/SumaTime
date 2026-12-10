-- Additive: old financial estimates and provider allocations remain unchanged.
ALTER TABLE budget_projects ADD COLUMN goal_basis TEXT NOT NULL DEFAULT 'amount' CHECK(goal_basis IN ('amount','hours'));
ALTER TABLE budget_projects ADD COLUMN goal_minutes INTEGER CHECK(goal_minutes IS NULL OR goal_minutes>=0);
ALTER TABLE budget_projects ADD COLUMN estimate_source TEXT NOT NULL DEFAULT 'team' CHECK(estimate_source IN ('manual','team'));
ALTER TABLE budget_projects ADD COLUMN estimate_minutes INTEGER CHECK(estimate_minutes IS NULL OR estimate_minutes>=0);
ALTER TABLE budget_projects ADD COLUMN baseline_minutes INTEGER NOT NULL DEFAULT 0;
ALTER TABLE budget_projects ADD COLUMN rate_kind TEXT NOT NULL DEFAULT 'remote' CHECK(rate_kind IN ('remote','onsite'));
