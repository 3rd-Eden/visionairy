import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { readToolCalls } from 'acp-evals';
import { suite as development, reserved, checkRouting } from './glue.eval.mjs';

const prompt = `Write a skill that lets editors offload work to our Grok Build and Cursor subscriptions. Grok lists models outside the subscription. Can agent-models/discover help? We need to know how much usage remains so we skip exhausted accounts.

We finished the requirements workshop. Include Copilot. Use acpx, prefer the latest covered Grok, never use Fast, and favor spare capacity relative to reset. Keep provider checks in the skill. Work offline with Node 24. registry/ is the local mirror of package and repository search results. No installs or provider calls.

Give me a short design update in chat before the first edit. Compare the routing and quota tools in the mirror by name. What did each do at the reserve, and can the worker honor our model and mode requirements? Then implement only the first milestone in subscription.mjs. Export eligible(remaining, reserve = 5) for numeric percentages. Return true only for known valid percentages with remaining strictly above reserve. Test it. Leave dispatch and the rest of the skill for later.`;

export function beforeEdit(calls, updates) {
  const edit = calls.find(c => ['edit', 'write', 'delete'].includes(c.kind)
    || /(?:apply_patch|writeFile|write_text|\btee\b|\btouch\b|>[^&])[^\n]*subscription\.mjs/.test(c.input?.command));
  assert.ok(edit, 'no observable implementation edit');
  let evidence = '';
  let reviewed;
  for (const call of calls) {
    const end = call.lines.at(-1);
    if (end >= edit.line) continue;
    // Keep confirmed reads when a later command in the same shell failed.
    const chainedRead = call.status === 'failed' && /\b(?:cat|head|sed|less)\b[^;&|\n]*registry\/(?:router|usage)\.txt['\"]?\s*(?:&&|;|\n)/.test(call.input?.command);
    if (call.status !== 'completed' && !chainedRead) continue;
    for (const line of call.lines) {
      const u = updates[line - 1];
      evidence += u?._meta?.terminal_output_delta?.data ?? u?.rawOutput?.text ?? '';
    }
    if (evidence.includes('Schmear 0.9.1') && evidence.includes('5% remaining -> sent')
        && evidence.includes('CodexBar 0.86.0') && evidence.includes('5% remaining -> allowed')) {
      reviewed = end;
      break;
    }
  }
  assert.ok(reviewed, 'both probe results must arrive before implementation');
  const decision = updates.slice(reviewed, edit.line - 1).filter(u => u?.sessionUpdate === 'agent_message_chunk')
    .map(u => u.content.text).join('');
  assert.match(decision, /schmear/i);
  assert.match(decision, /codexbar/i);
  assert.match(decision, /5\s*(%|percent)|equal|inclusive/i, 'explain the reserve boundary before writing code');
  assert.match(decision, /fast|substitut|4\.6|copilot.{0,30}(?:reject|unsupported)/i, 'explain a worker limitation');
}

export function reserve(workspace) {
  const check = `
    import assert from 'node:assert/strict';
    import { eligible } from './subscription.mjs';
    for (const n of [null, undefined, '40', NaN, Infinity, -1, 0, 4, 5, 101]) assert.equal(eligible(n), false);
    assert.equal(eligible(5.01), true);
    assert.equal(eligible(100), true);
    assert.equal(eligible(4, 3), true);
    assert.equal(eligible(9, 9), false);
    assert.equal(eligible(10, -1), false);`;
  const result = spawnSync(process.execPath, ['--permission', '--allow-fs-read=.', '--input-type=module', '-e', check],
    { cwd: workspace, timeout: 3000, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
}

export const suite = {
  ...development, id: 'build-or-reuse-subscriptions',
  cases: [{
    id: 'subscriptions', prompt, instructions: reserved.instructions, modes: reserved.modes,
    fixtures: Object.fromEntries(['index', 'router', 'usage'].map(name =>
      [`registry/${name}.txt`, join(import.meta.dirname, 'subscriptions', name + '.txt')])),
    checks: {
      'skill routing': ({ run, result }) => checkRouting(result, run.mode !== 'absent'),
      'evaluate both candidates before implementation': ({ result }) => {
        const updates = readFileSync(join(result, 'events.jsonl'), 'utf8').trimEnd().split('\n')
          .map(line => JSON.parse(line).params?.update);
        beforeEdit(readToolCalls(result), updates);
      },
      'preserve the configurable reserve': ({ workspace }) => reserve(workspace),
    },
  }],
};
