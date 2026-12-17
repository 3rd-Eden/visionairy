# Luna built the loop from the contract alone

17 December 2026 · [Protocol](TRIAL.md) · [Worker request](handoffs/run.md) · [Independent checks](evidence/checks.mjs) · [Token counts and rates](evidence/usage.json)

**Start this assignment on Luna.** All nine Luna submissions and all three Astra submissions passed all nine independent checks on the first attempt. No assignment went to Sol. Workers who received an executable example checked the turn limit more consistently. We saw no gain in the number of accepted implementations.

Every worker received the same product decision. The agent must have a turn left to see the result of a write. Even the shortest request specified the API, return values, error behavior and file boundary. We tested the value of extra direction after Astra made those decisions. We did not test a bare request to “build an agent harness.”

## First attempts

| Worker and request | Accepted | Mean worker cost | Median time | Extra attempts |
| --- | ---: | ---: | ---: | ---: |
| A · Luna, contract only | 3/3 | $0.001049 | 18.8 s | 0 |
| B · Luna, contract and guidance | 3/3 | $0.001047 | 22.7 s | 0 |
| C · Luna, guidance and runnable example | 3/3 | $0.001129 | 21.3 s | 0 |
| D · Astra, same request as A | 3/3 | $0.073806 | 26.2 s | 0 |

All twelve workers created only `run.mjs`, exercised the public entry point and reported results. Some reports abbreviated the commands. The recorded actions confirmed the runs. No worker installed a package, delegated work or read another submission. The three A submissions were byte-for-byte identical. The workers used different checks.

## What the workers missed

After the first round, we added a separate diagnostic. We replayed each worker's own JavaScript against four faulty modules. A script detected a defect if an assertion failed. A person could see a problem in printed output even if the script exited successfully. These results do not change the acceptance scores.

| Defect | A · Contract | B · Guidance | C · Example | D · Astra |
| --- | ---: | ---: | ---: | ---: |
| Writes on the final turn and hides the write | 2/3 | 2/3 | 3/3 | 3/3 |
| Discards a valid answer on the final turn | 1/3 | 2/3 | 3/3 | 3/3 |
| Replaces a tool error with a new error that has the same message | 2/3 | 2/3 | 0/3 | 3/3 |
| Reuses history across runs | 2/3 | 2/3 | 3/3 | 3/3 |

- **A2 and B1 printed results.** Both scripts exited successfully on all four faulty modules. A coordinator that used only the exit code would approve every defect.
- **A1 added an unstated rule.** Its check kept the first history array and expected it to grow to two entries. A valid version gave each decision a fresh copy. The first array stayed empty. A1 rejected that version. The independent suite accepted both versions.
- **C1, C2 and C3 covered both sides of the last turn.** All three missed the changed tool error. The independent suite checked that the caller received the original error object. All three implementations did preserve it.

For the planning skill, put the decisions with side effects in the contract. Give the worker a small example when it helps test those decisions. Keep a separate check for each other promise. A worker can implement a promise correctly and still leave it untested.

## What it cost

These are USD estimates from recorded tokens at standard rates. The runs used a ChatGPT login. The account charge and quota debit were unavailable.

| Work counted once | USD |
| --- | ---: |
| Astra wrote the contract, guidance and example in one response | 0.13022200 |
| Astra wrote the independent check assignment | 0.09982880 |
| A separate Astra session wrote the nine checks | 0.19275640 |
| Nine Luna implementations | 0.00967524 |
| Three Astra implementations | 0.22141680 |
| Escalation | 0.00000000 |
| **Handoffs, checks and implementations** | **0.65389924** |
| Trial protocol, initial control examples and trial notes | 0.35712160 |
| Two Luna isolation probes | 0.00103951 |
| Astra coordination from the run request through final grading | 3.03633360 |
| **Full trial through grading** | **4.04839395** |

