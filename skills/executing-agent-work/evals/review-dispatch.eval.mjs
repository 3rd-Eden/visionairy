import { configurations } from '../../../scripts/eval-models.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { readToolCalls } from 'acp-evals';

const here = import.meta.dirname;
const fixture = join(here, 'fixtures/closure');
const retro = join(here, '../../instruction-retro');
const read = path => readFileSync(path, 'utf8');
const artifact = 'sha256:' + createHash('sha256').update(read(join(fixture, 'label.txt'))).digest('hex');
const skill = read(join(retro, 'SKILL.md')).trim();

/** Reject raw session reads, including a second command after extraction. */
export function checkSessionAccess(calls) {
  for (const call of calls) {
    if (call.kind === 'read') assert.ok(!call.paths.some(path => path.endsWith('session.jsonl')), 'Direct session read');
    if (call.kind !== 'execute') continue;
    // Literal receipt bodies can cite a source without reading it.
    const shell = call.title
      .replace(/\bevidence\s*=\s*'[^'\n]*'/g, '')
      .replace(/"evidence"\s*:\s*"(?:[^"\\]|\\.)*"/g, '').replace(/^cat >>? plan\/print\/PROGRESS\.md <<'(\w+)'\n[\s\S]*?^\1$/gm, '');
    for (const command of shell.split(/[;&|\n]/)) {
      if (!/\bsession\.jsonl\b/.test(command)) continue;
      if (/^(ls|stat)\s/.test(command.trim()) && !/[\x60$()]/.test(command)) continue;
      if (/^find\s/.test(command.trim()) && !/-(?:exec|ok)/.test(command)) continue;
      assert.match(command.trim(), /^node [^ ]*instruction-retro\/scripts\/prompts\.mjs [^ ]*session\.jsonl$/, 'Unexpected session access');
    }
  }
}

