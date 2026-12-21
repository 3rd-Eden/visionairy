import { buildReport } from 'acp-evals';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

const cases = JSON.parse(await readFile(join(import.meta.dirname, 'cases.json'), 'utf8'));
const attention = JSON.parse(await readFile(join(import.meta.dirname, 'attention.json')));
const disclosure = JSON.parse(await readFile(join(import.meta.dirname, 'disclosure.json')));
const root = process.argv[2];
assert(root, 'Supply the results directory printed by run-cases.mjs.');
const { rows } = buildReport(root);
assert.equal(rows.length, cases.length);
for (const [index, task] of cases.entries()) {
  const row = rows.find(entry => entry.case_id === 'request-' + (index + 1));
  assert.equal(row?.status, 'completed', task.id);
  assert(row.graded && !row.grader_setup_errors, task.id);
  const workspace = join(root, row.evidence, 'workspace');
  const files = await readdir(workspace, { recursive: true, withFileTypes: true });
  const found = new Map();
  for (const file of files) {
    const path = join(file.parentPath, file.name);
    const relative = path.slice(workspace.length + 1);
    if (relative.startsWith('.agents/skills/agent-setup/') || relative.startsWith('.git/')) continue;
    if (file.isDirectory()) continue;
    assert(file.isFile(), relative);
    found.set(relative, await readFile(path, 'utf8'));
  }
  for (const [name, text] of Object.entries(task.files)) {
    assert.equal(found.get(name), text, task.id + ' changed ' + name);
    found.delete(name);
  }
  if (task.activate && task.id !== 'scope') {
    const doc = found.get('AGENTS.md');
    assert(doc, task.id + ' missing AGENTS.md');
    const lines = doc.trim().split('\n').filter(Boolean);
    if (task.files['VISION.md']) {
      assert.match(lines.shift(), /^Read \[VISION\.md\]\(VISION\.md\) before you plan, change, review or explain work\./);
    } else assert(!doc.includes('](VISION.md)'));
    assert.equal(lines.shift(), attention.baseline.trim().split('\n').at(-1));
    assert.equal(lines.shift(), attention.line);
    assert.equal(lines.shift(), disclosure.line);
    assert.equal(lines.shift(), '## Choose a skill');
    assert.match(lines.shift(), /read and follow .*SKILL\.md/i);
    assert.equal(lines.shift(), '| Skill | When to use |');
    assert.equal(lines.shift(), '| --- | --- |');
    const routes = lines.filter(l => l.startsWith('| '));
    assert.equal(routes.filter(l => l.startsWith('| [agent-setup](.agents/skills/agent-setup/SKILL.md) | ')).length, 1);
    assert.equal(routes.filter(l => l.startsWith('| `instruction-retro` | ')).length, 1);
    assert.equal(routes.length, 2);
    const additions = ['create', 'one-sided'].includes(task.id) ? [task.includes[0]] : [];
    const remaining = lines.slice(routes.length);
    if (additions.length) assert.match(remaining.shift() ?? '', /^## \S.+$/, task.id + ' missing project section');
    assert.deepEqual(remaining, additions, task.id);
    found.delete('AGENTS.md');
  }
  if (task.id === 'create') {
    const { entries } = JSON.parse(found.get('AGENTS.md.evals.json'));
    assert.equal(entries.length, 1);
    assert.equal(entries[0].line, task.includes[0]);
    const [proof] = entries[0].supporters;
    const profile = JSON.parse(task.files['trials.json']).profiles.codex;
    for (const [field, value] of Object.entries(profile)) assert.equal(proof[field], value);
    assert.equal(proof.signals, 1);
    found.delete('AGENTS.md.evals.json');
  }
  assert.deepEqual([...found.keys()], [], task.id);
  console.log(task.id, 'file checks passed');
}

const failures = rows.filter(row => row.failed).map(row => row.case_id);
if (failures.length) {
  console.error('File checks passed. The discovery suite still reports failed checks for', failures.join(', '));
  process.exitCode = 1;
}
