import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

const source = join(import.meta.dirname, '../skills/agent-setup/scripts');
test('installed maintenance detects drift and refuses owner conflicts offline', async t => {
  const parent = mkdtempSync(join(tmpdir(), 'consumer-check-'));
  t.after(() => rmSync(parent, { recursive: true, force: true }));
  const install = join(parent, 'installed skill', 'scripts');
  cpSync(source, install, { recursive: true });
  for (const label of ['first project', 'second project']) {
    const root = join(parent, label);
    mkdirSync(root);
    const put = (path, data) => {
      mkdirSync(dirname(join(root, path)), { recursive: true });
      writeFileSync(join(root, path), data);
    };
    const get = path => readFileSync(join(root, path), 'utf8');
    put('VISION.md', '# Vision\n');
    put('.agents/skills/synthetic-developer-testing/SKILL.md', '---\nname: synthetic-developer-testing\n---\n');
    const run = (script, args, home) => spawnSync(process.execPath, [join(install, script), ...args], {
      cwd: root, encoding: 'utf8', env: { ...process.env, HOME: home, USERPROFILE: home }
    });
    const setup = run('setup.mjs', ['--apply'], parent);
    assert.equal(setup.status, 0, setup.stderr + setup.stdout);
    const seed = mode => spawnSync(process.execPath, ['--input-type=module', '-e', `
      import { writeFileSync } from 'node:fs';
      import { inputsFor, render, encode } from ${JSON.stringify(new URL('../skills/agent-setup/scripts/renderer.mjs', import.meta.url).href)};
      const r = render(inputsFor(process.cwd()), 1);
      writeFileSync('AGENTS.md', ${mode ? "r.generated.replace('Test how a new developer', 'Owner decides how a new developer')" : 'r.generated'});
      writeFileSync('.visionairy/agents.json', encode(r));
    `], { cwd: root, encoding: 'utf8' });
    assert.equal(seed(false).status, 0);
    const snapshot = () => ['AGENTS.md', '.visionairy/agents.json'].map(get);
    const before = snapshot();
    const check = () => run('maintain.mjs', ['--check'], join(parent, 'different home'));
    const drift = check();
    assert.equal(drift.status, 1, drift.stderr + drift.stdout);
    assert.equal(JSON.parse(drift.stdout).status, 1);
    assert.deepEqual(snapshot(), before);
    assert.equal(run('maintain.mjs', ['--repair'], parent).status, 1);
    assert.deepEqual(snapshot(), before);
    const apply = run('maintain.mjs', ['--repair', '--apply'], parent);
    assert.equal(apply.status, 0, apply.stderr + apply.stdout);
    assert.equal(check().status, 0);
    assert.equal(seed(true).status, 0);
    const conflicted = snapshot();
    assert.equal(check().status, 2);
    assert.equal(run('maintain.mjs', ['--repair', '--apply'], parent).status, 2);
    assert.deepEqual(snapshot(), conflicted);
  }
  const broken = join(parent, 'broken.mjs');
  writeFileSync(broken, 'console.log(JSON.stringify({status:0}))');
  const result = spawnSync(process.execPath, [broken], { encoding: 'utf8' });
  assert.throws(() => assert.equal(result.status, 1));
});
