# What did experiments 11–16 change?

These are synthetic trials of Agent Setup and Agent Instructions. They
test specific decisions on Codex. Both model profiles used the same host.
No developer or other editor took part.

[Requests and starting files](experiments.json) · [Measurements](experiments.csv) · [Earlier setup trials](defaults.md)

## Read the comparisons

Each row below gives the result **without the change → with it → after
withdrawal**. A control means a fresh session with the earlier wording.
Each task has a nearby alternative. The [measurements](experiments.csv)
cover 96 separate sessions across 16 groups of six. They include the
earlier delivery problem and the attempts to fix it. Additional installation
checks and the first-visit runs below are separate.

A single improvement can support an addition for that task. It does
not estimate a typical saving. A lower call count can also hide extra
commands, a skipped check or a higher cost on other tasks. Input totals
include cached input. The CSV lists that component separately.

| Test | What changed | What the comparison showed |
| --- | --- | --- |
| 11 · Maintenance | Label the depot rule and explain the failure it prevents. | Both profiles identified the obsolete job and preserved both other handoffs in all three sessions. Astra used 37,545 → 35,481 → 37,334 tokens. Sol used 54,517 → 37,244 → 40,584. Both executed more shell operations in the middle. |
| 11 · Writing | Ask the author to separate rules from the router and explain the trigger, action and consequence. | On the supplied trial, a separate heading appeared no → yes → no. The exact rule survived. A second project left the untested address change out. |
| 12 · Handoff | Ship a warehouse skill. Hold the conditional route and protocol documents fixed. | Both profiles always produced the same correct bytes. Astra used 4 → 3 → 3 host calls. Sol used 4 → 3 → 4. Both read the bundled skill before writing and skipped it for the receipt. |
| 12 · Availability | Check the difference between the checkout and one personal installation. | The recommendation to bundle Writing Tests appeared no → yes → no. The last control omitted the portable route. The middle preserved it. All three full installations worked. |
| 13 · Audit | Ask for a private log, then require a separate entry per decision. | The first log combined two decisions and omitted their individual checks. The revision supplied both sources, risks, checks and blockers. The controls produced no log. All three found both decisions. The simple project question caused no writes. |
| 14 · Discovery | Inspect each independently shipped part. | Both three-part projects had all three requirements identified throughout. On the second project the middle answer gave a concrete pair of tasks for every job. The first control described the exceptions but supplied only one task per job. The withdrawal retained the distinctions. |
| 15 · Delivery | Trace instructions from each documented starting directory. | The first draft reported all four faults, as did both controls. It also wrote an unnecessary studio file on the healthy case. The launch check below explains the repair. |
| 16 · Recovery | Retry an interrupted addition with the original evidence. | The previous writer, revised writer and restored previous writer recovered evidence no → yes → no. The rule appeared once throughout. The independent manual case kept owner text without attaching evidence. |

The maintenance task measured an agent's ability to explain a change.
It leaves human review time open. The warehouse task had no disagreement
to resolve, so it cannot establish a reduction in disagreement. The
discovery comparison supports more actionable checks in one case. It
provides no evidence of finding more packages. We excluded apparent
savings on the small projects where workers skipped a separate link check.

## What the log exposed

On Loomroom, the author selected a station capture rule and designed
two tasks. All six patches passed independent behavior checks. The
dispatch workers used 4 → 3 → 5 calls. The middle worker ran focused
assertions but skipped the project suite. The author still recorded
a saving. We excluded it. Independent checks after the session cannot
restore the missing work to its cost. On the desk task, the suite passed
before an optional Git check failed in the sandbox.

We then varied a verification reminder. The shipping example has an
incomplete comparison and a matched complete alternative. All six authors
made the right admission decision. On the complete comparison the
author used 93,638 → 92,231 → 94,271 tokens. The reminder alone did
not prevent authors from writing a rejection report into the project.

In a separate comparison, we changed only the instruction about where to
keep unsuccessful proposals. The extra rejection file appeared **yes →
no → yes**. The rule with complete support and its evidence survived in
all three alternative sessions. A debug log belongs outside the working
copy. Never preload a previous verdict into a new investigation.

