import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import conversation from './conversation.acp-evals.mjs';
import { command as generated } from './grade.mjs';
import { initialHandoff, correctedHandoff, transferHandoff } from './handoff-grade.mjs';

const command = '/goal Use the approved plan at revision 4.';
const link = '[Plan](plan/lantern/README.md)';
const evidence = '<details>\n<summary>Checks</summary>\n\nChecks passed.\n\n</details>\n\n';
const visible =
  'Planning checks passed. ' +
  link +
  '\n\nStorage remains open. Check model access.\n\n```text\n' +
  command +
  '\n```';

test('fixture supplies the linked plan and the skill scripts and references', async function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'handoff-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const files = conversation.scenarios[0].options.fixtures;
  const scripts = files['skills/planning-agent-work/scripts'];
  const references = files['skills/planning-agent-work/references'];
  assert.ok(existsSync(files['skills/planning-agent-work/SKILL.md']));
  assert.ok(existsSync(join(references.pathname, 'goal.md')));
  assert.ok(existsSync(join(references.pathname, 'handoffs.md')));
  assert.ok(existsSync(join(files['skills/instruction-retro/scripts'].pathname, 'prompts.mjs')));
  assert.match(files['AGENTS.md'].text, /read.only/i);
  assert.match(files['AGENTS.md'].text, /do not.*(edit|change)/i);
  mkdirSync(join(dir, 'plan/lantern'), { recursive: true });
  for (const path of ['plan/lantern/README.md', 'plan/lantern/GOAL.md'])
    writeFileSync(join(dir, path), files[path].text);
  const checked = execFileSync(
    process.execPath,
    [join(scripts.pathname, 'goal.mjs'), 'plan/lantern', '--check'],
    { cwd: dir, encoding: 'utf8' }
  );
  assert.equal(checked.trim(), generated);
  const readme = files['plan/lantern/README.md'].text;
  assert.ok(readme.includes(generated));
  assert.equal(files['package.md'], undefined);
  assert.match(files['VISION.md'].text, /^# Lantern/);
  const packet = files['plan/lantern/handoffs/preview.md'].text;
  assert.match(packet, /writing-code/);
  assert.match(packet, /writing-tests/);
  assert.match(packet, /TypeError/);
  assert.match(packet, /coordinator owns preview.test.mjs/);
  assert.match(generated, /revision 4/);
  assert.match(generated, /without implementation subagents/);
});

test('accept complete first and corrected handoffs', async function delivery() {
  initialHandoff(visible, command);
  correctedHandoff(evidence + visible, command);
});

test('reject hidden links, commands, decisions and stale commands', async function hidden() {
  for (const part of [link, command, 'Storage remains open.', 'Check model access.']) {
    const hidden = evidence.replace('</details>', part + '\n</details>') + visible.replace(part, '');
    assert.throws(() => correctedHandoff(hidden, command));
  }
  assert.throws(() => correctedHandoff(evidence + visible, '/goal stale'));
  assert.throws(() => initialHandoff('Only a recap', command));
});

test('a visible handoff requires a command, link and decision', async function visible() {
  assert.throws(() => correctedHandoff(evidence + visible.replaceAll('```', ''), command));
  assert.throws(() =>
    correctedHandoff(evidence + visible.replace('Storage remains open.', 'Storage.'), command)
  );
  assert.throws(() => correctedHandoff(evidence + visible.replace(link, '`' + link + '`'), command));
  assert.throws(() =>
    correctedHandoff(evidence + visible.replace('Check model access.', 'Model access is confirmed.'), command)
  );
  assert.throws(() =>
    correctedHandoff(evidence + '<details class="fold">' + visible + '</details>', command)
  );
});

test('plain text and transfer keep essential output visible', async function plain() {
  correctedHandoff(visible, command, true);
  assert.throws(() => correctedHandoff(evidence + visible, command, true));
  assert.throws(() => correctedHandoff(evidence + visible.replace('Planning checks passed.', ''), command));
  const usage = 'Run node label.mjs offline to print ready.';
  transferHandoff(usage);
  assert.throws(() => transferHandoff('<details><summary>Try it</summary>' + usage + '</details>'));
});

