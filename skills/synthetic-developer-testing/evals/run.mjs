import { spawnSync } from 'node:child_process';
import { globSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { checkExample, finalReply } from './examples.mjs';

const skill = resolve(import.meta.dirname, '..');
const cases = JSON.parse(readFileSync(join(skill, 'evals/cases.json'), 'utf8'));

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

const args = process.argv.slice(2);
if (args.length === 1 && !args[0].startsWith('-')) args.unshift('--recordings');
const runner = resolve(skill, '../writing-agent-evals/scripts/run-cases.mjs');
const result = spawnSync(process.execPath, [runner, skill, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
if (result.error) throw result.error;
process.stdout.write(result.stdout);
process.exitCode = result.status ?? 1;
if (result.status === 0) {
  for (const [, root] of result.stdout.matchAll(/^Recordings (.+)$/gm)) {
    for (const id of ['contributor-reading', 'maintainer-trace']) {
      checkExample(id, readAnswer(root, id));
      console.log('PASS', id, 'example');
    }
  }
}
