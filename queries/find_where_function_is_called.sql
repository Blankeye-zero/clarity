-- Everything that calls a given function
SELECT
  f.path        AS caller_file,
  c.at_line     AS line,
  s.name        AS calling_function
FROM calls c
JOIN files f ON f.id = c.file_id
LEFT JOIN symbols s ON s.id = c.from_symbol
WHERE c.to_name = 'yourFunctionName'
  AND f.project_id = (SELECT id FROM projects WHERE name = 'your-project-name')
ORDER BY f.path, c.at_line;
