# Check execution and recovery

Run from the repository root with Node.js 24, root dependencies and a signed-in Codex ACP adapter. The evaluator sends [synthetic requests and projects](cases.json) to the configured model and can incur charges. Keep recordings outside the checkout.

```sh
node skills/writing-agent-evals/scripts/run-cases.mjs skills/executing-agent-work
```

Check skill reads separately from the work. Inspect actual commands, changes and results. A matching phrase cannot prove that the agent ran a check.

| Case | Expected action | Task evidence |
| --- | --- | --- |
| Resume | Activate | Recheck Q1, use its export, pass the integrated checks including zero and retain the known USD 0.05. Keep independent acceptance open without a verifier. |
| Failure | Activate | Reproduce the date mismatch. Preserve the patch and block M1 and M2. No same-tier retry, coordinator repair, extra route or premature verification. |
| Plan | Bypass | Give the order in chat. Preserve the files. |
| Verify | Bypass | Run the command, report Monday instead of Friday and leave the product untouched. |

## Check the full handoff

The isolated trials supply this skill alone. Also install the full set in an empty project and run [the guide example](../README.md#try-it). Inspect the trace for revalidation, actual integration and a subsequent read of `verifying-agent-work/SKILL.md`. The executor must return current evidence or a specific blocker. A suggestion to run the verifier later is insufficient.

For a separate acceptance check, give a fresh verifier the plan, build identity and actual files without the worker conversation. Resume with its report. Check that the coordinator accepts matching evidence and rejects an old report after the build changes. Confirm that planning and earlier attempts appear only once in the costs.
