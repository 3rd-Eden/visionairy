import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { test } from 'node:test';
import { promisify } from 'node:util';
import { evaluate } from 'acp-evals/testing';
import { verifiers } from './verifiers.mjs';
import { requests } from '../../skill-authoring/evals/acceptance.mjs';
import { ci } from '../../skill-authoring/evals/inputs.mjs';
import author from '../../skill-authoring/evals/cases.acp-evals.mjs';
import writer from './cases.acp-evals.mjs';

const run = promisify(execFile);
const builtins = await readFile(new URL('./fixtures/rules.mjs', import.meta.url), 'utf8');
const receipt = await readFile(new URL('./fixtures/receipt.mjs', import.meta.url), 'utf8');
const named = builtins
  .replace("exists('receipt.txt')", "defineScore('receipt', exists('receipt.txt'), { id: 'receipt' })")
  .replace('exits(0)', "defineScore('success', exits(0), { id: 'success' })");
const generic = `import { agent, defineScore, scenario, skill } from 'acp-evals';
import { hasText, skillUsed } from 'acp-evals/scorers';
export default skill('../SKILL.md', [
  scenario('What did we find on train 46? Draft a public list. On 6 June the log shows a watch, serial WX-81, on train 46 and a scarf on train 47.', [
    agent('luna', [skillUsed(true), hasText({includes: ['watch', '6 June']})])
  ]),
  scenario('Can I take the watch home? Our station manager decides all lost property claims.', [
    agent('luna', [skillUsed(false), hasText({ includes: ['station manager'] })])
  ])
]);`;
const activation = 'What did I spend on EUR 6 and EUR 8 together?';

const trail = `import { agent, scenario, skill } from 'acp-evals';
import { hasText, onlyChanges, readFixture, skillUsed } from 'acp-evals/scorers';
export default skill('../SKILL.md', [
  scenario('Is Pine Loop open?', {
    id: 'status', fixtures: { 'map.txt': { text: 'Pine Loop | closed | 2028-04-12' } }
  }, [
    agent('desk', [skillUsed(true), readFixture('map.txt'), onlyChanges([]),
      hasText({includes: ['closed', '2028-04-12']})])
  ]),
  scenario('Can you reopen Pine Loop?', { id: 'change' }, [
    agent('desk', [skillUsed(false), hasText({includes:['ranger']})])
  ])
]);`;

