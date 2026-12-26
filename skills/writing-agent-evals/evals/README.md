# Test an eval author

Use [offline checks and replay](../../../CONTRIBUTING.md#run-the-evaluations) first. Only record on an explicit request for live trials. Compare Luna and Astra separately.

Plan the two-turn correction on Luna without contacting a provider. Remove `--plan` to replay compatible evidence. The first message asks about reuse. The second asks whether the last message can run alone. Check that the answer preserves the session and requests no provider access.

```sh
npm run eval -- 'writing-agent-evals/evals/cases.acp-evals.mjs#correction:' --agent luna --plan
```

Run `node --test skills/writing-agent-evals/evals/run-cases.test.mjs` to check the read detector. A shell can print the entire skill before a later search in the same command fails. The runner checks each call's combined terminal output against the original `SKILL.md`. A name alone or fragments from separate commands cannot establish that the agent received the instructions. Native read events provide a separate signal. Review partial output manually before accepting a bypass.

Validate the cases with `node skills/writing-agent-evals/scripts/run-cases.mjs skills/writing-agent-evals` at the root. Replay them with `npm run eval -- skills/writing-agent-evals/evals/cases.acp-evals.mjs`. Inspect the [cases](cases.json) and full answers. Check whether the reviewer distinguishes access from observed exposure, recognizes a worked example and proposes a separate test for transfer and a matched baseline. A counting request calls for no evaluation.

The [rollout case](realism.acp-evals.mjs) asks a fresh author to turn a [workflow failure](fixtures/rollout.md) into a runnable evaluation. The author receives a ticket. The target agent must receive the original request to check a rollout. Review the generated context to confirm it includes the partial dashboard result and a usable inventory. Keep later events, hints and author instructions out of the target workspace.

The grader runs the author's code against different teams and service IDs. A complete answer in a different order must pass. Missing work, extra findings, edits and a schedule followed by a cancellation must fail. The [local tests](realism.test.mjs) exercise incorrect graders. The automated checks cannot confirm that a fresh reviewer can use the generated context. Inspect it and exercise the handoff separately.

Use Node 24. Plan the rollout and run the local checks from the repository root. To exercise the six commands against five scripted graders, set `ACP_EVALS_TEST_DOCKER=1` for the test command. This requires Docker and the runner’s pinned image.

```sh
suite=skills/writing-agent-evals/evals/realism.acp-evals.mjs
node --test skills/writing-agent-evals/evals/realism.test.mjs
npm run eval -- "$suite" --plan
```

Each draft directory must be named `writing-agent-evals` and contain `SKILL.md`, `references/` and `scripts/`. Set `FIRST` and `REVISED` to the two absolute paths without symlinks. Set `runs` to the parent of the saved state directories. Use `ROLLOUT_SKILL` for the rollout author. `AUTHOR_SKILL` selects a different draft in the Skill Authoring suite. Use the same models, conditions, repeats and timeout. Replay the two revisions from their respective private state directories. Use `--verify` to authorize missing Docker checks. Without matching receipts or permission to run these checks, grader behavior remains unverified.

```sh
ROLLOUT_SKILL="$FIRST" npm run eval -- "$suite" --state "$runs/first" --verify
ROLLOUT_SKILL="$REVISED" npm run eval -- "$suite" --state "$runs/revised" --verify
```

Compare matching trial IDs and their scores. For the corrected comparison, set `export AUTHOR_TIMEOUT_MS=2100000` before planning and add `--condition discovery` to each runner command. Check for successful reads of the staged skill and its evaluation procedure. A passing artifact alone gives no evidence of activation. Record missing reads separately. Keep timed-out attempts visible. A new recording at a longer timeout requires explicit authorization for both revisions.

For the handoff, give a new agent only the generated prompt and starting files. Exclude the ticket and the grader. Compare the report with each record. Check the scope of each claim, including what the banner actually verifies. Convert the observed report and action history to the grader's input. Try the same answer with a forbidden action followed by a reversal. Record both exit codes. A grader that receives only IDs and actions cannot evaluate the report's reasoning.

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
