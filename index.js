import { basename } from 'path'
import dotenv from 'dotenv'
import db from './src/db/client.js'
import { indexDependencies } from './src/indexer/deps.js'
import { indexSymbols } from './src/indexer/symbols.js'
import { resolveCallTargets } from './src/indexer/resolver.js'

dotenv.config()

const targetPath = process.env.TARGET_PATH
const projectName = process.env.TARGET_NAME || basename(targetPath)

if (!targetPath) {
  console.error('TARGET_PATH is not set in your .env file')
  process.exit(1)
}

// Upsert project — update path if it moved, bump indexed_at
const { rows } = await db.query(`
  INSERT INTO projects (name, path, indexed_at)
  VALUES ($1, $2, NOW())
  ON CONFLICT (name) DO UPDATE
    SET path = EXCLUDED.path, indexed_at = NOW()
  RETURNING id
`, [projectName, targetPath])

const projectId = rows[0].id

console.log(`Clarity is starting... [${projectName}]`)
await indexDependencies(targetPath, projectId)
await indexSymbols(targetPath, projectId)
await resolveCallTargets(projectId)
console.log('Done.')
