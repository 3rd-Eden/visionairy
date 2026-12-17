import { mkdirSync, cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const root = resolve(process.argv[2])
const load = name => import(pathToFileURL(join(root, name)))
const { sealRecording, restoreEmptyDirectories } = await load('recording.mjs')
const { readTelemetry } = await load('evidence.mjs')
export const api = await load('index.mjs')
const read = file => JSON.parse(readFileSync(file, 'utf8'))
const write = (file, value) => writeFileSync(file, JSON.stringify(value))
export const snapshot = join(root, 'examples/snapshots/grok-4.7/receipt')
const model = read(join(snapshot, 'suite.json')).cells[0].model
export const prices = {
  source: 'test', date: '2026-12-01', currency: 'USD', per: 1000000,
  models: { [model]: { input: 2, output: 4, cached: 1 } }
}
export const bill = (amount, currency = 'USD') => ({ cost: { amount, currency } })
export const tokens = { inputTokens: 1000, outputTokens: 500, cachedTokens: 200 }

function addUsage(path, updates) {
  const events = join(path, 'events.jsonl')
  const rows = readFileSync(events, 'utf8').trimEnd().split('\n')
  const { sessionId } = JSON.parse(rows.at(-2)).params
  rows.splice(-1, 0, ...updates.map(update => JSON.stringify({
    jsonrpc: '2.0', method: 'session/update', params: {
      sessionId, update: { sessionUpdate: 'usage_update', used: 100, size: 8000, ...update }
    }
  })))
  writeFileSync(events, rows.join('\n') + '\n')
}

// Change copies only. Bind each new grade to the updated recording.
export function fixture(t, charges, outcomes = ['passed', 'failed']) {
  const dir = mkdtempSync(join(tmpdir(), 'ledger-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  cpSync(snapshot, dir, { recursive: true })
  const file = join(dir, 'suite.json')
  const manifest = read(file)
  const costs = []
  let index = 0
  for (const [i, cell] of manifest.cells.entries()) {
    for (const attempt of cell.attempts) {
      const updates = charges[index++]
      const path = join(dir, attempt.result)
      if (attempt.status === 'interrupted') {
        if (!updates) { costs.push(null); continue }
        cpSync(join(dir, cell.result), path, { recursive: true })
        const run = read(join(path, 'run.json'))
        run.terminal_status = 'interrupted'
        run.recording_context.attempt = attempt.attempt
        write(join(path, 'run.json'), run)
      }
      mkdirSync(join(path, 'workspace'), { recursive: true })
      restoreEmptyDirectories(join(path, 'workspace'), read(join(path, 'recording.json')).workspace_empty_directories)
      rmSync(join(path, 'recording.json'))
      addUsage(path, updates ?? [])
      if (attempt.status === 'completed') {
        attempt.recording_id = sealRecording(path)
        const outcome = outcomes[i]
        if (outcome) {
          const passed = outcome === 'passed'
          const grader_revision = cell.grader_fingerprint
          const check = { id: 'value', name: 'value', grader_revision, outcome, passed, diagnostic: passed ? null : 'observed mismatch' }
          const checks = [check]
          if (outcome === 'setup') checks.push({ ...check, id: 'control', name: 'control', passed: true, outcome: 'passed', diagnostic: null })
          const grade = { schema_version: 1, recording_id: attempt.recording_id, grader_revision, passed, assertions: checks }
          write(join(path, 'grade.json'), grade)
          attempt.grade = grade
        } else attempt.grade = null
      }
      costs.push(readTelemetry(path, { prices }).cost)
    }
  }
  write(file, manifest)
  write(join(dir, 'prices.json'), prices)
  return { dir, manifest, costs }
}
