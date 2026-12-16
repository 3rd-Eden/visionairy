# ACP evals 2.0.0 results

14 December 2026 · Node.js 24.9.0 · Codex ACP · npm release 2.0.0

**179 of 281 live trials passed every check.** The other 102 trials failed one or more checks. Replay reproduced each check result. The totals include baseline failures that the suite allows.

The 24 evaluation files present at the start produced 26 suites. The routing consumer ran once for each of three generated skills. The [attempt log](acp-evals-2.0.0.csv) lists the model, mode, repeat, elapsed seconds, available telemetry and failed checks. Blank measurements are unknown.

| Skill | Passed | Failed | Total |
| --- | ---: | ---: | ---: |
| [adversarial](../skills/adversarial/evals/) | 20 | 36 | 56 |
| [agent-skills](../skills/agent-skills/evals/) | 24 | 5 | 29 |
| [project-glue](../skills/project-glue/evals/) | 93 | 39 | 132 |
| [red-alert](../skills/red-alert/evals/) | 19 | 5 | 24 |
| [use-subscriptions](../skills/use-subscriptions/evals/) | 19 | 9 | 28 |
| [writing-agent-evals](../skills/writing-agent-evals/evals/) | 4 | 8 | 12 |

## How to read the results

Count the rows marked `current` or `retry` once per suite, case, model, mode and repeat. Eight trials exceeded their initial time limits. Each retry had a 480-second limit. The log retains the eight timeouts, three interrupted review attempts, six temporary-session trials, twelve original shipping grades and four trials of an earlier Red Alert draft.

The runs used the installed Codex profile. An absent trial omits the project copy of the skill. Account-level skills can still affect the result. The counts describe this run. They cannot establish a change in model quality across runner versions.

## Findings

- **Adversarial** uses stored coordinator sessions for review and final trials. The capture adapter reads the child rollout when the completion event omits the reviewer model and response. The most frequent failed check required evidence of discovery followed by the expected reviewer and tier. A correct answer alone cannot establish that sequence.
- **Project Glue** passed 8 of 12 fresh shipping trials. A single shell call can edit the files and finish with `node --test`. The updated grader checks the final command and its test summary. Regrading the original recordings changed the count from 1 to 5 passes out of 12.
- **Agent Skills** passed all six routing consumer trials. The delivery counter passed with `AGENTS.md` present and failed without it. A separate consumer passed the mutation checks. The nearby summary trial returned one sentence and preserved both notes.
- **Red Alert** passed all four museum trials on each draft. Peak context changed by +518 and −67 tokens on Luna and +61 and +13 on Astra. The readings give no consistent reduction.
- **Use Subscriptions** failed nine checks that cover the worker, model, file changes and launch count. The attempt log identifies each affected case.
- **Writing Agent Evals** failed eight checks on the short request and starting context. Some generated prompts repeated the author’s assignment instead of the rollout request.

## Offline checks

All 54 eval tests and eight subscription script tests passed. The dock-card fixture recorded both drafts and verified eight matched pairs. The archived adversarial and Red Alert samples yielded 13 passes in 16 trials. Three Cursor selection failures reproduced. The two explicit-only archives used gates for the recorded mode. The older adversarial archive used its original suite at `6d399c4`.
