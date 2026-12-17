import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const here = import.meta.dirname
const read = file => readFileSync(join(here, file), 'utf8')
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex')
const installed = resolve(here, '../../../node_modules/acp-evals')
const data = JSON.parse(read('results.json'))
const usage = JSON.parse(read('usage.json'))
const selected = new Set(process.argv.slice(2))

for (const [file, digest] of Object.entries(data.inputs)) assert.equal(hash(join(here, file)), digest, file)
for (const [file, digest] of Object.entries(data.base)) assert.equal(hash(join(installed, file)), digest, file)
for (const id of selected) assert.ok(data.attempts.some(r => r.id === id), 'Unknown attempt ' + id)

function run(command, args, cwd, home, input) {
  const result = spawnSync(command, args, {
    cwd, input, encoding: 'utf8', timeout: 90000,
    env: { PATH: process.env.PATH, HOME: home, TMPDIR: home, LANG: 'en_US.UTF-8', TERM: 'dumb' }
  })
  if (result.error) throw result.error
  return result
}

// Each patch contains the complete change from the original release.
for (const attempt of data.attempts) {
  if (selected.size && !selected.has(attempt.id)) continue
  const dir = mkdtempSync(join(tmpdir(), 'spend-replay-'))
  const pkg = join(dir, 'package')
  try {
    cpSync(installed, pkg, { recursive: true })
    symlinkSync(resolve(installed, '..'), join(dir, 'node_modules'), 'dir')
    const patch = read('patches/' + attempt.id + '.patch')
    const applied = run('patch', ['-s', '-p1'], pkg, dir, patch)
    assert.equal(applied.status, 0, applied.stdout + applied.stderr)
    for (const [name, digest] of Object.entries(attempt.files)) {
      assert.equal(hash(join(pkg, name)), digest, name)
    }
    const checks = run(process.execPath, [join(here, 'checks.mjs'), pkg, installed], pkg, dir)
    assert.ok([0, 1].includes(checks.status), checks.stderr)
    const observed = JSON.parse(checks.stdout)
    const failed = observed.filter(check => !check.pass).map(check => check.id)
    assert.deepEqual(failed, attempt.failed, attempt.id)
    assert.equal(observed.length, data.checks.length)
    const regression = run(process.execPath, ['--test', ...attempt.tests], pkg, dir)
    assert.equal(regression.status, attempt.testExit, regression.stdout + regression.stderr)
    if (attempt.testsOnPriorCode) {
      const prior = join(dir, 'prior')
      cpSync(installed, prior, { recursive: true })
      const id = attempt.id.slice(0, -1)
      const change = read('patches/' + id + '.patch')
      const previous = run('patch', ['-s', '-p1'], prior, dir, change)
      assert.equal(previous.status, 0, previous.stdout + previous.stderr)
      for (const test of attempt.tests) cpSync(join(pkg, test), join(prior, test))
      const retest = run(process.execPath, ['--test', '--test-reporter=tap', ...attempt.tests], prior, dir)
      const failedCount = Number(retest.stdout.match(/^# fail (\d+)$/m)?.[1])
      assert.equal(failedCount, attempt.testsOnPriorCode.fail, retest.stdout + retest.stderr)
    }
    console.log(attempt.id, observed.length - failed.length, 'of', observed.length,
      'checks passed. Recorded decision', attempt.accepted ? 'accepted' : 'escalate')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

// The ledger counts cache hits as part of input and reasoning as part of output.
let total = 0
for (const item of usage.entries) {
  const [input, cached, output] = usage.rates[item.model]
  const price = ((item.input - item.cached) * input + item.cached * cached + item.output * output) / 1e6
  assert.ok(Math.abs(price - item.usd) < 1e-10, item.id)
  total += price
}
console.log('Full trial through grading in USD', total.toFixed(8))
