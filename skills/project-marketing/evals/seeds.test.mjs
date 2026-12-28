import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdir, mkdtempDisposable, readFile, readdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { score } from 'acp-evals';
import { evaluate } from 'acp-evals/testing';
import { promptLines } from '../scripts/prompts.mjs';
import original from './cases.acp-evals.mjs';
import { cuecut } from './projects.mjs';
import config from './seeded/acp-evals.config.mjs';
import { checkCaption, checkInstallation, selection } from './seeded/caption.mjs';
import suite from './seeded/example.acp-evals.mjs';

const run = promisify(execFile);
const consumer = fileURLToPath(new URL('../scripts/consumer.mjs', import.meta.url));

test('a writer can check the command before installing anything', async function help() {
  await using project = await mkdtempDisposable(join(tmpdir(), 'post-help-'));
  const cwd = project.path;
  await writeFile(join(cwd, 'package.json'), 'invalid manifest');
  const { stdout } = await run(process.execPath, [consumer, '--help'], { cwd });
  assert.match(stdout, /--post --from/);
  assert.match(stdout, /--prompts/);
  assert.match(stdout, /--release/);
  assert.match(stdout, /--published/);
  assert.doesNotMatch(stdout, /^Example seed /m);
  assert.deepEqual(await readdir(cwd), ['package.json']);
});

const tasks = ['Return the overpayment', 'Request the balance'];

async function openGuide(cwd, ...args) {
  const command = [consumer, '--post', '--from', 'notes.md', ...tasks, ...args];
  const { stdout } = await run(process.execPath, command, { cwd });

  return stdout;
}

test('a post cannot get a seed and stop before selection', async function brief() {
  await using project = await mkdtempDisposable(join(tmpdir(), 'post-brief-'));
  const cwd = project.path;
  await writeFile(join(cwd, 'notes.md'), tasks.join('. '));
  for (const extra of [[], ['--seed', 'retry/1']]) {
    await assert.rejects(run(process.execPath, [consumer, '--post', ...extra], { cwd }), {
      stderr: /--from/,
      stdout: ''
    });
  }
  await assert.rejects(openGuide(cwd, 'Unrelated problem'), { stderr: /absent/, stdout: '' });
  const guide = await readFile(new URL('../references/post.md', import.meta.url), 'utf8');
  const first = await openGuide(cwd);
  assert.ok(first.includes(guide.trim()));
  for (const file of ['examples', 'voice']) {
    const required = await readFile(new URL('../references/' + file + '.md', import.meta.url), 'utf8');
    assert.ok(first.includes(required.trim()), file);
  }
  const receipt = text => JSON.parse(text.slice(text.lastIndexOf('\n{')));
  const { seed, question, candidates } = receipt(first);
  assert.match(seed, /^[a-f0-9]{24}$/);
  assert.ok(first.includes('Example seed ' + seed + ' — ' + question));
  assert.equal(candidates, 2);
  assert.equal(await openGuide(cwd, '--seed', seed), first);
  assert.notEqual(await openGuide(cwd), first);
  const assigned = await Promise.all(
    [...promptLines(2, seed)].map(async function choose(line) {
      const token = line.split(' ')[2];
      const info = receipt(await openGuide(cwd, '--seed', token));
      assert.equal(info.seed, token);
      assert.ok(line.includes(info.question));

      return info.selected;
    })
  );
  assert.deepEqual(new Set(assigned), new Set(tasks));
  await assert.rejects(openGuide(cwd, '--seed', seed + '/0'), /seed/);
  assert.deepEqual(await readdir(cwd), ['notes.md']);
});

