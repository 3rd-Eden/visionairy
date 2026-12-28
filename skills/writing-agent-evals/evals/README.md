# Test an eval author

Use [offline checks and replay](../../../CONTRIBUTING.md#run-the-evaluations) first. Only record on an explicit request for live trials. Compare Luna and Astra separately.

Plan the two-turn correction on Luna without contacting a provider. Remove `--plan` to replay compatible evidence. The first message asks about reuse. The second asks whether the last message can run alone. Check that the answer preserves the session and requests no provider access.

```sh
npm run eval -- 'writing-agent-evals/evals/cases.acp-evals.mjs#correction:' --agent luna --plan
```

Run `node --test skills/writing-agent-evals/evals/cases.test.mjs` to check the read detector. A shell can print the entire skill before a later search in the same command fails. The runner checks each call's combined terminal output against the original `SKILL.md`. A name alone or fragments from separate commands cannot establish that the agent received the instructions. Native read events provide a separate signal. Review partial output manually before accepting a bypass.

Preview the cases with `npm run eval -- skills/writing-agent-evals/evals/cases.acp-evals.mjs --plan --format json` at the root. Replay them with `npm run eval -- skills/writing-agent-evals/evals/cases.acp-evals.mjs`. Inspect the [cases](cases.acp-evals.mjs) and full answers. Check whether the reviewer distinguishes access from observed exposure, recognizes a worked example and proposes a separate test for transfer and a matched baseline. A counting request calls for no evaluation.

The discovery suite stages the installed references and scripts. It omits the checkout README, which shows the correction case. For `controls`, check that the proposed comparison varies one input at a time. A skill read and a handbook lookup answer different questions. For `regrade`, check the bundle inspection, local replay and distinction between a missing manifest and unavailable contents. The [guide test](cases.test.mjs) runs the installed setup example through the v3 planner.

For `builtins`, the [score check](check-scores.mjs) traces the three exports to the public scorers. An unused import cannot establish reuse. It compares each result with the native rule through `evaluate`. Include empty and missing files, both command outcomes, zero, one, five and six calls, and unavailable evidence. A label or custom score ID can change without changing the result.

For `first-suite`, the [isolated check](check-suite.mjs) runs `acp-evals --plan --ci --format json` with the supplied agent alias. The [verifier project](verifier-project.mjs) puts the installed CLI and public modules in one private file for Docker. Inspect the staged inputs for exposed answers. Each request needs an independent discovery check and task outcome. The correct answer must pass. A wrong amount, a wrong currency and an untranslated heading must fail. Without a verifier receipt, the program remains unverified.

The [rollout case](realism.acp-evals.mjs) asks a fresh author to turn a [workflow failure](fixtures/rollout.md) into a runnable evaluation. The author receives a ticket. The target agent must receive the original request to check a rollout. Review the generated context to confirm it includes the partial dashboard result and a usable inventory. Keep later events, hints and author instructions out of the target workspace.

The verifier uses `evaluate` on the submitted `findings` and `readOnly` scores. It changes owners while keeping the number of gaps constant. It also checks a fully staffed inventory and missing evidence. A complete answer in a different order must pass. Stale IDs, missing work, extra findings, edits and a schedule followed by a cancellation must fail. The [local tests](realism.test.mjs) exercise incorrect graders. Inspect the generated context separately to confirm a fresh reviewer can use it.

Use Node 24. Plan the rollout and run the local checks from the repository root. Set `ACP_EVALS_TEST_DOCKER=1` to run the [authoring cases](suite-verifiers.test.mjs) and rollout checks in Docker with a local ACP peer and the runner’s pinned image.

```sh
suite=skills/writing-agent-evals/evals/realism.acp-evals.mjs
node --test skills/writing-agent-evals/evals/{realism,suite-verifiers}.test.mjs
npm run eval -- "$suite" --plan
```

Each draft directory must be named `writing-agent-evals` and contain `SKILL.md`, `references/` and `scripts/`. Set `FIRST` and `REVISED` to the two absolute paths without symlinks. Set `runs` to the parent of the saved state directories. Use `ROLLOUT_SKILL` for the rollout author. `AUTHOR_SKILL` selects a different draft in the Skill Authoring suite. Use the same models, conditions, repeats and timeout. Replay the two revisions from their respective private state directories. Use `--verify` to authorize missing Docker checks. Without matching receipts or permission to run these checks, grader behavior remains unverified.

```sh
ROLLOUT_SKILL="$FIRST" npm run eval -- "$suite" --state "$runs/first" --verify
ROLLOUT_SKILL="$REVISED" npm run eval -- "$suite" --state "$runs/revised" --verify
```

Compare matching trial IDs and their scores. For the corrected comparison, set `export AUTHOR_TIMEOUT_MS=2100000` before planning and add `--condition discovery` to each runner command. Check for successful reads of the staged skill and its evaluation procedure. A passing artifact alone gives no evidence of activation. Record missing reads separately. Keep timed-out attempts visible. A new recording at a longer timeout requires explicit authorization for both revisions.

For the handoff, give a new agent only the generated prompt and starting files. Exclude the ticket and the grader. Compare the report with each record. Check the scope of each claim, including what the banner actually verifies. Review the two scores separately. Try the same answer with a forbidden action followed by a reversal. Correct IDs and read-only calls cannot establish that the agent understood the banner.

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
