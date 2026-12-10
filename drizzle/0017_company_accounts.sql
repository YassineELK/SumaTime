-- Companies are billing identities, never login accounts.
CREATE TRIGGER IF NOT EXISTS accounts_company_insert BEFORE INSERT ON accounts WHEN (SELECT kind FROM members WHERE id=NEW.member_id)='company' BEGIN SELECT RAISE(ABORT,'Company cannot have a login');END;
CREATE TRIGGER IF NOT EXISTS accounts_company_update BEFORE UPDATE OF member_id ON accounts WHEN (SELECT kind FROM members WHERE id=NEW.member_id)='company' BEGIN SELECT RAISE(ABORT,'Company cannot have a login');END;
CREATE TRIGGER IF NOT EXISTS entra_company_insert BEFORE INSERT ON entra_identities WHEN (SELECT kind FROM members WHERE id=NEW.member_id)='company' BEGIN SELECT RAISE(ABORT,'Company cannot have a login');END;
CREATE TRIGGER IF NOT EXISTS entra_company_update BEFORE UPDATE OF member_id ON entra_identities WHEN (SELECT kind FROM members WHERE id=NEW.member_id)='company' BEGIN SELECT RAISE(ABORT,'Company cannot have a login');END;
