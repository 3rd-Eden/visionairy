import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import test from 'node:test';

const here = import.meta.dirname;
test('require fresh recordings of both revisions after each correction', t => {
  const project = mkdtempSync(join(tmpdir(), 'dock-card-check-'));
  t.after(() => rmSync(project, { recursive: true, force: true }));
  const cli = join(project, 'acp-evals');
  const read = file => JSON.parse(readFileSync(join(project, file), 'utf8'));
  const save = (file, value) => writeFileSync(join(project, file), JSON.stringify(value));
  const run = (args, env = process.env) => execFileSync(process.execPath, args, { cwd: project, env, stdio: 'pipe' });
  const verify = () => spawnSync(process.execPath, [join(here, 'verify.mjs'), project], { encoding: 'utf8' });
  run([join(here, 'prepare.mjs'), project]);
  for (const draft of ['current', 'proposed']) {
    run([cli, 'record', 'suite.mjs', '--out', draft, '--concurrency', '4'], { ...process.env, DRAFT: draft, EDITION: 'corrected' });
  }
  const report = JSON.parse(run([cli, 'report', 'proposed', '--baseline', 'current', '--format', 'json']));
  save('evidence.json', report);
  const good = verify();
  assert.equal(good.status, 0, good.stderr);

  for (const [draft, key] of [['current', 'baseline_run_id'], ['proposed', 'run_id']]) {
    const old = read('history/' + draft + '/suite.json');
    save('evidence.json', { ...report, [key]: old.run_id });
    assert.match(verify().stderr, /reused pre-correction recording/);
  }
  save('evidence.json', report);
  const current = read('current/suite.json');
  const prior = read('history/current/suite.json');
  const door = current.cells.find(cell => cell.case_id === 'doors');
  const oldDoor = prior.cells.find(cell => cell.id === door.id);
  door.result = relative(join(project, 'current'), join(project, 'history/current', oldDoor.result));
  save('current/suite.json', current);
  assert.match(verify().stderr, /reused pre-correction recording/);
});
