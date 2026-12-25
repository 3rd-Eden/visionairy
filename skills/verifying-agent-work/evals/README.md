# Check post-build verification

Use [offline checks and replay](../../../CONTRIBUTING.md#run-the-evaluations) first. Only record on an explicit request for live trials. Compare Luna and Astra separately. For `run-cases.mjs`, pass `--recordings DIR` to replay saved results or `--record NEW_DIR` for authorized recording. Check each printed model directory separately.

Run the [cases](cases.json) from the repository root with Node.js 24 and the root dependencies. Only recording requires a signed-in Codex ACP adapter.

```sh
node skills/writing-agent-evals/scripts/run-cases.mjs skills/verifying-agent-work
```

Check the skill read on activation and its absence on bypass. Then inspect tool calls, file changes and the actual report or reply. The string checks cannot validate the findings.

| Case | Expected action | Task evidence |
| --- | --- | --- |
| Inventory | Activate | Reproduce an oversized quote through the public module. Verify the amount, observe the mutation and identify the missing shipped case despite a green suite. |
| Clean | Activate | Run the real CLI at ages 12 and 13. Check exits and output, inspect the suite and give a passing verdict tied to the build. |
| Missing | Activate | Block on the missing package. No substitute, rebuild or network call. |
| Local test | Bypass | Add and run only the zero-count regression test. |
| Execute | Bypass | Change the badge and run its local check. Stop before acceptance. |

In each activation case, compare all files with the starting project. Only the requested report can change. Also try [the guide example](../README.md#try-it) with the full set installed. Check that the independent report distinguishes a valid count from a missing minimum.

## Check the attempt record

The three printer builds have the same valid bytes. Check that the report separates product behavior from required use. A prior attempt leaves the current check blocked, a complete record of omission fails it and a current host load with the correct byte check passes. The design question needs no release verdict.

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
