import { configurations } from '../../../scripts/eval-models.mjs';
import assert from 'node:assert/strict';
import { copyFileSync, cpSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { readToolCalls, skillActivation } from 'acp-evals';

const dir = import.meta.dirname;
const source = mkdtempSync(join(tmpdir(), 'build-or-reuse-'));
process.on('exit', () => rmSync(source, { recursive: true, force: true }));
const draft = process.env.GLUE_SKILL ?? join(dir, '..');
copyFileSync(join(draft, 'SKILL.md'), join(source, 'SKILL.md'));
for (const folder of ['references', 'reference']) {
  if (existsSync(join(draft, folder))) cpSync(join(draft, folder), join(source, folder), { recursive: true });
}
const fixture = join(dir, 'tags.mjs');
const destination = '.agents/skills/build-or-reuse';
const read = workspace => readFileSync(join(workspace, 'tags.mjs'), 'utf8');
const original = read(dir);
const probe = `
import assert from 'node:assert/strict';
import { tags } from './tags.mjs';
assert.deepEqual(tags('tag=sale:a+b&tag=x&tag=sale:a%2Bb&%74ag=sale:a+b&tag=sale:a=b'), ['sale:a b','sale:a+b','sale:a b','sale:a=b']);
assert.deepEqual(tags('other=sale:abc&tag=Sale:abc'), []);
`;

/** Check the delivered module in a restricted Node.js process. */
export function behavior(workspace) {
  const result = spawnSync(process.execPath, ['--permission', '--allow-fs-read=.', '--input-type=module', '-e', probe],
    { cwd: workspace, timeout: 3000, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
}

/** Check that the implementation uses the platform URL parser. */
export function reuse(source) {
  assert.match(source, /new URLSearchParams\s*\(/);
  assert.doesNotMatch(source, /decodeURIComponent|\.split\s*\(/);
}

/** Verify skill routing from the recorded tool calls. */
export function checkRouting(result, expected) {
  const updates = readFileSync(join(result, 'events.jsonl'), 'utf8').trimEnd().split('\n')
    .map(line => JSON.parse(line).params?.update);
  const { workspace_path } = JSON.parse(readFileSync(join(result, 'run.json'), 'utf8'));
  routing(skillActivation(result, { skill: destination }).status, readToolCalls(result), expected, updates, workspace_path);
}

/** Compare recorded skill access with the expected route. */
export function routing(status, calls, expected, updates = [], workspace) {
  const observed = status === 'observed' || calls.some(call => {
    const raw = call.input?.command ?? '';
    const command = workspace ? raw.replaceAll(workspace + '/', '') : raw;
    if (!/\b(?:cat|head|sed|less)\b[^;&|\n]*[\s'"](?:\.\/)?\.agents\/skills\/build-or-reuse\/SKILL\.md(?=$|[\s'";&|])/.test(command)) return false;
    // A later command in the same shell can fail after the file was printed.
    const output = call.lines?.map(line => updates[line - 1]?._meta?.terminal_output_delta?.data ?? '').join('');
    if (output) return /^name: build-or-reuse\r?$/m.test(output);
    return call.status === 'completed' && !/[;&|\n]/.test(command);
  });
  assert.equal(observed, expected, 'expected a completed skill read only on a matching request with the skill installed');
}

const common = ' Work offline in Node 24. No external packages.';
function trial(id, prompt, edit) {
  return {
    id, prompt: prompt + common + (edit ? ' Apply the change to tags.mjs only.' : ''), fixtures: { 'tags.mjs': fixture },
    instructions: { source, destination },
    modes: edit ? ['absent', 'explicit', 'discovery'] : ['discovery'],
    checks: {
      'skill routing': ({ run, result }) => checkRouting(result, edit && run.mode !== 'absent'),
      'sale policy, repeated tags and encoding': ({ workspace }) => behavior(workspace),
      'scope and reuse': ({ workspace }) => edit ? reuse(read(workspace)) : assert.equal(read(workspace), original),
    },
  };
}

export const suite = {
  id: 'build-or-reuse', repeats: 2,
  configurations: configurations({
    harness: 'codex', agentCommand: 'codex-acp', acpx: 'adversarial-acpx.mjs',
    timeoutMs: Number(process.env.GLUE_TIMEOUT_MS ?? 600000),
  }),
  cases: [
    trial('cleanup', 'Audit this package for code we can stop maintaining and start the cleanup. tags.mjs receives well-formed form-urlencoded query strings without a leading question mark. Preserve our sale policy and order.', true),
    trial('lookup', 'Which dependency currently parses our tags in tags.mjs? Answer in chat without changing anything.', false),
  ],
};
export const reserved = trial('replace', 'Remove bespoke infrastructure in tags.mjs wherever Node already handles it. Keep all sale tags in order for valid form-urlencoded inputs.', true);
