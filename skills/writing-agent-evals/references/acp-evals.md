# Write a suite with acp-evals

Use the project's installed CLI. Review the config, suites and dependencies before planning. Replay runs local scores with your permissions. Keep `.acp-evals/`, plans, bundles and reports private.

## Connect the cases

Look for `acp-evals.config.mjs` and `*.acp-evals.mjs` entries first. The runner also accepts `.js` and `.ts`. Extend the existing suite and reuse its aliases. A nested config starts a separate project. Select it with `--cwd DIR`.

For a new project, use Node.js 24 and run `npm install -D acp-evals@3` if permitted. Save this example as `acp-evals.config.mjs` at the root. Use the approved adapter, model IDs and limits. Planning needs no login. An isolated Codex profile can use the current sign-in and still reach host resources.

```js
import { defineConfig } from 'acp-evals';

const codex = { harness: 'codex', command: 'codex-acp', isolated: true, reasoning: 'high' };

export default defineConfig({
  agents: {
    luna: { ...codex, model: 'gpt-6-luna' },
    astra: { ...codex, model: 'gpt-6.3-astra' }
  },
  budget: { sessions: 2, concurrency: 2, retries: 0 },
  taskBudget: { sessions: 2, concurrency: 2 }
});
```

Put the skill in `skills/my-skill/SKILL.md`. Suppose it formats dates. The first request needs the skill. The second asks for the weekday. Save this file as `skills/my-skill/evals/cases.acp-evals.mjs`.

```js
import { agent, defineScore, scenario, skill } from 'acp-evals';
import { skillUsed } from 'acp-evals/scorers';

const agents = ['luna', 'astra'];

export const date = defineScore('date alone', ({ reply }) => reply === null
  ? { status: 'unverified', reason: 'Missing reply' }
  : reply.trim() === '2028-03-02');

export const weekday = defineScore('weekday alone', ({ reply }) => reply === null
  ? { status: 'unverified', reason: 'Missing reply' }
  : /^thursday[.!]?$/i.test(reply.trim()));

export default skill('../SKILL.md', [
  scenario('Use ISO format for 2 March 2028. Return only the date.', { id: 'format' },
    agent.each(agents, [skillUsed(true), date])),
  scenario('What weekday was 2 March 2028? Give only the day.', { id: 'weekday' },
    agent.each(agents, [skillUsed(false), weekday]))
]);
```

A substring match would accept a sentence containing the date. Each task here requires the answer alone. Use the same rule for every model. Keep the rubric and tests outside the staged files.

Preview with `npx acp-evals skills/my-skill/evals/cases.acp-evals.mjs --plan --format json`. With no recordings, two cases on two aliases need four sessions. The example allows two across aliases. A successful plan can show `budget.blocked`. Check each trial's prompts, staged files, model, condition, repeat and scores. Narrow the selection before any authorized recording.

## Choose a comparison

- **Skill discovery.** `skill('../SKILL.md', scenarios)` defaults to `discovery`. A positive case requires a read. A bypass needs the same installation and a nearby request. A nonblank reply can pass `hasText()` with a wrong answer. Check the actual outcome separately.
- **Effect of installation.** Set `conditions: ['absent', 'discovery']` on the scenario. Apply the same task rules to both. Limit `skillUsed` and skill resource checks to installed conditions with `when`. For a required read on direct invocation, add `explicit` to both lists. It changes the first prompt. Keep it out of bypass trials.
- **Repository instructions.** Use `instructions('./AGENTS.md', scenarios)` from `acp-evals`. It stages the file by basename and defaults to `present`. Set `conditions: ['absent', 'present']` to add a control. Use `readFixture('AGENTS.md', { when: ['present'] })` only if an observable read is required. A host can supply instructions at startup.
- **One new instruction.** An absent control removes the whole file. To test a single line, stage each revision as `AGENTS.md` in a separate `present` trial. Keep existing guidance, installed skills and fixtures fixed. For a withdrawal check, capture a separate attempt after removing the line. Replaying the original control cannot prove a reversal.
- **Participant inputs.** Set `fixtures` on the scenario. Use `{ 'map.txt': { text: 'North gate closed.' } }` for literal text or `{ 'map.txt': './inputs/map.txt' }` for a source file relative to the suite. To vary the evidence, give the same prompt different IDs and fixtures. For a skill, use `skill('../SKILL.md', { resources: ['references', 'scripts/check.mjs'] }, scenarios)` to limit the installed files. An empty list stages only `SKILL.md`. A missing resource can disappear silently. Check the manifest and what the host supplies.
- **Conversation.** Pass an array of prompts to one `scenario`. For example, use `scenario(['Draft a note for Monday.', 'Move it to Friday.'], { id: 'correction' }, targets)`. Score each reply with a separate rule. Use `promptFile('./request.txt')` for a prompt on disk. Set `repeats` on the scenario for independent samples. `--repeat 1` selects the first sample. Additional scores on the same target add no sessions.

