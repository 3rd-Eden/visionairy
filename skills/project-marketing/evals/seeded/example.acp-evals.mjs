import { hash } from 'node:crypto';
import { agent, defineScore, scenario, skill } from 'acp-evals';
import { promptLines } from '../../scripts/prompts.mjs';
import original from '../cases.acp-evals.mjs';
import { guide } from '../staged-read.mjs';
import { checkCaption, checkInstallation } from './caption.mjs';

const examples = guide('examples', 'marketing.example-read-examples');
const voice = guide('voice', 'marketing.example-read-voice');

const guidance = guide('post', 'marketing.example-post-guide');

// A frozen batch makes the prompt and replay key stable. Issue a new key for a new comparison.
const batch = process.env.MARKETING_BATCH ?? '13ccec0ffd238aa4fac92297';
const post = original.scenarios.find(task => task.options.id === 'example-followup');
const prompts = [...promptLines(post.agents.length, batch)];
const outcomes = ['overrun', 'order']; // Order of the two remaining problems in editor.md.
const drafts = post.agents.map(function draft(writer, index) {
  const seed = batch + '/' + (index + 1);
  const selected = outcomes[(hash('sha256', batch, 'buffer').readUInt32BE(4) + index) % outcomes.length];
  const prompt = post.prompt + '\n\n' + prompts[index];
  const options = { ...post.options, id: post.options.id + '-' + (index + 1) };
  const installation = defineScore(
    'The installed public call reproduced the problem and its correction',
    function check({ calls }) {
      return checkInstallation(calls, selected);
    },
    { id: 'marketing.example-install-' + (index + 1) }
  );
  const assignment = defineScore(
    'The consumer check used the prompt seed and both alternatives',
    function check({ calls }) {
      for (const call of calls) {
        const output = call.terminal?.output ?? call.output?.output ?? call.output;
        if (typeof output !== 'string' || !JSON.stringify(call.input ?? '').includes('consumer.mjs'))
          continue;
        const token = /"seed":\s*"([^"]+)"/.exec(output)?.[1];
        const count = /"candidates":\s*(\d+)/.exec(output)?.[1];
        if (!token || !count) continue;

        return { pass: token === seed && count === '2', actual: [token, Number(count)], expected: [seed, 2] };
      }

      return { status: 'unverified', reason: 'Missing seed and selection from the consumer check.' };
    },
    { id: 'marketing.example-seed-' + (index + 1) }
  );
  const lesson = defineScore(
    'The post demonstrates the problem assigned to this draft',
    function check({ reply }) {
      return checkCaption(reply, selected, seed);
    },
    { id: 'marketing.example-' + selected }
  );

  return scenario(prompt, options, [
    agent(writer.id, [
      writer.rules.map(rule => (rule.id === 'readReference:references/examples.md' ? examples : rule)),
      guidance,
      voice,
      installation,
      assignment,
      lesson
    ])
  ]);
});

export default skill('../../SKILL.md', drafts);
