# Four Luna agents worked on one reporting change

[Follow-up trial with explicit cases, executable tests and Sol from scratch](../cases/README.md)

17 December 2026 · [Original request](../raw.md) · [Astra's plan](plan.json) · [Previous trial](../README.md) · [Results](results.json) · [Token ledger](usage.json)

**The split let us keep working code. It cost 6.4% more than the previous Astra handoff.** We built the same change three times. Each build needed a repair to one of the two production assignments. Each also needed help with regression tests. Sol completed every repair on its first attempt. No repair reached Astra.

## Compare the same requirements

All three routes used the same package, request, [14 independent checks](../checks.mjs) and acceptance rules. Each column covers three builds. We paid for each plan once and reused it across its three builds.

| Result or cost | Raw request | One Astra handoff | Four Astra assignments |
| --- | ---: | ---: | ---: |
| Luna sessions | 3 | 3 | 12 |
| Builds that passed all 14 checks before repair | 0/3 | 0/3 | 1/3 |
| Complete builds before repair | 0/3 | 0/3 | 0/3 |
| Complete builds after repair | 3/3 | 3/3 | 3/3 |
| Astra planning | $0 | $0.231673 | $0.262996 |
| Luna implementation | $0.017125 | $0.018019 | $0.033044 |
| Sol repairs | $0.684474 | $0.806991 | $0.828048 |
| **Planning and all attempts** | **$0.701598** | **$1.056683** | **$1.124088** |
| **Mean per accepted build** | **$0.233866** | **$0.352228** | **$0.374696** |
| Mean combined worker time | 224 s | 264 s | 370 s |

The split cost **60.2% more than the raw request**. Against one handoff, the extra $0.067405 came from planning ($0.031323), Luna ($0.015024) and Sol ($0.021058). The extra planning was only part of the difference. Parallel work makes elapsed time shorter than the sum of worker times.

For a **single build**, charge the full planning session once. With the observed mean worker costs, that would be **$0.5500** for the split and **$0.5067** for one handoff. These figures are estimates from the same runs. The table uses actual reuse.

## What Astra assigned

A fresh Astra session read [the planner request](planner.txt) and inspected `acp-evals@2.0.0`. It had no previous submissions or grading results. We used its [plan](plan.json) unchanged.

| Assignment | Files | Start condition |
| --- | --- | --- |
| Library | `report.mjs` and `index.mjs` | The shared contract is available. |
| CLI | `cli.mjs` | The shared contract is available. |
| Reference | `docs/reference.md` and `examples/report.example.json` | The shared contract is available. |
| Regressions | `test/recorded-behavior.test.mjs` | The library and CLI workers have returned their files. |

Each Luna session received the request, shared contract, its own instructions, file list and [environment rules](../common.txt). The test worker also received the actual library and CLI edits. The coordinator combined owned files without editing them. The verifier then ran the independent checks and package tests on the combined build. The plan did not contain the independent checks.

## Where the builds failed

| Build | Initial independent checks | Initial package tests | First repair | Second repair |
| --- | ---: | ---: | --- | --- |
| 1 | 11/14 | 5/8 | [CLI](patches/1-cliS.patch) · $0.027091 | [Tests](patches/1-regressionsS.patch) · $0.230685 |
| 2 | 14/14 | 5/7 | [Library](patches/2-reportS.patch) · $0.060961 | [Tests](patches/2-regressionsS.patch) · $0.164259 |
| 3 | 8/14 | 5/5 | [Library](patches/3-reportS.patch) · $0.161539 | [Tests](patches/3-regressionsS.patch) · $0.183515 |

**Build 1.** The [CLI worker](patches/1-cli.patch) added `spend` to `replay`. The requested `report` command rejected it. One CLI repair cleared three failures. The new tests still had incorrect expectations for accepted trials, costs and the exit code of an ungraded recording. A passing trial without a price still counts as accepted.

**Build 2.** A [Luna regression test](patches/2-regressions.patch) caught a defect that all 14 independent checks missed. The [library](patches/2-report.patch) kept the usable parts of a mixed bill but failed to mark that attempt as unpriced. It returned 2 instead of 3. Fixing the library cleared one test. The other expected exit 0 from an ungraded recording. The original CLI also returned 2. We transferred that failure to the test owner.

**Build 3.** The [library worker](patches/3-report.patch) omitted the package export for `summarizeSpend`. That caused four failures and blocked the test worker, who returned no tests. The library also used `estimate` as the output key for `estimated`. Both library and CLI showed $6 per acceptance instead of $6.0042. The five passing package tests were the original five.

After the first repair in each build, **all 14 independent checks passed**. After the test repair, **all 10 package tests also passed**. We then copied each final test file onto its original Luna implementation. Three tests failed in build 1 and one failed in build 2. In build 3 the test file could not load because the public export was missing.

## What cost the most

Sol spent **$0.249590** on production code and **$0.578458** on tests. Tests accounted for **69.9% of the six repairs** by cost. One of those three test assignments was blocked by an upstream error. This gives us little evidence about how that worker would have performed with a working dependency.

The planner also requested a sample JSON update with two realistic cost records. The previous trial required a reference update. It had no check for this additional example. We preserved the original comparison above, then [checked the examples separately](example.mjs) against costs from the package's own telemetry reader.

All three examples produced the correct totals. None matched both source records. One used an invented source and omitted the source of the unavailable amount. Two used `null` for an attempt that had a verified recording but no price. The package returns a cost object with `unavailable` provenance for that case.

We transferred only the reference files to Sol. [Build 1](patches/1-referenceS.patch), [build 2](patches/2-referenceS.patch) and [build 3](patches/3-referenceS.patch) then passed the example comparison, all 14 independent checks and all 10 package tests. These three repairs added **$0.381870**. The full plan cost **$1.505957** for three builds, or **$0.501986 per build**. A single build carrying the entire plan cost would average **$0.677316**.

## Total experiment cost

| Cost through grading | Original criteria | Extra example work | Combined |
| --- | ---: | ---: | ---: |
| Planning, Luna and Sol | $1.124088 | $0.381870 | $1.505957 |
| Two environment probes | $0.000831 | $0 | $0.000831 |
| Astra coordinator | $5.012408 | $0.720830 | $5.733238 |
| **All model use** | **$6.137326** | **$1.102700** | **$7.240026** |

The coordinator prepared isolated workspaces, scheduled jobs, inspected changes, reproduced failures, directed repairs and checked the integrated results. It accounted for about 79% of this study. The [previous study](../README.md#cost-after-escalation) cost **$8.736292** including setup and coordination. It covered **two** routes and six builds and created the original grader. This study covered **one** route and three builds and reused that grader. The smaller study total cannot establish a saving per build.

The [ledger](usage.json) shows USD equivalents at standard API rates for [Luna](https://developers.openai.com/api/docs/models/gpt-6-luna), [Sol](https://developers.openai.com/api/docs/models/gpt-6.2-sol) and [Astra](https://developers.openai.com/api/docs/models/gpt-6.3-astra). We used the session token counts, priced cache hits separately and counted reasoning once within output. The original comparison closes at 16:47:45 UTC. The extended ledger closes at 16:50:25 UTC. It excludes local compute and subsequent reporting and replay work. Subscription charges were unavailable. Totals use unrounded amounts.

## What to change in the next plan

1. **Release a dependency when its caller can use it.** The regression worker started after two file transfers. For this task, first confirm the root import works and `report --help` lists `spend`. A blocked worker and a worker who produces a faulty test tell us different things about model capability.
2. **Give workers exact expected results for the difficult cases.** A partially priced bill retains its known amounts and raises `unpriced` once. An ungraded recording can produce JSON and exit 2. The next comparison could give workers these examples and keep independent verification separate.
3. **Track the cost of each assigned outcome.** The split let us preserve three of six production assignments unchanged. Escalating the test and example work cost much more than repairing the implementation. A planner that adds work should identify which user requirement justifies it.

These are three repetitions of one task. The [earlier two routes](../README.md) are historical comparisons. This run changed the guidance, file ownership, dependency order and size of each repair. It cannot isolate the effect of smaller assignments or establish what Sol would cost from a clean start.

## Replay the evidence

We used [this protocol](protocol.txt), Node.js 24.9.0, Codex CLI 0.178.0-alpha.5, medium reasoning, a 600-second limit per job and up to three concurrent jobs. Each session had a fresh profile and package copy. Worker commands ran offline. One probe declined the protected read, so it did not independently demonstrate the access restriction. A second probe passed the five original tests.

We reproduced failures before transferring the responsible assignment directly to Sol. Each replacement received the current integrated files, its original instructions and the [observed failures](results.json). No worker retried at the same tier. No worker changed a file outside its assignment.

Run the [offline replay](replay.mjs) from the project root with the same installed package, Node.js 24 and `patch`. It executes recorded code in temporary copies. It makes no model calls.

```sh
node plan/compounding-intelligence/spend/split/replay.mjs
```

Append `build2 build2report build2final build2example` to follow the second build alone. The replay verifies input and prompt hashes, applies [the patches](patches), checks the recorded failures and recomputes both ledgers. In [the results](results.json), `accepted` uses the original criteria. `meetsExampleRequirement` records the separate comparison where we ran it.