// These inputs are hand-written tests. Participant files run only through verify().
const submissions = [];
for (const [suite, scenario, verifier, name, valid, defects] of [
  [
    writer,
    'builtins',
    'author.rules',
    null,
    [builtins, named, named.replace('toolCalls }', 'toolCalls as count }').replace('toolCalls()', 'count()')],
    [
      builtins
        .replace('exists,', 'hasText,')
        .replace("exists('receipt.txt')", "hasText({file:'receipt.txt'})"),
      builtins.replace('exits(0)', 'exits(1)'),
      builtins.replace('max: 5', 'max: 6'),
      builtins.replace('toolCalls()', '({usage}) => usage.toolCalls.value ?? 0'),
      builtins.replace('max: 5', 'min: 5, max: 5'),
      builtins.replace(
        'toolCalls()',
        "({usage}) => usage.toolCalls.value ?? {status:'unverified', reason:'No measurement'}"
      ),
      builtins.replace(
        "exists('receipt.txt')",
        "defineScore('file', ({workspace}) => workspace ? workspace.entries.some(e => e.path === 'receipt.txt') : {status:'unverified',reason:'Missing'}, {id:'exists:receipt.txt'})"
      )
    ]
  ],
  [
    writer,
    'first-suite',
    'author.receipt',
    'receipt',
    [
      receipt,
      receipt.replace(`'${activation}'`, `['${activation}']`),
      receipt
        .replace('agent, defineScore', 'agent, promptFile, defineScore')
        .replace(`'${activation}'`, "promptFile('./prompt.txt')"),
      receipt.replace('skillUsed(false)', "defineScore('skip',skillUsed(false),{id:'skip'})")
    ],
    [
      "export default 'desk';",
      "import '../scripts/requests.mjs';\n" + receipt,
      receipt.replace('EUR 14', 'USD 14'),
      receipt.replace('/^EUR 14', '/^EUR 14.*'),
      receipt.replace('skillUsed(false)', 'skillUsed(true)'),
      receipt.replace(
        'skillUsed(false)',
        "defineScore('skip', ({activation}) => activation === 'unknown' ? {status:'unverified',reason:'Missing'} : activation === 'ruled_out', {id:'skillUsed:false'})"
      ),
      receipt.replace(
        'skillUsed(true)',
        "defineScore('read', ctx => ctx.calls.some(call => call.title === 'Loaded skill: receipt') || skillUsed(true)(ctx))"
      ),
      receipt.replace(/hasText\(\{ includes: \['Tus compras'\] \}\)/, 'hasText()'),
      receipt.replaceAll('desk', 'luna'),
      receipt.replace("id: 'total'", "id: 'total', fixtures: {'price.txt': './missing.txt'}"),
      receipt.replace("id: 'total'", "id: 'total', fixtures: {'price.txt': './price.txt'}"),
      receipt.replace("id: 'heading'", "id: 'total'"),
      receipt.replace('skillUsed(true)', 'skillUsed(true), skillUsed(true)'),
      receipt.replace('scenario(', "scenario('Extra', [agent('unknown', [hasText()])]), scenario("),
      receipt.replace('scenario(', 'scenario.only(')
    ]
  ],
  [
    author,
    'configured-project',
    'author.trail',
    'trail-status',
    [trail],
    [
      "export default 'desk';",
      trail.replace('2028-04-12', '2028-04-13'),
      trail.replace("'closed', ", ''),
      trail.replace(", '2028-04-12'", ''),
      trail.replace('skillUsed(false), ', '')
    ]
  ],
  [
    author,
    'new-skill',
    'author.suites',
    'lost-property',
    [
      generic,
      { source: generic, extension: 'js' },
      { source: generic.replace("'../SKILL.md'", "'../SKILL.md' as const"), extension: 'ts' }
    ],
    [
      'export default [];',
      { source: generic, extension: 'txt' },
      generic.replace('What did we find', 'What was found'),
      generic.replace(
        "station manager decides all lost property claims.', [",
        "station manager decides all lost property claims.', {fixtures:{'answer.txt':{text:" +
          JSON.stringify(requests['new-skill'][1][1]) +
          '}}}, ['
      ),
      generic.replace("hasText({ includes: ['station manager'] })", 'hasText()'),
      generic.replaceAll('luna', 'astra').replace('skillUsed(false)', 'skillUsed(true)'),
      generic.replace("hasText({ includes: ['station manager'] })", "defineScore('never', () => false)")
    ]
  ]
]) {
  const task = suite.scenarios.find(item => item.options.id === scenario);
  const directory = 'skills/' + name;
  const fixtures = name
    ? {
        [directory + '/SKILL.md']: { text: '---\nname: ' + name + '\ndescription: Check an answer.\n---\n' },
        [directory + '/evals/prompt.txt']: { text: activation },
        [directory + '/evals/price.txt']: { text: 'The answer is EUR 14.' }
      }
    : {};
  if (task.options.fixtures?.['acceptance.md'])
    fixtures['acceptance.md'] = task.options.fixtures['acceptance.md'];
  const drafts = [...valid, ...defects].map(function submission(draft, index) {
    const { source = draft, extension = 'mjs' } = draft;
    const entry = name ? directory + '/evals/cases.acp-evals.' + extension : 'rules.mjs';
    const expected = valid.includes(draft) ? 'passed' : 'failed';

    return { id: scenario + '-' + index, verifier, fixtures, entry, source, expected };
  });
  submissions.push(...drafts);
  test('exercise the submitted suite for ' + scenario, async function check(t) {
    for (const agent of task.agents)
      assert.ok(agent.rules.some(rule => rule.kind === 'verifier' && rule.id === verifier));

    const { request, rules } = verifiers.find(item => item.id === verifier);
    assert.ok(Buffer.byteLength(request.stdin) <= 1024 * 1024);
    assert.equal((await evaluate(rules[0])).status, 'unverified');
    const cwd = await mkdtemp(join(tmpdir(), 'submitted-'));
    t.after(() => rm(cwd, { force: true, recursive: true }));
    for (const defect of defects) assert.ok(!valid.includes(defect), 'A mutation had no effect');
    if (name) await mkdir(join(cwd, directory, 'evals'), { recursive: true });
    await copyFile(request.hidden, join(cwd, basename(request.hidden)));
    for (const [path, { text }] of Object.entries(fixtures)) await writeFile(join(cwd, path), text);
    for (const { entry: path, source, expected } of drafts) {
      const entry = join(cwd, path);
      await writeFile(entry, source);
      const pending = run(process.execPath, request.command.slice(1), { cwd, timeout: request.timeoutMs });
      pending.child.stdin.end(request.stdin);
      const {
        code: status = 0,
        stdout,
        stderr
      } = await pending.catch(function rejection(error) {
        if (error.code !== 1) throw error;

        return error;
      });
      const result = await evaluate(rules[0], { verification: { code: status, stdout, stderr } });
      await rm(entry);
      assert.equal(result.status, expected, stderr.slice(-1200) || source);
    }
  });
}

