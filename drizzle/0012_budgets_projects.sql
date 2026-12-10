CREATE TABLE budget_contracts (
 id TEXT PRIMARY KEY, client_id TEXT NOT NULL REFERENCES clients(id), name TEXT NOT NULL,
 start_date TEXT NOT NULL, end_date TEXT NOT NULL, cap_cents INTEGER, target_cents INTEGER,
 opening_date TEXT NOT NULL, opening_cents INTEGER,
 time_basis TEXT NOT NULL CHECK(time_basis IN ('billable','actual')),
 future_rate_cents INTEGER, support_monthly_cents INTEGER,
 version INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
 CHECK(start_date<=end_date), CHECK(opening_date>=start_date AND opening_date<=end_date),
 CHECK(cap_cents IS NULL OR cap_cents>=0), CHECK(opening_cents IS NULL OR opening_cents>=0)
);
CREATE INDEX budget_contract_client ON budget_contracts(client_id,start_date,end_date);
CREATE TABLE budget_periods (
 id TEXT PRIMARY KEY, contract_id TEXT NOT NULL REFERENCES budget_contracts(id) ON DELETE CASCADE,
 name TEXT NOT NULL, start_date TEXT NOT NULL, end_date TEXT NOT NULL, target_cents INTEGER,
 CHECK(start_date<=end_date)
);
CREATE TABLE budget_projects (
 id TEXT PRIMARY KEY, contract_id TEXT NOT NULL REFERENCES budget_contracts(id), name TEXT NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('planned','active','done','cancelled')),
 start_date TEXT, end_date TEXT, goal_cents INTEGER, opening_cents INTEGER,
 forecast_mode TEXT NOT NULL CHECK(forecast_mode IN ('amount','hours')),
 estimate_cents INTEGER, baseline_cents INTEGER NOT NULL DEFAULT 0,
 reviewed_at TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE TABLE budget_assignments (
 project_id TEXT NOT NULL REFERENCES budget_projects(id), member_id TEXT NOT NULL REFERENCES members(id),
 goal_minutes INTEGER, estimate_minutes INTEGER, baseline_minutes INTEGER NOT NULL DEFAULT 0,
 share_team INTEGER NOT NULL DEFAULT 0 CHECK(share_team IN(0,1)),
 comment TEXT NOT NULL DEFAULT '', reviewed_at TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 1,
 PRIMARY KEY(project_id,member_id)
);
CREATE TABLE budget_events (
 id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, entity_id TEXT NOT NULL,
 actor_id TEXT REFERENCES members(id), before_json TEXT, after_json TEXT,
 created_at TEXT NOT NULL DEFAULT(strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX budget_events_entity ON budget_events(entity_id,id);
ALTER TABLE entries ADD COLUMN contract_id TEXT REFERENCES budget_contracts(id);
ALTER TABLE entries ADD COLUMN project_id TEXT REFERENCES budget_projects(id);
ALTER TABLE entries ADD COLUMN work_kind TEXT NOT NULL DEFAULT 'unclassified' CHECK(work_kind IN('support','project','unclassified'));
ALTER TABLE work_timers ADD COLUMN project_id TEXT REFERENCES budget_projects(id);
CREATE INDEX entries_budget_contract ON entries(contract_id,date);
CREATE INDEX entries_budget_project ON entries(project_id,member_id,date);
CREATE TRIGGER entries_budget_insert AFTER INSERT ON entries BEGIN
 UPDATE entries SET contract_id=(SELECT id FROM budget_contracts WHERE client_id=NEW.client_id AND NEW.date BETWEEN start_date AND end_date LIMIT 1),work_kind=CASE WHEN NEW.project_id IS NOT NULL THEN 'project' ELSE 'support' END WHERE id=NEW.id;
END;
CREATE TRIGGER entries_budget_range AFTER UPDATE OF client_id,date ON entries BEGIN
 UPDATE entries SET contract_id=(SELECT id FROM budget_contracts WHERE client_id=NEW.client_id AND NEW.date BETWEEN start_date AND end_date LIMIT 1),
 project_id=CASE WHEN EXISTS(SELECT 1 FROM budget_projects p JOIN budget_contracts c ON c.id=p.contract_id WHERE p.id=NEW.project_id AND c.client_id=NEW.client_id AND NEW.date BETWEEN c.start_date AND c.end_date) THEN NEW.project_id ELSE NULL END,
 work_kind=CASE WHEN NEW.project_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM budget_projects p JOIN budget_contracts c ON c.id=p.contract_id WHERE p.id=NEW.project_id AND c.client_id=NEW.client_id AND NEW.date BETWEEN c.start_date AND c.end_date) THEN 'unclassified' ELSE NEW.work_kind END
 WHERE id=NEW.id;
END;
CREATE TRIGGER entries_budget_audit AFTER UPDATE OF contract_id,project_id,work_kind ON entries
 WHEN OLD.contract_id IS NOT NEW.contract_id OR OLD.project_id IS NOT NEW.project_id OR OLD.work_kind IS NOT NEW.work_kind
 BEGIN INSERT INTO budget_events(kind,entity_id,before_json,after_json)
 VALUES('entry-allocation',NEW.id,json_object('contract_id',OLD.contract_id,'project_id',OLD.project_id,'work_kind',OLD.work_kind),json_object('contract_id',NEW.contract_id,'project_id',NEW.project_id,'work_kind',NEW.work_kind)); END;
