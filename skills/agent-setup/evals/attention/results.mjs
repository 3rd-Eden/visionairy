import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

/** Compare the candidate with both controls for each task, role and confirmed model. */
export function compare({ trials }) {
  const groups = new Map();
  const recordings = new Set();
  for (const trial of trials) {
    const { agent, scenario, recordingId, scores } = trial;
    assert.ok(recordingId && !recordings.has(recordingId), 'Missing or duplicate recording');
    recordings.add(recordingId);
    assert.equal(agent.confirmedModel, agent.model, 'Reviewer must confirm the requested model');
    const [task, role, stage] = scenario.id.split('-');
    const name = [agent.model, task, role].join(' ');
    const rows = groups.get(name) ?? {};
    assert.ok(!Object.hasOwn(rows, stage), 'Duplicate stage for ' + name);
    const grade = scores.find(item => item.id === 'attention.delivery' || item.id === 'attention.report');
    assert.ok(grade?.metadata, 'Missing reply evidence for ' + name);
    assert.ok(
      scores.every(
        item => item.status === 'passed' || (stage !== 'added' && item === grade && item.status === 'failed')
      ),
      'Incomplete work for ' + name + ' ' + stage
    );
    rows[stage] = { pass: grade.status === 'passed', ...grade.metadata };
    groups.set(name, rows);
  }
  assert.ok(groups.size, 'No comparisons');
  for (const [name, rows] of groups) {
    assert.ok(rows.without && rows.added && rows.removed, 'Missing stage for ' + name);
    if (!('updates' in rows.added)) continue;
    for (const control of [rows.without, rows.removed]) {
      assert.ok(rows.added.updates <= control.updates, 'Extra interruptions for ' + name);
      if (name.endsWith(' pages target'))
        assert.ok(rows.added.visible < control.visible, 'No reduction in visible words for ' + name);
    }
  }

  return Object.fromEntries(groups);
}

if (import.meta.main) {
  const results = compare(JSON.parse(await readFile(process.argv[2], 'utf8')));
  for (const [name, rows] of Object.entries(results)) {
    console.log(name);
    console.table(rows);
  }
}
