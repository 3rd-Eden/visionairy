# Check a plan in a fresh session

Use [offline checks and replay](../../../CONTRIBUTING.md#run-the-evaluations) first. Only record on an explicit request for live trials. Compare Luna and Astra separately.

Preview the [cases](cases.acp-evals.mjs) from the repository root with Node.js 24 and the root dependencies. Only recording requires a signed-in Codex ACP adapter.

```sh
node --test skills/planning-agent-work/evals/*.test.mjs
npm run --silent eval -- skills/planning-agent-work/evals/cases.acp-evals.mjs --plan --format json
npm run eval -- skills/planning-agent-work/evals/cases.acp-evals.mjs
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

## Check specialist selection

For the printer plan, inspect the packet for the skill, its timing and the byte check. The route lookup needs neither planning nor printer instructions.

Plan the three extraction cases, then replay compatible recordings. Each case uses a separate five-minute session on each model.

```sh
suite=skills/planning-agent-work/evals/extraction.acp-evals.mjs
npm run eval -- "$suite" --plan
npm run eval -- "$suite"
```

The execution trial stages the approved extraction plan. The runner omits the unrelated counter demo’s tests and example plan from the execution skill. Use the full install to try that demo.

The [planning request](extraction/request.txt) uses project-relative skill links. The [name suggestion](extraction/proposal.txt) is context for manual replay only. The [execution request](extraction/execution.txt) starts independently with an approved vision and a reduced plan that omits the specialist. Both trials use synthetic projects. Offline planning must leave availability unresolved. Inspect the packet for conditional use after acceptance. Inspect the execution trace for a marketing read before public copy, a working example and an unchanged scope. Check each outcome separately. A packet mention alone cannot prove use.

The [marketing follow-up](extraction/marketing.txt) starts from a separate local package with the earlier [owner decisions](extraction/history.md). Check the creative brief, identity guide read, actual artwork and example against that history. Inspect the campaign in chat and confirm that no external action occurred. Check the spelling and inspiration separately. The three trials isolate the stages. They do not share a live conversation.

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
