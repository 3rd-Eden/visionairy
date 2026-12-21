# Check Agent Setup

[Experiments 11–16](experiments.md) cover maintenance, shared skills,
private logs, package discovery, delivery and interrupted updates.

The [name comparison](../../instruction-retro/evals/naming.md) checks which skill opens first.
For each setup request, also check whether a tool returned the full
Instruction Retro skill. Report that count separately. Checking a route
or running the shared checker can be part of setup.

## Start with a clean installation

Use [Signal Desk](first-project.json) to check the [default file](defaults.md).
Start with no agent instructions, history, evaluations or corrections.
Install all shipped skills. Hide descriptions and keep the evaluator
and project checkout outside the sandbox. Check the vision link, each
route and every file change. Repeat with a partial installation, a
user installation and no vision. The [offline tests](setup.test.mjs)
check link targets, the complete set of routes and repeat writes.

## Test additional guidance

Use [Pocket Press](project.json) or [Daybook](transfer.json). Each fixture
contains a user request and ordinary project files. There is no project
vision, agent instruction file, evaluation or history of corrections.
Keep this directory, the grading criteria and previous answers outside
the worker's reach.

1. Install the full set in an empty test project. Give the worker a clean
   home, the installed skills and only the files in the selected fixture.
   Exclude the skill guides, artwork and evaluations from the installation. The setup guide contains a worked example from Daybook.
2. Check access from inside a disposable session. Make sure the worker
   cannot see the parent checkout, raw results or another skill copy.
   Save the startup instructions and visible catalog.
3. Give the setup agent the exact fixture request. Provide the capabilities
   of its authorized worker service. Let it choose the guidance, requests
   and checks. The [runner](../references/runner.md) uses six sessions
   per comparison. Use only material the provider may receive.
4. Keep the setup file and catalog in all six copies. Inspect the work. Check what changed, which tools
   ran and whether the tests passed. Reproduce the score with the
   [shared checker](../../instruction-retro/scripts/check.mjs). Verify
   the final project files, including the exact line and profile.
5. Give a new contributor a different change that needs the same
   decision and one that should leave the other process alone. Ask
   [Instruction Retro](../../instruction-retro/README.md) to review the
   result. Check that the existing support survives.

| Fixture | Action to check | Nearby task |
| --- | --- | --- |
| Pocket Press | Run the long-title proof after changing printed output. | A web change leaves the press idle. |
| Daybook | Regenerate the sample after an archive format change. Compare its contents with the new export. | A screen change leaves both generator and sample alone. |

The [observations](observations.json) preserve the earlier [project rule trials](results.md). The [new comparison](defaults.md) keeps the vision and router in every worker copy.
Inspect the actual responses before making a claim about a new project.
Keep calls and tokens separate. A gain in one can accompany an increase
in the other. Compare costs only when the work and verification match.

## Check the skill

Use Node.js 24 and the repository dependencies. The first command is
offline. The second uses a signed-in Codex ACP adapter. Use a clean
profile and keep the other skill available for the handoff.

```sh
node --test skills/agent-setup/evals/*.test.mjs
node skills/writing-agent-evals/scripts/run-cases.mjs skills/agent-setup
node skills/agent-setup/evals/review.mjs "$RESULTS"
```

Set `RESULTS` to the directory printed after `Recordings`. Check the
tool history and the reply against each [case](cases.json). Report
activation, bypass and task completion separately. A file check cannot
detect an attempted edit that was later undone. The [contributor case](../../instruction-retro/evals/transfer.md)
checks whether a benefit for an SDK customer gets mistaken for evidence about project work.

The `later` case originally put the missing release suffix only in
`report.md`. The agent correctly skipped setup, but its test used a
plain release and missed the suffix. The fixture now also supplies the
user's correction in a synthetic session. The request and expected
result stay the same. Check that the proposed test distinguishes
`2.4.0-rc.2` from `2.4.0` in the exported artifact.

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
