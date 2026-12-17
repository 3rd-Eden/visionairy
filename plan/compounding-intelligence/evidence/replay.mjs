import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const read = file => readFile(join(import.meta.dirname, file), 'utf8')
const hash = text => createHash('sha256').update(text).digest('hex')
const [samples, ledger, suite, request, checkRequest] = await Promise.all([
  read('runs.json').then(JSON.parse),
  read('usage.json').then(JSON.parse),
  read('checks.mjs'),
  read('../handoffs/run.md'),
  read('../handoffs/checks.md')
])

assert.equal(hash(suite), samples.checksSha256)
assert.equal(hash(checkRequest), samples.checkerPromptSha256)
const contract = request.split('## Planner guidance')[0].trimEnd() + '\n'
const guidance = request.split('## Public example')[0].trimEnd() + '\n'
const prompts = { A: contract, B: guidance, C: request, D: contract }
for (const [arm, prompt] of Object.entries(prompts)) {
  assert.equal(hash(prompt), samples.promptSha256[arm], 'Changed prompt for ' + arm)
}

// Run each recorded script in a new Node process with local read access only.
async function execute(source, exercise) {
  const cwd = await mkdtemp(join(tmpdir(), 'harness-'))
  try {
    await Promise.all([
      writeFile(join(cwd, 'run.mjs'), source),
      writeFile(join(cwd, 'run.test.mjs'), suite)
    ])
    const args = exercise === undefined
      ? ['--test-isolation=none', '--test', '--test-reporter=tap', 'run.test.mjs']
      : ['--input-type=module']
    const result = spawnSync(process.execPath, ['--permission', '--allow-fs-read=.', ...args], {
      cwd, input: exercise, encoding: 'utf8', env: {}, timeout: 5000
    })
    if (result.error) throw result.error
    const details = result.stdout + result.stderr
    assert.ok([0, 1].includes(result.status), details)
    if (exercise === undefined) {
      assert.match(details, /^# tests 9$/m, details)
      const passed = Number(details.match(/^# pass (\d+)$/m)?.[1])
      assert.equal(result.status, passed === 9 ? 0 : 1, details)
      return passed
    }
    if (result.status === 1) assert.match(details, /AssertionError/, details)
    return result.status
  } finally {
    await rm(cwd, { recursive: true, force: true })
  }
}

for (const [name, control] of Object.entries(samples.controls)) {
  assert.equal(await execute(control.module), control.passed, name)
}
const rows = []
assert.deepEqual(samples.runs.map(run => run.id), 'A1 B1 C1 D1 B2 C2 D2 A2 C3 D3 A3 B3'.split(' '))
for (const run of samples.runs) {
  assert.equal(hash(run.module), run.sha256, run.id)
  assert.equal(await execute(run.module), run.passed, run.id)
  assert.equal(await execute(run.module, run.exercise), 0, run.id)
  const rejected = []
  for (const [name, control] of Object.entries(samples.controls)) {
    if (await execute(control.module, run.exercise)) rejected.push(name)
  }
  assert.deepEqual(rejected, run.rejected, run.id)
  rows.push({ run: run.id, passed: run.passed, rejectedByWorker: rejected.join(', ') || 'none' })
}
console.table(rows)

// The CLI includes cache hits in input and reasoning in output.
function price(item) {
  const [input, cached, output] = ledger.rates[item.model]
  const usd = ((item.input - item.cached) * input + item.cached * cached + item.output * output) / 1e6
  assert.ok(Math.abs(usd - item.usd) < 1e-10, item.id)
  return usd
}
const total = [...ledger.entries, ...ledger.escalations].reduce((sum, item) => sum + price(item), 0)
const prior = ledger.excludedPriorWork.reduce((sum, item) => sum + price(item), 0)
for (const arm of Object.keys(prompts)) {
  const attempts = ledger.entries.filter(item => item.id.match(/^[A-D][1-3]$/) && item.id.startsWith(arm))
  assert.equal(attempts.length, 3)
  const spend = attempts.reduce((sum, item) => sum + item.usd, 0)
  console.log(arm, 'mean worker cost in USD', (spend / attempts.length).toFixed(8))
}
console.log('Trial through grading in USD', total.toFixed(8))
console.log('Including earlier research and discussion in USD', (total + prior).toFixed(8))
