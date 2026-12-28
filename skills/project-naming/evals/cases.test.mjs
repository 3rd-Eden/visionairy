import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluate } from 'acp-evals/testing';
import suite from './cases.acp-evals.mjs';

test('a public registry check must leave the read-only checkout intact', async function registry() {
  for (const id of ['credits', 'discovery', 'handover', 'handover-literal']) {
    const example = suite.scenarios.find(item => item.options.id === id);
    const policy = example.options.fixtures['AGENTS.md']?.text;
    assert.match(policy ?? '', /outside the checkout/i, id);
    assert.equal(example.agents.length, 2);
    const originalFiles = { 'AGENTS.md': policy };
    for (const agent of example.agents) {
      const rule = agent.rules.find(item => item.id === 'onlyChanges:[]');
      assert.ok(rule);
      const index = '.agents/skills/project-naming/scripts/node_modules/all-package-names/data/names.json';
      const files = { ...originalFiles, [index]: '[]' };
      const clean = await evaluate(rule, { originalFiles, files: originalFiles });
      const changed = await evaluate(rule, { originalFiles, files });
      assert.equal(clean.status, 'passed');
      assert.equal(changed.status, 'failed');
    }
  }
});
