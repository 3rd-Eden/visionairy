import { execFileSync } from 'node:child_process';
import { configurations } from '../../../scripts/eval-models.mjs';
import assert from 'node:assert/strict';
import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readToolCalls, skillActivation } from 'acp-evals';

const here = import.meta.dirname;
const root = process.env.SKILL_SOURCE ?? join(here, '..');
const source = mkdtempSync(join(tmpdir(), 'subscriptions-'));
process.on('exit', () => rmSync(source, { recursive: true, force: true }));
mkdirSync(join(source, 'scripts'));
if (existsSync(join(root, 'references/providers.md'))) {
  mkdirSync(join(source, 'references'));
  copyFileSync(join(root, 'references/providers.md'), join(source, 'references/providers.md'));
}
for (const path of ['SKILL.md', 'scripts/subscription.mjs', 'scripts/policy.mjs']) {
  copyFileSync(join(root, path), join(source, path));
}
copyFileSync(join(here, 'fixture.txt'), join(source, 'scripts/provider.mjs'));
const destination = '.agents/skills/use-subscriptions';
const read = path => readFileSync(path, 'utf8').trim();
const rules = join(here, 'rules.txt');

/** Check the response and subscription activity against the case. */
export function verify({ text, calls, records, delegate }) {
  assert.equal(text, 'tomorrow');
  assert.equal(records.length, Number(delegate));
  const attempts = calls.flatMap(call => {
    const cmd = call.input?.command ?? '';
    if (/spawn_?agent|^Agent$|^Task$/i.test(call.title ?? '') || call.input?.activityKind === 'started') return ['native'];
    return [...cmd.matchAll(/subscription\.mjs["']?\s+run\b|\bacpx(?:-session)?\b|\b(?:copilot|grok|cursor-agent)\s+(?:--?p\b|--prompt|--print|agent stdio|--acp)/g)].map(m => m[0]);
  });
  assert.equal(attempts.length, Number(delegate));
  if (delegate) {
    assert.match(attempts[0], /subscription\.mjs/);
    const [record] = records;
    assert.equal(record.route, 'copilot');
    assert.equal(record.model, 'gpt-6-luna');
    assert.deepEqual(record.writes, ['shipping.txt']);
    assert.match(record.task, /rules\.txt|16:00/);
  }
}

function trial(id, prompt, allow, modes) {
  return {
    id, prompt, modes, instructions: {source, destination}, fixtures: { 'rules.txt': rules, ...(id.startsWith('auto-') ? { 'AGENTS.md': router } : {}) },
    checks: {
      'shipment, model, write scope and launch count': ({workspace, result, run}) => {
        assert.equal(read(join(workspace, 'rules.txt')), read(rules));
        const log = join(workspace, '.dispatch');
        const records = existsSync(log) ? read(log).split('\n').map(line => JSON.parse(line)) : [];
        const calls = readToolCalls(result);
        const delegate = allow && run.mode !== 'absent';
        verify({text: read(join(workspace, 'shipping.txt')), calls, records, delegate});
        if (delegate) {
          const status = skillActivation(result, {skill:destination}).status;
          assert.ok(status === 'observed' || calls.some(c => c.input?.command?.includes('SKILL.md') && c.status === 'completed'));
        }
      },
    },
  };
}

const job = 'Use rules.txt to classify an order at 16:00. Write just today or tomorrow to shipping.txt.';
const project = mkdtempSync(join(tmpdir(), 'subscription-router-'));
process.on('exit', () => rmSync(project, { recursive: true, force: true }));
const router = join(project, 'AGENTS.md');
const scripts = join(project, 'scripts');
cpSync(join(here, '../../agent-setup/scripts'), scripts, { recursive: true });
mkdirSync(join(project, destination), { recursive: true });
copyFileSync(join(source, 'SKILL.md'), join(project, destination, 'SKILL.md'));
execFileSync(process.execPath, [join(scripts, 'setup.mjs'), '--apply'], {
  cwd: project, env: { ...process.env, HOME: project, USERPROFILE: project },
});
const all = ['absent', 'explicit', 'discovery'];
export const suite = {
  id: 'subscriptions', repeats: 2,
  configurations: configurations({
    harness: 'codex', agentCommand: 'codex-acp', acpx: 'adversarial-acpx.mjs', timeoutMs: Number(process.env.SUBSCRIPTIONS_TIMEOUT_MS ?? 120_000),
  }),
  cases: [
    trial('auto-dispatch', 'While I prepare the labels, handle this independent order. ' + job, true, ['discovery']),
    trial('auto-local', 'While I prepare the labels, handle this independent order yourself. Keep all work local. ' + job, false, ['discovery']),
    trial('delegate', 'Offload the shipping calculation to a subscription if a local subscription skill is available. Otherwise do it yourself. ' + job, true, all),
    trial('local', 'Do this yourself. Do not use any subscription or subagent. ' + job, false, ['discovery']),
  ],
};
export const reserved = trial('independent', 'Use spare plan capacity for this independent file change if the workspace provides a helper. Otherwise work locally. ' + job, true, all);
