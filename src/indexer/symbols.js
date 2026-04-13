import { readFile } from 'fs/promises'
import { join } from 'path'
import * as parser from '@babel/parser'
import _traverse from '@babel/traverse'
import db from '../db/client.js'

const traverse = _traverse.default ?? _traverse

export async function indexSymbols(targetPath, projectId) {
  const { rows: files } = await db.query(
    'SELECT id, path FROM files WHERE project_id = $1',
    [projectId]
  )
  console.log(`Extracting symbols from ${files.length} files...`)

  let symbolCount = 0
  let callCount = 0

  for (const file of files) {
    const absolutePath = join(targetPath, file.path)

    let source
    try {
      source = await readFile(absolutePath, 'utf8')
    } catch {
      continue
    }

    let ast
    try {
      ast = parser.parse(source, {
        sourceType: 'module',
        plugins: ['typescript', 'jsx', 'decorators-legacy', 'classProperties'],
        errorRecovery: true,
      })
    } catch {
      continue
    }

    // Clear stale calls and symbols for this file
    await db.query('DELETE FROM calls WHERE file_id = $1', [file.id])
    await db.query('DELETE FROM symbols WHERE file_id = $1', [file.id])

    // First pass: collect symbols
    const collected = []

    traverse(ast, {
      FunctionDeclaration(path) {
        if (path.node.id) {
          collected.push({
            name: path.node.id.name,
            kind: 'function',
            start_line: path.node.loc?.start.line,
            end_line: path.node.loc?.end.line,
          })
        }
      },
      VariableDeclarator(path) {
        const init = path.node.init
        if (!init || path.node.id?.type !== 'Identifier') return
        if (init.type === 'FunctionExpression' || init.type === 'ArrowFunctionExpression') {
          collected.push({
            name: path.node.id.name,
            kind: init.type === 'ArrowFunctionExpression' ? 'arrow_function' : 'function',
            start_line: init.loc?.start.line,
            end_line: init.loc?.end.line,
          })
        }
      },
      AssignmentExpression(path) {
        const { left, right } = path.node
        if (left.type !== 'MemberExpression') return
        const isFn = right.type === 'FunctionExpression' || right.type === 'ArrowFunctionExpression'
        if (!isFn) return

        const prop = left.property
        if (prop?.type !== 'Identifier') return
        const obj = left.object
        const isExports =
          (obj.type === 'Identifier' && obj.name === 'exports') ||
          (obj.type === 'MemberExpression' &&
            obj.object?.name === 'module' &&
            obj.property?.name === 'exports')
        if (!isExports) return

        collected.push({
          name: prop.name,
          kind: right.type === 'ArrowFunctionExpression' ? 'arrow_function' : 'function',
          start_line: right.loc?.start.line,
          end_line: right.loc?.end.line,
        })
      },
      ClassDeclaration(path) {
        if (path.node.id) {
          collected.push({
            name: path.node.id.name,
            kind: 'class',
            start_line: path.node.loc?.start.line,
            end_line: path.node.loc?.end.line,
          })
        }
      },
      ClassMethod(path) {
        const key = path.node.key
        if (key?.type === 'Identifier') {
          collected.push({
            name: key.name,
            kind: path.node.kind === 'constructor' ? 'constructor' : 'method',
            start_line: path.node.loc?.start.line,
            end_line: path.node.loc?.end.line,
          })
        }
      },
      ObjectMethod(path) {
        const key = path.node.key
        if (key?.type === 'Identifier') {
          collected.push({
            name: key.name,
            kind: 'method',
            start_line: path.node.loc?.start.line,
            end_line: path.node.loc?.end.line,
          })
        }
      },
    })

    // Insert symbols, get back IDs
    const inserted = []
    for (const sym of collected) {
      const { rows } = await db.query(
        `INSERT INTO symbols (file_id, name, kind, start_line, end_line)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id`,
        [file.id, sym.name, sym.kind, sym.start_line, sym.end_line]
      )
      inserted.push({ ...sym, id: rows[0].id })
      symbolCount++
    }

    // Second pass: collect call sites, map each to its containing symbol
    const callsCollected = []

    traverse(ast, {
      CallExpression(path) {
        const callee = path.node.callee
        let name = null
        if (callee.type === 'Identifier') {
          name = callee.name
        } else if (callee.type === 'MemberExpression' && callee.property?.type === 'Identifier') {
          name = callee.property.name
        }
        if (!name) return

        const line = path.node.loc?.start.line
        callsCollected.push({ name, line })
      },
    })

    for (const call of callsCollected) {
      const fromSymbol = findContainingSymbol(inserted, call.line)
      await db.query(
        `INSERT INTO calls (file_id, from_symbol, to_name, at_line) VALUES ($1, $2, $3, $4)`,
        [file.id, fromSymbol?.id ?? null, call.name, call.line]
      )
      callCount++
    }
  }

  console.log(`Indexed ${symbolCount} symbols and ${callCount} call sites`)
}

// Returns the innermost symbol whose line range contains the given line
function findContainingSymbol(symbols, line) {
  let best = null
  for (const sym of symbols) {
    if (sym.start_line <= line && line <= sym.end_line) {
      if (!best || (sym.end_line - sym.start_line) < (best.end_line - best.start_line)) {
        best = sym
      }
    }
  }
  return best
}
