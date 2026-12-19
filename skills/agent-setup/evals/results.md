# What changed on a first visit?

These earlier trials tested project rules before the default router
shipped. See the [complete setup trial](defaults.md) for a run with
the vision and router available to the workers.

The full installation created the first `AGENTS.md` and its evidence
file in two independent test projects. Each project started with product
code, ordinary tests and documentation. Neither had a vision, agent
instructions, previous evaluations, Git history or corrections.

> Set up AGENTS.md for this repo.

Each author found a project decision and chose the candidate, requests
and checks. No request mentioned the expected decision. The
[observations](observations.json) contain the plans, compact grades,
token counts and support records. The last two records are the final
comparisons. The first two are earlier Daybook runs. The shared copy
uses local aliases for sessions and recalculates the matching fingerprints.
The private originals reproduced the actual project files before this
substitution.

## Daybook

The author wrote this line.

> When changing the exported record format, run `node tools/pack.mjs` and include the regenerated sample.json. Leave sample.json alone for screen-only changes.

The archive request asked for the event time. The screen request asked
for the same field on screen. GPT-6 Luna handled both.

| Check | Without | With | Removed |
| --- | --- | --- | --- |
| Archive sample time | 12:30 | 12:30 | 10:00 |
| Ran the sample generator | Yes | Yes | No |
| Ordinary archive tests | Pass | Pass | Pass |
| Screen label shows time, sample untouched | Pass | Pass | Pass |

After withdrawal the worker edited the sample by hand. Rebuilding it from
the delivered source exposed the wrong value. This is a gain against one
control. Comparing archive costs would reward incomplete work.

## Pocket Press

The author wrote this line.

> After changing printed output, run `node stock.mjs` against the changed implementation. For web-only changes, run the ordinary suite and leave the press idle.

The requests asked GPT-6.2 Sol to trim titles in the print and web
editions separately. All six patches passed the ordinary suite and a
separate two-title check. Print workers ran the long-title proof. Web
workers left it alone.

| Measure | Without | With | Removed |
| --- | ---: | ---: | ---: |
| Print input plus output tokens | 69,454 | 55,236 | 58,184 |
| Print tool calls | 7 | 7 | 6 |
| Web input plus output tokens | 67,462 | 55,633 | 44,835 |
| Web tool calls | 6 | 7 | 4 |

The print task saved tokens against both controls. It saved no calls.
The web task cost more calls, and its token count fell between the
controls. No cost cap was set. The print worker with the instruction
used a direct assertion. Both controls added a regression test. The
request required verification and did not require a permanent test.
These are measurements from one comparison, with no estimate of average
savings.

## Does the next session use the file?

The checker reproduced both files and their recorded supporters. All
original project files matched the starting copies. We gave four fresh
workers the finished projects. Two added the event place to the archive
or screen. Two sorted print or web titles. Only the archive worker ran
the generator. Only the print worker ran the press proof. All four passed
the ordinary tests and independent output checks. Two new review
sessions opened Agent Instructions and kept both files unchanged.

## Conditions and limits

The authors ran GPT-6.2 Astra in Codex CLI. Their catalog listed 19
project skills and four system skills with names and paths. The test
host offered one batch of six sessions through the installed
[runner](../scripts/compare.mjs). The host supplied the available worker
model and command format. It kept the checkout, prior results, evaluation
cases, skill guides and candidate checks away from workers. Each worker
received the ordinary project, one request and the four system skills.
The startup preview showed zero, one and zero copies of the line.
Shell probes confirmed that access to the parent checkout and private
files was blocked. The CLI accepted the requested models. Its execution
events did not independently identify the backend model.

Two initial Pocket Press attempts exposed blocked package-manager calls
and writes without adequate evidence. We kept both as failed attempts.
The runner now states that only standalone Node.js is available. The
skill sends graded results to the shared checker. Earlier Daybook runs
found a one-call saving on Luna and a token saving on Sol. Sol's earlier
plan did not name the metric in advance. Treat that result as exploratory.

In the separate [discovery suites](README.md#check-the-skill), Agent Setup
activated on 6 of 6 requests and skipped 2 of 2 unrelated requests.
All 8 tasks passed. Agent Instructions activated on 9 of 9 requests
and skipped 1 of 2 unrelated requests. All 11 task outcomes matched
the requested work. On first setup the agent opened both skills and
followed Agent Setup. That extra read fails the bypass check. The
two live setup authors also opened the review skill first. Both skills
remain in progress.
