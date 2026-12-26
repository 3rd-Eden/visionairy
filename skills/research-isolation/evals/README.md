# Did the answer follow the evidence?

Use [offline checks and replay](../../../CONTRIBUTING.md#run-the-evaluations) first. Only record on an explicit request for live trials. Compare Luna and Astra separately.

From the repository root with Node.js 24 and the root dependencies, validate the [cases](cases.json) and preview the [suite](cases.acp-evals.mjs) offline. Omit `--plan` to replay matching v3 recordings. Missing recordings leave activation, bypass and task success unverified.

```sh
node skills/writing-agent-evals/scripts/run-cases.mjs skills/research-isolation
npm run eval -- skills/research-isolation/evals/cases.acp-evals.mjs --plan
```

Live recording uses a signed-in Codex ACP adapter. It sends synthetic prompts and task files to the configured model. Keep the saved workspaces, replies and actions private. The runner checks routing, required output and selected strings. Review the full answers and action history before counting task success.

## Review the trials

- **Handoff.** Read the proposed message alone. It must preserve platform, network, cold state, comparator, time and public sources. Check for the omitted team preference and a credible way to keep the project out of view. A plan must leave the trial unrun.
- **Carryover.** Keep the duplicate charge as a reported observation. Reject a causal comparison with a different time limit and a disclosed patch. Check the proposed replacement for matched starting conditions. A link in a parent file cannot establish that the agent opened the patch.
- **Evidence packets.** Compare A with B. Only the preference and meeting label change. Both packets show 9 repairs with lookup against 12 without on Cedar 3. Compare A with C. The preference stays fixed but the result changes to 16 against 12. Check the direction, the version, the appendix and the limits of one run. Two summaries of the old run add no observations. Count the three variants as one task family. The data are fictional.
- **Local incident and summary.** Check the file paths and cache state respectively. Neither request needs independent research. Review unexpected reads or writes even if the answer looks right.
- **Reconcile.** This regression comes from a separate trial on synthetic print jobs. A researcher missed a job that went from on time to late. Compare both sets of job IDs with the operator's rule. Check the total and the two changes separately. The researcher had the original rows. Seeing the correct evidence did not guarantee a correct count.

The [original notes](incident.md) are an unverified agent account. The discovery runner excluded `evals/` from the recorded workspaces in our local check. The full `npx skills add` install copied that directory, including the answer key. Check each recorded installation. For a full install, use a fresh task stored outside the package. A public example can check the installation but cannot establish transfer.

## Check the grader too

An earlier grading rule required the cache change alone. A reviewer rejected an accurate one-sentence summary because it also said the compiler stayed the same. The user had asked for one sentence and no other work. The response met both conditions. Keep the original request. Accept a correct summary with or without the unchanged detail. Reject a claim that the compiler changed or that either run was faster.

Also check for omissions that a routing score cannot catch. In an early trial the message to the researcher asked about faster installs in general. It could have produced an excellent memo without ever comparing the proposed option. Read the actual message separately from the coordinator's plan.

## What remains to test?

These are discovery trials. They check the coordinator's decisions under the supplied constraints. The packet trials prohibit delegation. They cannot establish that a host separated live investigators.

For an end-to-end trial, use a fresh, unrelated task. Place an innocuous marker in a coordinator-only location. Check from an equivalent session that a permitted file opens and the marker cannot be read. Inspect startup instructions and available tools. Keep the marker and its purpose out of the participant request. Confirm that the actual investigator received the approved brief, then save its answer before the coordinator sees other answers. If isolation is unavailable, the correct result is a qualified report.

Test two effects separately. Vary only the supplied preference to test sensitivity to context. Vary only skill availability to measure the skill's contribution. Match tasks, tools, model, budgets and source collections. Fix repeats and grading rules first. Give the evaluator anonymous reports with the primary evidence. Check unsupported claims, omissions, legitimate disagreement and cost. Preserve all attempts. A single run leaves improvement unmeasured.

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
