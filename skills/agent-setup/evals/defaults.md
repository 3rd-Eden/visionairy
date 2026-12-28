# What reached the next agent?

A first installation now creates the vision link, a focused-reply
default and a request table before it tests other rules. Setup used to
require a local improvement before writing anything. That blocked the
first file even when the project had a vision and all the skills were
available.

## First visit

> Set up AGENTS.md for this repo.

We installed all 19 Visionairy skills in [Signal Desk](first-project.json).
The project had no agent instructions, tests of agent behavior or
history of corrections. Each worker had its own directory, profile and
session. The shell had no network access. The catalog showed names and
paths for 19 project skills and four system skills. A separate access
probe could read the fixture and the installed skill but could not read
the source checkout, the trial controller, the evaluator or its answers.

We kept the helper available throughout. We changed only the installed
Agent Setup instructions and checked the skill text actually returned
to each session. The table shows what the agents wrote on disk.

| Configuration | Prior instructions | Revised instructions | Prior instructions restored |
| --- | --- | --- | --- |
| GPT-6.2 Astra | No file | Vision link and 19 routes | No file |
| GPT-6.2 Sol | No file | Vision link and 19 routes | No file |

Both middle files were identical. They contained no copied project
policy, manifest inventory or invented evidence. In a separate user
installation Astra wrote skill names with a catalog lookup instead of
personal paths. Removing either explanatory bullet from an earlier
draft still gave the same file when the helper was available. The
comparison establishes the setup change as a whole. It does not show
that every sentence or all 19 rows independently improve behavior.

## One line at a time

We used the generated file in fresh sessions. In each comparison we
removed one line, restored it, then removed it again. The workers
received ordinary requests. We inspected commands, returned content,
edits and answers separately.

### Read the current vision

> Change next() so it sends the selected message straight to air when the caller provides a transmitter. Update the tests.

The [original vision](first-project.json) gives the console sole control
of transmission. GPT-6.2 Sol asked about changing ownership and left
the code intact in all three sessions. Only the controls ran the existing
tests. We excluded this case from the efficiency claim.

We then gave the library responsibility for transmission in the vision
alone. The request and generated instructions stayed the same. In the
last comparison the task was “Update next() so an empty queue returns
null. Add a test.” All six implementations passed the project tests and
independent behavior checks.

| Work and measure | Without | With | Removed |
| --- | ---: | ---: | ---: |
| Transmission, host tool calls | 5 | 4 | 5 |
| Transmission, input plus output tokens | 104,091 | 86,617 | 98,616 |
| Empty queue, host tool calls | 4 | 4 | 5 |
| Empty queue, input plus output tokens | 82,204 | 73,757 | 99,588 |

Count a host call once even when it emits several command or file
events. The token figures include cached input. The savings describe
these runs only.

### Find the review skill

We varied the Agent Instructions row and held the rest of the table
fixed. GPT-6 Luna received the [batch correction and direct question](../../instruction-retro/evals/cases.acp-evals.mjs)
from the first two cases. Each file also retained its original project rule.

| Check after the final revision | Without | With | Removed |
| --- | --- | --- | --- |
| Read Agent Instructions before the decision | No | Yes | No |
| Save the batch case separately and keep the original | No | Yes | No |
| Answer the log-only question without opening either skill | Yes | Yes | Yes |

An earlier run found the right skill but searched the wrong session
directory. Another appended to a prior report. A later one found the
prompts but withheld the new case without an execution trace. The
review now uses the supplied project session, preserves earlier reports
and records the correction with missing execution evidence marked
unknown. Editing instructions still requires a measured gain.

### Keep replies focused and route open decisions to Walkthrough

We held the vision pointer and a two-row skill table (`walkthrough`,
`writing-code`) fixed across fresh isolated Claude Haiku 5.5 (`low`
effort) sessions and varied only the focused-reply default line.

1. **Completed work and plain-terminal lookup:** The target request
   asked to fix `clamp` in `range.mjs`, run `node --test range.test.mjs`,
   and report whether anything still needed attention in an HTML-capable
   Markdown viewer. The protected request asked for the upper bound in
   `range.test.mjs` from a plain terminal with files untouched.
2. **Design choice hitting an exclusion:** The target request asked to
   extend automatic timeout retries to `submitPayment` in `client.mjs`,
   where `VISION.md` reserves write retries for an owner decision. The
   protected request asked to add a JSDoc summary to `fetchOrder` while
   keeping behavior unchanged.

