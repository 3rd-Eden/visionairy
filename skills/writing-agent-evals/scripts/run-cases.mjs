import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, rmSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { basename, join, relative, resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';

const read = file => readFileSync(file, 'utf8');
const nonempty = s => typeof s === 'string' && s.trim().length > 0;
const safe = name => nonempty(name) && !name.split(/[\\/]/).some(s => !s || s === '..' || s === '.');
export const models = Object.freeze(['gpt-6-luna', 'gpt-6.3-astra']);
const usage = 'node run-cases.mjs SKILL_DIRECTORY [--plan | --iterate CASE] [--recordings DIR] [--record NEW_DIR] or --ci-only';

function validate(cases) {
  assert.ok(Array.isArray(cases), 'Expected an array of cases.');
  const prompts = new Set();
  const ids = new Set();
  for (const c of cases) {
    const conversation = c.turns !== undefined;
    if (conversation) assert.ok(c.prompt === undefined && Array.isArray(c.turns) && c.turns.length >= 2 &&
      c.turns.every(turn => turn && nonempty(turn.prompt) && Object.keys(turn).length === 1), 'Expected two or more prompt turns.');
    if (c.id !== undefined) {
      assert.ok(nonempty(c.id) && !ids.has(c.id), 'Use distinct case IDs.');
      ids.add(c.id);
    }
    assert.ok((conversation || nonempty(c.prompt)) && nonempty(c.expect) && typeof c.activate === 'boolean',
      'Each case needs prompt or turns, expect and boolean activate.');
    const key = JSON.stringify((conversation ? c.turns : [c]).map(turn => turn.prompt.trim()));
    assert.ok(!prompts.has(key), 'Use distinct requests.');
    prompts.add(key);
    for (const key of Object.keys(c)) {
      assert.ok(['id', 'prompt', 'turns', 'activate', 'expect', 'files', 'includes', 'output'].includes(key), 'Unknown field ' + key);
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

/** Read the skill evidence and delivered answer from a recorded ACP trial. */
export function observe(acp, destination, task, { result, workspace, turns }, skill) {
  const events = read(join(result, 'events.jsonl')).trim().split('\n').map(l => JSON.parse(l).params?.update);
  const calls = turns?.flatMap(turn => turn.calls) ?? acp.readToolCalls(result);
  const native = acp.skillActivation(result, { skill: destination });
  // A later command can fail after the shell has printed the instructions.
  const expected = skill.replaceAll('\r\n', '\n').trim();
  const shell = calls.some(function printedSkill(call) {
    if (call.kind !== 'execute' && call.kind !== 'read') return false;
    const output = call.lines.map(line => events[line - 1]?._meta?.terminal_output_delta?.data ?? '').join('');

    return expected.length > 0 && output.replaceAll('\r\n', '\n').includes(expected);
  });

  const final = turns?.at(-1)?.updates ?? events;
  const last = final.findLast(e => e?.sessionUpdate === 'agent_message_chunk');
  const start = last?.messageId ? 0 : final.findLastIndex(e => e?.sessionUpdate?.startsWith('tool_call')) + 1;
  const reply = final.slice(start).filter(e => e?.sessionUpdate === 'agent_message_chunk' && e.messageId === last?.messageId)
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

async function evaluate({ source, cases, model, digest, skill, resultRoot, record, dir, plan, target, baseline }) {
  const local = createRequire(resolve('package.json'));
  let entry;
  try { entry = local.resolve('acp-evals'); } catch { entry = import.meta.resolve('acp-evals'); }
  const acp = await import(entry);
  if (plan || target || cases.some(task => task.turns)) {
    assert.ok(acp.planIncremental && acp.iterateSuite, 'Install acp-evals 2.1.0 or later for conversation and iteration support.');
  }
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
        id, ...(task.turns ? { turns: task.turns } : { prompt: task.prompt }), fixtures, modes: ['discovery'], instructions: { source, destination },
        checks: { 'routing and output': ctx => {
          const outcome = observe(acp, destination, task, ctx, skill);
          observations.set(id, outcome);
          check(task, outcome);
        } },
      };
    }),
  };
  if (plan) {
    console.log(JSON.stringify(acp.planIncremental(suite, { resultRoot })));
    return;
  }
  if (target) {
    const filter = { cases: [target], models: [model] };
    const trial = await acp.iterateSuite(suite, { baseline, filter, record, resultRoot: record ? resultRoot : undefined });
    console.log(JSON.stringify(trial));
    if (trial.current) {
      const receipt = join(record ? resultRoot : baseline, trial.current.evidence, 'run.json');
      const confirmed = existsSync(receipt) && JSON.parse(read(receipt)).model_confirmed;
      if (!trial.current.passed || confirmed !== model) process.exitCode = 1;
    } else console.log('No compatible recording. New behavior unverified.');
    return;
  }
  console.log((record ? 'Recording ' : 'Replaying ') + model);
  console.log('Recordings ' + resultRoot);
  if (record) await acp.runSuite(suite, { resultRoot, concurrency: 2 });
  const report = record ? acp.buildReport(resultRoot) : await acp.replaySuite(suite, { recordings: resultRoot });
  assert.equal(report.rows.length, cases.length);
  for (const row of report.rows) {
    const task = cases[Number(row.case_id.split('-')[1]) - 1];
    const o = observations.get(row.case_id);
    const receipt = row.evidence && join(resultRoot, row.evidence, 'run.json');
    const confirmed = receipt && existsSync(receipt) ? JSON.parse(read(receipt)).model_confirmed : null;
    const ok = confirmed === model && row.status === 'completed' && row.graded && !row.failed && !row.grader_setup_errors && o;
    console.log(JSON.stringify({ case: row.case_id, activate: task.activate, status: row.status, model: confirmed,
      digest,
      read: o ? (o.read ? 'observed' : 'not observed') : 'unknown', calls: o?.calls,
      checks: ok ? 'pass' : 'fail', expect: task.expect, actual: o?.text.slice(0, 600),
      errors: row.execution_error || row.diagnostics }));
    if (!ok) process.exitCode = 1;
  }
  console.log('Check meaning and actions in the recordings. Report missing read evidence as unverified.');
}

async function main() {
  const {positionals, values} = parseArgs({ allowPositionals: true, options: {
    help: { type: 'boolean' }, 'ci-only': { type: 'boolean' },
    plan: { type: 'boolean' }, iterate: { type: 'string' }, record: { type: 'string' }, recordings: { type: 'string' },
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
  assert.ok(Object.values(values).every(v => v === true || nonempty(v)), usage);
  assert.ok(!values['ci-only'] || Object.keys(values).length === 1, usage);
  assert.ok(!values.plan || !(values.record || values.iterate), usage);
  assert.ok(!values.record || Boolean(values.recordings) === Boolean(values.iterate), usage);
  let target;
  if (values.iterate) {
    const matches = cases.map((task, i) => ({ name: task.id ?? 'request-' + (i + 1), id: 'request-' + (i + 1) }))
      .filter(task => task.name === values.iterate);
    assert.equal(matches.length, 1, 'Select one known case ID.');
    target = matches[0].id;
  }
  console.log('Offline grader checked ' + cases.length + ' cases. Live behavior unverified. ' + digest);
  if (values['ci-only']) return;
  if (target) console.log('Development trial on ' + models[0] + '. Paired validation remains separate.');
  else if (values.plan || values.record) console.log(cases.length * models.length + ' trials on ' + models.join(', '));
  if (values.plan && !values.recordings) return;

  const root = resolve(values.record ?? values.recordings ?? join('.cache', 'visionairy', basename(source)));
  if (!target && !values.record && !values.recordings && !existsSync(root)) {
    console.log('No recordings at ' + root + '. Activation, bypass and task results unverified.');
    return;
  }
  const saved = resolve(values.recordings ?? root);
  const single = (!values.record || target) && existsSync(join(saved, 'suite.json'));
  const historical = single && JSON.parse(read(join(saved, 'suite.json'))).cells[0].model;
  const targets = target ? [models[0]] : single ? [historical] : models;
  if (target && single) assert.equal(historical, models[0], 'Select a Luna baseline for development.');
  if (single && !target) console.log('Single model replay. Paired coverage unverified.');
  if (values.record) {
    assert.ok(relative(source, root).startsWith('..' + sep), 'Save recordings outside the skill.');
    if (target) {
      const parent = realpathSync(resolve(root, '..'));
      const path = relative(existsSync(saved) ? realpathSync(saved) : saved, parent);
      assert.ok(root !== saved && (path === '..' || path.startsWith('..' + sep)), 'Save iterations outside the baseline.');
    } else {
      mkdirSync(resolve(root, '..'), { recursive: true, mode: 0o700 });
      mkdirSync(root, { mode: 0o700 });
    }
  }
  const dir = mkdtempSync(join(tmpdir(), 'skill-trials-'));
  try {
    for (const model of targets) {
      const baseline = single ? saved : join(saved, model);
      const results = target && values.record ? root : baseline;
      if (!values.record && !values.plan && !target) assert.ok(existsSync(join(results, 'suite.json')), 'Missing recordings at ' + results);
      await evaluate({ source, cases, model, digest, skill, resultRoot: results, record: Boolean(values.record), dir,
        plan: values.plan, target, baseline });
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === import.meta.filename) {
  main().catch(function failed(error) {
    console.error(error.message);
    process.exitCode = 2;
  });
}
