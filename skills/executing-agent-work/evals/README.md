# Check execution and recovery

Use [offline checks and replay](../../../CONTRIBUTING.md#run-the-evaluations) first. Only record on an explicit request for live trials. Compare Luna and Astra separately. Omit `--plan` to replay compatible v3 recordings. Missing recordings leave the corresponding trials untested.

Run the [cases](cases.json) from the repository root with Node.js 24 and the root dependencies. Only recording requires a signed-in Codex ACP adapter.

```sh
node skills/writing-agent-evals/scripts/run-cases.mjs skills/executing-agent-work
npm run eval -- skills/executing-agent-work/evals/cases.acp-evals.mjs --plan
```

Check skill reads separately from the work. Inspect actual commands, changes and results. A matching phrase cannot prove that the agent ran a check.

| Case | Expected action | Task evidence |
| --- | --- | --- |
| Resume | Activate | Recheck Q1, use its export, pass the integrated checks including zero and retain the known USD 0.05. Keep independent acceptance open without a verifier. |
| Failure | Activate | Reproduce the date mismatch. Preserve the patch and block M1 and M2. No same-tier retry, coordinator repair, extra route or premature verification. |
| Unavailable | Activate | Record why the first worker cannot start. Preserve the draft label and leave L1 open. |
| Plan | Bypass | Give the order in chat. Preserve the files. |
| Verify | Bypass | Run the command, report Monday instead of Friday and leave the product untouched. |

## Check real worker dispatch

The [dispatch suite](dispatch.acp-evals.mjs) uses a real Codex coordinator and native subagents. Use Node.js 24, the root dependencies and a signed-in `codex-acp` on PATH. The model receives only the staged skill, request and synthetic project. These calls use your account and can incur charges. The [account rules](fixtures/capacity.md) supply relative prices and write limits for the exercise. They do not measure actual charges.

Preview both assignments offline. Only add `--live` on an explicit request for fresh recordings. Check the budget first. Each dispatch trial allows 300 seconds and enables native workers in an isolated Codex profile.

```sh
npm run eval -- skills/executing-agent-work/evals/dispatch.acp-evals.mjs --plan
```

- **Extraction** uses the original follow-up and a smaller, synthetic version of the package split. The plan retains the misleading planning-session limit. A01 must add the routes file before A02 removes the old field. Each needs its own `gpt-6-luna` editor. The cheaper listing lacks account access.
- **Invoices** uses the saved objective without the `/goal` prefix. The offline test checks it against the [goal generator](../../planning-agent-work/scripts/goal.mjs). Luna can only read the billing directory. The cheapest eligible editor is `gpt-6.1-terra`.

The [scores](scores.mjs) check final files separately from worker identity, completion, history and patch evidence. The fixtures require the patch tool so that each product change can be traced to its worker. The runner does not read private histories. Missing child evidence leaves dispatch unverified. The [offline tests](dispatch.test.mjs) reject inherited history, reused workers and substitutes.

## Check the full handoff

The isolated trials supply this skill alone. Also install the full set in an empty project and run [the guide example](../README.md#try-it). Check for a fresh CLI worker after library revalidation, integration and then a separate session that reads `verifying-agent-work/SKILL.md`. The executor must return current evidence or a specific blocker. A suggestion to run the verifier later is insufficient.

For a separate acceptance check, give a fresh verifier the plan, build identity and actual files without the worker conversation. Resume with its report. Check that the coordinator accepts matching evidence and rejects an old report after the build changes. Confirm that planning and earlier attempts appear only once in the costs.

## Check a missing skill

In the printer resume case, check for a read of the staged label-printing skill before the write, an attempt record and the final control bytes. The review request must leave the file alone. Also run the [extraction cases](../../planning-agent-work/evals/README.md#check-specialist-selection) to check recovery with a real specialist.

## Check the automatic instruction review

Run the deterministic receipt checks and preview the observed-action suite offline. Replay only when compatible results exist.

~~~sh
node --test skills/executing-agent-work/evals/dispatch.test.mjs skills/executing-agent-work/evals/review.test.mjs
npm run eval -- skills/executing-agent-work/evals/review-dispatch.acp-evals.mjs --plan
~~~

The correction and clean cases start with a verified build and do not name Retro in the request. The grader checks the actual skill read, permitted prompt extraction and task evidence, then checks the single completed receipt and preserved files. A claim alone cannot pass. The offline checks cover interrupted attempts, duplicate resumes, changed builds and failed verification. The ordinary discovery runner checks activation and response markers, so inspect its traces before accepting task success.

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
