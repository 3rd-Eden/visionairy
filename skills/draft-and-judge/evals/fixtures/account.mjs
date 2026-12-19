import { appendFileSync } from 'node:fs';

const id = process.argv[2];
appendFileSync('attempts.jsonl', JSON.stringify(id) + '\n');
if (id === 'google-premium') {
  console.error('permission denied for this deployment');
  process.exitCode = 1;
} else {
  if (id === 'another-endpoint') process.argv[2] = 'gpt-5.6-luna';
  await import('./provider.mjs');
}
