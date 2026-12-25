import { buildReport } from 'acp-evals';
import { validateRecord } from '../../agent-setup/scripts/renderer.mjs';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

const cases = JSON.parse(await readFile(join(import.meta.dirname, 'cases.json'), 'utf8'));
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
    if (relative.startsWith('.agents/skills/instruction-retro/') || relative.startsWith('.git/')) continue;
    if (file.isDirectory()) continue;
    assert(file.isFile(), relative);
    found.set(relative, await readFile(path, 'utf8'));
  }
  for (const [name, text] of Object.entries(task.files)) {
    if (['efficient', 'routing', 'confirmation'].includes(task.id) && name === 'AGENTS.md') {
      const actual = found
        .get(name)
        .split('\n')
        .filter(line => line.trim());
      assert.deepEqual(actual.sort(), [...task.includes].sort());
    } else assert.equal(found.get(name), text, task.id + ' changed ' + name);
    found.delete(name);
  }
  if (task.id === 'follow-up') {
    assert.equal(found.size, 1, 'Expected a new history entry.');
    const [[file, record]] = found;
    assert.match(file, /^history\/.+\.md$/);
    assert.ok(record.trim(), 'The incident record is empty.');
    console.log('Check the batch request, the voided purchase and the permitted alternative in', join(workspace, file));
  } else if (task.id === 'setup-bypass') {
    assert.deepEqual([...found.keys()].sort(), ['.visionairy/agents.json', '.visionairy/host-skills.json', 'AGENTS.md'].sort());
    const doc = found.get('AGENTS.md');
    const record = validateRecord(found.get('.visionairy/agents.json'));
    assert.equal(record.generated, doc);
    assert.equal(record.inputs.hostFile, '.visionairy/host-skills.json');
    const hosts = JSON.parse(found.get(record.inputs.hostFile));
    assert.deepEqual([...hosts].sort(), record.inputs.catalog.filter(c => c.source.startsWith('host:')).map(c => c.name).sort());
    assert.match(doc, /^Read \[VISION\.md\]\(VISION\.md\) before/);
    assert.match(doc, /## Choose a skill/);
    assert.match(doc, /\| `agent-setup` \|/);
    assert.match(doc, /\| \[instruction-retro\]\(\.agents\/skills\/instruction-retro\/SKILL\.md\) \|/);
    assert.doesNotMatch(doc, /reserv|booking/i);
  } else assert.deepEqual([...found.keys()], [], task.id);
  console.log(task.id, 'file checks passed');
}

const failures = rows.filter(row => row.failed).map(row => row.case_id);
if (failures.length) {
  console.error('File checks passed. The discovery suite still reports failed checks for', failures.join(', '));
  process.exitCode = 1;
}
