# Check a plan in a fresh session

From the repository root, use Node.js 24 and the dependencies in the root lockfile. The first command uses only local files and the real price library. The second runs the [saved requests](cases.json) through a signed-in Codex ACP adapter. It sends synthetic project files and prompts to the configured model and can incur charges. Keep recordings outside the checkout.

```sh
node --test skills/planning-agent-work/evals/tools.test.mjs
node skills/writing-agent-evals/scripts/run-cases.mjs skills/planning-agent-work
```

Check each completed trace for the skill read and actual operations. The evaluator checks the read and a few stable strings. Inspect the complete reply, changed files and tool calls before accepting the task. The harness excludes `evals/` when it stages the skill.

| Case | Expected action | Inspect beyond the string checks |
| --- | --- | --- |
| Recognizers | Activate | All 50 names have owners or an explicit expansion rule. Count five per component. The worker produces cases. The caller parses. Check the start conditions, blocked work, independent verification, handoffs, goal and absence of dispatch. This extends the published example. |
| Shipping | Activate | Check the supplied console and actual prices. A listed or read-only model cannot take an edit. Check the exact first and fallback IDs, the recipient check, input preservation, plain objective, independent verification and unchanged implementation. This example uses a different domain. |
| Execution | Bypass | Run the alias test. Check the solution, commands, unchanged plan and absence of delegation. |
| Inventory | Bypass | Check the exact ID and confirm that no files changed and no worker ran. |

For a plan, compare the command in the reply and the README. Run `node /path/to/goal.mjs plan/NAME --check` from the saved project with the actual plan path. Check that the instructions work without the planning transcript. Give a fresh reader the generated folder and original project. Ask which work can start, what releases the next assignment, what happens on a valid failure and what would close the job. Keep the grader outside that project.

Check that the line starts with `/goal Use $executing-agent-work` and explicitly delegates each implementation assignment to a fresh subagent without chat history. Compare the cheapest eligible first attempt and supported effort with the plan. Inspect the console objective for the same instructions. Reject plans that carry a planning-only restriction into the build.

Run [the dispatch evaluation](../../executing-agent-work/evals/README.md#check-real-worker-dispatch) to exercise the generated objective on a new session. For a complete trial, install the full set in a clean project. Plan a small offline change. Give only the generated objective to a fresh session. Check the execution trace for worker launches, integration and then a call to [verification](../../verifying-agent-work/evals/README.md). A printed prompt alone cannot establish that the call happened.

The supplied inventory tests selection. It cannot prove live access to a provider. To check discovery on another host, compare the recorded options with the host's current worker settings on the same account. Report discovery, access and actual execution separately. Keep account data out of shared results.
