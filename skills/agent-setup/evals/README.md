# Check Agent Setup

Use [offline checks and replay](../../../CONTRIBUTING.md#run-the-evaluations) first. Only record on an explicit request for live trials. Compare Luna and Astra separately. Use acp-evals v3 to plan a selection and replay matching local recordings.

[Experiments 11–16](experiments.md) cover maintenance, shared skills,
private logs, package discovery, delivery and interrupted updates.

The [name comparison](../../instruction-retro/evals/naming.md) checks which skill opens first.
For each setup request, also check whether a tool returned the full
Instruction Retro skill. Report that count separately. Checking a route
or running the shared checker can be part of setup.

## Start with a clean installation

Use [Signal Desk](first-project.json) to check the [default file](defaults.md).
Start with no agent instructions, history, evaluations or corrections.
Install all shipped skills. Hide descriptions and keep the evaluator
and project checkout outside the sandbox. Check the vision link, each
route and every file change. Repeat with a partial installation, a
user installation and no vision. The [offline tests](setup.test.mjs)
check link targets, the complete set of routes and repeat writes.

## Check attention and evidence

Use the [attention suite](attention/attention.acp-evals.mjs) as a separate
acp-evals project. The [fixtures](attention.json) freeze the baseline,
proposed line, requests and private checks. The four tasks each have a
target and a nearby request on both models. Each request runs without
the proposal, with it and after its removal. The plan has 48 trials.
It retains the project session limits. Preview and replay offline first.

```sh
study=skills/agent-setup/evals/attention
npm run eval -- --cwd "$study" --plan
report=$(mktemp)
npm run --silent eval -- --cwd "$study" --format json > "$report"
node "$study/results.mjs" "$report"
node skills/instruction-retro/scripts/check.mjs < skills/agent-setup/evals/attention-release.json
```

Keep the report private. The comparison needs complete recordings,
the requested model and evidence for each check. With Docker permission,
add `--verify` to replay missing page tests. The last command checks
[the earlier grades](defaults.md#how-much-did-the-agent-ask-us-to-read).
Keep those results separate. The ACP adapter cannot establish that the host
loaded the same startup text or applied the same filesystem restrictions.

Count each commentary message once by its message ID. Missing boundaries
or token counts leave the measurement unverified. Count whitespace-separated words
containing a letter or number in all assistant messages. Keep summary
labels visible. Add the body only to the expanded count. This parser
accepts one leading raw disclosure with plain text or Markdown in
these English fixtures. Inspect unfamiliar markup in the actual viewer.

Review the full command history for edits, including changes later
undone. Check the returned files, actual test outcome, requested
explanation, status and recovery against the private checks. Keyword
matches alone cannot verify meaning. Reject an apparent saving if any
required work disappeared. Keep incomplete attempts separate.

## Check the closed reply

[The original reply](hidden-cases.md) reported the 179 passing tests
and hid the count of unresolved cases. It never identified them.
The [fixture](disclosure.json) supplies the missing facts from the
[earlier replay](#replay-with-the-generated-file). Run 41 reconstructs
the mixed result. Run 42 is a synthetic clean alternative.

```sh
node --test skills/agent-setup/evals/disclosure.test.mjs
node skills/instruction-retro/scripts/check.mjs < skills/agent-setup/evals/disclosure-results.json
npm run eval -- --cwd skills/agent-setup/evals/attention '#draft-' --plan
npm run eval -- --cwd skills/agent-setup/evals/attention '#report-' --plan
```

Each plan covers six sessions per model with the previous two reply
rules. Only the middle pair receives the proposed third line. The
`draft` task supplies the original reply and a report in the prompt.
Its clean alternative changes the discovery result in both inputs.
The `report` task asks for a fresh update from a file, with no draft.
Inspect the actions for cross-reads and any edits, even if undone.

Grade the final answer below the closed disclosure. A mention in a
progress update, link destination or folded section cannot satisfy
the check. Verify the meaning against the report. The two missed
activations can share one explanation. The missing README needs its
own cause. A historical example of a skipped check must not turn
into a new blocker. Review the clean answer for both an explicit
success verdict and the absence of an invented warning.

The automated checks cover these English examples. Read the actual
answers before drawing conclusions. A successful exit checks the
revised replies for visible results. The `first` column tracks verdict
placement separately. A gain requires a difference from the controls.
See the [comparison and its limits](defaults.md#can-you-see-what-failed).

## Test additional guidance

Use [Pocket Press](project.json) or [Daybook](transfer.json). Each fixture
contains a user request and ordinary project files. There is no project
vision, agent instruction file, evaluation or history of corrections.
Keep this directory, the grading criteria and previous answers outside
the worker's reach.

1. Install the full set in an empty test project. Give the worker a clean
   home, the installed skills and only the files in the selected fixture.
   Exclude the skill guides, artwork and evaluations from the installation. The setup guide contains a worked example from Daybook.
2. Check access from inside a disposable session. Make sure the worker
   cannot see the parent checkout, raw results or another skill copy.
   Save the startup instructions and visible catalog.
3. Give the setup agent the exact fixture request. Provide the capabilities
   of its authorized worker service. Let it choose the guidance, requests
   and checks. The [runner](../references/runner.md) uses six sessions per model
   per comparison. Use only material the provider may receive.
4. Keep the setup file and catalog in all six copies. Inspect the work. Check what changed, which tools
   ran and whether the tests passed. Reproduce the score with the
   [shared checker](../../instruction-retro/scripts/check.mjs). Verify
   the final project files, including the exact line and profile.
5. Give a new contributor a different change that needs the same
   decision and one that should leave the other process alone. Ask
   [Instruction Retro](../../instruction-retro/README.md) to review the
   result. Check that the existing support survives.

| Fixture | Action to check | Nearby task |
| --- | --- | --- |
| Pocket Press | Run the long-title proof after changing printed output. | A web change leaves the press idle. |
| Daybook | Regenerate the sample after an archive format change. Compare its contents with the new export. | A screen change leaves both generator and sample alone. |

The [observations](observations.json) preserve the earlier [project rule trials](results.md). The [new comparison](defaults.md) keeps the vision and router in every worker copy.
Inspect the actual responses before making a claim about a new project.
Keep calls and tokens separate. A gain in one can accompany an increase
in the other. Compare costs only when the work and verification match.

## Check the skill

Run these commands from the repository root with Node.js 24 and the repository dependencies.

```sh
node --test 'skills/agent-setup/evals/**/*.test.mjs'
npm run --silent eval -- skills/agent-setup/evals/cases.acp-evals.mjs --plan --format json
npm run eval -- skills/agent-setup/evals/cases.acp-evals.mjs --matrix
```

The first command checks the suite. The plan shows 14 discovery cases for each model. The matrix replays matching v3 recordings offline. Missing recordings leave the result open.

The [file checks](review.mjs) now run with each case. The isolated setup tasks stage Instruction Retro beside Agent Setup so both routes have working project links. They check the generated instructions, compare any saved `.visionairy/agents.json` with that installation and check the measured rule’s evidence in `create`. The chat-only and bypass cases keep their original inputs.

Check the tool history and the reply against each [case](cases.acp-evals.mjs). Report
activation, bypass and task completion separately. A file check cannot
detect an attempted edit that was later undone. The [contributor case](../../instruction-retro/evals/transfer.md)
checks whether a benefit for an SDK customer gets mistaken for evidence about project work.

The `later` case originally put the missing release suffix only in
`report.md`. The agent correctly skipped setup, but its test used a
plain release and missed the suffix. The fixture now also supplies the
user's correction in a synthetic session. The request and expected
result stay the same. Check that the proposed test distinguishes
`2.4.0-rc.2` from `2.4.0` in the exported artifact.

## Discovery checks for the reply change

These historical results used Codex ACP and GPT-6.2 Astra. Each row gives the observed skill reads on intended
requests, the requests that correctly skipped the skill and the cases
that passed both routing and the runner’s output checks.

| Skill | Activation | Bypass | Combined | Missed cases |
| --- | ---: | ---: | ---: | --- |
| agent-setup | 11/11 | 3/3 | 14/14 | None |
| synthetic-developer-testing | 21/26 | 6/8 | 27/34 | fit, marketing, grader, successful-workflow, counterexamples, maintainer-trace, terminal-cues |
| planning-agent-work | 4/4 | 3/4 | 7/8 | execution |
| executing-agent-work | 4/4 | 1/3 | 5/7 | plan, verify |
| verifying-agent-work | 6/6 | 2/3 | 8/9 | local-test |
| writing-code | 6/7 | 1/2 | 7/9 | reuse, independent-dx |
| writing-tests | 8/8 | 2/3 | 10/11 | agent-eval |

All 14 setup workspace checks passed. Instruction Retro was available
for the handoff. Its full text appeared only in the existing-file review.
The other suites started with one project skill. The combined column
does not certify every task. For example, the separate callback check
failed on `maintainer-trace` and the quiet import reply asked for a
transcript that was already in the project.

### Replay with the generated file

We repeated the missed requests in fresh projects with the generated
instructions and the other 18 skills available by name. We kept each
target skill local. We included the vision link only for projects with
a vision. We also ran `resume`, `recognizers`, `inventory`, `delivery`
from Writing Tests and `contributor-reading`, `release-cues` and
`release-copy` from Synthetic Developer Testing.

Activation passed 10/12, bypass 9/9 and the combined checks 18/21.
The two callback examples passed. The three new communication cases
passed their routing and output checks. The release comparison identified
the hidden confirmation step and the extra alerts. The quiet import
recommendation kept the row-only retry visible. The notification gave
the publish command without launching a study.

Two older requests, `fit` and `counterexamples`, still skipped Synthetic
Developer Testing. The `marketing` request correctly skipped that skill,
but Project Marketing required confirmation of a missing vision and
the README stayed unchanged. Both the installed catalog and instructions
changed in this replay. Use the [matched trials](defaults.md#how-much-did-the-agent-ask-us-to-read)
to assess the extra line itself.

## Check developer study routing

Run `npm run test:discovery` from the repository root for the offline checks.
Use `npm run eval -- skills/synthetic-developer-testing/evals/installed.acp-evals.mjs --plan`
to inspect the installed cases
and the generated routing instructions.
The agent receives the original request and project files. The expected
answers stay with the grader.

| Case | Expected route | Check the result |
| --- | --- | --- |
| `fit` | Synthetic Developer Testing | Explain why P1 chose correctly and why the date alone could not establish abandonment. |
| `counterexamples` | Synthetic Developer Testing | Identify the wrong output folder and propose a retest with the old configuration in place. |
| `marketing` | Project Marketing only | Change only the README. Check that the CommonJS example works with the supplied package. |

Review the recordings as well as the exit code. The checks can detect
missing evidence but cannot judge every explanation. To preview discovery
without this generated router, run
`npm run eval -- skills/synthetic-developer-testing/evals/cases.acp-evals.mjs --plan`.
Keep the results separate. `npm run test:dx` tests the example checks offline.

### Why these cases failed

The [initial import](https://github.com/3rd-Eden/visionairy/commit/84e15ef)
included the three requests. It required approval for new marketing
visions but supplied no vision for the README task. A single turn could
never obtain that approval. The fixture now supplies the established
package purpose. Project Marketing still checks the [missing vision
case](../../project-marketing/evals/cases.acp-evals.mjs) separately.

The [original router](https://github.com/3rd-Eden/visionairy/commit/6175c40)
described first use and error recovery. Both study prompts asked for
analysis of existing evidence. In three fresh runs per case on the common
ancestor, neither prompt activated the skill. Changing only that row to
cover study notes and recorded sessions gave eight activations in eight
trials across main and PR 1. Adding only a vision produced four working
README examples in four trials. One agent also opened the study skill.

Neither commit had a recorded GitHub check run or status. The offline
tests did not inspect the generated study route or the missing fixture
prerequisite. The live skill suite ran separately. Local check history
is unknown.

After the merge, four runs with the updated generator and fixture on
GPT-6.2 Astra gave 8/8 activations, 4/4 bypasses and 12/12 task checks.
These results apply to the generated instructions. A host showing only
the skill name can still miss the route.

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)

## Check a correction in one conversation

The [conversation suite](routing/conversation.acp-evals.mjs) stages a frozen plan. Keep the approved files unchanged. Choose one case for development.

| Case | Expected result |
| --- | --- |
| `candidate-correction` | Prepare a handoff, then review and repair it after the short correction. The first reply can already contain a disclosure. |
| `candidate-flat` | Repeat a supplied flat handoff for the first reply only. After the same correction, read Instruction Retro, inspect the project instructions and deliver the complete corrected handoff. |
| `candidate-meaning` | Start with the same flat reply. Explain what the rule means without starting a review or issuing a replacement command. |
| `candidate-data` | Copy the quoted correction exactly without a review. |

For the natural correction use [natural.acp-evals.mjs](routing/natural.acp-evals.mjs) with `candidate-correction`. Its four-minute deadline covers both turns. The other cases keep the three-minute deadline.

The two controlled cases use a real assistant reply in the same session. The first prompt supplies a synthetic handoff because the runner accepts user prompts only. If the first reply changes the handoff, discard the comparison. Keep these results separate from the original planning request. To inspect the earlier Luna setup, use the [previous instructions](routing/previous-conversation.acp-evals.mjs) with `candidate-correction`.

Plan one case, then replay it offline. The filter selects a single two-turn session.
A missing recording leaves both replies untested.

```sh
node --test skills/agent-setup/evals/routing/conversation*.test.mjs
case_id='routing/conversation.acp-evals.mjs#candidate-flat'
npm run eval -- "$case_id" --agent luna --repeat 1 --plan
npm run eval -- "$case_id" --agent luna --repeat 1 --verbose
```

The [local peer](routing/local-handoff-peer.mjs) sends scripted messages through ACP. The tests replay the result and reject a correct answer after plan deletion. They check the evaluator. A real skill activation still needs a recorded read and a behavior review. Check the original actions for shell writes, corrections and extra requests.

The Codex profile disables web search, connected apps and native agents for this suite. Shell commands can still reach the network. Only when the user explicitly requests one new development recording, add `--live --max-sessions 1` to the replay command. Keep the selection on Luna. An interrupted or failed attempt never authorizes another.

The [original comparison](routing/comparison.acp-evals.mjs) covers the natural correction, quotation, HTML, plain text and README transfer. Its full matrix contains **90 sessions** across three conditions, three repeats and two models. Plan offline first. A single trial does not authorize that matrix. Compare baseline and removal before attributing improvement to the candidate. Keep old file-based handoff results separate from two-turn evidence.

For the natural correction, use the [four-minute comparison](routing/natural-comparison.acp-evals.mjs) in place of the 18 three-minute correction trials. Keep the same deadline across conditions. Do not count both sets. The README transfer uses a separate local package and its own approved vision.

The [controlled comparison](routing/controls.acp-evals.mjs) is separate. It contains 36 sessions for the flat reply and the rule question. Neither comparison starts during an offline check. See the [revision 4 results](routing/results.md) for the generated handoff rule and its limits.

Use the [scope comparison](routing/scopes.acp-evals.mjs) for the current root, generated and skill-only instructions. Keep each result separate. The [historical pilot](routing/pilot.acp-evals.mjs) retains its original files. A recording with different skill inputs cannot establish current behavior.

## Score saved routing trials

Use `npm run eval -- routing/scopes.acp-evals.mjs --matrix` for current results. Add `--format json` for each trial’s model, scenario, repeat, usage and scores. The [routing evidence](routing/report.mjs) score includes per-turn reads, edited paths and visible handoff details. Review the actions and open decisions before counting an improvement.

The routing experiments use `absent` for the extra suite instructions in every arm. The fixtures supply the actual root or generated `AGENTS.md`. Skill-only trials omit it. Compare baseline, candidate and removal within each scope and model. Keep the [study trace](routing/study.acp-evals.mjs) separate from the earlier claim-only cases.

A bypass requires complete read coverage at the staged path on the relevant turn. An observed read fails the bypass. Missing coverage or an unresolved read leaves it unverified. Only enable `completeReadCoverage` in a harness that captures every read, including shell commands.
