-- Run this once against your existing database to add project support

CREATE TABLE projects (
  id          SERIAL PRIMARY KEY,
  name        TEXT NOT NULL UNIQUE,
  path        TEXT NOT NULL,
  indexed_at  TIMESTAMP DEFAULT NOW()
);

-- Migrate existing data into a default project
INSERT INTO projects (name, path) VALUES ('default', 'unknown');

ALTER TABLE files
  ADD COLUMN project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE;

UPDATE files SET project_id = (SELECT id FROM projects WHERE name = 'default');

ALTER TABLE files ALTER COLUMN project_id SET NOT NULL;
ALTER TABLE files DROP CONSTRAINT files_path_key;
ALTER TABLE files ADD CONSTRAINT files_project_path_unique UNIQUE (project_id, path);

ALTER TABLE calls
  ADD COLUMN file_id INTEGER REFERENCES files(id) ON DELETE CASCADE;

CREATE INDEX ON files(project_id);
CREATE INDEX ON calls(file_id);
