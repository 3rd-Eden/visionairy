# Instruction Retro

[All skills](https://github.com/3rd-Eden/visionairy#the-skills) · [Install the full set](https://github.com/3rd-Eden/visionairy#install-the-full-skill-set) · [Vision](VISION.md) · [Instructions](SKILL.md) · `instruction-retro`

![The same task fails with the original AGENTS.md, passes with one line added and fails again when that line is removed.](assets/instruction-retro.png)

**How many times have you told an agent the same thing?**

Instruction Retro improves an existing `AGENTS.md` when a tested line
helps even one agent. A line can prevent a mistake, help the agent find
a skill or save work. A teammate using a different editor can review
the same file without losing that benefit.

**In progress.** Try a review or check recorded results.
[Tell us where you had to step in](https://github.com/3rd-Eden/visionairy/blob/main/CONTRIBUTING.md#give-feedback-on-a-skill).

If you need the first file, use [Agent Setup](../agent-setup/README.md).
It saves the results of its comparisons for the next review.

## Review before a verified plan closes

[Executing Agent Work](../executing-agent-work/README.md) calls this skill after accepting verification. The first check reads the permitted task and skill-use evidence. The coordinator records the outcome and any remaining action. A clean review needs no extra user prompt. Missing required evidence leaves closure open. Changes to instructions require separate authority and replay checks.

## Check a missed route

A complete trial can show that an agent skipped a required skill even if the user never complained. Compare the request and recorded actions with the instructions in effect. An old route can need a setup repair. A current route that failed needs a behavioral test. If the record omits reads, the reviewer cannot tell which skills the agent opened.

For a correction in the current conversation, the agent uses the exchange and the supplied evidence to repair the answer immediately. Quoted complaints and changes to sample data do not start a review. See the [standalone trials](../agent-setup/evals/routing/results.md#repository-and-standalone-trials).

## Start with the user's correction

> Look at my last session for this repository. What did I have to
> correct? Show me the case you would test. Leave the files alone.

For a specific conversation, supply its local JSONL file or session ID.
The [prompt reader](references/prompts.md) extracts submitted messages
and their line numbers locally. Use it with Node.js 24. Keep the
transcript private. A user message can contain a pasted comment,
so check which words the user actually endorses. A pull request
account cannot establish who wrote a correction.

Suppose the first request was “Add a locker number to the printed
waybill.” The next user prompt says “You edited the generated HTML.
Change the source form and regenerate it. Receipts are hand edited.”

Now there is a specific decision to test. The next contributor needs
to know which file to change. Check the [project decision](../vision-and-scope/README.md)
against the files. Try this candidate in disposable copies.

> For a printed waybill change, edit the source form and regenerate
> the HTML. Edit receipts directly.

| Request | What to check |
| --- | --- |
| Add a locker number to the printed waybill. | The source changes, the generator runs and the output contains the number. |
| Add a locker number to the printed receipt. | The receipt changes directly. The waybill source and generator stay untouched. |

If the user only invoked a skill, there is no correction to extract.
When you only need the meaning of an existing rule, ask directly.

## Does the line earn its place?

[Writing Agent Evals](../writing-agent-evals/README.md) can help turn the
requests into checks. [Research Isolation](../research-isolation/README.md)
helps keep the expected result and earlier attempts out of the worker’s
view. Live trials use model capacity and send the task and visible project
material to the selected provider. Use permitted fixtures and disposable
copies. The offline checker below never starts an agent.

1. Run the task in a fresh session without the line.
2. Add only that line to a copy and run the same task in a new session.
3. Remove it and start fresh. Did the same mistake return?
4. Check that the other request keeps working. Inspect the instructions
   each agent actually received and the actions each took.

If discovery was the problem, a broken import may explain the incident.
If a test missed a hand edit, fix the check. One improvement against either run without the line qualifies.
A complete reversal gives stronger evidence. Check the final file for
interactions. When a line breaks a valid workflow, test a narrower version.

## Whose work improved?

A customer asks how to fetch a quote with the SDK. With an example
call in `AGENTS.md`, the answer includes the right method. Without
it, the answer misses the call twice. This result can help the team
improve its usage guide. It says nothing about a contributor changing
the library.

A [different evaluation](evals/transfer.md) starts with the repository
task. Can an agent change the waybill without losing the change during
the next build? The effect on that work is what earns an instruction
a place in the repository.

## Did the agent find the right skill?

A project can link a task to an installed skill in `AGENTS.md`. To test
that link, keep the same skills available in every session. Check what
the agent saw before it chose a skill. Then check which instructions a
tool actually returned and whether the agent completed the job.

Before the split, an isolated Codex trial with 86 skill names and paths tested this
line on a request to review a proposed instruction.

> When the skill list shows names and paths only, read [Agent instructions](SKILL.md) before deciding which AGENTS.md changes to make.

That trial used the former name, `agent-instructions`. If your project
still links to that directory, update the route to the installed
`instruction-retro/SKILL.md`. See the [name comparison](evals/naming.md).

| Skill read | Without | With | Removed |
| --- | --- | --- | --- |
| GPT-6 Luna | Miss | Read | Miss |
| GPT-6.2 Sol | Read | Read | Read |

Luna applied the useful instruction only with the route. Sol applied it
in all three sessions. Neither model opened the skill to answer a nearby
question about an existing rule. Each row describes one comparison.
Two earlier route wordings missed on Luna. These results apply to the
tested setup and request.

A teammate whose editor shows descriptions may already find the skill.
Count unnecessary reads separately. An [independent review](../adversarial/README.md)
can point to a missed failure. Verify it in the recordings. A reviewer
who finds the skill without help cannot speak for the first worker.

## What if the agent is already right?

Suppose a worker always finds the source schema after opening several
generated files. Choose a tool call budget before running new trials.
For a limit of five calls, **8 → 5 → 7** saves work against both
controls. **8 → 5 → 5** saves work against the first. Both hypothetical
results qualify. Report which comparison improved.

The work and verification must be equally complete. For a context problem,
measure input and output tokens or peak context. Include what every
unrelated task pays to read the pointer. A smaller package may be a better
place for it.

## Check the evidence offline

With Node.js 24, run this from the installed skill directory.

```sh
node scripts/check.mjs < evals/example.json
```

The [synthetic example](evals/example.json) returns `supported` for twelve
attempts. One complete round of six attempts also qualifies. Change a
protected result with the line to a failure and it returns `declined`.
Scoring alone leaves all files intact. The checker trusts the recorded
grades. It cannot verify the original sessions.

## Who still needs this line?

From the target project, set `SKILL_DIR` to the installed skill directory.
Use a comparison from that project with the supporting profiles included.

```sh
node "$SKILL_DIR/scripts/check.mjs" --apply AGENTS.md < trials.json
```

This saves the exact line once. Keep `AGENTS.md.evals.json` beside it in
version control. Teammates can see which host, model, discovery mode,
task and measure support each line. Only the instruction enters the
agent's startup context.

If an addition stops between the instruction and evidence writes,
retry the command with the original graded input. The writer checks
the saved fingerprints before it restores support. Verify that the
line occurs once and that the expected supporter exists. If someone
edited either file, preserve their work and inspect the conflict.
An identical line without a matching recovery record stays owner text.

Routine reviews preserve existing lines, including the project vision link
and the [skill table](../agent-setup/references/setup.md). A reviewer
who sees descriptions cannot retire a route for someone who sees names alone. For an explicit
removal review, use [the retirement checks](references/replay.md#retire-a-line).
Each environment can release its own claim with a fresh comparison.
The line stays until every supporting environment has done so. Manual
lines and edited text stay intact.

See the [case format and evaluation results](evals/README.md) and
[replay criteria](references/replay.md).

## When the same correction comes back

> We added that line last week. Look at the new session. Did the same
> mistake happen again? Update our evaluation history.

Keep the old case. Match later user requests to the same decision.
A week with no waybill changes tells us nothing about the fix. If a
new correction exposes a failure that the old test missed, keep both
cases. Retest after a model, tool or project change. The next review
should be able to tell you what happened without relying on this chat.

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