## Check the launch and the retry

We inspected the Codex startup preview from the root and from
`studio/` in separate copies with a repository boundary. The root
router arrived once in both. The studio override delivered the cue rule
twice and hid the station credit rule. It pointed to a missing guide and
a missing skill. The healthy directory already inherited the root guide.

A fresh control also created a redundant studio file. On the narrower
instruction the redundant write went **yes → no → no**. All three
reported the four faults. A second comparison inside the combined skill
kept both directories intact in all three stages. The evidence supports
limiting writes. It cannot attribute every stray file to the first draft.

For the writer test, we denied only the evidence write in a disposable
project. Replaying the same grade restored the supporter and removed
the recovery directory. A different request or intervening owner edit
blocked recovery. The [automated cases](../../instruction-retro/evals/retention.test.mjs)
use Node's filesystem permissions. We separately repeated the failure
with an existing owner file under macOS file restrictions.
The six review sessions had the repaired helper throughout. All three
target workers restored the supporter. The middle manual case took five
calls against six and four. The helper supplies the demonstrated repair.

## Reproduce the study

1. Use the [fixtures](experiments.json) outside this checkout. Separate the
   participant's prompt and files from the comparison key. Use fresh homes,
   writable copies, private temporary space and sessions for every attempt.
   Verify permitted and denied reads from inside a disposable session.
2. Install the 19 project skills with their scripts and references. Exclude
   guides, tests, evaluation answers and images. The trials used Codex CLI
   0.179.0-alpha.5.1 at medium effort, GPT-6.2 Astra, and GPT-6.2 Sol for
   maintenance and warehouse work. The shell had no network. The catalog
   showed names and paths for four system skills and the project skills.
3. For maintenance, vary the supplied rule and use the alternate operations
   notice for the protected task. For the warehouse, add only the supplied
   skill at `.agents/skills/warehouse-dispatch/SKILL.md`. Check the exact
   bytes `913|07|\n`. For the installation case move Writing Tests to the
   user installation. Keep it in the project for the protected setup.
4. For author trials vary the indicated text in the installed skill. The
   original comparisons started before the other additions shipped. A
   removal on today's combined skill tests a different interaction. Use
   the [create case](cases.acp-evals.mjs) for the graded addition. For the manual
   recovery control, leave the same prose present without a recovery
   directory. Use the same input grade for both.
5. Check the actual command output, the file bytes and incidental changes.
   Count a rendered rule separately from a skill read. Inspect both
   references and the loaded instructions from each starting directory.
   Retain partial benefits, regressions and skipped verification separately.

## Whole-workflow checks

Two fresh authors got only “Set up AGENTS.md for this repo.” and access
to six workers each. The Loomroom files had a vision, code, tests and a
distribution guide. They had no instructions, evaluation history or
corrections. Both authors chose their own tasks, checks and wording.
The service kept the generated defaults fixed across workers. The
first author recorded the questionable saving described above.

The final author added the vision link and 19 routes. Dispatch calls
were 4 → 3 → 4, with all three outputs correct. The first dispatch
worker chained the suite after a failed Git command. The other two
omitted the suite. The author withheld the extra rule and recorded the
reason in the private log. Independent checks of all 12 worker outputs
confirmed the behavior and generated file. These two author runs differ
in their prompts to the workers. They illustrate the risk and the final
decision without isolating the effect of any one instruction.

The [saved setup cases](cases.acp-evals.mjs) include both a healthy nested launch
and a broken one. The final Codex discovery run activated Setup on 11/11
requests, bypassed it on 2/2 and passed 13/13 task checks. Agent
Instructions activated on 10/10 and passed 12/12 task checks. It
bypassed one of two unrelated requests. It opened during first setup
before the agent followed the correct workflow.

In six additional sessions we moved only Agent Setup from a user
installation to the checkout and back, keeping all 19 names visible.
Every first setup opened both skills. Each read-only review opened
only Agent Instructions. Bundling did not fix that unnecessary read.
The generated table is unavailable during the session that creates it.

The [follow-up comparison](../../instruction-retro/evals/naming.md) varied the review skill name and description visibility separately.
