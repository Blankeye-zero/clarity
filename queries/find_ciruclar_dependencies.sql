SELECT
  f1.path AS file_a,
  f2.path AS file_b
FROM dependencies d1
JOIN dependencies d2
  ON d1.from_file = d2.to_file
  AND d1.to_file = d2.from_file
JOIN files f1 ON f1.id = d1.from_file
JOIN files f2 ON f2.id = d1.to_file
WHERE d1.from_file < d1.to_file
  AND f1.project_id = (SELECT id FROM projects WHERE name = 'oracle-sql-builder-web');