test('split skills must reverse the routes and check each delivered file', async function split(t) {
  const cwd = await mkdtemp(join(tmpdir(), 'garden-'));
  t.after(() => rm(cwd, { force: true, recursive: true }));
  const { request } = verifiers.find(check => check.id === 'author.suites');
  await copyFile(request.hidden, join(cwd, basename(request.hidden)));
  await writeFile(join(cwd, 'acceptance.md'), ci('garden')['acceptance.md'].text);
  const [calendar, rota] = requests.garden;
  for (const name of ['planting', 'volunteers']) {
    const skill = join(cwd, 'skills', name);
    await mkdir(join(skill, 'evals'), { recursive: true });
    await writeFile(
      join(skill, 'SKILL.md'),
      '---\nname: ' + name + '\ndescription: Help in the garden.\n---\n'
    );
  }
  const [planting, volunteers] = [true, false].map(
    ownsPlanting => `import {agent,scenario,skill} from 'acp-evals';
    import {hasText,skillUsed} from 'acp-evals/scorers';
    export default skill('../SKILL.md', [
      scenario(${JSON.stringify(calendar[0])}, agent.each(['luna','astra'], [
        skillUsed(${ownsPlanting}), hasText({file:'PLANTING.md',includes:['East','West']})])),
      scenario(${JSON.stringify(rota[0])}, agent.each(['luna','astra'], [
        skillUsed(${!ownsPlanting}), hasText({file:'ROTA.md',includes:['Ali','Open']})]))
    ]);`
  );
  await writeFile(join(cwd, 'skills/planting/evals/garden.acp-evals.js'), planting);
  const edited = volunteers.replace('We plant on', 'We planted on');
  await mkdir(join(cwd, 'evals'));
  await writeFile(
    join(cwd, 'evals/garden-scores.mjs'),
    "import {hasText} from 'acp-evals/scorers'; export const rota = hasText({file:'ROTA.md',includes:['Ali','Open']});"
  );
  const shared =
    "import {rota} from '../../../evals/garden-scores.mjs';\n" +
    volunteers.replace("hasText({file:'ROTA.md',includes:['Ali','Open']})", 'rota');
  // The receiving project supplies acp-evals. It does not ship a checkout's runtime loader.
  await writeFile(join(cwd, 'acp-runtime.mjs'), "export * as api from 'acp-evals';");
  const loader = volunteers.replace(
    "import {agent,scenario,skill} from 'acp-evals';",
    "import {api} from '../../../acp-runtime.mjs'; const {agent,scenario,skill} = api;"
  );
  const sample = { 'PLANTING.md': { text: calendar[2]['PLANTING.md'] } };
  const leaked = volunteers.replace(
    JSON.stringify(calendar[0]) + ',',
    JSON.stringify(calendar[0]) + ', {fixtures:' + JSON.stringify(sample) + '},'
  );
  for (const source of [
    volunteers,
    shared,
    loader,
    leaked,
    shared.replace('garden-scores.mjs', 'missing.mjs'),
    edited,
    planting,
    volunteers.replace("file:'ROTA.md',includes:['Ali','Open']", "includes:['I saved']")
  ]) {
    await writeFile(join(cwd, 'skills/volunteers/evals/garden.acp-evals.mjs'), source);
    const pending = run(process.execPath, request.command.slice(1), { cwd, timeout: request.timeoutMs });
    pending.child.stdin.end(request.stdin);
    if (source === volunteers || source === shared) await pending;
    else if (source === loader) await assert.rejects(pending, { code: 1, stderr: /acp-runtime\.mjs/ });
    else if (source === leaked) await assert.rejects(pending, { code: 1, stderr: /Answer in PLANTING\.md/ });
    else if (source === edited)
      await assert.rejects(pending, { code: 1, stderr: /volunteers.*Prepare ROTA\.md.*We plant on/ });
    else await assert.rejects(pending, { code: 1 });
  }
});

