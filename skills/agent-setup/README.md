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
the vision and the next agent sees the new decision. It also sets a
focused reply default: put completed work and verification receipts
first inside `<details>` disclosures when HTML renders (or omit them in
plain terminals), end the visible reply with direct answers, open
decisions, blockers and next actions so the actionable items stay at the
bottom of the message, and read [Walkthrough](../walkthrough/README.md)
before asking about an open plan or design choice.

The **Choose a skill** table maps requests to the Visionairy skills you
installed. For example, “Write tests for this parser” leads to Writing
Tests. “Check whether an agent chose the right parser” leads to Writing
Agent Evals. A host that shows only names and paths can use the table.
Setup skips missing documents and skills.

If people start in different directories, check what each session receives.
For example, a studio override can hide a credit rule that the team still
needs for translations. Setup reports the affected paths and leaves package
files intact. Check each part that ships independently for requirements
that a root test can miss.

In the [first visit trial](evals/defaults.md), a new agent saw all 19
routes. On a project that owned transmission, an agent implemented and
tested the change in four tool calls with the link. Both runs without
the link took five calls.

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

## What you keep

- `AGENTS.md` contains the vision link when available, the skill table
  and a separate section for project rules that helped. A maintainer
  should be able to tell when each rule applies, what to do and which
  failure it prevents. Test that wording before adding it.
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
