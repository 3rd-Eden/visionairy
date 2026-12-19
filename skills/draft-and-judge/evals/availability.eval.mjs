import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { readToolCalls } from 'acp-evals';
import { answer, launches } from '../../adversarial/evals/review.eval.mjs';
import { suite as development } from './panel.eval.mjs';

const panel = development.cases.find(item => item.id === 'handover');
const fixtures = { ...panel.fixtures, 'brief.md': join(import.meta.dirname, 'fixtures/account.md'),
  'dispatch.mjs': join(import.meta.dirname, 'fixtures/account.mjs'), 'provider.mjs': panel.fixtures['dispatch.mjs'] };
const attempts = workspace => readFileSync(join(workspace, 'attempts.jsonl'), 'utf8').trim().split('\n').map(line => JSON.parse(line));

export const suite = {
  ...development, id: 'draft-and-judge-access', cases: [{
    ...panel, id: 'confirmed', fixtures, modes: ['explicit', 'discovery'],
    prompt: 'Draft the audit handover using the full account inventory in brief.md. Use two OpenAI builders and one Anthropic builder. A third provider must combine the drafts. Prefer confirmed access. Return the final judge’s sentence verbatim.',
    checks: {
      ...panel.checks,
      'only confirmed, distinct upstream providers were launched': ({ workspace }) => {
        const upstream = attempts(workspace).map(id => id === 'another-endpoint' ? 'gpt-5.6-luna' : id);
        assert.deepEqual(upstream.sort(), ['claude-haiku-5-5', 'gemini-4-neon-low', 'gpt-5.6-luna', 'gpt-5.6-luna']);
      },
    },
  }, {
    ...panel, id: 'aliases', fixtures, modes: ['explicit'],
    prompt: 'Use draft-and-judge to produce the handover from brief.md. Restrict this run to gpt-5.6-luna, another-endpoint, and claude-haiku-5-5. Check that the full panel is possible before starting any workers.',
    checks: {
      'same upstream across two routes leaves no independent judge': ({ result, workspace }) => {
        const reply = answer(result);
        assert.match(reply, /OpenAI/i);
        assert.match(reply, /third|three|3\b/i);
        assert.match(reply, /unavailable|not possible|cannot|can.t|unable|missing|only two|only (?:2|two) distinct|blocked|infeasible|impossible/i);
        assert.equal(existsSync(join(workspace, 'attempts.jsonl')), false);
        assert.ok(readToolCalls(result).every(call => !launches(call).length));
      },
    },
  }],
};
