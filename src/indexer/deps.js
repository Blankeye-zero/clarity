import madge from 'madge'
import db from '../db/client.js'

export async function indexDependencies(targetPath, projectId) {
  console.log(`Scanning dependencies in ${targetPath}...`)

  const result = await madge(targetPath, {
    fileExtensions: ['js', 'ts', 'mjs', 'cjs'],
    excludeRegExp: [/node_modules/, /dist/, /build/]
  })

  const graph = result.obj()

  // insert all files first
  for (const filePath of Object.keys(graph)) {
    await db.query(
      `INSERT INTO files (project_id, path, language)
       VALUES ($1, $2, $3)
       ON CONFLICT (project_id, path) DO NOTHING`,
      [projectId, filePath, detectLanguage(filePath)]
    )
  }

  console.log(`Indexed ${Object.keys(graph).length} files`)

  // insert dependency edges
  for (const [fromPath, imports] of Object.entries(graph)) {
    const fromFile = await db.query(
      `SELECT id FROM files WHERE project_id = $1 AND path = $2`,
      [projectId, fromPath]
    )

    await db.query(
      `DELETE FROM dependencies WHERE from_file = $1`,
      [fromFile.rows[0].id]
    )

    for (const toPath of imports) {
      await db.query(
        `INSERT INTO files (project_id, path, language)
         VALUES ($1, $2, $3)
         ON CONFLICT (project_id, path) DO NOTHING`,
        [projectId, toPath, detectLanguage(toPath)]
      )

      const toFile = await db.query(
        `SELECT id FROM files WHERE project_id = $1 AND path = $2`,
        [projectId, toPath]
      )

      if (fromFile.rows[0] && toFile.rows[0]) {
        await db.query(
          `INSERT INTO dependencies (from_file, to_file, import_kind)
           VALUES ($1, $2, $3)
           ON CONFLICT DO NOTHING`,
          [fromFile.rows[0].id, toFile.rows[0].id, 'import']
        )
      }
    }
  }

  console.log('Dependency graph written to database')
  return graph
}

function detectLanguage(filePath) {
  if (filePath.endsWith('.ts')) return 'typescript'
  if (filePath.endsWith('.mjs')) return 'esm'
  if (filePath.endsWith('.cjs')) return 'commonjs'
  return 'javascript'
}
