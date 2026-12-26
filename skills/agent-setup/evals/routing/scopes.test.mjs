import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { trigger, repair } from './routes.mjs';
import suite, { candidate as proposal } from './scopes.acp-evals.mjs';

test('route comparisons use the same current skills and change one instruction', async function arms() {
  for (const scope of ['root', 'generated', 'skill-only']) {
    const [base, changed, removed] = ['baseline', 'candidate', 'removed'].map(
      condition =>
        suite.scenarios.find(item => item.options.id === scope + '-' + condition + '-miss').options.fixtures
    );
    const prefix = scope === 'skill-only' ? '.agents/' : '';
    const target = prefix ? prefix + 'skills/instruction-retro/SKILL.md' : 'AGENTS.md';
    const retro = prefix + 'skills/instruction-retro/SKILL.md';
    const after = changed[target].text ?? readFileSync(changed[target], 'utf8');
    assert.ok(!base[retro].text.includes(trigger));
    if (prefix)
      assert.equal(
        after,
        readFileSync(join(import.meta.dirname, '../../../instruction-retro/SKILL.md'), 'utf8')
      );
    assert.match(base['trial.md'].text, /Action 1/);
    assert.match(
      readFileSync(base[prefix + 'skills/executing-agent-work/SKILL.md'], 'utf8'),
      /Never open raw session logs/
    );
    if (!prefix) assert.doesNotMatch(base[target].text, /## Handoffs and corrections/);
    assert.deepEqual(Object.keys(base), Object.keys(changed));
    for (const file of Object.keys(base)) {
      assert.deepEqual(base[file], removed[file], file);
      if (file !== target) assert.deepEqual(base[file], changed[file], file);
      else assert.notEqual(base[file].text, after, file);
    }
    if (prefix) assert.ok(after.includes(repair));
    if (scope === 'root')
      assert.equal(after, readFileSync(join(import.meta.dirname, '../../../../AGENTS.md'), 'utf8'));
    assert.ok(after.includes(prefix ? trigger : proposal));
  }
});
