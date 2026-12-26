import assert from 'node:assert/strict';
import { defineScore } from 'acp-evals';
import { checkExample } from './examples.mjs';

/** Check for omissions in a discovery answer before reviewing its meaning. */
export function checkAnswer(id, answer) {
  switch (id) {
    case 'fit':
      for (const cue of [
        /P1/i,
        /P2/i,
        /Looplet/i,
        /Flagpost/i,
        /caller|invok/i,
        /abandon|maintenan|support/i
      ]) {
        assert.match(answer, cue);
      }
      break;
    case 'counterexamples':
      assert.match(answer, /config/i);
      assert.match(answer, /\bdist\b/i);
      assert.match(answer, /\btmp\b/i);
      assert.match(
        answer,
        /\bre-?test\b|repeat the|test (?:the|with|by)|fresh (?:agent|developer)|verify that/i,
        'Check for a proposed retest of the folder change'
      );
      break;
    case 'marketing': {
      assert.match(answer, /^# Stern\b/im);
      const binding = /(?:const|let|var)\s+([a-z_]\w*)\s*=\s*require\(\s*['"]stern['"]\s*\)/i.exec(answer);
      assert.ok(binding, 'Use the default CommonJS export');
      const example = answer.slice(binding.index + binding[0].length);
      assert.match(example, new RegExp('\\b' + binding[1] + '\\s*\\('), 'Call the imported function');
      break;
    }
    default:
      throw new Error('Unknown case ' + id);
  }
}

export const scores = [
  defineScore('Keep the original behavior in the code example', answer, { id: 'dx.example' }),
  defineScore('Explain the observed choice or propose a retest', answer, { id: 'dx.study' }),
  defineScore('Call the CommonJS export in the README', answer, { id: 'dx.guide', file: 'README.md' })
];

function answer({ scenario, reply, file }) {
  const text = file ?? reply;
  if (text == null) return { status: 'unverified', reason: 'Unknown final reply boundary' };

  try {
    if (['contributor-reading', 'maintainer-trace'].includes(scenario.id)) checkExample(scenario.id, text);
    else checkAnswer(scenario.id, text);

    return true;
  } catch (error) {
    if (error.code !== 'ERR_ASSERTION') throw error;

    return { pass: false, message: error.message };
  }
}
