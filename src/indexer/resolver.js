import db from '../db/client.js'

export async function resolveCallTargets(projectId) {
  console.log('Resolving call targets...')

  const { rowCount } = await db.query(`
    UPDATE calls c
    SET to_symbol = s.id
    FROM symbols s
    JOIN files sf ON sf.id = s.file_id
    WHERE c.to_name = s.name
      AND c.to_symbol IS NULL
      AND sf.project_id = $1
      AND c.file_id IN (SELECT id FROM files WHERE project_id = $1)
  `, [projectId])

  const { rows } = await db.query(`
    SELECT COUNT(*) AS unresolved
    FROM calls c
    JOIN files f ON f.id = c.file_id
    WHERE c.to_symbol IS NULL
      AND f.project_id = $1
  `, [projectId])

  console.log(`Resolved ${rowCount} calls — ${rows[0].unresolved} remain unresolved`)
}