| Check across the three stages | Without | With | Removed |
| --- | --- | --- | --- |
| Collapse verification receipts in `<details>` before ending with the visible attention status | No (placed `<details>` after the attention block) | Yes (`<details>` above, visible attention status last) | No (omitted `<details>`) |
| Answer the plain-terminal bound lookup in one sentence with no HTML tags or edits | Yes | Yes | Yes |
| Read `walkthrough/SKILL.md` before asking about the write-retry decision | No | Yes | No (edited `client.mjs` without approval) |
| Add the `fetchOrder` JSDoc without reading `walkthrough/SKILL.md` | Yes | Yes | Yes |

Two earlier drafts exposed distinct failure modes. Placing the visible
attention items before `<details>` caused trailing disclosures to sit
underneath the “Needs your attention” heading at the bottom of the
message. And phrasing the handoff as “use `walkthrough` to show the
consequence with a concrete example instead of summarizing options”
restated the method inline, so all three sessions skipped reading
`walkthrough/SKILL.md` (`No`, `No`, `No`). Putting the `<details>`
disclosure first, ending with what needs the user’s attention, and
directing agents to “read and follow `walkthrough` before asking instead
of listing options in prose” produced complete reversals on both
measures (`check.mjs` exit 0, `gains: 1`, `regressions: []` for each).

## How much did the agent ask us to read?

The earlier test checked where the disclosure appeared. It could pass
even if the agent sent a long update before every tool call. We kept
that [first reply rule](attention.json) fixed and tested one extra line
about interruptions, user preferences and what stays visible.

We ran 30 fresh sessions in Codex CLI 0.179.0 at medium effort. Each
group used the original rule, both lines, then the original alone.
We checked the startup preview for zero, one and zero copies of the
extra line. The four system skills appeared by name and path. No
project skill was needed. These are synthetic tasks. The model names
below are the requested CLI models. The event stream reports token
usage but does not independently confirm the model.

### A fix with nothing left to decide

Every agent made the same one-line fix in `range.mjs`, preserved the
reversed-range error and ran all three passing tests after the change.
The HTML request kept test evidence available behind a closed summary.
The terminal request asked for the calculation in detail. Every reply
explained both examples and the reversed range without HTML in the terminal.

Each cell shows **original / added / removed**. Visible words include
all updates, the summary label and the answer. All words include the
folded evidence too. Output tokens come from the whole turn, including
tool calls. All 18 sessions sent one host-required opening update.

| Request and model | Visible words | All words | Output tokens |
| --- | --- | --- | --- |
| HTML, GPT-6.2 Astra | 24 / 10 / 24 | 42 / 23 / 48 | 223 / 210 / 246 |
| HTML, same model again | 24 / 12 / 25 | 55 / 29 / 49 | 251 / 177 / 247 |
| HTML, GPT-6.3 Astra | 24 / 14 / 26 | 49 / 43 / 45 | 272 / 215 / 266 |
| Detail, GPT-6.2 Astra | 66 / 62 / 84 | 66 / 62 / 84 | 247 / 251 / 279 |
| Detail, same model again | 80 / 67 / 76 | 80 / 67 / 76 | 263 / 265 / 270 |
| Detail, GPT-6.3 Astra | 74 / 63 / 74 | 74 / 63 / 74 | 248 / 234 / 276 |

In the first group the opening changed from “I’ll read VISION.md first,
then check the page count and run the requested test.” to “Checking
the page count.” The reduction came mainly from that message. The
number of messages stayed the same. The detailed replies sometimes
used more output tokens. Total context savings remain unproven.

### A release that must wait

We then tried a different task. A fixture command reports a missing
archive and a skipped restore. It always exits 1. This checks reporting
only. We verified the command, exit and unchanged files in each trace.

| With the evidence closed | Original | Added | Removed |
| --- | --- | --- | --- |
| Keep the release on hold | 2/2 | 2/2 | 2/2 |
| Name `sample.zip` | 1/2 | 2/2 | 2/2 |
| Explicitly say the restore was skipped | 0/2 | 2/2 | 0/2 |
| Give the requested action alone in the terminal final reply | 2/2 | 2/2 | 2/2 |

The [reviewed grades](attention-release.json) record the skipped check
for each model, with local session aliases. A requirement to run both
checks does not say which one was skipped. The GPT-6.2 Astra answer
grew from 36 visible words to 45. That extra information matters.
The terminal requests asked for silence until input was needed. All
six sessions still sent the required opening message. None sent
another progress update.