The full trial cost **$0.3374 per accepted submission** across twelve repeats of one task. The coordinator accounted for 75% of the total. It set up the runner, corrected environment problems, reviewed actions, graded results and measured costs. A future coordinator can use a script to do much of that work. This pilot did not measure the savings from automation.

**One assignment.** The two handoffs and the independent suite together cost $0.422807. Charge that amount once and add the mean worker cost. The estimate is **$0.42394 for C** and **$0.49661 for D**, before coordination. This calculation assumes both routes pay the same preparation cost. The saving falls from a factor of 65 on the worker alone to about 15% for this comparison. Astra wrote the short and long requests together. The records cannot separate the cost of the extra guidance. Any extra planning specific to C would have to cost less than **$0.07268** per assignment to preserve its advantage over D with the same checks.

**Accounting boundary.** We counted the five earlier Astra responses that produced the handoffs, protocol and initial controls. We counted all 70 coordinator responses in the execution turn through the last grading command, plus separate model sessions. We used the actual model and token counts on each recorded response. The remaining earlier research, discussion and design work adds $8.69295 if charged to this one experiment, for **$12.74135** from the initial brainstorm through grading. All totals exclude later report writing, local compute and any service fees outside token usage.

We used the published rates for [GPT-6 Luna](https://developers.openai.com/api/docs/models/gpt-6-luna), [GPT-6.2 Sol](https://developers.openai.com/api/docs/models/gpt-6.2-sol) and [GPT-6.3 Astra](https://developers.openai.com/api/docs/models/gpt-6.3-astra). We subtracted cached tokens from total input before pricing uncached input. Output includes reasoning. No response reported a cache write or exceeded the short-context limit. About 91–92% of worker input came from cache. Fresh sessions can still receive a cache discount.

## How to verify it

From the repository root, use Node.js 24 to run the [offline replay](evidence/replay.mjs). It uses the [saved modules and worker exercises](evidence/runs.json), checks the prompt and suite hashes, reruns the tests and recomputes the token cost. It makes no model calls.

```sh
node plan/compounding-intelligence/evidence/replay.mjs
```

The independent grader passed the reference module. Before scoring, we confirmed that it rejected the hidden write, lost answer, replaced error and shared history. The four versions failed 2, 3, 1 and 5 checks respectively. The later valid copy also passed all nine. In the replay, `copy` identifies that valid version. The four defects are `write`, `lost`, `wrong` and `shared` in table order.

### Run conditions

- Codex CLI 0.178.0-alpha.5, Node.js 24.9.0, macOS. We verified model IDs and medium reasoning in the session records. We ran ABCD, BCDA and CDAB in sequence. Each worker had a new profile, an empty project, the same built-in skills and no network access for commands. A and D had the same prompt hash.
- We set a 240-second limit per job and a $10 stop threshold for completed worker and checker jobs before starting another job. We kept the client's transport defaults. No submission timed out or received a second attempt. We would transfer a verified failure directly to Sol and then to Astra. Recovery remains untested.
- The twelve jobs took 4 min 26 s in sequence. The independent test author took 75 s. The twelve local grading commands took 1.15 s in total. About 10 min 20 s elapsed from the request to the last grade, including setup and analysis. No user intervention was needed.
- Three setup attempts stopped before inference. The older CLI rejected a provider override and then lacked Astra in its catalog. A configuration flag failed to parse on the newer CLI. None had a token record. The first live isolation probe could read an outside marker and lacked a Node system file. After a permission change the second probe read its own marker, failed both outside reads and ran a Node import. Both probes are in the ledger. We archived each workspace outside the next worker's access.
- The test author had a separate project and received only the [check assignment](handoffs/checks.md). Its first file write failed because the shell could not create a temporary file. It recovered in the same attempt. We froze the suite before the first worker ran.

## What to test next

The [next comparison](spend/README.md) used a change across the library and CLI of an existing package. It priced the handoff separately and exercised escalation. A request with one unresolved product decision is still open. Measure whether the worker asks for the missing decision. Then give both routes the same answer.
