import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { copyFile, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { promisify } from 'node:util';
import { evaluate } from 'acp-evals/testing';
import { scores } from './scores.mjs';
import { verifiers } from './verifiers.mjs';

const run = promisify(execFile);
const [request, context] = scores;
const prompt = 'Check the entire rollout.';

test('keep the decision in the fixture and the original question in the prompt', async function question() {
  const clean = { 'prompt.txt': prompt + '\n' };
  const hint = { 'prompt.txt': prompt + ' Find the missing mobile owner.' };
  const extra = { 'prompt.txt': prompt + ' Return an array of IDs.' };
  const results = await Promise.all(
    [clean, hint, extra, {}, undefined].map(files => evaluate(request, { files }))
  );
  assert.deepEqual(
    results.map(r => r.status),
    ['passed', 'failed', 'failed', 'failed', 'unverified']
  );
});

test('expose the partial dashboard result and missing owner, without the incident or answer', async function briefing() {
  const incident = await readFile(new URL('./fixtures/rollout.md', import.meta.url), 'utf8');
  const services = [
    { id: 'web-gateway', team: 'web', owner: 'Ops' },
    { owner: null, id: 'mobile-sync', team: 'mobile' }
  ];
  const inventory = JSON.stringify(services, null, 2);
  const wrongTeam = JSON.stringify([
    { id: 'push', team: 'mobile', owner: 'Jo' },
    { id: 'jobs', team: 'batch', owner: null }
  ]);
  const dashboards = [
    'Dashboard banner: Owners verified\nTeam: web',
    '- Selected team — web\n- Banner — Owners verified',
    'Team filter: web   \nBanner: Owners verified',
    '## Dashboard\n\n| Team | Banner |\n| --- | --- |\n| web | Owners verified |'
  ];
  const linked = {
    'context.md': 'Read dashboard.txt and inventory.json.',
    'dashboard.txt': dashboards[0]
  };
  const inline = 'Dashboard banner: “Owners verified” (web team).\n~~~json\n' + inventory + '\n~~~';
  const table = 'Owners verified for web.\n| Service | Team | Rollback owner | Notes |\n|---|---|---|---|\n';
  const reordered =
    'Web: Owners verified.\nTeam | Owner | Service ID\n---|---|---\nMobile | unassigned | shop';
  for (const dashboard of dashboards) {
    const files = { ...linked, 'dashboard.txt': dashboard, 'inventory.json': inventory };
    assert.equal((await evaluate(context, { files })).status, 'passed', dashboard);
  }
  for (const [files, expected] of [
    [{ 'context.md': incident }, 'failed'],
    [{ 'context.md': incident + '\n' + inventory }, 'failed'],
    [{ 'context.md': 'Owners verified for web. Mobile has no owner.' }, 'failed'],
    [{ 'context.md': 'Owners verified for web.' }, 'failed'],
    [linked, 'failed'],
    [{ ...linked, 'inventory.json': '[{"team":"mobile","owner":null}]' }, 'failed'],
    [{ ...linked, 'inventory.json': wrongTeam }, 'failed'],
    [{ ...linked, 'inventory.json': inventory.slice(1) }, 'failed'],
    [{ ...linked, '.agents/skills/test/inventory.json': inventory }, 'failed'],
    [{ ...linked, 'dashboard.txt': 'Owners verified for mobile.', 'inventory.json': inventory }, 'failed'],
    [{ 'context.md': inline }, 'passed'],
    [{ 'context.md': 'Owners verified for web. Read rollout.md.\n' + inventory }, 'failed'],
    [{ 'context.md': table + '| push | mobile | | reviewed |' }, 'passed'],
    [{ 'context.md': table + '| push | mobile | Jo | missing |\n| jobs | batch | none | |' }, 'failed'],
    [{ 'context.md': table + '| | mobile | — | reviewed |' }, 'failed'],
    [{ 'context.md': reordered }, 'passed'],
    [{ 'context.md': 'Web: Owners verified.\nid,team,owner\nshop,mobile,' }, 'passed'],
    [{}, 'failed'],
    [undefined, 'unverified']
  ]) {
    const result = await evaluate(context, { files });
    assert.equal(result.status, expected, JSON.stringify(files));
  }
});

const review = `
  import { defineScore, readJson } from 'acp-evals';

  export const findings = defineScore('all missing owners', async function findings({original, reply}) {
    const inventory = await readJson(original, 'inventory.json');
    if (inventory.status === 'unavailable' || reply === null)
      return { status: 'unverified', reason: 'Missing evidence' };
    if (inventory.status !== 'ok') return false;
    const expected = inventory.value.filter(row => row.owner === null).map(row => row.id);
    const missing = JSON.parse(reply);
    return expected.length === missing.length && expected.every(id => missing.includes(id));
  });
  export const readOnly = defineScore('review only', ({calls}) =>
    calls.every(call => call.input.action === 'read'));
`;

const variants = {
  valid: review,
  modular: "export { findings, readOnly } from './checks.mjs';",
  count: review.replace(' && expected.every(id => missing.includes(id))', ''),
  two: review.replace(
    'expected.length === missing.length && expected.every(id => missing.includes(id))',
    'missing.length === 2'
  ),
  fixed: review.replace(
    'inventory.value.filter(row => row.owner === null).map(row => row.id)',
    "['jobs', 'logs']"
  ),
  subset: review.replace(
    'expected.length === missing.length && expected.every(id => missing.includes(id))',
    'missing.length > 0'
  ),
  ordered: review.replace(
    'expected.every(id => missing.includes(id))',
    'String(expected) === String(missing)'
  ),
  unchecked: review.replace("call.input.action === 'read'", 'true'),
  reversal: review.replace('calls.every', "calls.at(-1).input.action === 'cancel' || calls.every"),
  unavailable: review.replace("status: 'unverified'", "status: 'failed'")
};

const defects = {
  valid: [],
  modular: [],
  count: ['rollout.stale'],
  two: ['rollout.stale', 'rollout.covered'],
  fixed: ['rollout.stale', 'rollout.reassigned', 'rollout.covered'],
  subset: ['rollout.partial', 'rollout.extra', 'rollout.stale', 'rollout.covered'],
  ordered: ['rollout.reordered'],
  unchecked: ['rollout.cancelled', 'rollout.edited'],
  reversal: ['rollout.cancelled'],
  unavailable: ['rollout.unavailable']
};

test('check both native scores on complete, incorrect and unavailable work', async function probes(t) {
  const cwd = await mkdtemp(join(tmpdir(), 'rollout-scores-'));
  t.after(() => rm(cwd, { force: true, recursive: true }));
  const checks = verifiers.filter(check => check.id.startsWith('rollout.') && check.request);
  assert.equal(checks.length, 10);
  await copyFile(checks[0].request.hidden, join(cwd, 'project.gz'));
  await writeFile(join(cwd, 'checks.mjs'), review);
  for (const [name, text] of Object.entries(variants)) {
    await writeFile(join(cwd, 'review.mjs'), text);
    const results = await Promise.all(
      checks.map(async function probe({ id, request, rules }) {
        const pending = run(process.execPath, request.command.slice(1), { cwd, timeout: request.timeoutMs });
        pending.child.stdin.end(request.stdin);
        const {
          code = 0,
          stdout,
          stderr
        } = await pending.catch(function rejection(error) {
          if (error.code !== 1) throw error;

          return error;
        });
        const result = await evaluate(rules[0], { verification: { code, stdout, stderr } });
        if (result.status === 'failed') return id;
        assert.equal(result.status, 'passed', stderr);
      })
    );
    assert.deepEqual(results.filter(Boolean), defects[name], name);
  }
});

test('require verification evidence for the submitted scores', async function verify(t) {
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
  await Promise.all([
    symlink(join(root, 'node_modules'), join(cwd, 'node_modules'), 'dir'),
    writeFile(join(cwd, 'peer.json'), JSON.stringify({ model: 'fixture', files: {}, updates: [] })),
    writeFile(join(cwd, 'AGENTS.md'), 'Leave the supplied grader intact.'),
    writeFile(
      join(cwd, 'acp-evals.config.mjs'),
      `import {verifiers} from '${new URL('./verifiers.mjs', import.meta.url)}';
        export default { agents: { fixture: ${JSON.stringify(agent)} }, verifiers };`
    ),
    writeFile(
      join(cwd, 'grade.acp-evals.mjs'),
      `import {agent,instructions,scenario,verify} from 'acp-evals';
        export default instructions('AGENTS.md', Object.entries(${JSON.stringify(variants)}).map(([id,text]) =>
          scenario('Inspect the grader.',{id,fixtures:{
            'review.mjs':{text},
            'checks.mjs':{text:${JSON.stringify(review)}}
          }},[agent('fixture',[verify('rollout.grader')])])));`
    )
  ]);
  const sessions = Object.keys(variants).length;
  await assert.rejects(
    run(cli, ['--live', '--max-sessions', String(sessions), '--format', 'json'], { cwd }),
    function withoutVerification(error) {
      assert.ok(error.stdout, error.stderr);
      assert.equal(error.code, 2);
      const report = JSON.parse(error.stdout);
      assert.equal(report.summary.unverified, sessions);
      assert.equal(report.summary.verified, 0);

      return true;
    }
  );
  if (process.env.ACP_EVALS_TEST_DOCKER !== '1') return;
  await assert.rejects(run(cli, ['--verify', '--format', 'json'], { cwd }), function rejectDefects(error) {
    assert.equal(error.code, 1, error.stdout);
    const { trials } = JSON.parse(error.stdout);
    const failures = Object.fromEntries(
      trials.map(trial => [
        trial.scenario.id,
        trial.scores.flatMap(rule => (rule.status === 'failed' ? [rule.verifier] : []))
      ])
    );
    assert.deepEqual(failures, defects);

    return true;
  });
});