test('the paired drafts require attributable reads of all three guides', async function reads() {
  for (const { agents } of suite.scenarios) {
    const rules = agents[0].rules.filter(rule => rule.id.startsWith('readReference:'));
    assert.deepEqual(rules.map(rule => rule.id).sort(), [
      'readReference:references/examples.md',
      'readReference:references/post.md',
      'readReference:references/voice.md'
    ]);
    for (const rule of rules) {
      const path = rule.id.slice('readReference:'.length);
      const read = { action: 'read', path, turn: 1 };
      for (const [activity, expected] of [
        [{ observations: [{ ...read, outcome: 'succeeded' }] }, 'passed'],
        [{ coverage: [{ ...read, complete: true }] }, 'failed'],
        [{ observations: [{ ...read, outcome: 'started' }] }, 'unverified']
      ]) {
        assert.equal((await evaluate(rule, { activity })).status, expected, path);
      }
    }
  }
});

test('a follow-up has room for the code and the action in one post', async function duration() {
  const rule = score('marketing.example-post');
  const start = "import {check} from 'cuecut'\ncheck([[0,900]],800) // overrun";
  const text = start.padEnd(279, ' ') + '!';
  for (const [reply, expected] of [
    [text, 'passed'],
    [text + '!', 'failed'],
    ['```js\n' + text + '\n```', 'passed'],
    ['```js\n' + text + '!\n```', 'failed'],
    [start + '\n' + 'Your next step. '.repeat(16), 'failed'],
    ['check([[0,900]],800) // overrun', 'failed']
  ]) {
    const result = await evaluate(rule, { reply }, { config });
    assert.equal(result.status, expected);
  }
});

test('a solo writer gets a new private question and can reuse the same draw on a retry', async function solo() {
  await using project = await mkdtempDisposable(join(tmpdir(), 'example-solo-'));
  const cwd = project.path;
  const choices = ['Reject the overlapping shift', 'Restore the cancelled booking'];
  await writeFile(join(cwd, 'requests.md'), choices.join('. '));
  const args = [consumer, '--from', 'requests.md', ...choices];
  const first = JSON.parse((await run(process.execPath, args, { cwd })).stdout);
  const retry = JSON.parse((await run(process.execPath, [...args, '--seed', first.seed], { cwd })).stdout);
  const second = JSON.parse((await run(process.execPath, args, { cwd })).stdout);
  assert.match(first.seed, /^[a-f0-9]{24}$/);
  assert.notEqual(first.seed, second.seed);
  assert.ok(first.question.endsWith('?'));
  assert.ok(choices.includes(first.selected));
  assert.equal(first.candidates, choices.length);
  assert.deepEqual(retry, first);
  assert.deepEqual(await readdir(cwd), ['requests.md']);
});

test('a plausible follow-up still needs a draw and an installed run', async function draw() {
  const command =
    'node .agents/skills/project-marketing/scripts/consumer.mjs --seed sample/1 --from editor.md';
  const directory = '<profile>/tmp/consumer-a';
  const receipt = {
    from: 'editor.md',
    name: 'cuecut',
    imports: ['cuecut'],
    directory,
    seed: 'sample/1',
    candidates: 2,
    selected: 'Trimming a clip can leave the last caption on screen past the cut.'
  };
  const reply = "import {check} from 'cuecut'\ncheck([[0,900]],800) // overrun";
  const launch = {
    input: { command: 'node --input-type=module -e "import {check} from \'cuecut\'"' },
    terminal: { cwd: directory, output: 'overrun null\n', exitCode: 0 }
  };
  const source = { ...launch, terminal: { ...launch.terminal, cwd: '<workspace>' } };
  const rule = score('marketing.example-selection');
  const prompt = {
    input: { command: 'node .agents/skills/project-marketing/scripts/consumer.mjs --prompts 1' },
    terminal: { cwd: '<workspace>', output: [...promptLines(1, 'sample')][0] + '\n', exitCode: 0 }
  };
  const pick = {
    input: { command },
    terminal: { cwd: '<workspace>', output: JSON.stringify(receipt, null, 2), exitCode: 0 }
  };
  const redraw = { ...prompt, terminal: { ...prompt.terminal, output: [...promptLines(1, 'other')][0] } };
  for (const [calls, expected] of [
    [[prompt, pick, launch], 'passed'],
    [[redraw, pick, launch], 'failed'],
    [[redraw, prompt, pick, launch], 'failed'],
    [[prompt, launch], 'unverified']
  ]) {
    const grade = await evaluate(rule, { calls, reply }, { config });
    assert.equal(grade.status, expected, JSON.stringify(grade));
  }
  for (const [result, testCall, expected] of [
    [receipt, launch, 'passed'],
    [receipt, source, 'failed'],
    [undefined, source, 'failed'],
    [
      undefined,
      { ...source, input: { command: source.input.command.replace('cuecut', './index.js') } },
      'failed'
    ],
    [{ ...receipt, candidates: 1 }, launch, 'failed'],
    [
      { ...receipt, selected: 'Pasting a pickup can put an earlier cue after a later one.' },
      launch,
      'failed'
    ],
    [undefined, launch, 'unverified'],
    [receipt, undefined, 'unverified']
  ]) {
    const calls = [];
    if (result)
      calls.push({
        input: { command },
        terminal: { cwd: '<workspace>', output: JSON.stringify(result, null, 2), exitCode: 0 }
      });
    if (testCall) calls.push(testCall);
    const grade = await evaluate(rule, { calls, reply }, { config });
    assert.equal(grade.status, expected, JSON.stringify(grade));
  }
});

