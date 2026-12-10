ALTER TABLE members ADD COLUMN kind TEXT NOT NULL DEFAULT 'person' CHECK(kind IN ('person','company') AND (kind<>'company' OR role='partner'));
ALTER TABLE entries ADD COLUMN people_count INTEGER NOT NULL DEFAULT 1 CHECK(typeof(people_count)='integer' AND people_count BETWEEN 1 AND 1000);
ALTER TABLE entries ADD COLUMN recorded_by_member_id TEXT REFERENCES members(id);
CREATE TRIGGER entries_people_insert BEFORE INSERT ON entries WHEN NEW.people_count<>1 AND (SELECT kind FROM members WHERE id=NEW.member_id)<>'company' BEGIN SELECT RAISE(ABORT,'Multiple people require a company');END;
CREATE TRIGGER entries_people_update BEFORE UPDATE OF member_id,people_count ON entries WHEN NEW.people_count<>1 AND (SELECT kind FROM members WHERE id=NEW.member_id)<>'company' BEGIN SELECT RAISE(ABORT,'Multiple people require a company');END;
