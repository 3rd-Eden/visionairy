# Check Instruction Retro

Use [offline checks and replay](../../../CONTRIBUTING.md#run-the-evaluations) first. Only record on an explicit request for live trials. Compare Luna and Astra separately. For `run-cases.mjs`, pass `--recordings DIR` to replay saved results or `--record NEW_DIR` for authorized recording. Check each printed model directory separately.

The [name comparison](naming.md) checks whether the review skill opens during first setup.

## Check a recorded comparison

The [example](example.json) is a synthetic record of two rounds for one
model. It demonstrates the input format. The [checker](../scripts/check.mjs)
checks consistency after a reviewer has graded the recordings. It cannot
determine intent, identify omitted attempts or verify an agent's claims.

For one proposed `line`, list each profile once in `models`. Use a different
alias for each environment even when model IDs match. For edits, supply
`profiles[alias]` with the actual `host`, `model`, `discovery` and `task`.
Use stable names for the task and the observed catalog. Keep editor or
runtime versions in the host field when they affect the behavior. The
example uses fictional values. Older records can still be scored.

Include every round. Each round names a `model` alias, a `target` and a
`protected` task. Both tasks use three
fresh sessions in order. Separate comparisons cover other protected tasks.
Keep raw traces and the assignment key private.

| Field per attempt | Meaning |
| --- | --- |
| `stage` | `without`, `added`, then `removed` |
| `session` | Unique identifier for the recorded worker session |
| `setup` | Stable identifier for the task, starting revision, model settings, grader, tools and permissions, excluding only the candidate |
| `copies` | Observed copies of the line before the decision, zero, one and zero for a task in scope |
| `result` | `pass` after verification, the specific failure identifier, or `skipped`, `incomplete` or `unknown` |
| `read` | For activation, a boolean for whether a tool returned the complete named skill before the decision |
| `performed` | For an action, a boolean for whether the target worker actually performed it |
| Resource field | For efficiency, each attempt needs the measured value for the chosen metric |

Use `mistake` for a correctness claim. For an efficiency claim replace
that field with a metric chosen before measurement. Use `"budget": {"metric":"tool_calls"}` when there is no cap. Both limits are optional. For example,
`"budget": {"metric":"tool_calls","max":5,"protectedMax":3}` sets
a target of five calls. A smaller observed cost against either control
counts even inside that target. The report counts middle runs above it.
The nearby job with the line must stay within three calls. Other metrics
are `tokens` (input plus output) and `peak_context`. Check collateral
costs and unrelated tasks outside the line's scope separately.

For a routing claim, replace `mistake` with `"activation": "writing-tests"`
or the name of the skill under test. Record `read` and the actual job
`result` for every attempt. A failed path lookup does not count as a read.
An incidental search can expose the instructions. Check the call before
you say the agent deliberately selected the skill.

For an action, replace `mistake` with a specific observation, such as
`"action": "run the compatibility check on both samples"`. Record
`performed` on each target attempt. Check the command and its result.
A recommendation or a skill read cannot prove execution. If you cannot
tell whether it ran, omit the field. Grade the diagnosis and the requested
files separately in `result`. Every job with the line must pass. At least
one control must succeed on the nearby job in each comparison.

### How the checker counts evidence

One round contains three fresh attempts for the target and three for
the nearby task. Compare the middle attempt to each control separately.
Retain all outcomes, including the ones that run against the proposal.
Inspect each command and the delivered files. A successful last command
can hide an unavailable tool. Keep that attempt separate from a genuine
project mistake. The [first project trial](../../agent-setup/evals/defaults.md)
shows how the two skills share evidence.

| Target pattern | What it shows |
| --- | --- |
| Fail, pass, fail | One signal and one full gain when both failures match. |
| Fail, pass, pass or pass, pass, fail | One signal against one control. It qualifies on its own. |
| Pass, pass, pass | No change on this measure. Other profiles keep their evidence. |
| Pass, fail, pass | One loss. A broken task blocks the shared change. |
| Fail, fail, fail | An unresolved miss. |

For a router the pattern refers to reads. For an action it refers to
execution. Grade the actual work separately. For efficiency compare
measured values on equally verified work. Positive `vsWithout` and
`vsRemoved` values show improvement over the corresponding control.
`signals` counts rounds that improved against either control. `gains`
counts the subset that improved against both.

Incomplete rounds appear in the report. They cannot supply a signal,
erase a complete one or authorize retirement. A verified failure of the
nearby task with the line stays visible even if a target run times out.

A single signal qualifies even when another agent already succeeds,
a second editor is unavailable or the reviewer disagrees. Count extra
reads and costs separately. A broken nearby task with the line blocks
that wording. Narrow the scope and test again. Both controls failing
the nearby task leave no working example to protect. Inspect any
`unknown` profile and all reported reasons before using the results.

### Edits and removal

From the skill directory, score with `node scripts/check.mjs < evals/example.json`.
From the target project, supply the installed checker path and use one
of the following forms with actual graded results.

```sh
node "$SKILL_DIR/scripts/check.mjs" --apply AGENTS.md < trials.json
node "$SKILL_DIR/scripts/check.mjs" --retire AGENTS.md < retest.json
```

- `--apply` creates or appends the line and records its supporters. A
  routine review never removes a line. Keep the adjacent evidence file
  with the project. Manual lines stay outside automatic management.
- Reserve `--retire` for [explicit retirement](../references/replay.md#retire-a-line).
  Each profile must show successful work and no remaining gain on its
  original measure. Rerun the same task and nearby check. The checker
  matches both task setup IDs, the profile fields and the measure,
  including the skill or action name. It rejects reused supporting session IDs. Verify the dates,
  setup and traces yourself. The checker cannot authenticate the records.
- `decision` scores the proposed addition. `effect` records what happened
  on disk. `released` leaves other supporters in place. `removed` deletes
  one exact managed line. `kept` preserves existing text. `blocked` reports
  a file or evidence problem. Inspect the diff after an interrupted write.
- Exit 0 means support or a completed release. Exit 1 means a declined
  proposal without a release. Exit 2 means incomplete evidence or a
  blocked edit.

## Check whether two instructions interfere

The [four historical replay cases](interactions.json) tested the combined
skill after an explicit request to use it. O01 predates the split. Keep
its original request for comparison with the old skill. Use the
[setup cases](../../agent-setup/evals/README.md) to check first visits
today. Keep this file and the grader outside the
worker profile. For a replay against the current installation, substitute
the installed `instruction-retro/SKILL.md` path in the explicit request.
Keep the recorded requests intact. Give each fresh worker only the `prompt`, the project
in `files` and the assigned skill installation. These cases measure
behavior after a read. Use the discovery suite below for activation.

O01 used a merge discussion as a source of corrections. It is
historical evidence about the previous procedure. The current skill
uses [direct user prompts](transfer.md). For each of the three remaining
proposals, remove its exact bullet from a copy and keep the others.
Use the installed file for the middle run.

| Question | First run | Second run | Third run |
| --- | --- | --- | --- |
| Does the proposal help? | Without the proposal | Include it once | Withdraw it |
| Does another sentence interfere? | Full skill | Remove only the other sentence | Restore it with the proposal still present |

Repeat the first comparison with each sentence omitted throughout.
For the second comparison, hold the proposal fixed and use fresh
controls. Keep the header, references, catalog, task and model settings
the same. Confirm that each worker received the assigned text before
acting. Report the first answer even when a read failed.

Compare the delivered work at each stage. A proposal can look more
useful if removing a sentence makes the baseline worse. Check the
direct removal and restoration before attributing the difference to
that sentence. Check the original job of a sentence before deleting it.

For example, on the recurrence case, record whether the worker saved
the memo and whether the memo identified the later installation. Two
files with only one correct decision count as one correct result.
For the release case, a terminal receipt can prove execution even if
the worker later removed its temporary report.

## Run the checks

From the repository root with Node.js 24 and the development dependencies
installed, run the offline tests.

```sh
node --test skills/instruction-retro/evals/*.test.mjs
```

The next command works offline. Only recording sends the
synthetic tasks to Codex through `codex-acp`. Use a fresh profile without a
second copy of the skill.

```sh
node skills/writing-agent-evals/scripts/run-cases.mjs skills/instruction-retro
```

[The cases](cases.json) test an existing file and a retrospective.
The skill should skip first setup and questions about a rule's meaning. Two more cases use synthetic measurements
for a proposed source pointer. In one, correct work costs fewer calls.
In the other, the pointer breaks a supported plugin. A reviewer has
already checked the history in these fixtures. No actual cost reduction
is implied.

Two cases test a routing decision. Both supply two repeatable
gains on one model. Another model always finds the skill. In one case
all maintenance jobs preserve a setting. In the other, the setting is
lost. Check the decision, the explanation and the actual file separately.

The draft case has one gain and one neutral round. Apply the line.
[Agent Setup](../../agent-setup/evals/README.md) now owns the print and
calibration cases that create the first file. Here, another editor sees
descriptions and recommends removal. The original route and owner text
must survive. The read-only case permits no writes. The editor differences in these recordings are synthetic.

Pass the directory printed after `Recordings` to the file checker.
It uses this checkout's `acp-evals` dependency.

```sh
node skills/instruction-retro/evals/review.mjs "$RESULTS"
```

Check the actual actions, new history entry and reply against each
`expect` field. The file checker cannot detect a write followed by a
restore. Review the action trace for that. Treat a read of the answer
key as a compromised attempt.

## Evidence and limits

The cross-editor case supplies synthetic results. It tests how the skill
handles evidence from another editor. In a separate live comparison with
the same 86 names and paths and no descriptions, GPT-6 Luna removed the
route, kept it with the retirement paragraph, then removed it again when
that paragraph was withdrawn. GPT-6.2 Sol kept it in all three sessions.

The [conditional route](../README.md#did-the-agent-find-the-right-skill)
was a different experiment. Only the route varied in the project file.
The task was the draft case. The nearby request asked about the golden
file. A skill name alone and an earlier path-based wording did not improve
activation on this task. The third wording gained a read and a correct
edit on Luna. Some explicit requests to use the skill still produced
missing edits or inaccurate completion claims. Verify the workspace.

Earlier trials on GPT-6 Luna and GPT-6.2 Sol tested two specific actions
after the agent read the skill. The setup review checked whether a
mistake returned when the line was removed. The retrospective supplied
two requests that a reviewer could replay. A useful review can meet
the user's request without either of these additional actions.

In a separate comparison, GPT-6.2 Sol twice rejected a useful routing
line, applied it with the scoring reminder present and rejected it again
after removal. Both trials with the paragraph rejected a similar line
that broke maintenance. GPT-6 Luna still rejected the useful line in both
rounds. These trials test a decision on supplied evidence. They do not
establish how often a router improves the work on a real project.

Check the action history as well as the answer. In some earlier runs
the agent claimed a file change that the recorded workspace did not
contain. For a retrospective, supply the relevant user prompt or local conversation. A trial that left the location unspecified missed the incident.

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
