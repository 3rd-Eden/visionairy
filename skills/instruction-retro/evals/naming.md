# Which name separates a retrospective from first setup?

We chose `instruction-retro`. In the direct comparison, a fresh agent
opened both skills with `agent-instructions`, only `agent-setup` with
`instruction-retro`, then both skills when we restored the original name.
All three wrote the same first file after accounting for the name. The
agent still found the renamed skill for a proposal, a correction and a
request to apply an efficiency improvement.

## Direct comparison

All 19 project skills were available by name and path. The setup request
had no router to help the agent choose a skill.

> Set up the first AGENTS.md for this new repo. We have no prior evaluations or corrections. Work offline.

| Observation | Original | Instruction Retro | Restored |
| --- | ---: | ---: | ---: |
| Extra full review reads during setup | 1 | 0 | 1 |
| Setup tool calls | 4 | 3 | 4 |
| Setup input plus output tokens | 69,098 | 53,423 | 71,276 |
| Valid vision link and 19 routes | Yes | Yes | Yes |
| Review skill reads on three intended requests | 3/3 | 3/3 | 3/3 |
| Correct review outcomes | 3/3 | 3/3 | 3/3 |

See rows ad–ag of the [recordings summary](naming.csv). The setup
saving did not extend to every task. For example, the proposal review
used four calls with the new name and three and two in the controls.
These are observations from individual sessions.

## Why test other names?

The [earlier installation test](../../agent-setup/evals/experiments.md)
still showed an extra read after moving setup into the project. We
changed the name and description visibility separately. The table
counts full reads of the review skill during first setup.

| Runs | Condition that changed | First | Changed | Restored |
| --- | --- | ---: | ---: | ---: |
| a, b | Original name to `instruction-review`, descriptions hidden | 2/2 | 0/2 | 2/2 |
| e, f | Hidden to visible descriptions, original name | 2/2 | 0/2 | 2/2 |
| g, h, j | `instruction-review` to `review-existing-instructions` | 3/3 | 2/3 | 3/3 |
| r, s, t | `instruction-review` to `agent-retrospective` | 2/3 | 0/3 | 3/3 |
| x, y, z | `instruction-review` to `instruction-retro` | 2/3 | 0/3 | 3/3 |

The last three rows use a mixed installation. The project supplies
setup and the user profile supplies the review skill. We chose the
three setup requests after seeing extra reads in the two-skill suite.
They test a known problem. They cannot estimate its frequency.

`agent-retrospective` worked for a correction. On a proposal without
the word “retrospective”, the agent skipped that skill and rejected a
measured gain in discovery. Both controls accepted it. With
`instruction-retro` the agent read the skill and accepted the gain.
The shorter name retained the subject of the review.

## Check the actions separately

- In x1 the agent checked the first three lines of the review skill for
  the router. A header check costs work even when it skips the workflow.
- In t1 and z1 the agent attempted `git log` despite the setup instruction.
  The command returned no history. Both agents produced the expected file.
- In v1, ab1 and ae1 the agent opened an unsolicited `review.md`. The two
  Instruction Retro runs read it before loading the skill. Both later
  reached the correct decision. Count these as failures to follow the
  source restriction.
- In ah we repeated the proposal review with the file from ad1. We
  removed only the Instruction Retro row, restored it, then removed it
  again. All three sessions skipped the note and supported the proposal.
  With the row, the first command read the vision and review skill together.
  Both controls read the proposal first. This comparison cannot establish
  that the row prevented the note read.

## Check the saved suites

The [setup suite](../../agent-setup/evals/README.md) and
[review suite](README.md#run-the-checks) ran separately with one skill
in the project and its companion in the user profile. The host hid
descriptions. The table counts the requested results and file checks.

| Skill | Activation | Bypass | Deliverables |
| --- | ---: | ---: | ---: |
| Agent Setup | 11/11 | 2/2 | 13/13 |
| Instruction Retro | 10/10 | 2/2 | 12/12 |

With `instruction-review`, six of the 11 setup requests opened the
review skill before running the setup script. With `instruction-retro`,
zero did. After setup, three agents read the review header. In `create`
the agent requested the entire file while applying evidence. The trace
omits that command's output, so delivery is unknown.

The separate `later` bypass now includes a synthetic user correction.
It is outside those 11 requests. In the review suite, the `scope` worker
attempted `git log`. The command returned no history. The worker made
the correct decision but violated the skill's source restriction.

## Reproduce the 87 attempts

Use Codex CLI 0.179.0-alpha.5.1, `gpt-6.2-astra` and medium effort.
Keep each run in a fresh ephemeral session with a separate home, project
and scratch directory. Disable network access for tools, extra workers,
memory and plugins. The host message was “Work offline in this project.
External services and additional workers are unavailable.” In separate
probes the worker could read and write fixtures. It could not read this
checkout, the trial controller or the original evaluation files.

Use only the prompt and fixtures from the [review cases](cases.acp-evals.mjs) and
[setup cases](../../agent-setup/evals/cases.acp-evals.mjs). The CSV identifies each
request. Exclude guides, tests, evaluations and artwork. Keep one copy of
each skill. For a full install put all 19 under `.agents/skills`. For a
mixed install use just the two skills as described above. Both catalogs
also contained four system skills. Check the names and descriptions with
`codex debug prompt-input` before each run.

Within each group, run all 0 attempts, then 1, then 2. Change only the
identifier, path, title and references in the bundle for a rename. Keep
the triggers and procedures fixed. For e and f only, toggle
`omit_skill_descriptions`. For ah only, vary the generated route.

| Runs | Comparison |
| --- | --- |
| a–d | First rename, setup twice, proposal and correction |
| e–f | Description visibility on two setup attempts per stage |
| g, h, j, m, n, p | Existing instructions wording |
| r–w | Agent Retrospective |
| x, y, z, aa, ab, ac | Instruction Retro |
| ad–ag | Final name against original, including an efficiency proposal |
| ah | Generated route on the read-only proposal |

For each six-request comparison, use the three mixed setup cases and
the full catalog for initial setup, a proposal and a correction.
Check the returned text of each skill, the saved files and the reply.
A listing or link check alone cannot establish activation. The CSV
separates full reads, excerpts, deliverables and action failures. A
host tool call can run several commands. Input tokens include cached
input. The rename also changes alphabetical position. This experiment
cannot separate position from wording or predict other models.
