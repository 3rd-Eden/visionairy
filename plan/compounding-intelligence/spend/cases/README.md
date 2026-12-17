# Should Astra write the tests?

17 December 2026 · [Design recommendation](../../DIRECTION.md) · [Request](../raw.md) · [Original split](../split/README.md) · [Cases](cases.json) · [Astra's test patch](patches/Y.patch) · [Results](results.json) · [Usage](usage.json)

**Astra's executable suite caught a crash that passed the previous checks and Sol's own tests.** The trace also shows a limit. None of the six Luna production workers with the suite in their checkout issued a recorded command to open or run it. The strongest evidence is for using the tests to check the assembled product.

## Compare the same job

Each route built the same reporting feature three times in `acp-evals@2.0.0`. We counted a build when it passed the original [14 independent checks](../checks.mjs), kept existing tests working, added regression coverage, updated the reference and respected the product file boundaries. We tested the added examples and the completeness of the assigned cases separately.

| Route | Accepted before escalation | After escalation | Planning | Initial workers | Repairs | Total | Per accepted build |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [Raw Luna](../README.md) | 0/3 | 3/3 | $0 | $0.0171 | $0.6845 | $0.7016 | $0.2339 |
| [One handoff](../README.md) | 0/3 | 3/3 | $0.2317 | $0.0180 | $0.8070 | $1.0567 | $0.3522 |
| [Earlier four-way split](../split/README.md) | 0/3 | 3/3 | $0.2630 | $0.0330 | $0.8280 | $1.1241 | $0.3747 |
| C · Written cases for Luna | 0/3 | 3/3 | $0.7646 | $0.0347 | $0.6138 | $1.4131 | $0.4710 |
| T · Executable tests for Luna | 2/3 | 3/3 | $1.2687 | $0.0214 | $0.0643 | $1.3545 | $0.4515 |
| S · Sol from scratch | 3/3 | 3/3 | $0 | $0.6801 | $0 | $0.6801 | $0.2267 |

The first three rows are historical. The earlier split already included examples and guidance about what to test. The new versions use the same [assignment boundaries](../split/plan.json). We charged each new Luna route the original $0.2630 planning cost once. Astra added [concrete cases](cases.json) for $0.5016. In T, Astra also [implemented the tests](patches/Y.patch) for $0.5041 before the first T worker started. The plan and tests were each reused for three builds.

**The amount of reuse changes the answer.** For these three builds, T cost $0.0587 less than C and $0.2304 more than the earlier split. For one build, charging the full plan and using mean worker costs, C would cost **$0.9808** and T **$1.2973**. Sol would cost **$0.2267**. These single-build figures are estimates using the original criteria.

The initial workers and repairs averaged $0.2162 per build in C and $0.0286 in T. At that observed difference, the extra $0.5041 for executable tests would pay for itself on the third use. This calculation assumes comparable work and stable repair rates. Three repeated builds of one feature give us no estimate of how often unrelated assignments can reuse those tests.

## What happened on each build

| Build | Independent checks | Package tests | Initial result |
| --- | ---: | ---: | --- |
| C1 | 12/14 | 7/9 | The library rejected a valid estimate. The test constructed its expected `__proto__` key incorrectly. |
| C2 | 12/14 | 5/7 | The library wrote `estimate` instead of `estimated`. The test read telemetry from an undefined path. |
| C3 | 14/14 | 6/7 | The worker combined examples without updating the expected counts and USD total. |
| T1 | 14/14 | 55/55 | Met the previous criteria. A separate example check failed. |
| T2 | 11/14 | 41/55 | A failed edit left the CLI unchanged. Sol repaired only `cli.mjs`. |
| T3 | 14/14 | 55/55 | Passed on the first attempt, including the example. |
| S1, S2 | 14/14 each | 7/7 each | Both passed the additional Astra suite. |
| S3 | 14/14 | 7/7 | A later check with the Astra suite exposed a crash on a partly unusable bill. |

The five original package tests are included in each total. Astra added 50 tests and subtests. Several failures can follow from one defect. All three initial C test files also failed on an earlier accepted implementation, which helped distinguish defective tests from defective production code.

The [recorded commands](commands.json) explain two assignment failures. In T2 the Python launcher failed. A later CLI help command succeeded and the shell returned 0. No CLI edit was present. A similar launcher failure left the first shared JSON example unchanged. Node was available. These are execution and recovery failures. They give little evidence about the ability to design the feature.

## Account for additional repairs

We preserved the original comparison before the following checks. The extra duties differ across routes. S had the raw request, while C and T had a separate example assignment and explicit test requirements.

| Route | Original total | Extra repair | Total with repairs | Mean per build |
| --- | ---: | ---: | ---: | ---: |
| C | $1.4131 | $0.1334 example and $0.3663 coverage | **$1.9128** | $0.6376 |
| T | $1.3545 | $0.1334 example | **$1.4878** | $0.4959 |
| S | $0.6801 | $0.1849 crash | **$0.8650** | $0.2883 |

- **Reference.** The same independent documentation worker served each C and T pair. Both versions use the same [repaired example](patches/Z1-referenceS.patch). We charged its full cost to each standalone route and counted it once in the actual experiment.
- **Test coverage.** After a [Sol repair](patches/C1-regressionsS.patch), all nine tests passed. We traced the real CLI twice on a temporary copy. The suite called `report` once with `--format spend`. It never used `--mode`, `--prices` or `--baseline` despite the assignment. [Astra completed the missing cases](patches/C1-regressionsSD.patch). We observed 25 calls including all three options. The other two repaired C suites exercised them too.
- **Control.** After grading S, we replaced the submitted test file in a temporary copy with Astra's suite. S3 passed 54/55. A null element among currency entries caused a type error. The package should preserve valid amounts and mark that attempt unpriced once. [Astra repaired S3](patches/S3D.patch) from the observed failure without receiving the test file. Its eight package tests and all 55 cross-checks passed.

The $0.8650 control figure includes its repair. The check that found the defect used an existing suite from T at no additional authoring cost. If the control had to fund the same plan, cases and test suite from scratch, adding $1.2687 would bring it to **$2.1337**. We did not measure what it would cost to write a smaller independent check.

**All nine final builds passed all 14 independent checks and all 55 tests in Astra's suite.** The six planned builds also passed the [example check](../split/example.mjs). No coordinator edited a worker's implementation.

## Did the tests protect the promised behavior?

We tried each submitted test file on the original release, a working build and three [earlier faulty submissions](sensitivity.txt). We also introduced one fault at a time in a copy of the working library. A test file that fails on good code cannot establish detection by failing on broken code.

| Submitted tests | Accept working code | Reject misplaced CLI format | Reject estimate classified as reported | Reject missing partial-bill flag |
| --- | ---: | ---: | ---: | ---: |
| Luna from explicit cases, before repair | 0/3 | Inconclusive | Inconclusive | Inconclusive |
| Sol from scratch, before repair | 3/3 | 3/3 | 3/3 | 0/3 |
| Astra before implementation | 1/1 | 1/1 | 1/1 | 1/1 |
| Final tests in C | 3/3 | 3/3 | 3/3 | 3/3 |

Astra authored one suite. Running it on three builds does not create three independent test-writing observations. The partial-bill error in the earlier code was a wrong count. The Sol control crashed on a null element. These are different defects in the same business rule.

## What the experiment cost

| New model use through grading | USD |
| --- | ---: |
| Astra cases and executable tests | $1.005728 |
| All initial Luna workers | $0.046924 |
| Three Sol controls | $0.680092 |
| All Sol and Astra repairs | $1.362653 |
| **Planning and workers, counting shared work once** | **$3.095397** |
| Environment probe | $0.000849 |
| Astra coordinator | $8.272954 |
| **Total experiment** | **$11.369200** |

The earlier plan was already available. We excluded its historical cost from new usage. The coordinator prepared the environments, dispatched work, inspected files and traces, diagnosed failures and ran checks. It accounted for 72.8% of this study. A production scheduler could automate much of that work. We have no measured production coordination rate.

The [ledger](usage.json) records USD equivalents at standard API rates for [Luna](https://developers.openai.com/api/docs/models/gpt-6-luna), [Sol](https://developers.openai.com/api/docs/models/gpt-6.2-sol) and [Astra](https://developers.openai.com/api/docs/models/gpt-6.3-astra). We priced cache hits separately and counted reasoning once within output. The cutoff is 17:19:19 UTC on 17 December 2026. Totals exclude subsequent reporting, replay checks and local compute. Actual subscription charges were unavailable.

## Reproduce the comparison

We fixed the [protocol](protocol.txt) before dispatch. The [case planner](cases-prompt.txt) had the package, original request and previous plan. The [test author](tests-prompt.txt) had the request, contract, regression assignment and written cases. Neither received grading results or the private grader. Sol received the previous raw request and common instructions verbatim. Each attempt used a fresh profile and package copy, medium effort, offline commands, Node.js 24.9.0, up to three concurrent jobs and a 600-second limit. A worker-side probe passed the five original tests and could not read three private markers.

C and T used independent production workers. T supplied the test file and removed the separate Luna test author. Both changes matter. S started during planning. C started before T was ready, then the scheduler interleaved jobs. On confirmed failures, the coordinator transferred only the affected assignment and public observations to the next tier. Two workspaces contained disposable files outside the assigned outputs. We excluded an unchanged snapshot copy and a generated Node compilation cache from integration. The [results](results.json) record those exclusions, all attempts, feedback, test counts and CLI traces.

Run the [replay](replay.mjs) from the project root with Node.js 24, `patch` and the same installed package. It runs the recorded code in temporary copies and makes no live model calls.

```sh
node plan/compounding-intelligence/spend/cases/replay.mjs --cost
node plan/compounding-intelligence/spend/cases/replay.mjs --trace --coverage
```

Use stage IDs such as `C1 C1a C1b C1d C1e` to follow one build. The suffixes identify intermediate repairs. The last stages were `C1e C2b C3a T1d T2a T3 S1 S2 S3a`. The `accepted` field uses the original criteria. The separate `astraSuite`, `example`, `controlled` and `trace` fields preserve the additional observations.