## Choose evidence for each score

Use rules from `acp-evals/scorers` first. Check each requirement separately.

| Decision | Evidence |
| --- | --- |
| Did the agent consult the right material? | `skillUsed(true)`, `readReference('references/policy.md')` or `readFixture('map.txt')`. A confirmed bypass needs `skillUsed(false)` or `{ expected: false }` for a file. Leave `completeReadCoverage` off unless the adapter captures every relevant read on every turn. |
| Did it run the required check? | `ranScript('scripts/check.mjs', { exitCode: 0 })` needs an observed launch. Use `activity.observations` for skill paths and `activity.workspace` for staged inputs. Inspect events for order. An outer shell exit cannot confirm each command. |
| Did the agent deliver the right file? | `exists('receipt.md')` accepts an empty regular file. `hasText({ file: 'receipt.md', includes: ['EUR'] })` tests literal text. `onlyChanges(['receipt.md'])` restricts net changes but allows deletion. Use `unchanged('input.csv')` for an original file. Inspect `calls` and `events` for actions later undone. |
| Did a program exit as expected? | Use `exits(0)` in a verifier for success or `exits(1)` for a required failure. Check the output too when a crash could have the same exit code. |
| How many calls did it take? | Wrap `toolCalls()` in `defineScore('at most five calls', toolCalls(), { max: 5, unit: 'calls' })`. Use `reportOnly: true` without a bound to report the count. |
| Did the correction work? | Inspect `turns[i].prompt`, `turns[i].reply` and `turns[i].calls`. Top-level `reply` is the last reply. A null reply has no reliable boundary. The workspace shows the final state only. |

Use `defineScore(label, fn, options)` from `acp-evals` for a project rule. Pass the definition directly or register it in the config's `scores` and select `score(id)`. Keep IDs stable. Return a boolean for a requirement. Give numeric scores a `min`, `max` or `reportOnly: true`. Throwing or omitting a return signals a grader error.

Use `file` for one required text file. For multiple files, use `await readText(workspace, path)`, `readJson` or `readBytes` from `acp-evals`. Read initial inputs from `original`. Check the reader's `status` before using `value`. Fail a missing required file. Return `{ status: 'unverified', reason }` for unavailable evidence.

Save this test at the project root as `date.test.mjs`. Run `node --test date.test.mjs`. Import the scores used by the suite so the tests check the rules that grade the agent.

```js
import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluate } from 'acp-evals/testing';
import { date, weekday } from './skills/my-skill/evals/cases.acp-evals.mjs';

test('require the answer alone on both routes', async function answers() {
  for (const [rule, reply, expected] of [
    [date, '2028-03-02\n', 'passed'],
    [date, 'Use 2028-03-02.', 'failed'],
    [weekday, 'Thursday.', 'passed'],
    [weekday, 'Friday', 'failed'],
    [weekday, null, 'unverified']
  ]) {
    assert.equal((await evaluate(rule, { reply })).status, expected);
  }
});
```

For file scores, `evaluate(rule, { files: {} })` supplies an empty tree. Omit `files` to test unavailable evidence. Supply `originalFiles` for an input tree. A condition excluded by `when` returns `undefined`.

## Verify a submitted program

Never run a submission on the grader host. Register `defineVerifier('syntax', { base: 'final', command: ['node', '--check', 'review.mjs'], timeoutMs: 5000 }, [exits(0)])` in the config's `verifiers`. Import `defineVerifier` and `verify` from `acp-evals` and `exits` from `acp-evals/scorers`. Use `verify('syntax')` in the suite. Syntax alone cannot establish behavior.

For a behavioral check, use a trusted `hidden` file or an `original` base with an `overlay` from the final tree. Review the inputs. A program can read the hidden check during verification. Test score logic offline with `evaluate` and `verification: { code, stdout, stderr }`. This starts no process.

Replay matching receipts first. A changed command or hidden check can need a new receipt while the agent recording still matches. Only with separate permission, a local Docker host and the runner's pinned image, add `--verify` to run missing checks. It starts no agents. Without the required evidence, report the check as unverified.
