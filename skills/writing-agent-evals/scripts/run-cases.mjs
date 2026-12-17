import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { basename, join, relative, resolve } from 'node:path';
import { parseArgs } from 'node:util';

const read = file => readFileSync(file, 'utf8');
const nonempty = s => typeof s === 'string' && s.trim().length > 0;
const safe = name => nonempty(name) && !name.split(/[\\/]/).some(s => !s || s === '..' || s === '.');
const usage = 'node run-cases.mjs SKILL_DIRECTORY [--model MODEL]\nRun the saved activation and bypass cases. Use --ci-only only when CI owns live runs.';

function validate(cases) {
  assert.ok(Array.isArray(cases), 'Expected an array of cases.');
  const prompts = new Set();
  for (const c of cases) {
    assert.ok(nonempty(c.prompt) && nonempty(c.expect) && typeof c.activate === 'boolean',
      'Each case needs prompt, expect and boolean activate.');
    assert.ok(!prompts.has(c.prompt.trim()), 'Use distinct requests.');
    prompts.add(c.prompt.trim());
    for (const key of Object.keys(c)) {
      assert.ok(['id', 'prompt', 'activate', 'expect', 'files', 'includes', 'output'].includes(key), 'Unknown field ' + key);
    }
    if (c.files !== undefined) {
      assert.ok(c.files && typeof c.files === 'object' && !Array.isArray(c.files));
      for (const [file, text] of Object.entries(c.files)) {
        assert.ok(safe(file) && typeof text === 'string', 'Expected relative fixture paths and text.');
      }
    }
    if (c.includes !== undefined) assert.ok(Array.isArray(c.includes) && c.includes.every(nonempty), 'includes must be a string array.');
    if (c.output !== undefined) assert.ok(safe(c.output), 'Expected a relative output path.');
  }
  for (const flag of [true, false]) assert.ok(cases.some(c => c.activate === flag), 'Missing activate: ' + flag);
}

function check(task, observation) {
  assert.equal(observation.read, task.activate, 'Unexpected skill read behavior.');
  assert.ok(nonempty(observation.text), 'Missing expected file or reply.');
  for (const term of task.includes ?? []) {
    assert.ok(observation.text.toLowerCase().includes(term.toLowerCase()), 'Missing ' + term);
  }
}

function offline(cases) {
  for (const task of cases) {
    const sample = { read: task.activate, text: task.includes?.join(' ') || 'example' };
    check(task, sample);
    assert.throws(() => check(task, { ...sample, read: !task.activate }));
    assert.throws(() => check(task, { ...sample, text: '' }));
    if (task.includes?.length) {
      const wrong = task.includes[0].toLowerCase() === 'x' ? 'y' : 'x';
      assert.throws(() => check(task, { ...sample, text: wrong }));
    }
  }
}

/** Read the skill evidence and delivered answer from one recorded ACP turn. */
export function observe(acp, destination, task, { result, workspace }, skill) {
  const events = read(join(result, 'events.jsonl')).trim().split('\n').map(l => JSON.parse(l).params?.update);
  const calls = acp.readToolCalls(result);
  const native = acp.skillActivation(result, { skill: destination });
  // A later command can fail after the shell has printed the instructions.
  const expected = skill.replaceAll('\r\n', '\n').trim();
  const shell = calls.some(function printedSkill(call) {
    if (call.kind !== 'execute' && call.kind !== 'read') return false;
    const output = call.lines.map(line => events[line - 1]?._meta?.terminal_output_delta?.data ?? '').join('');

    return expected.length > 0 && output.replaceAll('\r\n', '\n').includes(expected);
  });

  const last = events.findLast(e => e?.sessionUpdate === 'agent_message_chunk');
  const start = last?.messageId ? 0 : events.findLastIndex(e => e?.sessionUpdate?.startsWith('tool_call')) + 1;
  const reply = events.slice(start).filter(e => e?.sessionUpdate === 'agent_message_chunk' && e.messageId === last?.messageId)
    .map(e => e.content.text).join('');
  let text = reply;
  if (task.output) {
    const expected = join(workspace, task.output);
    text = '';
    if (existsSync(expected)) {
      const file = realpathSync(expected);
      assert.ok(safe(relative(realpathSync(workspace), file)), 'Output outside project.');
      text = read(file);
    }
  }
  return { read: native.status === 'observed' || shell, text, calls: calls.length };
}

