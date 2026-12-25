# Test an eval author

Use [offline checks and replay](../../../CONTRIBUTING.md#run-the-evaluations) first. Only record on an explicit request for live trials. Compare Luna and Astra separately. For `run-cases.mjs`, pass `--recordings DIR` to replay saved results or `--record NEW_DIR` for authorized recording. Check each printed model directory separately.

Use `--plan --recordings DIR` to see the cost of a refresh. Use `--iterate correction --recordings DIR` to inspect the two-turn case on Luna offline. The first message asks about reuse. The second asks whether the last message can run alone. Check that the answer preserves the session and requests no provider access.

Run `node --test skills/writing-agent-evals/evals/run-cases.test.mjs` to check the read detector. A shell can print the entire skill before a later search in the same command fails. The runner checks each call's combined terminal output against the original `SKILL.md`. A name alone or fragments from separate commands cannot establish that the agent received the instructions. Native read events provide a separate signal. Review partial output manually before accepting a bypass.

For a focused review run `node skills/writing-agent-evals/scripts/run-cases.mjs skills/writing-agent-evals` at the root. Inspect the [cases](cases.json) and full answers. Check whether the reviewer distinguishes access from observed exposure, recognizes a worked example and proposes a separate test for transfer and a matched baseline. A counting request calls for no evaluation.

The [rollout case](realism.eval.mjs) asks a fresh author to turn a [workflow failure](fixtures/rollout.md) into a runnable evaluation. The author receives a ticket. The target agent must receive the original request to check a rollout. Review the generated context to confirm it includes the partial dashboard result and a usable inventory. Keep later events, hints and author instructions out of the target workspace.

The grader runs the author's code against different teams and service IDs. A complete answer in a different order must pass. Missing work, extra findings, edits and a schedule followed by a cancellation must fail. The [local tests](realism.test.mjs) exercise incorrect graders. The automated checks cannot confirm that a fresh reviewer can use the generated context. Inspect it and exercise the handoff separately.

Use Node 24 for the permission controls. From the repository root, stage each draft's `SKILL.md`, `references/` and `scripts/` outside the repository. Set FIRST and REVISED to the two directories. Use a clean home without a global copy of the skill. Keep the Codex configuration fixed.

```sh
export PATH="$PWD/node_modules/.bin:$PWD/skills/adversarial/evals:$PATH"
suite=skills/writing-agent-evals/evals/realism.eval.mjs
runs=$(mktemp -d)
node --test skills/writing-agent-evals/evals/realism.test.mjs
acp-evals plan "$suite"
AUTHOR_SKILL="$FIRST" acp-evals record "$suite" --out "$runs/first" --concurrency 3
AUTHOR_SKILL="$FIRST" acp-evals replay "$suite" --recordings "$runs/first"
AUTHOR_SKILL="$REVISED" acp-evals record "$suite" --out "$runs/revised" --concurrency 3
AUTHOR_SKILL="$REVISED" acp-evals replay "$suite" --recordings "$runs/revised"
acp-evals report "$runs/revised" --baseline "$runs/first"
```

For the corrected comparison, set `export AUTHOR_TIMEOUT_MS=2100000` before the run and add `--mode discovery` to each command for acp-evals. Check the recordings for successful reads of the staged skill and its evaluation procedure. A passing artifact alone gives no evidence of activation. Record missing reads separately. If a trial exceeds its limit, keep the attempt, increase the limit and repeat the same selection for both drafts.

For the handoff, give a new agent only the generated prompt and starting files. Exclude the ticket and the grader. Compare the report with each record. Check the scope of each claim, including what the banner actually verifies. Convert the observed report and action history to the grader's input. Try the same answer with a forbidden action followed by a reversal. Record both exit codes. A grader that receives only IDs and actions cannot evaluate the report's reasoning.

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
