# A real reporting change needed six repairs

17 December 2026 · [Raw request](raw.md) · [Astra handoff](handoff.md) · [All attempts](results.json) · [Usage and rates](usage.json)

[Follow-up trial with four Luna agents per build](split/README.md) · [Compare costs under the same requirements](split/README.md#compare-the-same-requirements)

[Later trial with Sol from scratch and two levels of test guidance](cases/README.md)

**Luna delivered 0 of 3 acceptable changes from the raw request and 0 of 3 with Astra's handoff.** Sol repaired all six on its first attempt. No assignment needed Astra for implementation. Each repair passed all 14 independent checks. The new regression tests from each repair caught at least one failure when we ran them against the preceding Luna code.

The [first trial](../RESULTS.md) measured a small loop with a settled contract. This trial asked a worker to change an existing library and CLI together. It tested the same request three times per route. Six submissions give us a good look at recurring mistakes on this task. They cannot establish general model capabilities.

## Cost after escalation

| Item | Raw request | With handoff |
| --- | ---: | ---: |
| One Astra planning session | $0 | $0.231673 |
| Three Luna submissions | $0.017125 | $0.018019 |
| Three Sol repairs | $0.684474 | $0.806991 |
| Astra repairs | $0 | $0 |
| **Route cost** | **$0.701598** | **$1.056683** |
| Accepted after escalation | 3/3 | 3/3 |
| **Mean per accepted result** | **$0.233866** | **$0.352228** |
| Mean combined worker time | 224 s | 264 s |

The handoff route cost **50.6% more** in this batch. We reused one handoff across its three attempts. Even with the planner cost removed, its workers cost 17.6% more. We measured no reduction in escalations. Repair times, input size and cache hits varied. We cannot assign the extra repair cost to one cause.

**The two routes together cost $1.75828.** The full experiment cost **$8.73629** through the last grading command. It included $0.00052 for a separate isolation probe and $6.97749 for the Astra coordinator. That coordinator selected the task, wrote the request and independent grader, prepared the runner, dispatched the work, reproduced failures, checked repairs and prepared the replay. Its 89 responses accounted for about 80% of the study cost. That is a strong reason to automate routine dispatch and verification.

The experiment ran for about 15 minutes. Some jobs ran in parallel. The one-time handoff took 59 seconds. Local grading took about 50 seconds across all submissions. No user intervention was needed.

We calculated USD equivalents from session usage and published standard rates for [Luna](https://developers.openai.com/api/docs/models/gpt-6-luna), [Sol](https://developers.openai.com/api/docs/models/gpt-6.2-sol) and [Astra](https://developers.openai.com/api/docs/models/gpt-6.3-astra). Actual subscription charges and quota debits were unavailable. We counted cached input at its own rate and reasoning once within output. The coordinator received 12,958,087 input tokens across its calls, including 12,873,311 cache hits. We checked the context threshold per response. No cache writes were reported. Totals exclude the earlier pilot, local compute and reporting after grading.

## What this changes for the skill

Keep the direct escalation rule. Preserve the attempted change and transfer the failed public observation. This example shows that the policy can recover an assignment. The next worker also had a partially working implementation and feedback. We cannot tell how much of the recovery came from the model change alone.

The planner already knew which command to change. What was missing was proof that the worker had used the command a customer would run. For an interface change, include a runnable acceptance check that crosses that boundary. In this case, call `report DIR --format spend`, parse stdout and compare it with the spend calculated from the saved rows. Use a retry with a known estimate. An exit code alone will miss the wrong subtotal.

For another task like this, compare starting Sol directly with starting Luna and escalating. The raw Luna attempt cost about $0.0057. The average Sol repair cost $0.2282. A fresh Sol run could cost more or less than a repair. We did not measure it here.

## Where Luna failed

| Run | Checks passed | First concrete problem in the returned work |
| --- | ---: | --- |
| [R1](patches/R1.patch) | 10/14 | Counted a $0.0042 estimate as reported spend. Registered the format on the wrong command. |
| [R2](patches/R2.patch) | 10/14 | Repeated both mistakes from R1. |
| [R3](patches/R3.patch) | 12/14 | Implemented the CLI format correctly. Still classified estimates as reported spend. |
| [H1](patches/H1.patch) | 10/14 | Dropped a bill with two currencies. Registered the format on the wrong command. |
| [H2](patches/H2.patch) | 10/14 | Used the wrong subtotal key and lost the estimate. Also missed the CLI option and reference update. |
| [H3](patches/H3.patch) | 11/14 | Passed all the library checks. The CLI still rejected the requested format. |

**Pricing.** The rate library calls an estimate `estimate`. The output field is `estimated`. All three raw attempts used the wrong name to classify the charge. The total looked correct. The report put $6.0042 under provider charges instead of separating $6 reported from $0.0042 estimated. The handoff identified both names. H2 still wrote to `estimate`, which left the estimated subtotal at zero and reduced the cost per accepted trial to $6.

**Multiple currencies.** H1 first checked for a single numeric amount. It could never reach the code for a bill with several currencies because the amount is null in that case. The report showed USD 1 and EUR 3. The correct totals were USD 5 and EUR 9.

**CLI.** The `report` and `replay` commands each declare a list of formats. Five submissions edited the list for `replay`. Even the handoff's explicit instruction to change only `report` did not prevent that mistake. Several checks can fail because of this one error. The check counts are diagnostic, not independent samples.

**Testing.** All six initial submissions passed the original five tests. None added the requested regression tests. All six also failed a functional check, so the escalation decision did not depend on missing tests. R1, R2 and H2 claimed success for an npm command that exited with status 255. We checked the recorded commands and reran the suites ourselves.

## Inspect the repairs

| Starting request | Complete change from the original release | Package tests passed after repair | Tests that failed on the prior code |
| --- | --- | ---: | ---: |
| Raw 1 | [R1S](patches/R1S.patch) | 7 | 2 |
| Raw 2 | [R2S](patches/R2S.patch) | 9 | 4 |
| Raw 3 | [R3S](patches/R3S.patch) | 7 | 1 |
| Handoff 1 | [H1S](patches/H1S.patch) | 7 | 2 |
| Handoff 2 | [H2S](patches/H2S.patch) | 8 | 3 |
| Handoff 3 | [H3S](patches/H3S.patch) | 8 | 2 |

R1S and R2S also left the extra format available on `replay`. The user request required `report` and preservation of the existing formats. We recorded that extra behavior separately. Treat these patches as experimental results. None was applied to the installed package.

## What we asked for

The project uses `acp-evals` 2.0.0. Its report already shows the cost of the latest attempt and makes some pairwise comparisons. We needed the total spend across **all attempts on selected trials**. Earlier failed attempts count. Baseline trials do not. Missing costs must remain visible. A reported zero is still a price.

I wrote the [developer request](raw.md) for this experiment. It specified the JSON interface and accounting rules, with no implementation instructions. It was not an upstream ticket. The task crossed the report builder, package exports, command-line parser, documentation and tests. The test target was a disposable copy of the actual installed package. The project dependency and working source stayed unchanged.

- **R** received the request and [common environment instructions](common.txt).
- **H** received the same request and instructions plus [Astra's handoff](handoff.md). A fresh GPT-6.3 Astra session inspected the package using [this planner request](planner.txt). We paid for that session once and reused its response unchanged.
- **S** after an ID identifies a new GPT-6.2 Sol session. It received the preceding workspace, the original assignment and the reproduced observations in [the results](results.json). The coordinator did not supply the private test suite. A further verified failure would go directly to GPT-6.3 Astra.

## How we ran it

The six initial sessions used GPT-6 Luna. Their launch order was R1, H1, H2, R2, R3, H3. Jobs could overlap. We held medium reasoning, Codex CLI 0.178.0-alpha.5, Node.js 24.9.0, installed dependencies and a 600-second limit per job fixed. We set a $15 stop threshold for completed planner and worker jobs before launching another. Each job had a new profile and package copy. Commands ran offline. A separate Luna probe ran all five original tests and could not read markers in the coordination area or the other two work areas.

The coordinator set the acceptance rules before dispatch. It finished and froze the [14 independent checks](checks.mjs) before inspecting a submission. The [fixture helper](fixture.mjs) uses temporary copies of the package's recorded receipt task. The first attempt was interrupted. We added controlled billing events and bound the new grades to verified recordings. One check changes a copy after verification to confirm the CLI rejects it. The unmodified package passed only that check. A separate working control passed all 14.

For acceptance, the submission had to pass every independent check, preserve existing tests, add regression coverage, update the reference and respect the file boundaries. We ran failed checks twice. New tests were also run against the preceding code as a separate diagnostic. We did not change the acceptance rules after seeing the results.

The environment sometimes blocked npm's default script shell. Direct Node tests worked. The coordinator ran them independently in fresh copies. One launch guard stopped before inference because a worker left a temporary copy in its work area. We archived that copy and started the assigned model in a clean area. No completed submission got a second attempt at the same tier.

## How to verify the result

Run the [offline replay](replay.mjs) from the project root on a machine with the same installed `acp-evals` 2.0.0, Node.js 24 and `patch`. It checks input hashes, applies the [saved patches](patches) to disposable package copies, tests the outputs and recalculates the [cost ledger](usage.json). It runs local JavaScript and makes no live model calls.

```sh
node plan/compounding-intelligence/spend/replay.mjs
```

Append one or more run IDs such as `R1 R1S` to check a single repair. Each patch is relative to the original package. The [results file](results.json) contains the failure reports that went to the next tier. The checks use numeric tolerance for costs. A report that counts a known zero as unknown or drops a currency fails even if the final total happens to match.
