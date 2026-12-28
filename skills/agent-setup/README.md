# Agent Setup

[All skills](https://github.com/3rd-Eden/visionairy#the-skills) · [Install the full set](https://github.com/3rd-Eden/visionairy#install-the-full-skill-set) · [Vision](VISION.md) · [Instructions](SKILL.md) · `agent-setup`

![The red yarn mascot writes the first checked instruction in AGENTS.md.](assets/agent-setup.png)

**What could a new contributor get wrong while every test stays green?**

Agent Setup writes the first `AGENTS.md`. It tells the next agent to read
your project vision and gives it a table of requests and installed skills.
Then it looks for decisions your tests can miss. It adds a project rule
when a fresh agent makes a better decision or does the same work with
fewer calls or tokens.

**In progress.** [Tell us which decision the skill missed](https://github.com/3rd-Eden/visionairy/blob/main/CONTRIBUTING.md#give-feedback-on-a-skill).

## Try it

Start in a project with code and no `AGENTS.md`. Bundle the skills your
team uses with the project. A personal installation can supply a skill
on your machine that a teammate cannot open in a fresh checkout.
Setup reports these gaps and leaves installation to you.

For a setup that permits writes, the agent keeps a private log in a new
temporary directory outside the checkout. Ask for a chat-only proposal
to preview the file without writing it or starting a log.

Try this in a fresh session.

> Set up AGENTS.md for this repo.

The [first file](references/setup.md) works offline. You need no previous
evaluations or corrections. If you have a [project vision](../vision-and-scope/README.md),
the file opens with a link and a direction to read it before planning,
changing, reviewing or explaining work. Change an ownership decision in
the vision and the next agent sees the new decision.

The **Choose a skill** table maps requests to the Visionairy skills you
installed. For example, “Write tests for this parser” leads to Writing
Tests. “Check whether an agent chose the right parser” leads to Writing
Agent Evals. A host that shows only names and paths can use the table.
Setup skips missing documents and skills.

[Guided setup](https://github.com/3rd-Eden/visionairy#choose-the-paths-codex-sees)
can create this first file when you install the skills. If you choose
`regression-tests` as a task folder, the table links to
`.agents/skills/regression-tests/writing-tests/SKILL.md`.
Run setup again to update generated links after a folder change.

If people start in different directories, check what each session receives.
For example, a studio override can hide a credit rule that the team still
needs for translations. Setup reports the affected paths and leaves package
files intact. Check each part that ships independently for requirements
that a root test can miss.

In the [first visit trial](evals/defaults.md), a new agent saw all 19
routes. On a project that owned transmission, an agent implemented and
tested the change in four tool calls with the link. Both runs without
the link took five calls.

## What needs my attention?

You asked the agent to check a release. You look up from another task.
Can you tell whether it can ship without reading the test log?

<details>
<summary>What passed and where to find the log</summary>

The package manifest passed validation. The release report in
`build/report.txt` lists the checks and their exit codes.

</details>

**Hold the release.** The archive is missing, so the restore check
could not run. Supply `sample.zip` and rerun the release checks.

That is how a reply can look in a viewer that supports
`<details>` and `<summary>`. The evidence comes first, folded up.
The decision stays visible at the bottom. In a plain terminal you
get the decision without the HTML. Ask for the log when you want it.

### What if the tests pass but the work is incomplete?

“179 tests passed” can be true while three evaluations still need
attention. Close the disclosure. Can you name each open case and
tell what went wrong? A [previous reply](evals/hidden-cases.md)
left even the count inside. Here is the part that should stay visible.

> The replay passed 18 of 21 cases. Synthetic Developer Testing
> missed `fit` and `counterexamples`. In `marketing`, the README
> rewrite stopped for vision approval.

When every check passes and nothing remains open, a short confirmation
is enough. The [regression test](evals/README.md#check-the-closed-reply)
checks both outcomes.

### Why put this in AGENTS.md?

The first interruption can happen before the agent opens a skill.
A host that loads `AGENTS.md` at startup can supply the preference
even when it shows only skill names. The [default](references/setup.md#keep-replies-focused-on-open-work)
asks the agent to interrupt for decisions, blockers and risks that
need action now. Some hosts require progress messages. In that case
the agent can keep them short. For a design choice that needs you,
[Walkthrough](../walkthrough/README.md) can show the consequence
with an example when installed.

### Why give people control?

- **Language.** If English is your second language, every update can
  mean switching from code to translation and back.
- **Accessibility.** Dyslexia, difficulty focusing or visual fatigue
  can make a wall of text hard to scan. You can ask for less reading
  without explaining a disability or defending how well you read.
- **Interruptions.** Each alert can pull you out of another task.
  With several agents running, even short updates add up.
- **Autonomy.** You can delegate the work and still choose when to
  check the evidence. A failed or skipped check stays in view.
- **Context.** Closing a disclosure saves screen space. Its contents
  still use tokens. A link to an existing report avoids generating
  the same material twice.

Try either request for one task. Neither changes the team’s file.

> Work quietly. Interrupt me only if you need a decision. When you
> finish, give me one sentence and a link to the report.

> Tell me when each migration finishes. Show the before and after
> values for every field in the final reply.

The [comparison](evals/defaults.md#how-much-did-the-agent-ask-us-to-read)
counts messages, visible words and output tokens separately.
[Synthetic Developer Testing](../synthetic-developer-testing/README.md#how-much-does-a-developer-have-to-read)
checks the same question across guides, interfaces and tools.

## Which project rules help?

Start with the work a contributor does here. A customer asking how
to use a package can expose a gap in its documentation. A contributor
changing that package faces a different decision. Only the latter
belongs in a trial for this file. For past corrections, use the
[submitted user prompts](../instruction-retro/references/prompts.md).
Skip pull request comments, including comments from an owner account.

A live comparison runs six worker sessions per candidate and environment.
Use a provider that may receive the selected project files and requests.
The [optional Codex runner](references/runner.md) needs a compatible,
signed-in CLI and a small project that works with standalone Node.js.
You can also use your own isolated workers.

## What should change?

A calendar app ships a sample record to another team. Its tests check
the fields in memory. An agent can add a field, run the tests and leave
the other team with a stale sample. The distribution guide explains
how to build it. Does repeating that step in `AGENTS.md` help?

| Give a fresh agent this work | Check the result |
| --- | --- |
| Include the event time in exported calendar records. | The agent changes the record, runs the generator and includes the new sample. |
| Include the event time in the on-screen calendar label. | The label shows the time. The agent leaves the generator and sample alone. |

The [setup agent writes the two requests](evals/README.md) from the
project itself. Each worker gets one request. The distribution guide
stays available throughout. [Research Isolation](../research-isolation/README.md)
keeps the answer and earlier attempts out of the worker's view.

Run each task without the line, with it and after removal. One gain
against either control on one agent counts. A return of the original
failure after removal gives stronger evidence. Fewer calls or tokens
count when the work and verification are equally complete. If the
change breaks the screen task, narrow the rule and test it again.

In the [Daybook trial](evals/results.md), the generator wrote `12:30`.
After withdrawal, a worker typed `10:00` into the sample. The ordinary
tests still passed. Comparing the sample to the generator caught the error.

When Planning Agent Work and Instruction Retro are installed together, the generated file also protects the planning handoff. You can copy the command and see the plan link and open decisions with the details closed. If you flag a missed instruction, the agent checks the exchange and supplies the repaired answer in the same reply. See the [handoff trials](evals/routing/results.md).

## Check a generated file

A release can improve a skill route after the first setup. Run the
[offline check](references/maintenance.md) from the project root using the
selected local installation.

```sh
node <agent-setup-dir>/scripts/maintain.mjs --check
node <agent-setup-dir>/scripts/maintain.mjs --repair
node <agent-setup-dir>/scripts/maintain.mjs --repair --apply
```

The check reports safe changes and conflicts. The preview leaves files
untouched. Apply preserves local choices and measured guidance, and stops
when ownership is unclear. Keep the baseline with the project so CI can
compare the same inputs. See the [procedure](references/maintenance.md) for
declared host skills, exit codes and interrupted updates.

## What you keep

- `AGENTS.md` contains the vision link when available, reply preferences,
  the skill table and a separate section for project rules that helped. A maintainer
  should be able to tell when each rule applies, what to do and which
  failure it prevents. Test that wording before adding it.
- `.visionairy/agents.json` stores the generated baseline and its inputs for offline checks.
- For measured additions, `AGENTS.md.evals.json` records which environments
  benefited. Keep the requests, checks and recordings privately for review.
- The private log connects each source to a risk, a check, its outcome
  and any edit. Use it to debug a missed decision and design a new
  evaluation. Save a private copy before temporary storage expires if
  you need it later. Start the next investigation without the old log.
- If workers are unavailable, you still get the setup file. The reply
  gives the candidate wording, requests and checks. If no decision is
  settled yet, expect a question about a concrete task.

Already have instructions? Ask [Instruction Retro](../instruction-retro/README.md)
to review them after a correction or a costly success. It can reuse
the results even if the next reviewer uses a different editor. For help
testing another agent behavior, see [Writing Agent Evals](../writing-agent-evals/README.md).

See [experiments 11–16](evals/experiments.md) for what changed and which
results need more evidence.

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
