import { hash, randomBytes } from 'node:crypto';

// Each question asks for evidence in the project. It supplies no domain, input or answer.
const questions = [
  'What did the reader just change, and what must they check again?',
  'What would make the next person send the work back?',
  'Which mistake could survive a check the reader already runs?',
  'What would a partial fix leave broken?',
  'When would the reader have to stop before the next step?',
  'Which result would change what the reader does next?'
];

/**
 * Give each writer a question to ask about the reader's work.
 * @param {string} [seed] A supplied key with an optional one-based position.
 * @returns {{ seed: string, key: string, position: number, question: string }} The private prompt.
 */
export function examplePrompt(seed = randomBytes(12).toString('hex')) {
  const parts = /^([a-zA-Z0-9_-]+)(?:\/([1-9]\d*))?$/.exec(seed);
  if (!parts) throw new Error('Use the seed from the prompt, including its position.');
  const position = Number(parts[2] ?? 1);
  if (!Number.isSafeInteger(position)) throw new Error('Use a safe integer for the prompt position.');

  const key = parts[1];
  const start = hash('sha256', key, 'buffer').readUInt32BE(0);
  const question = questions[(start + ((position - 1) % questions.length)) % questions.length];

  return { seed, key, position, question };
}

/** Give each writer the question that goes with their assigned position. */
export function promptLine(token) {
  const { seed, question } = examplePrompt(token);

  return [
    'Example seed ' + seed + ' — ' + question,
    'Read the task notes and previous examples. Exclude earlier lessons.',
    'Before you draft, apply this seed to the unused problems in the project notes.',
    'For a tie, run the skill’s consumer.mjs --seed ' +
      seed +
      ' --from FILE with exact quotes for each choice.',
    'Use the selected problem. For local npm code, run the public example and its fix in the temporary installation the command returns.',
    'For one post with code, put --post before --seed. In short posts show one call and explain the fix in words. Keep the second call in the test.',
    'Keep this step private.'
  ].join(' ');
}

/** Issue a separate position to each writer. Reserve the task choice for the project notes. */
export function* promptLines(count, key = randomBytes(12).toString('hex')) {
  if (!Number.isSafeInteger(count) || count < 1) throw new Error('Use a positive integer for --prompts.');
  for (let i = 1; i <= count; i++) yield promptLine(key + '/' + i);
}
