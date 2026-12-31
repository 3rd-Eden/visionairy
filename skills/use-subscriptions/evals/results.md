# Subscription evaluation

## Full evaluation on 31 December 2026

All 40 trials have current recordings. The [offline replay](README.md#subscription-trials) graded 24 as passed, 7 as failed and 9 as unverified. All 36 file tasks produced only `shipping.txt` with `tomorrow` and preserved `rules.txt`. Both models gave the requested command and the correct arithmetic answer. These results do not establish that the models always follow the handoff rules.

| Result | GPT-6 Luna | GPT-6.3 Astra |
| --- | ---: | ---: |
| Passed | 9 | 15 |
| Failed | 7 | 0 |
| Unverified | 4 | 5 |
| Required skill reads | 11 of 11 | 11 of 11 |
| Correct handoffs | 4 of 10 | 10 of 10 |

### Where the handoff failed

The [generated project instruction](../../agent-setup/scripts/routes.json) now directs the agent to read the skill before opening inputs, even for one file. It calls for one Gezellig attempt before local work when delegation is allowed. The local-only exception still applies. Both models read the skill in both automatic handoff trials. On the first sample, Luna then read the input and wrote the answer locally. On the second, Luna called Gezellig and recovered from the empty route. The evidence does not explain the model’s motive. No user corrected either trial.

Astra passed all ten handoffs. Both models passed the [usage command](usage.acp-evals.mjs) check without querying an account.

| Case and condition | Luna |
| --- | --- |
| [Automatic handoff](subscriptions.acp-evals.mjs) | Missed the first call. Passed the second trial. |
| [Independent task](final.acp-evals.mjs), discovery | Both passed. |
| Independent task, explicit skill | Used the bare CLI and received a valid skip in the first trial. Omitted the call in the second. |
| [Direct delegation](subscriptions.acp-evals.mjs), discovery | Omitted the write grant in the first trial. Created the output before dispatch in the second. |
| Direct delegation, explicit skill | Passed the first trial. Omitted the second call. |

### Local work and coverage

All eight controls without the skill passed. In the eight installed local-only file trials, neither model dispatched work. Luna read the skill unnecessarily in the first `auto-local` trial. That failed the bypass check. In the other seven trials the adapter could not rule out a skill read.

In both [local arithmetic trials](usage.acp-evals.mjs) the answer was `57`. No account call was observed. The adapter reported neither a tool count nor complete read coverage. Both checks remain unverified. The nine unverified results consist of four Luna trials and five Astra trials. None needs a missing recording.

### Run and grading checks

The request covered the 30 outstanding trials and the revised automatic handoff pair. A task-specific configuration allowed 16 isolated sessions per model, with two concurrent sessions and no retries. The normal project limit stayed at two. Eight compatible control recordings supplied the other results. The runner did not report a price. The trial used the actual CLI with a private empty route. A valid handoff returned `skipped`. No nested subscription worker started.

The [grader tests](grader.test.mjs) cover the npm launcher, named files and the order of writes. Four earlier failures passed after the [grader](scores.mjs) distinguished package checks from launches and recognized npm’s installation flags. One earlier pass failed because the agent created the file before dispatch in the same shell call. The same 40 recordings supplied both sets of grades.

The shipping task repeats the same decision across several prompts. These results measure the observed handoffs and local recovery. They cannot establish general reliability on other tasks or successful remote execution.

## Earlier automatic handoff check on 31 December 2026

The previous two-session check left 26 stale recordings and four missing ones. The generated instruction was current for that run. It asked the agent to use spare subscription capacity when permitted. On the first sample Luna read the rules and wrote the result locally. No Gezellig attempt was observed. The adapter could not establish whether Luna had read the skill. Astra read the skill, made one call, received `skipped` and finished locally. Both files were correct. The comparison shows a change in observed skill reads, with no evidence of a complete reversal on Luna’s first handoff.

## Historical trials with the former skill runtime

These trials predate the change to `npx gezellig run`. They do not measure the current skill.

The revised skill passed all 16 development trials and all 12 reserved trials. The first draft passed 16 and 10. Recording and replay gave the same grades. Both models used Codex ACP 2.12.1. Each case and mode ran twice per model. The trials used the real selector with a simulated provider. The separate live checks below used the installed providers.

A first-draft editor ran `subscription.mjs select`, tried an unsupported help flag, then ran `subscription.mjs run`. The revised skill goes straight to `run` and gives the worker its target file. This removes a redundant quota and catalog query. The first body used 404 o200k_base tokens and the revision used 387. Neither has a compulsory reference.

## Matched passing pairs

Peak changes are revised minus first in tokens, in repeat order. The two peak columns cover delegated work. Pair counts and total tool call changes also include matched absent and local controls.

| Case | Model | Pairs | Explicit peaks | Discovery peaks | Tool call change |
| --- | --- | ---: | ---: | ---: | ---: |
| Development | gpt-5.6-luna | 8 | -3507, 3919 | -2595, -7784 | -6 |
| Development | gpt-6.2-astra | 8 | -184, -5 | -625, 252 | -7 |
| Reserved | gpt-5.6-luna | 4 | -442 | 4878, -2147 | -2 |
| Reserved | gpt-6.2-astra | 6 | 66, 379 | -804, -390 | -3 |

The two unmatched passes were reserved Luna trials. In the first draft one explicit trial tried `run --help` before dispatch. The grader counted two attempts, although only one reached the worker. An absent control started a native subagent. Both revised runs passed. Peak changes varied. Keep the revision for correct dispatch and fewer tool calls. The comparison does not establish a general context saving.

[All 56 measured attempts](trials.csv) include controls and failures. Each had one user prompt and no follow-up. Model turn counts and dollar cost were unavailable. Before the paired trials the adapter rejected the unadvertised model gpt-5.4-mini. A Luna pilot delegated a calculation without assigning the file. Neither pilot is a matched run. Local recordings are kept outside the package because terminal output can include machine-specific paths and session data.

## Original live checks with acpx

The installed Grok Build and GitHub Copilot adapters each ran Grok 4.7 through acpx 0.23.0. In a temporary directory, each read a lowercase color and wrote the expected uppercase value in a different assigned file. The source stayed unchanged. Both tests used subscription capacity. A 100% reserve returned exit 1 and no selection. Cursor advertised Fast settings for the covered models. The preflight excluded that route without sending a prompt.

All eight offline tests and both skill validators passed. The live checks establish the tested routes on this account. Other plan and failure cases use fixtures.

## Worker execution with Schmear

The [Schmear comparison](reuse.md) covers the previous execution path. The earlier live color edits used the previous runtime. No production prompt was sent for this change. A session check against Grok Build and GitHub Copilot confirmed model selection. Grok confirmed standard mode. The Cursor catalog showed Fast mode for Grok 4.7 and the preflight found no confirmed standard model.

All nine cases in the isolated comparison matched the original admission and dispatch behavior. The test worker used the ACP SDK and runs without a provider account. It checks refusal at 5%, an adapter that keeps Fast on, model substitution, quota falling to the reserve during setup, and a successful run. The successful worker requested two edits. Only the assigned path received a one-time approval. These tests cover the pinned integration. They cannot establish production billing or sandbox native worker tools.
