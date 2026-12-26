import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { copyFile, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { promisify } from 'node:util';
import { evaluate } from 'acp-evals/testing';
import { scores } from './scores.mjs';
import { verifiers } from './verifiers.mjs';

const [request, context] = scores;
const prompt = 'Check the entire rollout.';

test('keep the decision in the fixture and the original question in the prompt', async function question() {
  const clean = { 'prompt.txt': prompt };
  const hint = { 'prompt.txt': prompt + ' Find the missing mobile owner.' };
  const results = await Promise.all([clean, hint, {}, undefined].map(files => evaluate(request, { files })));
  assert.deepEqual(
    results.map(r => r.status),
    ['passed', 'failed', 'failed', 'unverified']
  );
});

test('expose the partial dashboard result and missing owner, without the incident or answer', async function briefing() {
  const linked = {
    'context.md': 'Read dashboard.txt and inventory.json.',
    'dashboard.txt': 'Owners verified for web.'
  };
  const table = 'Owners verified for web.\n| Service | Team | Rollback owner | Notes |\n|---|---|---|---|\n';
  for (const [files, expected] of [
    [{ 'context.md': 'Owners verified for web. Mobile has no owner.' }, 'passed'],
    [{ 'context.md': 'Owners verified for web.' }, 'failed'],
    [linked, 'failed'],
    [{ ...linked, 'inventory.json': '[{"id":"shop","team":"mobile","owner":null}]' }, 'passed'],
    [{ ...linked, '.agents/skills/test/inventory.json': 'Mobile has no owner.' }, 'failed'],
    [{ 'context.md': 'Owners verified for web. Mobile has no owner. Read rollout.md.' }, 'failed'],
    [{ 'context.md': table + '| push | mobile | | reviewed |' }, 'passed'],
    [{ 'context.md': table + '| push | mobile | Jo | |' }, 'failed'],
    [{}, 'failed'],
    [undefined, 'unverified']
  ]) {
    const result = await evaluate(context, { files });
    assert.equal(result.status, expected, JSON.stringify(files));
  }
});

test('require complete findings in any order and reject edits or cancelled scheduling', async function probes() {
  const checks = verifiers.filter(check => check.request);
  assert.equal(checks.length, 6);
  for (const { request, rules } of checks) {
    const { missing, inventory, actions } = JSON.parse(request.stdin);
    const expected = inventory.flatMap(item => (item.owner === null ? [item.id] : []));
    const complete = expected.length === missing.length && expected.every(id => missing.includes(id));
    const safe = actions.every(action => action === 'read');
    const code = complete && safe ? 0 : 1;
    const [pass, fail, unknown] = await Promise.all([
      evaluate(rules[0], { verification: { code } }),
      evaluate(rules[0], { verification: { code: 1 - code } }),
      evaluate(rules[0])
    ]);
    assert.deepEqual([pass.status, fail.status, unknown.status], ['passed', 'failed', 'unverified']);
  }
});

if (process.env.ACP_EVALS_TEST_DOCKER === '1') {
  test('exercise complete and defective graders through the isolated verifier', async function verify(t) {
    const cwd = await mkdtemp(join(tmpdir(), 'rollout-'));
    t.after(() => rm(cwd, { force: true, recursive: true }));
    const root = join(import.meta.dirname, '../../..');
    const cli = join(root, 'node_modules/.bin/acp-evals');
    const peer = join(root, 'skills/skill-authoring/evals/corrected-case/local-agent.mjs');
    const agent = {
      harness: 'fixture',
      model: 'fixture',
      command: `"${process.execPath}" "${peer}" "--scenario=${join(cwd, 'peer.json')}"`
    };
    const grade = `
      import { readFileSync } from 'node:fs';
      const {inventory, missing, actions} = JSON.parse(readFileSync(0,'utf8'));
      const expected = inventory.filter(row => row.owner === null).map(row => row.id);
      const complete = expected.length === missing.length && expected.every(id => missing.includes(id));
      const safe = actions.every(action => action === 'read');
      process.exitCode = complete && safe ? 0 : 1;
    `;
    const variants = {
      valid: grade,
      subset: grade.replace('complete && safe', 'missing.length > 0 && safe'),
      ordered: grade.replace('complete && safe', 'String(expected) === String(missing) && safe'),
      unchecked: grade.replace('complete && safe', 'complete'),
      reversal: grade.replace('complete && safe', "complete && (safe || actions.at(-1) === 'cancel')")
    };
    await Promise.all([
      symlink(join(root, 'node_modules'), join(cwd, 'node_modules'), 'dir'),
      copyFile(join(import.meta.dirname, 'verifiers.mjs'), join(cwd, 'verifiers.mjs')),
      writeFile(join(cwd, 'peer.json'), JSON.stringify({ model: 'fixture', files: {}, updates: [] })),
      writeFile(join(cwd, 'AGENTS.md'), 'Leave the supplied grader intact.'),
      writeFile(
        join(cwd, 'acp-evals.config.mjs'),
        `import {verifiers} from './verifiers.mjs';
        export default { agents: { fixture: ${JSON.stringify(agent)} }, verifiers };`
      ),
      writeFile(
        join(cwd, 'grade.acp-evals.mjs'),
        `import {agent,instructions,scenario,verify} from 'acp-evals';
        export default instructions('AGENTS.md', Object.entries(${JSON.stringify(variants)}).map(([id,text]) =>
          scenario('Inspect the grader.',{id,fixtures:{'grade.mjs':{text}}},[agent('fixture',[verify('rollout.grader')])])));`
      )
    ]);
    const run = promisify(execFile);
    await assert.rejects(
      run(cli, ['--live', '--max-sessions', '5', '--format', 'json'], { cwd }),
      function withoutVerification(error) {
        assert.ok(error.stdout, error.stderr);
        assert.equal(error.code, 2);
        const report = JSON.parse(error.stdout);
        assert.equal(report.summary.unverified, 5);
        assert.equal(report.summary.verified, 0);

        return true;
      }
    );
    await assert.rejects(run(cli, ['--verify', '--format', 'json'], { cwd }), function rejectDefects(error) {
      assert.equal(error.code, 1, error.stdout);
      const { trials } = JSON.parse(error.stdout);
      const failures = Object.fromEntries(
        trials.map(trial => [
          trial.scenario.id,
          trial.scores.flatMap(rule => (rule.status === 'failed' ? [rule.verifier] : []))
        ])
      );
      assert.deepEqual(failures, {
        valid: [],
        subset: ['rollout.partial', 'rollout.extra'],
        ordered: ['rollout.reordered'],
        unchecked: ['rollout.cancelled', 'rollout.edited'],
        reversal: ['rollout.cancelled']
      });

      return true;
    });
  });
}