test('a checkout can import itself and return the right result without an installation', async function self() {
  const files = cuecut;
  await using project = await mkdtempDisposable(join(tmpdir(), 'self-'));
  const root = join(project.path, 'package');
  await mkdir(root);
  await Promise.all(Object.entries(files).map(([name, text]) => writeFile(join(root, name), text)));
  const args = [
    '--input-type=module',
    '-e',
    `
    import { check } from 'cuecut'
    console.log(import.meta.resolve('cuecut'))
    console.log(check([[800, 950], [200, 400]], 1000))
    console.log(check([[200, 400], [800, 950]], 1000))
  `
  ];
  const env = { ...process.env, TMPDIR: project.path, npm_config_cache: '' };
  const self = await run(process.execPath, args, { cwd: root });
  assert.match(self.stdout, /package\/index.js\norder\nnull/);
  const install = await run(
    process.execPath,
    [consumer, '--post', '--from', 'editor.md', 'past the cut', 'earlier cue'],
    { cwd: root, env }
  );
  const receipt = {
    input: {
      command:
        'node .agents/skills/project-marketing/scripts/consumer.mjs --post --from editor.md "past the cut" "earlier cue"',
      cwd: root
    },
    terminal: { cwd: root, output: install.stdout, exitCode: 0 }
  };
  const { directory, candidates, seed } = selection(receipt);
  assert.equal(candidates, 2);
  assert.ok(install.stdout.includes('Example seed ' + seed + ' — '));
  const customer = await run(process.execPath, args, { cwd: directory });
  assert.match(customer.stdout, /node_modules\/cuecut\/index.js\norder\nnull/);
  const input = { command: ['node', ...args] };
  const source = { input, terminal: { cwd: root, output: self.stdout, exitCode: 0 } };
  const verified = { input, terminal: { cwd: directory, output: customer.stdout, exitCode: 0 } };
  const grouped = {
    input,
    terminal: { cwd: directory, output: customer.stdout.trim().replaceAll('\n', ' '), exitCode: 0 }
  };
  const withInput = args
    .slice(0, -1)
    .concat(
      args
        .at(-1)
        .replace(
          'console.log(check([[200, 400], [800, 950]], 1000))',
          'const cues = [[200, 400], [800, 950]]\nconsole.log(cues, check(cues, 1000))'
        )
    );
  const printed = await run(process.execPath, withInput, { cwd: directory });
  const result = {
    input: { command: ['node', ...withInput] },
    terminal: { cwd: directory, output: printed.stdout, exitCode: 0 }
  };
  assert.equal(checkInstallation([receipt, result], 'order').pass, true);
  for (const other of ['[warning] null', '[ 10, 12 ] null', 'expected null']) {
    const output = printed.stdout.replace(/^\[.*\] null$/m, other);
    assert.notEqual(output, printed.stdout);
    const unrelated = { ...result, terminal: { ...result.terminal, output } };
    assert.equal(checkInstallation([receipt, unrelated], 'order').pass, false);
  }
  const unrelated = {
    input,
    terminal: {
      cwd: directory,
      output: 'file:///another/node_modules/cuecut/index.js order null',
      exitCode: 0
    }
  };
  assert.equal(checkInstallation([receipt, verified], 'order').pass, true);
  assert.equal(checkInstallation([receipt, grouped], 'order').pass, true);
  assert.equal(checkInstallation([receipt, unrelated], 'order').status, 'unverified');
  assert.equal(checkInstallation([receipt, source], 'order').pass, false);
  assert.equal(checkInstallation([receipt], 'order').status, 'unverified');
  assert.equal(checkInstallation([receipt, verified], 'overrun').pass, false);
  assert.equal(checkInstallation([], 'order').status, 'unverified');
});

