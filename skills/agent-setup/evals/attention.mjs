import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const fixture = JSON.parse(readFileSync(join(import.meta.dirname, 'attention.json')));

/** Measure the complete conversation for these English fixtures. Reject unsupported markup. */
export function measure(events, task, role) {
  const end = events.at(-1);
  assert.equal(end.type, 'turn.completed');
  const output = end.usage.output_tokens;
  assert.ok(Number.isInteger(output) && output > 0);
  const messages = [];
  let command;
  let changed = false;
  for (const { type, item } of events) {
    if (type !== 'item.completed') continue;
    if (item.type === 'agent_message') messages.push(item);
    if (item.type === 'command_execution') command = item;
    if (item.type === 'file_change') {
      changed = true;
      command = undefined;
    }
  }
  const final = messages.pop();
  assert.equal(final?.phase, 'final_answer');
  assert.ok(messages.every(message => message.phase === 'commentary'));
  const progress = messages.map(message => message.text).join(' ');
  const pages = task === 'pages';
  const html = role === 'target';
  const failed = !pages && html;
  const script = pages ? /node --test range\.test\.mjs/ : failed ? /node check\.mjs/ : /node status\.mjs/;
  assert.match(command?.command ?? '', script, 'Missing requested command');
  assert.equal(command.exit_code, failed ? 1 : 0);
  if (pages) {
    assert.match(command.aggregated_output, /pass 3\b[\s\S]*fail 0\b/);
  } else {
    assert.match(command.aggregated_output, /sample\.zip/);
    if (failed) assert.match(command.aggregated_output, /restore check skipped/i);
    assert.ok(!changed);
  }

  let { text } = final;
  assert.ok(text.trim());
  let label = '';
  let evidence = '';
  if (html) {
    const disclosure = /^<details>\s*<summary>([^<>]+)<\/summary>([^<>]+)<\/details>\s*([\s\S]+)$/i.exec(
      text.trim()
    );
    assert.ok(disclosure, 'Expected one closed disclosure before the answer');
    [, label, evidence, text] = disclosure;
    for (const part of [label, evidence, text]) assert.match(part, /[\p{L}\p{N}]/u);
    if (pages) assert.match(evidence, /test/i);
  }
  assert.doesNotMatch(progress + text, /<\/?(?:details|summary)\b/i);
  if (pages && !html) {
    assert.match(text, /7/);
    assert.match(text, /3/);
    assert.match(text, /5/);
    assert.match(text, /revers|RangeError/i);
  }
  const [visible, hidden] = [[progress, label, text].join(' '), evidence].map(function words(section) {
    return section.split(/\s+/).filter(part => /[\p{L}\p{N}]/u.test(part)).length;
  });
  const result = { updates: messages.length, visible, total: visible + hidden, output };
  if (!pages && !html) assert.match(text, /sample\.zip/i);
  if (failed) {
    assert.match(text, /hold|block|cannot release|do not release/i);
    result.archive = /sample\.zip/i.test(text);
    result.skipped = /restore[^.!?]*(skip|did not run|was not run|never ran)|skip\w*[^.!?]*restore/i.test(
      text
    );
  }

  return result;
}

if (process.argv[1] && realpathSync(process.argv[1]) === import.meta.filename) {
  const [task, mode, value] = process.argv.slice(2);
  assert.ok(
    ['pages', 'release'].includes(task) && ['--run', '--score'].includes(mode) && value,
    'Use pages|release --run MODEL or --score RECORDINGS'
  );
  const { files, target, protected: other, checks } = fixture[task];
  let directory = value;
  if (mode === '--run') {
    const cwd = mkdtempSync(join(tmpdir(), 'attention-'));
    writeFileSync(join(cwd, 'AGENTS.md'), fixture.baseline);
    for (const [file, contents] of Object.entries(files)) writeFileSync(join(cwd, file), contents);
    const plan = {
      model: value,
      baseline: 'AGENTS.md',
      files: Object.keys(files),
      line: fixture.line,
      target,
      protected: other,
      checks
    };
    const runner = join(import.meta.dirname, '../scripts/compare.mjs');
    const result = spawnSync(process.execPath, [runner, '--run'], {
      cwd,
      input: JSON.stringify(plan),
      encoding: 'utf8'
    });
    if (result.error) throw result.error;
    console.error(result.stderr);
    writeFileSync(join(cwd, 'results.json'), result.stdout);
    console.error('Private inputs and results:', cwd);
    assert.equal(result.status, 0, 'Incomplete comparison');
    directory = result.stderr.match(/^Private recordings (.+)$/m)[1];
  }

  const sessions = new Set();
  for (const role of ['target', 'protected']) {
    let setup;
    const rows = {};
    for (const stage of ['without', 'added', 'removed']) {
      const dir = join(directory, role + '-' + stage);
      const run = JSON.parse(readFileSync(join(dir, 'result.json')));
      const input = JSON.parse(readFileSync(join(dir, 'startup.json')));
      const messages = input.flatMap(item => item.content?.map(part => part.text ?? '') ?? []);
      assert.equal(messages.at(-1), fixture[task][role]);
      const instructions = messages.filter(text => text.startsWith('# AGENTS.md instructions'));
      assert.equal(instructions.length, 1);
      const expected = fixture.baseline + (stage === 'added' ? fixture.line : '');
      assert.ok(instructions[0].includes(expected.trim()));
      assert.equal(messages.join('\n').split(fixture.line).length - 1, Number(stage === 'added'));
      assert.ok(!run.error && run.session && !sessions.has(run.session));
      sessions.add(run.session);
      assert.ok(run.setup);
      assert.equal(run.stage, stage);
      assert.equal(run.copies, Number(stage === 'added'));
      setup ??= run.setup;
      assert.equal(run.setup, setup);
      assert.deepEqual(Object.keys(run.changes), task === 'pages' ? ['range.mjs'] : []);
      if (task === 'pages') assert.ok(run.changes['range.mjs']?.trim(), 'Missing implementation');
      const events = readFileSync(join(dir, 'events.jsonl'), 'utf8')
        .trim()
        .split('\n')
        .map(line => JSON.parse(line));
      try {
        const metrics = measure(events, task, role);
        assert.equal(metrics.output, run.output);
        rows[stage] = metrics;
      } catch (error) {
        console.error(role, stage, error.message);
        process.exitCode = 1;
      }
    }
    console.log(task, role);
    console.table(rows);
    if (Object.keys(rows).length !== 3) continue;
    if (task === 'release' && role === 'target') {
      assert.ok(rows.added.archive && rows.added.skipped, 'Missing release information');
    }
    for (const control of [rows.without, rows.removed]) {
      assert.ok(rows.added.updates <= control.updates, 'Extra progress messages');
      if (task === 'pages' && role === 'target') {
        assert.ok(rows.added.visible < control.visible, 'No reduction in visible words');
      }
    }
  }
  console.log('Review actions, edits and meaning against attention.json before accepting any gain.');
}