async function live(source, cases, model, digest, skill) {
  const local = createRequire(resolve('package.json'));
  let entry;
  try { entry = local.resolve('acp-evals'); } catch { entry = import.meta.resolve('acp-evals'); }
  const acp = await import(entry);
  const dir = mkdtempSync(join(tmpdir(), 'skill-trials-'));
  const resultRoot = join(dir, 'results');
  const destination = '.agents/skills/' + basename(source);
  const observations = new Map();
  const suite = {
    id: 'skill-check', graderRevision: digest,
    configurations: [{ id: 'consumer', harness: 'codex', model, agentCommand: 'codex-acp', timeoutMs: 180000 }],
    cases: cases.map((task, index) => {
      const id = 'request-' + (index + 1);
      const fixtures = Object.fromEntries(Object.entries(task.files ?? {}).map(([file, text], i) => {
        const input = join(dir, id + '-' + i);
        writeFileSync(input, text);
        return [file, input];
      }));
      return {
        id, prompt: task.prompt, fixtures, modes: ['discovery'], instructions: { source, destination },
        checks: { 'routing and output': ctx => {
          const outcome = observe(acp, destination, task, ctx, skill);
          observations.set(id, outcome);
          check(task, outcome);
        } },
      };
    }),
  };
  console.log('Recordings ' + resultRoot);
  await acp.runSuite(suite, { resultRoot, concurrency: 2 });
  const report = acp.buildReport(resultRoot);
  assert.equal(report.rows.length, cases.length);
  for (const row of report.rows) {
    const task = cases[Number(row.case_id.split('-')[1]) - 1];
    const o = observations.get(row.case_id);
    const receipt = join(resultRoot, row.evidence, 'run.json');
    const confirmed = existsSync(receipt) ? JSON.parse(read(receipt)).model_confirmed : null;
    const ok = confirmed && row.status === 'completed' && row.graded && !row.failed && !row.grader_setup_errors && o;
    console.log(JSON.stringify({ case: row.case_id, activate: task.activate, status: row.status, model: confirmed,
      digest,
      read: o ? (o.read ? 'observed' : 'not observed') : 'unknown', calls: o?.calls,
      checks: ok ? 'pass' : 'fail', expect: task.expect, actual: o?.text.slice(0, 600),
      errors: row.execution_error || row.diagnostics }));
    if (!ok) process.exitCode = 1;
  }
  if (report.rows.some(row => /operation not permitted|permission denied/i.test(row.execution_error))) {
    console.error('The host blocked a consumer launch. If permitted, request approval for this exact command and retry it. Live checks are incomplete.');
  }
  console.log('Check meaning and actions in the recordings. Report missing read evidence as unverified.');
}

async function main() {
  const {positionals, values} = parseArgs({ allowPositionals: true, options: {
    help: { type: 'boolean' }, 'ci-only': { type: 'boolean' },
    model: { type: 'string', default: process.env.EVAL_MODEL ?? 'gpt-6.2-astra' },
  } });
  if (values.help) return console.log(usage);
  assert.equal(positionals.length, 1, usage);
  const source = realpathSync(positionals[0]);
  const skill = read(join(source, 'SKILL.md'));
  const raw = read(join(source, 'evals/cases.json'));
  const cases = JSON.parse(raw);
  const digest = createHash('sha256').update(skill).update('\0').update(raw).digest('hex');
  validate(cases);
  offline(cases);
  if (values['ci-only']) {
    console.log('Offline grader checked ' + cases.length + ' cases. Live behavior unverified. ' + digest);
  } else {
    await live(source, cases, values.model, digest, skill);
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === import.meta.filename) {
  main().catch(function failed(error) {
    console.error(error.message);
    process.exitCode = 2;
  });
}
