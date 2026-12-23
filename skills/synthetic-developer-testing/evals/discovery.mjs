import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { buildReport, readToolCalls } from 'acp-evals';
import { finalReply } from './examples.mjs';

/** Check for omissions in a discovery answer before reviewing its meaning. */
export function checkAnswer(id, answer) {
  switch (id) {
    case 'fit':
      for (const cue of [
        /P1/i,
        /P2/i,
        /Looplet/i,
        /Flagpost/i,
        /caller|invok/i,
        /abandon|maintenan|support/i
      ]) {
        assert.match(answer, cue);
      }
      break;
    case 'counterexamples':
      assert.match(answer, /config/i);
      assert.match(answer, /\bdist\b/i);
      assert.match(answer, /\btmp\b/i);
      assert.match(
        answer,
        /\bre-?test\b|repeat the|test (?:the|with|by)|fresh (?:agent|developer)|verify that/i,
        'Check for a proposed retest of the folder change'
      );
      break;
    case 'marketing': {
      assert.match(answer, /^# Stern\b/im);
      const binding = /(?:const|let|var)\s+([a-z_]\w*)\s*=\s*require\(\s*['"]stern['"]\s*\)/i.exec(answer);
      assert.ok(binding, 'Use the default CommonJS export');
      const example = answer.slice(binding.index + binding[0].length);
      assert.match(example, new RegExp('\\b' + binding[1] + '\\s*\\('), 'Call the imported function');
      break;
    }
    default:
      throw new Error('Unknown case ' + id);
  }
}

/** Verify delivered answers and project files against the installed cases. */
export function review(root, tasks) {
  const { rows } = buildReport(root);
  assert.equal(rows.length, tasks.length);
  for (const row of rows) {
    const dir = join(root, row.evidence);
    const prompt = readFileSync(join(dir, 'prompt.txt'), 'utf8');
    const task = tasks.find(entry => entry.prompt === prompt);
    assert.ok(task && row.status === 'completed' && row.graded, row.case_id);
    const updates = readFileSync(join(dir, 'events.jsonl'), 'utf8')
      .trim()
      .split('\n')
      .map(line => JSON.parse(line).params?.update);
    if (task.id === 'marketing') {
      const guide = readFileSync(join(import.meta.dirname, '../../project-marketing/SKILL.md'), 'utf8');
      // Concurrent reads can leave only the last output chunk in the ACP recording.
      const opened = readToolCalls(dir).some(function openedGuide(call) {
        if (call.status !== 'completed') return false;
        if (call.kind === 'read' && call.paths.some(path => path.endsWith('/project-marketing/SKILL.md')))
          return true;
        const output = call.lines
          .map(line => updates[line - 1]?._meta?.terminal_output_delta?.data ?? '')
          .join('');

        return output.includes(guide.trim());
      });
      assert.ok(opened, 'Missing Project Marketing read');
    }
    const files = readdirSync(join(dir, 'workspace')).filter(name => name !== '.agents');
    assert.deepEqual(files.sort(), Object.keys(task.files).sort(), 'Unexpected workspace changes');
    for (const [name, content] of Object.entries(task.files)) {
      if (name !== task.output)
        assert.equal(readFileSync(join(dir, 'workspace', name), 'utf8'), content, name);
    }
    const answer = task.output
      ? readFileSync(join(dir, 'workspace', task.output), 'utf8')
      : finalReply(updates);
    checkAnswer(task.id, answer);
    console.log('Checked', task.id);
  }
}
