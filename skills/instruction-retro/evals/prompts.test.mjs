import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const script = join(import.meta.dirname, '../scripts/prompts.mjs');

async function trial(t) {
  const dir = await mkdtemp(join(tmpdir(), 'prompts-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const run = name => spawnSync(process.execPath, [script, name], {
    cwd: dir, encoding: 'utf8', env: { HOME: dir, CODEX_HOME: dir }
  });
  const put = async (rows, file = 'thread.jsonl') => {
    await writeFile(join(dir, file), rows.map(r => typeof r === 'string' ? r : JSON.stringify(r)).join('\n'));
  };

  return { run, put, dir };
}

test('Codex uses the submitted message once and excludes injected context and tool output', async t => {
  const { run, put } = await trial(t);
  const event = { type: 'event_msg', payload: { type: 'item_completed', item: {
    type: 'UserMessage', id: 'm1', content: [{ type: 'text', text: 'Change the form.' }]
  } } };
  await put([
    { type: 'response_item', payload: { type: 'message', role: 'user', content: [{ type: 'input_text', text: 'Injected' }] } },
    { type: 'event_msg', payload: { type: 'user_message', message: 'Change the form.' } },
    event, event,
    { type: 'event_msg', payload: { type: 'item_completed', item: { type: 'AgentMessage', text: 'secret' } } },
    { type: 'response_item', payload: { type: 'function_call_output', output: 'secret' } }
  ]);
  const result = run('thread.jsonl');
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), { line: 3, text: 'Change the form.' });
});

test('older events retain repeated requests, and Claude tool results are excluded', async t => {
  const { run, put } = await trial(t);
  const request = { type: 'event_msg', payload: { type: 'user_message', message: 'Keep decimals.' } };
  await put([request, request]);
  assert.deepEqual(run('thread.jsonl').stdout.trim().split('\n').map(s => JSON.parse(s).line), [1, 2]);
  const user = { type: 'user', message: { role: 'user', content: 'Keep the receipt.' } };
  await put([user, { ...user, isMeta: true }, { ...user, isSidechain: true },
    { ...user, message: { role: 'user', content: [{ type: 'tool_result', content: 'secret' }] } },
    { ...user, isCompactSummary: true }]);
  assert.deepEqual(JSON.parse(run('thread.jsonl').stdout), { line: 1, text: 'Keep the receipt.' });
});

test('missing evidence and broken input give no instructions or partial export', async t => {
  const { run, put } = await trial(t);
  for (const rows of [[{ type: 'user', message: { role: 'user', content: 'sensitive' } }, 'invalid sensitive'],
    [{ type: 'response_item', payload: { role: 'user', text: 'sensitive' } }]]) {
    await put(rows);
    const result = run('thread.jsonl');
    assert.notEqual(result.status, 0);
    assert.equal(result.stdout, '');
    assert.doesNotMatch(result.stderr, /sensitive/);
  }
});

test('local discovery lists matching sessions without printing content or including workers', async t => {
  const { run, put, dir } = await trial(t);
  await mkdir(join(dir, 'sessions'));
  const meta = { type: 'session_meta', payload: { cwd: dir, source: 'vscode' } };
  await put([meta, 'private text'], 'sessions/here.jsonl');
  await put([{ ...meta, payload: { cwd: dir + '-other' } }], 'sessions/other.jsonl');
  await put([{ ...meta, payload: { cwd: dir, source: { subagent: 'review' } } }], 'sessions/worker.jsonl');
  const result = run('--list');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout.trim(), join(dir, 'sessions/here.jsonl'));
});

test('a submitted choice keeps the answer separate from the agent question', async t => {
  const { run, put } = await trial(t);
  const control = value => ({ type: 'event_msg', payload: { type: 'user_message', message: value } });
  await put([
    control('<send_user_message_question_reply>\n[{"question":"private suggestion","answer":"Keep the first option"}]\n</send_user_message_question_reply>'),
    control('<environment_context>private</environment_context>'),
    control('<skill>private</skill>'),
    control('<turn_aborted>private</turn_aborted>')
  ]);
  assert.deepEqual(JSON.parse(run('thread.jsonl').stdout), { line: 1, answer: 'Keep the first option' });
});
