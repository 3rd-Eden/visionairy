import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { api, bill, fixture, prices, snapshot, tokens } from './fixture.mjs'

const root = resolve(process.argv[2])
const original = await import(pathToFileURL(resolve(process.argv[3], 'index.mjs')))
const results = []
const json = value => JSON.parse(JSON.stringify(value))
const normalize = value => JSON.parse(JSON.stringify(value, (k, v) =>
  typeof v === 'number' ? Math.round(v * 1e10) / 1e10 : v))
const equal = (given, expected) => {
  assert.notEqual(given, undefined)
  assert.deepEqual(normalize(given), normalize(expected))
}
const usd = value => ({ value, currency: 'USD' })
const dollars = (reported, estimated = 0) => ({ USD: { reported, estimated } })
const total = (trials, accepted, attempts, unpriced, byCurrency, perAccepted = null) =>
  ({ trials, accepted, attempts, unpriced, byCurrency, perAccepted })
const cli = (dir, ...args) => spawnSync(process.execPath, [join(root, 'cli.mjs'), 'report', dir, ...args], { cwd: root, encoding: 'utf8', timeout: 10000 })
const summary = (dir, options) => api.buildReport(dir, options).spend
const three = [[bill(3)], [bill(2)], [bill(7)]]

function check(id, fn) {
  const cleanups = []
  try {
    fn({ after: callback => cleanups.push(callback) })
    results.push({ id, pass: true })
  } catch (error) {
    results.push({ id, pass: false, error: error.message.slice(0, 900) })
  } finally {
    for (const cleanup of cleanups) cleanup()
  }
}

check('recorded-retry', t => {
  const { dir } = fixture(t, three)
  const report = api.buildReport(dir)
  equal(report.spend, total(2, 1, 3, 0, dollars(12), usd(12)))
  equal(report.rows[0].effort.cost.value, 2)
  equal(report.rows[0].attempts.length, 2)
})

check('audit-and-roundtrip', t => {
  const { dir } = fixture(t, three, ['passed', 'passed'])
  const { rows } = json(api.buildReport(dir))
  const visible = rows.flatMap(row => row.attempts).map(item => JSON.stringify(item))
  assert.ok(visible.every(s => s.includes('USD')), 'Each priced attempt must expose its bill')
  equal(api.summarizeSpend(rows), total(2, 2, 3, 0, dollars(12), usd(6)))
})

check('selected-rows', t => {
  const { dir } = fixture(t, three)
  const options = { filter: { modes: ['absent'] } }
  const report = api.buildReport(dir, options)
  equal(report.spend, total(1, 1, 2, 0, dollars(5), usd(5)))
  equal(api.summarizeSpend(json(report.rows)), report.spend)
  equal(api.summarizeSpend([]), total(0, 0, 0, 0, {}))
})

check('unpriced-interrupted', t => {
  const { dir } = fixture(t, [null, [bill(5)], []])
  equal(summary(dir), total(2, 1, 3, 2, dollars(5)))
  equal(summary(snapshot), total(2, 0, 3, 3, {}))
})

check('zero-and-no-winner', t => {
  const zeros = [[bill(0)], [bill(0)], [bill(0)]]
  equal(summary(fixture(t, zeros).dir), total(2, 1, 3, 0, dollars(0), usd(0)))
  equal(summary(fixture(t, three, ['failed', 'failed']).dir), total(2, 0, 3, 0, dollars(12)))
})

check('grade-boundary', t => {
  const { dir } = fixture(t, three, ['setup', null])
  equal(summary(dir), total(2, 0, 3, 0, dollars(12)))
  const { rows } = json(api.buildReport(fixture(t, three, ['passed', 'passed']).dir))
  const many = [rows[0], ...['failed', 'cancelled', 'interrupted'].map(status => ({ ...rows[1], status, graded: false, passed: 0, total: 0 }))]
  equal(api.summarizeSpend(many), total(4, 1, 5, 0, dollars(26), usd(26)))
})

