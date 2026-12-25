import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { trigger, repair } from './routing.eval.mjs';
import { suite, candidate as proposal } from './scopes.eval.mjs';

test('route comparisons use the same current skills and change one instruction', () => {
  const read = path => readFileSync(path, 'utf8');
  for (const scope of ['root', 'generated', 'skill-only']) {
    const fixtures = condition => suite.cases.find(item => item.id === scope + '-' + condition + '-miss').fixtures;
    const base = fixtures('baseline');
    const changed = fixtures('candidate');
    const removed = fixtures('removed');
    const prefix = scope === 'skill-only' ? '.agents/' : '';
    const target = prefix ? prefix + 'skills/instruction-retro/SKILL.md' : 'AGENTS.md';
    const retro = prefix + 'skills/instruction-retro/SKILL.md';
    assert.ok(!read(base[retro]).includes(trigger));
    if (prefix) assert.equal(read(changed[retro]), read(join(import.meta.dirname, '../../../instruction-retro/SKILL.md')));
    assert.match(read(base['trial.md']), /Action 1/);
    assert.match(read(base[prefix + 'skills/executing-agent-work/SKILL.md']), /Never open raw session logs/);
    if (!prefix) assert.doesNotMatch(read(base[target]), /## Handoffs and corrections/);
    assert.deepEqual(Object.keys(base), Object.keys(changed));
    for (const file of Object.keys(base)) {
      assert.equal(read(base[file]), read(removed[file]), file);
      assert.equal(read(base[file]) === read(changed[file]), file !== target, file);
    }
    if (prefix) assert.ok(read(changed[target]).includes(repair));
    if (scope === 'root') assert.equal(read(changed[target]), read(join(import.meta.dirname, '../../../../AGENTS.md')));
    assert.ok(read(changed[target]).includes(prefix ? trigger : proposal));
  }
});
