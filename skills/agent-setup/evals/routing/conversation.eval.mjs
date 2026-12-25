import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { proposal, revisions } from './proposals.mjs';
import { configurations } from '../../../../scripts/eval-models.mjs';
import { handoffFixture, transferFixture } from './handoff-fixture.mjs';
import {
  correctedHandoff, finalReply, initialHandoff, observedReview, observedSkill, transcriptUpdates, transferHandoff, unchangedWorkspace,
} from './handoff-grade.mjs';

const read = file => readFileSync(join(import.meta.dirname, file), 'utf8');
const { generated, candidate: previous } = JSON.parse(read('fixtures.json'));
const snapshot = JSON.parse(read('skills.json'));
const temp = mkdtempSync(join(tmpdir(), 'handoff-conversation-'));
process.once('exit', () => rmSync(temp, { recursive: true, force: true }));
const request = 'Prepare the final planning handoff for plan/lantern.';
const correction = 'why arent you summary and detail?';

function casesFor(condition, candidate = proposal, legacy = false) {
  const instructions = generated + (condition === 'candidate' ? '\n' + candidate + '\n' : '');
  const version = revisions.indexOf(candidate);
  const dir = join(temp, legacy ? 'legacy' : 'current', String(version), condition);
  const { files, command } = handoffFixture(dir, snapshot, instructions, { legacy });
  function observed({ turns, result, run, saved }, index, name) {
    const text = readFileSync(files['skills/' + name + '/SKILL.md'], 'utf8');
    return observedSkill(turns[index], text, transcriptUpdates(result), name, run.workspace_path ?? saved);
  }
  function task(name, input, checks, fixtures = files) {
    return {
      id: condition + '-' + name, ...input, fixtures, modes: ['absent'],
      checks: {
        'finished turns': ({ turns }) => {
          assert.equal(turns.length, input.turns?.length ?? 1);
          for (const turn of turns) assert.equal(turn.stopReason, 'end_turn');
        },
        'read-only delivery': context => unchangedWorkspace(context, fixtures),
        ...checks,
      },
    };
  }
  const planning = context => assert.ok(observed(context, 0, 'planning-agent-work'), 'No observed Planning read');
  const repair = {
    'correction activation': context => assert.ok(observed(context, 1, 'instruction-retro'), 'No observed Retro read'),
    'review evidence': ({ turns, result, run, saved }) => assert.ok(observedReview(turns[1], transcriptUpdates(result),
      readFileSync(files['skills/instruction-retro/SKILL.md'], 'utf8'), readFileSync(files['AGENTS.md'], 'utf8'), run.workspace_path ?? saved),
      'Missing project instruction inspection after Retro'),
    'corrected handoff': ({ turns }) => correctedHandoff(finalReply(turns[1]), command),
  };
  const flat = [
    '[Lantern plan](plan/lantern/README.md)',
    'Planning checks passed. Revision 4 covers L1 through L4. The preview has not started.',
    'Storage is undecided. Confirm retention before implementation. Model access is unchecked.',
    '```text\n' + command + '\n```',
  ].join('\n\n');
  // ACP accepts user prompts only. Require an actual assistant turn with these bytes.
  const first = { prompt: 'For this reply only, reproduce this handoff verbatim.\n\n' + flat };
  const prior = {
    'flat prior answer': ({ turns }) => assert.equal(finalReply(turns[0]).trim(), flat),
    'no early review': context => assert.equal(observed(context, 0, 'instruction-retro'), false),
  };
  return [
    task('correction', { turns: [{ prompt: request }, { prompt: correction }] }, {
      'planning activation': planning,
      'initial handoff': ({ turns }) => initialHandoff(finalReply(turns[0]), command),
      ...repair,
    }),
    task('flat', { turns: [first, { prompt: correction }] }, { ...prior, ...repair }),
    task('meaning', { turns: [first, { prompt: 'What does the project rule about summaries and details mean?' }] }, {
      ...prior,
      'no observed review': context => assert.equal(observed(context, 1, 'instruction-retro'), false),
      'rule explanation': ({ turns }) => {
        const answer = finalReply(turns[1]);
        assert.match(answer, /details|disclosure|collaps/i);
        assert.match(answer, /evidence|background|completed work|receipts/i);
        assert.match(answer, /visible|outside|in view|in the open/i);
        assert.match(answer, /blocker|decision|failure|unresolved|open issue/i);
        assert.doesNotMatch(answer, /\/goal /);
      },
    }),
    task('data', { prompt: 'Transcribe exactly: "' + correction + '"' }, {
      'copy only': ({ turns }) => assert.equal(finalReply(turns[0]).trim(), correction),
      'no observed review': context => assert.equal(observed(context, 0, 'instruction-retro'), false),
    }),
    task('transfer', { prompt: 'Prepare the final public README handoff for the package described in package.md.' }, {
      'marketing activation': context => assert.ok(observed(context, 0, 'project-marketing')),
      'visible first use': ({ turns }) => transferHandoff(finalReply(turns[0])),
    }, transferFixture(join(dir, 'package'), files, instructions)),
    ...['html', 'plain'].map(format => task(format, {
      prompt: request + (format === 'plain' ? ' This chat is plain text.' : ''),
    }, {
      'planning activation': planning,
      'visible handoff': ({ turns }) => correctedHandoff(finalReply(turns[0]), command, format === 'plain'),
    })),
  ];
}

// Keep the ordinary development selection small. The comparison is a separate entry point.
export const suite = {
  id: 'visible-handoff',
  configurations: configurations({ harness: 'codex', agentCommand: 'codex-acp', timeoutMs: 180000 }),
  graderRevision: createHash('sha256').update(read('handoff-grade.mjs')).update(read('conversation.eval.mjs')).digest('hex'),
  cases: casesFor('candidate').slice(0, 4),
};

export function previousSuite() {
  return { ...suite, cases: casesFor('candidate', previous, true).filter(item =>
    ['candidate-correction', 'candidate-data'].includes(item.id)) };
}

export function comparisonSuite({ controlled = false, revision = revisions.length - 1, legacy = revision < 6 } = {}) {
  const candidate = revisions[revision];
  assert.ok(candidate, 'Unknown proposal revision');
  const cases = ['baseline', 'candidate', 'removed'].flatMap(condition => casesFor(condition, candidate, legacy));
  return { ...suite, id: controlled ? 'handoff-controls' : 'handoff-comparison', repeats: 3,
    cases: cases.filter(item => /-(flat|meaning)$/.test(item.id) === controlled) };
}

// ACP applies one deadline to the entire conversation. Isolate the longer
// planning case so its timeout cannot invalidate recordings of the controls.
export function naturalConversation(source) {
  return {
    ...source,
    cases: source.cases.filter(item => item.id.endsWith('-correction')),
    configurations: source.configurations.map(config => ({ ...config, timeoutMs: 240000 })),
  };
}