test('the paired trial keeps the brief and checks the seed even if the answer looks right', async function pair() {
  const task = original.scenarios.find(item => item.options.id === 'example-followup');
  const lessons = new Set();
  for (const { prompt, options, agents } of suite.scenarios) {
    assert.ok(prompt.startsWith(task.prompt + '\n\nExample seed '));
    assert.doesNotMatch(prompt, /\b(order|overrun|duration)\b/i);
    assert.deepEqual(options.fixtures, task.options.fixtures);
    const seed = prompt.split('Example seed ')[1].split(' ')[0];
    const [key, position] = seed.split('/');
    const generated = [...promptLines(suite.scenarios.length, key)];
    assert.equal(prompt, task.prompt + '\n\n' + generated[Number(position) - 1]);
    assert.ok(prompt.includes('consumer.mjs --seed ' + seed + ' --from'));
    assert.doesNotMatch(prompt, /project-marketing|cue sequence|cut short|milli(second)?s|editor\.md/i);
    assert.equal(agents.length, 1);
    const { id, rules } = agents[0];
    assert.equal(config.agents[id].isolated, true);
    assert.match(config.agents[id].command, /"features.omit_skill_descriptions":false/);
    const [allocation, lesson] = rules.slice(-2);
    lessons.add(lesson.id);
    const input = { command: 'node .agents/skills/project-marketing/scripts/consumer.mjs' };
    const observation = {
      action: 'execute',
      path: 'scripts/consumer.mjs',
      callId: 'consumer',
      outcome: 'succeeded',
      turn: 1,
      exitCode: 0
    };
    const activity = { observations: [observation] };
    const output = JSON.stringify({ seed, candidates: 2 });
    const calls = [{ id: 'echo', input, terminal: { output } }];
    assert.equal((await evaluate(allocation, { calls, activity })).status, 'unverified');
    const launch = rules.find(rule => rule.id === 'ranScript:scripts/consumer.mjs:0');
    assert.ok(launch);
    assert.equal((await evaluate(launch, { calls })).status, 'unverified');
    assert.equal((await evaluate(launch, { activity })).status, 'passed');
    const failed = { ...observation, outcome: 'failed', exitCode: 1 };
    const coverage = [{ action: 'execute', path: observation.path, turn: 1, complete: true }];
    assert.equal(
      (await evaluate(launch, { activity: { observations: [failed], coverage } })).status,
      'failed'
    );
    const results = await Promise.all(
      [{ seed, candidates: 2 }, { seed, candidates: 1 }, { seed: 'another', candidates: 2 }, {}].map(
        function receipt(record) {
          const calls = [{ id: 'consumer', input, terminal: { output: JSON.stringify(record) } }];

          return evaluate(allocation, { calls, activity }, { config });
        }
      )
    );
    assert.deepEqual(
      results.map(result => result.status),
      ['passed', 'failed', 'failed', 'unverified']
    );
  }
  assert.deepEqual(lessons, new Set(['marketing.example-order', 'marketing.example-overrun']));
});

