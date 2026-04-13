-- Which files does everyone depend upon the most
SELECT
  f.path,
  COUNT(d.to_file) AS imported_by
FROM files f
JOIN dependencies d ON d.to_file = f.id
WHERE f.project_id = (SELECT id FROM projects WHERE name = 'your-project-name')
GROUP BY f.path
ORDER BY imported_by DESC
LIMIT 20;