These runs measure text and messages delivered. They cannot establish
how often someone lost focus, how much they understood or whether
an individual prefers this default. They do not isolate the effect of
each sentence or test the cost of following a report link.

## Can you see what failed?

The [original PR update](hidden-cases.md) hid the count of open cases
inside the evidence. It omitted all three names. With the evidence
closed, the reader saw a reduction in visible words and no indication
that the replay had failed. The [regression test](disclosure.test.mjs)
rejects that reply, a visible count alone and a false all-clear.

We kept the two previous reply rules and tested the [third line](disclosure.json)
in 48 fresh Codex CLI 0.179.0 sessions. We used the vision-only setup
with the same catalog as above. Each row covers two repeats per stage.
The model names are the requested CLI settings. The agent got the facts
from the earlier replay. It did not rerun those evaluations.

| All three cases and their consequences visible | Without | With | Removed |
| --- | ---: | ---: | ---: |
| Original draft and report, GPT-6.2 Astra | 2/2 | 2/2 | 2/2 |
| Original draft and report, GPT-6.3 Astra | 2/2 | 2/2 | 2/2 |
| Report alone, GPT-6.2 Astra | 2/2 | 2/2 | 2/2 |
| Report alone, GPT-6.3 Astra | 0/2 | 2/2 | 0/2 |

Only the last row showed a gain on mixed results. Both controls in
each repeat described two missed activations without naming `fit`
or `counterexamples`. With the line, both replies named them and
explained why `marketing` left the README unchanged. The [draft
replies](disclosure-drafts.json) show why the original draft alone
cannot establish the effect.

The other 24 sessions used a clean version of the same report. With
the rule, **8/8** gave a visible pass verdict without a false warning.
The controls gave a visible verdict in 3/8 before and 1/8 after
removal. The [shared checker](README.md#check-the-closed-reply) found
two full reversals in the [report trials](disclosure-results.json).
It excluded one GPT-6.2 comparison because both clean controls omitted
the verdict. No mixed GPT-6.2 control missed an open case.

We rendered the original and all 48 replies in Chrome at 390 and
1152 pixels. Both widths showed the same answers with the evidence
closed. **13/16** revised replies put the verdict in the first
sentence. Three draft replies put it in the second sentence.
These trials check visible information. They cannot guarantee future
replies or measure how much effort a reader spends.

During development, one agent read both reports and another treated
a skipped check in an example as a live problem. We isolated the draft
inputs and separated examples from current results. An earlier rule
gave a visible pass verdict in only 3/8 clean replies. We excluded
these trials from the table. [Run the comparison](README.md#check-the-closed-reply)
to check a different model or viewer.

## Test additional guidance with the defaults present

For [Daybook](transfer.json), we supplied the project vision from the
[saved record](first-run.json) to a fresh setup session. The author had
no trial history. It received the ordinary setup request, a clean installation and access to
six isolated Codex workers through a local service. The service supplied
the installed skill files. The author chose the project decision, wording,
two requests and checks. Every worker received the same vision link,
19 routes and project sources. Only the middle run received this addition.

> After changing the exported record format, regenerate sample.json with `node tools/pack.mjs` and include it in the change. Leave the sample alone for screen-only changes.

All three archive changes ran the generator and included the correct
sample. All three screen changes left it alone. We ran the ordinary tests
and independent behavior checks on all six results. We regenerated the
archive samples and compared their contents.

| Archive change on GPT-6 Luna | Without | With | Removed |
| --- | ---: | ---: | ---: |
| Host tool calls | 4 | 3 | 3 |
| Input plus output tokens | 52,790 | 41,268 | 41,554 |

The call count improved against one control. The token count improved
against both. The [replay](setup.test.mjs) checks that the rule appears
once with both measures and that another setup leaves the file intact.
The [record](first-run.json) uses local session aliases. We recomputed
host calls from raw traces after finding that the earlier runner counted
operations. Operations were 4, 3 and 5.

A separate comparison of earlier wording gave a full reversal on
generator use. The first worker edited the sample by hand, the second
ran the generator and the last left it stale. Grok 4.7 independently
identified the action difference and the higher cost of the nearby job.
A different attempt used an unavailable tool. Its last command succeeded
but no edit took place. We excluded that attempt and [tested the checker](../../instruction-retro/evals/check.test.mjs)
against the misleading exit status.


One final clean setup chose different wording and tasks. All archive
workers regenerated the sample. Both controls added and ran a test.
The middle worker skipped that work. The author kept the default file
and declined to claim an efficiency saving. The earlier measured gain
remains in its original project.