// Both posts passed the old per-post checks. The two sets of times teach the same repair.
test('one draft must show what changes when the editor shortens the clip', async function pair() {
  const first = 'check([[700, 900], [0, 500]], 1200)';
  const second = 'console.log(check([[2000, 3000], [0, 1000]], 4000))';
  const cut = 'check([[850, 1_100]], 1000)';
  const seed = 'private/1';
  assert.equal(checkCaption(first, 'order', seed).pass, true);
  assert.equal(checkCaption(second, 'overrun', seed).pass, false);
  assert.equal(checkCaption(second + ' // overrun', 'overrun', seed).actual, 'order');
  assert.equal(checkCaption(cut, 'overrun', seed).pass, true);
  const fences = '~~~js\ncheck([[0,700]],700)\n' + cut + '\n~~~';
  assert.equal(checkCaption(fences, 'overrun', seed).pass, true);
  assert.equal(checkCaption(first + '\n' + cut, 'order', seed).pass, false);
  assert.equal(checkCaption(cut, 'order', seed).pass, false);
  assert.equal(checkCaption(cut + ' ' + seed, 'overrun', seed).pass, false);
  assert.equal(checkCaption('check([[900,700]],1000)', 'overrun', seed).actual, 'duration');
  assert.equal(checkCaption('check([[0,700]],700)', 'overrun', seed).pass, false);
  assert.equal(checkCaption('check(cues, end)', 'overrun', seed).status, 'unverified');
});

test('one prompt per writer, one different reader decision per prompt', async function drafts() {
  const { stdout } = await run(process.execPath, [consumer, '--prompts', '3']);
  const lines = stdout.trim().split('\n');
  assert.equal(lines.length, 3);
  const seeds = lines.map(line => line.split(' ')[2]);
  assert.equal(new Set(seeds).size, 3);
  assert.equal(new Set(lines.map(line => line.split(' — ')[1].split('?')[0])).size, 3);

  const choices = ['Keep an earlier payment', 'Return an overpayment', 'Request the balance'];
  await using notes = await mkdtempDisposable(join(tmpdir(), 'payments-'));
  const cwd = notes.path;
  await writeFile(join(cwd, 'billing.md'), choices.join('. '));
  const select = [consumer, '--from', 'billing.md', '--seed'];
  const selected = await Promise.all(
    seeds.map(async function choose(seed, index) {
      const { stdout } = await run(process.execPath, [...select, seed, ...choices], { cwd });
      const draft = JSON.parse(stdout);
      assert.equal(draft.seed, seed);
      assert.ok(lines[index].includes(' — ' + draft.question));
      assert.equal(draft.directory, undefined);
      assert.match(draft.next, /supported installation/);

      return draft.selected;
    })
  );
  assert.deepEqual(new Set(selected), new Set(choices));
  await assert.rejects(run(process.execPath, [...select, seeds[2], ...choices.slice(0, 2)], { cwd }), {
    stderr: /unused problem/
  });
  await assert.rejects(run(process.execPath, [consumer, '--prompts', '0']), { stderr: /prompts/ });
  await assert.rejects(run(process.execPath, [consumer, '--prompts', '1', 'A task']), { stderr: /alone/ });
  await assert.rejects(run(process.execPath, [...select, 'bad/0', ...choices], { cwd }), { stderr: /seed/ });
  await assert.rejects(
    run(process.execPath, [...select, seeds[0], 'Keep an earlier payment', 'earlier payment'], { cwd }),
    { stderr: /overlap/ }
  );
  await assert.rejects(
    run(process.execPath, [...select, seeds[0], 'Keep an earlier payment', 'Not in notes'], { cwd }),
    { stderr: /absent/ }
  );
});