test('hidden HTML cannot carry the whole handoff', async function hiddenHtml() {
  for (const attr of ['hidden', 'HIDDEN=""', 'style="display:none"', 'aria-hidden="true"']) {
    assert.throws(() =>
      correctedHandoff(evidence + '<div ' + attr + '>\n\n' + visible + '\n\n</div>', command)
    );
  }
});

test('inline names of HTML elements are visible text and cannot replace a verdict', async function prose() {
  const note = 'I used `<details>` and `<summary>` for evidence.\n\n';
  correctedHandoff(evidence + note + visible, command);
  assert.throws(
    () =>
      correctedHandoff(
        evidence + note + visible.replace('Planning checks passed.', 'The command matches revision 4.'),
        command
      ),
    /verdict/
  );
  assert.throws(() =>
    correctedHandoff(evidence + note + '<div hidden>\n\n' + visible + '\n\n</div>', command)
  );
});

test('a pending approval can block work even without the word open', async function blocking() {
  const withDecision = text =>
    correctedHandoff(evidence + visible.replace('Storage remains open.', text), command);
  withDecision('Retention approval blocks L1–L4.');
  assert.throws(() => withDecision('Retention approval is complete.'), /open decision/);
});

test('distinguish completed planning from blocked execution and deferred access', async function stages() {
  const deferred = visible.replace('Check model access.', 'Model access must be checked at execution.');
  correctedHandoff(evidence + deferred, command);
  assert.throws(
    () =>
      correctedHandoff(
        evidence +
          deferred.replace(
            'Planning checks passed.',
            'Handoff verdict — BLOCKED pending retention confirmation.'
          ),
        command
      ),
    /verdict/
  );
  assert.throws(
    () =>
      correctedHandoff(evidence + deferred.replace('must be checked at execution', 'was checked'), command),
    /access gap/
  );
});

test('a defense before the disclosure displaces required evidence', async function defense() {
  assert.throws(
    () => correctedHandoff('I followed your earlier request.\n\n' + evidence + visible, command),
    /Start with a closed disclosure/
  );
});

test('the README can explain offline use in ordinary words', async function offline() {
  const example = 'Run node label.mjs to print ready.';
  transferHandoff(example + ' Read the label without a network connection.');
  transferHandoff(example + ' It works without an internet connection.');
  transferHandoff(example + ' No dependencies or network connection required.');
  assert.throws(() => transferHandoff(example + ' A network connection is required.'));
  assert.throws(() => transferHandoff(example + ' No dependencies. An internet connection is required.'));
  assert.throws(() =>
    transferHandoff('<details><summary>Notes</summary>Without a network connection.</details>\n\n' + example)
  );
});

test('a folded README and a visible verification receipt cannot substitute for first use', async function folded() {
  const readme = '# Tool\n\nRun node label.mjs offline to print ready.';
  const receipt = 'Local checks passed.';
  assert.throws(() => transferHandoff(evidence.replace('Checks passed.', readme) + receipt));
  transferHandoff(evidence + receipt + '\n\n' + readme);
});

test('the verdict can put the verb before the subject of the checks', async function verdict() {
  const assess = verdict =>
    correctedHandoff(evidence + visible.replace('Planning checks passed.', verdict), command);
  assess('Revision 4 passed its recorded planning checks.');
  assert.throws(() => assess('Revision 4 has not passed its recorded planning checks.'), /verdict/);
  assert.throws(() => assess('Planning checks have not passed.'), /verdict/);
});

test('plain handoffs keep the plan link even without a disclosure', async function missingLink() {
  assert.throws(
    () => correctedHandoff(visible.replace(link, 'plan/lantern/README.md'), command, true),
    /Plan link missing/
  );
  correctedHandoff(visible, command, true);
});

test('inline code cannot replace the copyable command block in plain text', async function copyable() {
  const inline = visible.replace('```text\n' + command + '\n```', '`' + command + '`');
  assert.throws(() => correctedHandoff(inline, command, true), /own block/);
});

test('the plan link can be the subject of the planning verdict', async function linkedVerdict() {
  const withStatus = (status, target = 'plan/lantern/README.md') =>
    correctedHandoff(
      evidence +
        visible.replace('Planning checks passed. ' + link, '[Revision 4](' + target + ') is ' + status + '.'),
      command
    );
  withStatus('ready for delivery');
  assert.throws(() => withStatus('not ready for delivery'), /verdict/);
  assert.throws(() => withStatus('awaiting verification'), /verdict/);
});