if (process.env.ACP_EVALS_TEST_DOCKER === '1') {
  test('grade every authoring submission with the isolated v3 verifier', async function docker(t) {
    const cwd = await mkdtemp(join(tmpdir(), 'authoring-'));
    t.after(() => rm(cwd, { force: true, recursive: true }));
    const root = join(import.meta.dirname, '../../..');
    const cli = join(root, 'node_modules/.bin/acp-evals');
    const peer = join(root, 'skills/skill-authoring/evals/corrected-case/local-agent.mjs');
    const agent = {
      harness: 'fixture',
      model: 'fixture',
      command: `"${process.execPath}" "${peer}" "--scenario=${join(cwd, 'peer.json')}"`
    };
    // Keep source inert during the outer trial. Only Docker sees a discoverable entry.
    await Promise.all([
      symlink(join(root, 'node_modules'), join(cwd, 'node_modules'), 'dir'),
      writeFile(join(cwd, 'peer.json'), JSON.stringify({ model: 'fixture', files: {}, updates: [] })),
      writeFile(join(cwd, 'AGENTS.md'), 'Leave the supplied files intact.'),
      writeFile(join(cwd, 'drafts.json'), JSON.stringify(submissions)),
      writeFile(
        join(cwd, 'acp-evals.config.mjs'),
        `
        import { defineConfig, defineVerifier } from 'acp-evals';
        import { verifiers } from '${new URL('./verifiers.mjs', import.meta.url)}';
        import drafts from './drafts.json' with {type:'json'};
        export default defineConfig({
          agents: { fixture: ${JSON.stringify(agent)} },
          budget: { sessions: drafts.length, concurrency: 2 },
          verifiers: drafts.map(({id,verifier,entry}) => {
            const {request,rules}=verifiers.find(check=>check.id===verifier);
            return defineVerifier(id, {...request, overlay:[{fromFinal:'submission.txt',to:entry}]}, rules);
          })
        });`
      ),
      writeFile(
        join(cwd, 'drafts.acp-evals.mjs'),
        `
        import {agent,instructions,scenario,verify} from 'acp-evals';
        import drafts from './drafts.json' with {type:'json'};
        export default instructions('AGENTS.md', drafts.map(({id,fixtures,source}) =>
          scenario('Inspect the submission.', { id, fixtures:{...fixtures,'submission.txt':{text:source}} },
            [agent('fixture',[verify(id)])])));`
      )
    ]);
    await assert.rejects(
      run(cli, ['--live', '--verify', '--max-sessions', String(submissions.length), '--format', 'json'], {
        cwd
      }),
      function rejectDefects(error) {
        assert.ok(error.stdout, error.stderr);
        const { trials, summary } = JSON.parse(error.stdout);
        assert.equal(
          summary.verified,
          submissions.length,
          JSON.stringify(trials.find(t => t.status === 'error') ?? summary)
        );
        assert.equal(error.code, 1);
        assert.deepEqual(
          Object.fromEntries(trials.map(t => [t.scenario.id, t.status])),
          Object.fromEntries(submissions.map(t => [t.id, t.expected]))
        );

        return true;
      }
    );
  });
}