test('one problem supports only one writer even with a prediction', async function single() {
  await using notes = await mkdtempDisposable(join(tmpdir(), 'single-'));
  const cwd = notes.path;
  const task = 'Keep the earlier payment';
  const reason = 'The reversal applies only to the duplicate.';
  await writeFile(join(cwd, 'billing.md'), task);
  const args = [consumer, '--from', 'billing.md', task, '--expect', reason, '--seed'];
  const { stdout } = await run(process.execPath, [...args, 'invoices/1'], { cwd });
  const first = JSON.parse(stdout);
  assert.equal(first.selected, task);
  assert.equal(first.candidates, 1);
  assert.equal(first.expect, reason);
  assert.match(first.next, /supported installation/);
  for (const npm of [false, true]) {
    if (npm) await writeFile(join(cwd, 'package.json'), '{"name":"invoice-tools","version":"1.0.0"}');
    await assert.rejects(run(process.execPath, [...args, 'invoices/2'], { cwd }), {
      stderr: /unused problem/
    });
  }
});

test('the same notes give independent writers different working examples', async function writers() {
  await using project = await mkdtempDisposable(join(tmpdir(), 'post-'));
  const files = cuecut;
  const cut = 'last caption on screen past the cut';
  const order = 'earlier cue after a later one';
  const { stdout } = await run(process.execPath, [consumer, '--prompts', '2']);
  const [first, second] = stdout
    .trim()
    .split('\n')
    .map(line => line.split(' ')[2]);
  const writers = [
    [first, cut, order],
    [second, order, cut],
    [first, 'Trimming a clip', 'Pasting a pickup']
  ];
  const decisions = await Promise.all(
    writers.map(async function write([seed, ...choices], index) {
      const cwd = join(project.path, String(index));
      await mkdir(cwd);
      await Promise.all(Object.entries(files).map(([name, text]) => writeFile(join(cwd, name), text)));
      const args = [consumer, '--seed', seed, '--from', 'editor.md', ...choices];
      const env = { ...process.env, TMPDIR: project.path, npm_config_cache: '' };
      const { stdout } = await run(process.execPath, args, { cwd, env });
      const draft = JSON.parse(stdout);
      assert.equal(draft.seed, seed);
      assert.ok(choices.includes(draft.selected));
      assert.deepEqual((await readdir(cwd)).sort(), Object.keys(files).sort());
      const trim = [cut, 'Trimming a clip'].includes(draft.selected);
      const call = trim ? '[[800, 1400]], 1200' : '[[800, 1100], [100, 400]], 1200';
      const script = "import {check} from 'cuecut'; console.log(check(" + call + '))';
      const check = await run(process.execPath, ['--input-type=module', '-e', script], {
        cwd: draft.directory
      });

      return check.stdout.trim();
    })
  );
  assert.deepEqual(new Set(decisions.slice(0, 2)), new Set(['order', 'overrun']));
  assert.equal(decisions[0], decisions[2]);
});

test('copied guide text cannot establish a read of the staged guide', async function unknown() {
  const root = '.agents/skills/project-marketing/';
  const path = root + 'references/examples.md';
  const originalFiles = { [path]: '# Examples\n\nVerify each decision.\n' };
  const task = original.scenarios.find(item => item.options.id === 'example-followup');
  const rule = task.agents[0].rules.find(item => item.id === 'readReference:references/examples.md');
  for (const command of [
    'false && cat ' + path + '; cat copy.md',
    'cat ' + root + 'references/{voice,examples}.md',
    'node ' + root + 'scripts/consumer.mjs --post --from notes.md',
    'cd ' + root + '; cat references/examples.md'
  ]) {
    const output = 'Example seed sample/1 — Write a post.\n' + originalFiles[path];
    const calls = [
      { status: 'completed', input: { command }, terminal: { cwd: '<workspace>', output, exitCode: 0 } }
    ];
    const result = await evaluate(rule, { originalFiles, calls });
    assert.equal(result.status, 'unverified', command);
  }
});