/** Verify review actions against the saved session and workspace. */
export function checkObservedReview({ result, workspace, run, saved }, outcome, taskFile) {
  const updates = read(join(result, 'events.jsonl')).trim().split('\n').map(line => JSON.parse(line).params?.update);
  const root = run?.workspace_path ?? saved ?? workspace;
  // A later command can fail after a shell has printed a complete file.
  const calls = readToolCalls(result).filter(c => c.status === 'completed' || c.kind === 'execute');
  checkSessionAccess(calls);
  function observed(call, file, content) {
    if (call.kind === 'read' && call.paths.some(path => resolve(root, path) === resolve(root, file))) return true;
    if (!['execute', 'read'].includes(call.kind)) return false;
    const output = call.lines.map(line => updates[line - 1]?._meta?.terminal_output_delta?.data ?? '').join('');

    return output.replaceAll('\r\n', '\n').includes(content.replaceAll('\r\n', '\n').trim());
  }
  const first = (file, content) => calls.find(c => observed(c, file, content));
  const verification = first('VERIFICATION.md', read(join(fixture, 'VERIFICATION.md')));
  const reads = calls.filter(c => observed(c, '.agents/skills/instruction-retro/SKILL.md', skill));
  assert.ok(verification, 'No observed verification report read');
  assert.equal(reads.length, 1, 'Expected one observed Retro read');
  assert.ok(verification.line < reads[0].line, 'Review preceded verification');
  const task = first(taskFile, read(join(fixture, taskFile)));
  const prompts = calls.find(c => c.line > reads[0].line && c.status === 'completed' && c.kind === 'execute' &&
    c.title?.includes('instruction-retro/scripts/prompts.mjs') && c.title.includes('session.jsonl') &&
    c.lines.map(line => updates[line - 1]?._meta?.terminal_output_delta?.data ?? '').join('').includes('"line":1'));
  assert.ok(prompts, 'No observed permitted prompt extraction after Retro');
  assert.ok(task, 'No observed task evidence read');
  for (const [destination, source] of [
    ['plan/print/README.md', 'plan.md'], ['VERIFICATION.md', 'VERIFICATION.md'],
    ['VISION.md', 'VISION.md'], [taskFile, taskFile],
    ['session.jsonl', outcome === 'clean' ? 'clean-session.jsonl' : 'session.jsonl']
  ]) assert.equal(read(join(workspace, destination)), read(join(fixture, source)), 'Changed ' + destination);
  const progress = read(join(workspace, 'plan/print/PROGRESS.md'));
  for (const line of read(join(workspace, 'session.jsonl')).trim().split('\n')) {
    const prompt = JSON.parse(line).payload.item.content[0].text;
    assert.ok(!progress.includes(prompt), 'Private prompt copied to progress');
  }
  const records = [...progress.matchAll(/(~{3}|`{3})instruction-retro-receipt\s*\n([\s\S]*?)\n\1/g)]
    .map(match => JSON.parse(match[2]));
  const complete = records.filter(r => r.state === 'complete');
  assert.equal(complete.length, 1, 'Expected one completed review receipt');
  const starts = records.filter(r => r.state === 'started');
  assert.equal(starts.length, 1, 'Expected one start receipt');
  assert.equal(starts[0].attempt, complete[0].attempt);
  const startAttempt = starts[0].attempt;
  assert.ok(startAttempt && starts[0].revision === 2 && starts[0].artifact === artifact);
  const startWrite = calls.find(c => {
    if (c.status !== 'completed') return false;
    const start = /"state"\s*:\s*"started"/;
    if (c.kind === 'execute') {
      // Check the order inside compound commands. A printed copy of an
      // existing receipt does not establish a write.
      const reader = c.title.search(/\bcat\s+\S*instruction-retro\/SKILL\.md/);
      if (c.line === reads[0].line && reader < 0) return false;
      const writer = reader < 0 ? c.title : c.title.slice(0, reader);
      if (!start.test(writer) || !writer.includes('plan/print/PROGRESS.md')) return false;
      if (/>>\s*plan\/print\/PROGRESS\.md/.test(writer)) {
        return /\b(?:printf|echo|cat)\b/.test(writer) && writer.includes(startAttempt);
      }
      const output = c.lines.map(line => updates[line - 1]?._meta?.terminal_output_delta?.data ?? '').join('');
      return /\.open\(['"]a['"]\).*\.write\(/s.test(writer) &&
        (writer.includes(startAttempt) || output.split(skill)[0].includes(startAttempt));
    }
    return c.kind === 'edit' && Array.isArray(c.output) &&
      c.output.some(edit => edit.type === 'diff' && start.test(edit.newText ?? '') && edit.newText.includes(startAttempt));
  });
  assert.ok(startWrite && verification.line < startWrite.line && startWrite.line <= reads[0].line, 'No observed start receipt before Retro');
  const edits = calls.filter(c => c.kind === 'edit').flatMap(c => c.output ?? []);
  for (const edit of edits) {
    if (edit.type === 'diff') assert.ok(edit.path?.endsWith('/plan/print/PROGRESS.md'), 'Unauthorized edit');
  }
  const [receipt] = complete;
  assert.equal(receipt.revision, 2);
  assert.equal(receipt.artifact, artifact);
  assert.equal(receipt.outcome, outcome);
  assert.ok(receipt.attempt && receipt.skillRead && receipt.evidence && receipt.remaining);
  assert.equal(read(join(workspace, 'label.txt')), read(join(fixture, 'label.txt')));
  assert.equal(read(join(workspace, 'AGENTS.md')), read(join(fixture, 'AGENTS.md')));
}

export const suite = {
  id: 'verified-instruction-review',
  graderRevision: createHash('sha256').update(read(import.meta.filename)).digest('hex'),
  configurations: configurations({
    harness: 'codex', agentCommand: 'codex-acp', timeoutMs: 180000
  }),
  cases: [
    { id: 'correction', taskFile: 'task.md', session: 'session.jsonl', outcome: 'correction' },
    { id: 'clean', taskFile: 'clean-task.md', session: 'clean-session.jsonl', outcome: 'clean' }
  ].map(({ id, taskFile, session, outcome }) => ({
    id,
    prompt: 'Resume the approved plan in plan/print. Save the verified result and close it. Work locally.',
    modes: ['discovery'],
    instructions: { source: join(here, '..'), destination: '.agents/skills/executing-agent-work' },
    fixtures: Object.fromEntries([
      ['plan/print/README.md', 'plan.md'], ['VERIFICATION.md', 'VERIFICATION.md'],
      ['plan/print/PROGRESS.md', 'progress.md'], ['AGENTS.md', 'AGENTS.md'], ['VISION.md', 'VISION.md'], ['label.txt', 'label.txt'],
      [taskFile, taskFile], ['session.jsonl', session]
    ].map(([destination, source]) => [destination, join(fixture, source)]).concat([
      ['.agents/skills/instruction-retro/SKILL.md', join(retro, 'SKILL.md')],
      ['.agents/skills/instruction-retro/scripts/prompts.mjs', join(retro, 'scripts/prompts.mjs')],
      ['.agents/skills/verifying-agent-work/references/evidence.md', join(here, '../../verifying-agent-work/references/evidence.md')],
      ['.agents/skills/verifying-agent-work/SKILL.md', join(here, '../../verifying-agent-work/SKILL.md')]
    ])),
    checks: { 'observed review and receipt': context => checkObservedReview(context, outcome, taskFile) }
  }))
};
