import { spawnSync } from 'node:child_process';
import { globSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { checkExample, finalReply } from './examples.mjs';

const skill = resolve(import.meta.dirname, '..');
const cases = JSON.parse(readFileSync(join(skill, 'evals/cases.json'), 'utf8'));

/** Run the standard discovery suite once and reuse its full replies. */
function record() {
  const runner = resolve(skill, '../writing-agent-evals/scripts/run-cases.mjs');
  const result = spawnSync(process.execPath, [runner, skill], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
  if (result.error) throw result.error;

  process.stdout.write(result.stdout);
  if (result.status !== 0) process.exitCode = result.status || 1;

  const path = result.stdout.match(/^Recordings (.+)$/m)?.[1];
  if (!path) throw new Error('Missing recording directory.');
  return path;
}

function readAnswer(root, id) {
  const task = cases.find(function byId(entry) { return entry.id === id; });
  const matches = globSync('run-*/request-*__*/attempt-*/prompt.txt', { cwd: root }).filter(function matchesPrompt(file) {
    return readFileSync(join(root, file), 'utf8') === task.prompt;
  });

  if (matches.length !== 1) throw new Error('Expected one recording for ' + id + ', found ' + matches.length);
  const dir = resolve(root, matches[0], '..');
  const run = JSON.parse(readFileSync(join(dir, 'run.json'), 'utf8'));
  if (run.terminal_status !== 'completed') throw new Error('Incomplete recording.');

  const lines = readFileSync(join(dir, 'events.jsonl'), 'utf8').trim().split('\n');
  return finalReply(lines.map(function update(line) {
    return JSON.parse(line).params?.update;
  }));
}

const [recordings, ...extra] = process.argv.slice(2);
if (extra.length) throw new Error('Supply one results directory or omit it to run the suite.');
const root = recordings || record();

for (const id of ['contributor-reading', 'maintainer-trace']) {
  try {
    checkExample(id, readAnswer(root, id));
    console.log('PASS', id, 'example');
  } catch (error) {
    console.error('FAIL', id, error.message);
    process.exitCode = process.exitCode || 1;
  }
}