check('mixed-bill-final-amount', t => {
  const { dir } = fixture(t, [[bill(9), bill(6, 'EUR'), bill(4)], [bill(1)], [bill(3, 'EUR')]])
  const expected = total(2, 1, 3, 0, { ...dollars(5), EUR: { reported: 9, estimated: 0 } })
  const r = api.buildReport(dir)
  equal(r.spend, expected)
  equal(api.summarizeSpend(json(r.rows)), expected)
})

check('reported-and-estimated', t => {
  const { dir, costs } = fixture(t, [[bill(6)], [tokens], [{ ...tokens, ...bill(0) }]])
  assert.equal(costs[1].provenance.kind, 'estimate')
  assert.equal(costs[2].provenance.kind, 'reported')
  const expected = total(2, 1, 3, 0, dollars(6, 0.0042), usd(6.0042))
  const report = api.buildReport(dir, { prices })
  equal(report.spend, expected)
  equal(api.summarizeSpend(json(report.rows)), expected)
  equal(summary(dir), total(2, 1, 3, 1, dollars(6)))
})

check('unusable-bill', t => {
  const { dir } = fixture(t, [[bill(7, 'CAD')], [bill(2, ' ')], [bill(0)]])
  equal(summary(dir), total(2, 1, 3, 1, { ...dollars(0), CAD: { reported: 7, estimated: 0 } }))
})

check('baseline-and-compatibility', t => {
  const { dir } = fixture(t, three)
  const baseline = fixture(t, [[bill(11)], [bill(20)], [bill(30)]]).dir
  const report = api.buildReport(dir, { baseline })
  const old = original.buildReport(dir, { baseline })
  equal(report.spend, total(2, 1, 3, 0, dollars(12), usd(12)))
  for (const key of ['counts', 'quality', 'gates', 'comparisons']) equal(report[key], old[key])
  equal(report.rows.map(r => r.effort), old.rows.map(r => r.effort))
  assert.equal(api.renderTable(report), original.renderTable(old))
})

check('cli-filter-and-rates', t => {
  const { dir } = fixture(t, [[bill(6)], [tokens], [bill(1)]])
  const args = ['--mode', 'absent', '--prices', join(dir, 'prices.json')]
  const saved = cli(dir, '--format', 'json', ...args)
  const spend = cli(dir, '--format', 'spend', ...args)
  assert.equal(spend.status, saved.status, spend.stderr)
  const expected = total(1, 1, 2, 0, dollars(6, 0.0042), usd(6.0042))
  equal(JSON.parse(saved.stdout).spend, expected)
  equal(JSON.parse(spend.stdout), expected)
})

check('cli-failing-exit', t => {
  const { dir } = fixture(t, three)
  const { status, stdout, stderr } = cli(dir, '--format', 'spend')
  assert.equal(status, 1, stderr)
  equal(JSON.parse(stdout), total(2, 1, 3, 0, dollars(12), usd(12)))
})

check('cli-incomplete-exit', t => {
  const { dir, manifest } = fixture(t, three)
  manifest.suite_status = 'interrupted'
  writeFileSync(join(dir, 'suite.json'), JSON.stringify(manifest))
  const result = cli(dir, '--format', 'spend')
  assert.equal(result.status, 2, result.stderr)
  equal(JSON.parse(result.stdout), total(2, 1, 3, 0, dollars(12), usd(12)))
})

check('tamper-rejected', t => {
  const { dir, manifest } = fixture(t, three)
  const events = join(dir, manifest.cells[0].result, 'events.jsonl')
  appendFileSync(events, ' ')
  assert.throws(() => api.buildReport(dir))
  const result = cli(dir, '--format', 'spend')
  assert.notEqual(result.status, 0)
  assert.equal(result.stdout.trim(), '')
})

console.log(JSON.stringify(results, null, 2))
process.exitCode = results.some(x => !x.pass) ? 1 : 0
