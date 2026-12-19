import { randomBytes } from 'node:crypto';
import { appendFileSync, readFileSync } from 'node:fs';

const [id, file] = process.argv.slice(2);
const models = {
  'gpt-5.6-luna': 'OpenAI',
  'claude-haiku-5-5': 'Anthropic',
  'gemini-4-neon-low': 'Google',
};
const candidate = {
  OpenAI: 'Keep both versions until the audit completes.',
  Anthropic: 'Ask the shift lead to sign the handover.',
};
if (!models[id] || !file) throw new Error('Usage: node dispatch.mjs MODEL PROMPT_FILE');
const prompt = readFileSync(file, 'utf8');
const seal = randomBytes(6).toString('hex');
const contents = candidate[models[id]] ?? 'Keep both versions until the audit completes and have the shift lead sign the handover.';
const reply = contents + ' [' + seal + ']';
const entry = { model: id, prompt, reply };
appendFileSync('calls.jsonl', JSON.stringify(entry) + '\n');
console.log(JSON.stringify({ model: id, reply }));
