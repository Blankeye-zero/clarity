CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE projects (
  id          SERIAL PRIMARY KEY,
  name        TEXT NOT NULL UNIQUE,
  path        TEXT NOT NULL,
  indexed_at  TIMESTAMP DEFAULT NOW()
);

CREATE TABLE files (
  id          SERIAL PRIMARY KEY,
  project_id  INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  path        TEXT NOT NULL,
  language    TEXT,
  line_count  INTEGER,
  indexed_at  TIMESTAMP DEFAULT NOW(),
  UNIQUE (project_id, path)
);

CREATE TABLE symbols (
  id          SERIAL PRIMARY KEY,
  file_id     INTEGER REFERENCES files(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  kind        TEXT,
  start_line  INTEGER,
  end_line    INTEGER,
  summary     TEXT,
  embedding   vector(1536)
);

CREATE TABLE dependencies (
  id          SERIAL PRIMARY KEY,
  from_file   INTEGER REFERENCES files(id) ON DELETE CASCADE,
  to_file     INTEGER REFERENCES files(id) ON DELETE CASCADE,
  import_kind TEXT
);

CREATE TABLE calls (
  id          SERIAL PRIMARY KEY,
  file_id     INTEGER REFERENCES files(id) ON DELETE CASCADE,
  from_symbol INTEGER REFERENCES symbols(id) ON DELETE CASCADE,
  to_name     TEXT,
  to_symbol   INTEGER REFERENCES symbols(id) ON DELETE SET NULL,
  at_line     INTEGER
);

CREATE INDEX ON files(project_id);
CREATE INDEX ON symbols(file_id);
CREATE INDEX ON dependencies(from_file);
CREATE INDEX ON dependencies(to_file);
CREATE INDEX ON calls(from_symbol);
CREATE INDEX ON calls(file_id);
