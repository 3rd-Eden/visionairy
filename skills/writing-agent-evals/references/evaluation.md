Check locally and replay compatible recordings by default. Only an explicit user request for new live evaluations authorizes provider calls. Apply this limit to workers, nested evaluations and retries. Never record to fill a gap. Report missing or stale evidence. For an explicitly requested development recording, select one Luna trial. For requested acceptance trials, use the same cases on GPT-6 Luna and GPT-6.3 Astra. Report results separately for each model.

## Choose the failure to test

State the decision this eval must support. Inspect the work a user received before reading the grade. With recordings, [sample traces and compare human decisions](review.md). Without them, start from a reported incident or an explicit constraint. Label synthetic cases and state which assumptions still need field evidence.

List the observed task types, applicable instructions and likely distractions. Cover the affected combinations, including a nearby request that should bypass the skill. Vary one condition to isolate the failure. Keep related variants together when reserving unseen tasks. Compare this list with recent work after a model, tool or workflow change. Add missing cases and retain old failures that still matter.

## What does a pass establish?

Before dispatch, inspect the actual installation from the participant's side. Include the skill listing, parent instructions, guides, examples, references, fixtures, history and tool output. An excluded grader can still have a published answer. If the example ships with the product, keep it in a realistic trial. Choose an unrelated task for transfer. If the installer includes private cases, stage those checks separately and verify what was copied.

Read the brief alone. Could the participant predict the graded finding or satisfy the rubric without examining the work? Keep real user requirements and permissions. Put predictions, scoring instructions and comparison labels with the evaluator. Check a close case where the evidence justifies a different decision. Keep the prompt fixed when the evidence is the variable.

| Claim | Evidence to inspect |
| --- | --- |
| Activation or bypass | Was the skill available? Did the agent read it on the intended request and leave it alone on the nearby one? Missing instrumentation leaves a read unknown. |
| Compliance | Which action followed the relevant instruction? A tool returning a paragraph establishes exposure only. |
| Task success | Does the work meet the user's goal? Check unwanted effects and omissions. Accept a justified decision to leave things alone. |
| Transfer | Did the agent apply the decision to a task outside the examples and tuning set? Keep related versions together. |
| Improvement | Did outcomes change on matched trials? Include every assigned attempt in an installation comparison, even if the agent skipped the skill. Show failures, retries and unknowns. |

Use the cheapest check that settles the question. For subjective comparisons, hide the condition and prior verdict. Save each judgment before revealing identities. Reverse order on close pairs and report any reversal. Permit a tie, two failures or insufficient evidence. Use the existing [judge checks](review.md#validate-a-judge).

## Reproduce the work

1. Identify the end user and the task they gave the target skill. If the assignment says “Build an eval from this ticket” and the ticket says “Review my changes”, the test prompt is “Review my changes”. Keep the author's assignment, later events and expected findings outside the test workspace. Preserve the user's words, timing, scope and level of permission. Replay short follow-ups in order when possible. Otherwise restore the earlier state and disclose what the simulation omits. Remove personal data and secrets.
2. Recreate the conditions that affected the decision. Include relevant repository instructions, prior partial work, competing tools, inaccessible options and realistic distractors. Use an isolated copy. Keep unrelated user changes. Include work outside the obvious file for a whole-project request. If the task requires discovery, keep names and expected answers out of the prompt. A prepared catalog tests selection. It cannot prove open-ended discovery.
3. Decide what the user must receive, what must stay unchanged, which actions require permission and what evidence must precede an edit. For a review, compare the initial and final trees and inspect tool calls for temporary edits and unrelated maintenance. For implementation, run the result through its caller and verify the agent ran the relevant checks after its last change. Inspect manifests, locks and generated files as well as source.
4. Give each independent requirement a named binary check. Verify the final state first. Check tool choice, arguments, result and permissions separately where they matter. Use code for objective rules. For judgment calls, follow the [validation procedure](review.md#validate-a-judge). Replay the known failure against the grader. Also try a convincing partial result, a correct answer after a forbidden action, a reversed recommendation and a different valid solution. Check that each fails or passes for the intended reason. Prefer behavior to exact spelling. Review meaning when automated checks only detect names. Missing evidence stays unverified.
5. Reserve a different project or workflow with a new surface form and the same decision. Use it after tuning. Keep a small focused case for diagnosis. A passing fixture does not establish real-world readiness. When field behavior diverges, preserve the original failure as an eval, fix the uncovered decision and repeat on fresh cases.

For an authoring skill, check the generated package offline. A separate live consumer trial needs an explicit request. Test generated graders on unseen records. For generated programs, use [verifiers](acp-evals.md#verify-a-submitted-program). Keep submissions off the grader host. Missing process evidence stays unverified. For a preferred option with limited access, test a catalog-only entry and a confirmed fallback. Count attempted launches and verify which model returned the result.

## Read the result

Report trials that passed every required check over fully graded trials. Show incomplete attempts separately. A failed control still counts. When replaying with `--format json`, check `partial`, `focused`, `excluded` and `diagnostics` before using the totals. Save the grader revision with each report. Group `trials` by scenario, agent and condition within that revision. Follow each trial’s `scores` to the evidence for its `recordingId`. Several failed checks can come from one mistake. Inspect the evidence before assigning a cause.

Report gains, losses and unchanged outcomes on matched trials. Separate regressions on nearby tasks from gains on intended tasks. Give the number of distinct tasks and repeats. For estimates across tasks, resample matched tasks with their repeats together and report the interval and method. With one task, describe the observation only. A selected regression set cannot establish a production success rate.

## Diagnose a difference

Find the first action that differs. Check which listing, instructions and tool results each agent could see at that time. Separate failure to discover the skill from failure to follow it or use the result. If the listing was identical and the agent skipped the skill, investigate discovery. Leave the cause open if the trace lacks evidence. Repeat matched trials before attributing a change to an edit.

For a default tool, include a real task that leaves tool choice open. Inspect the first relevant call, its inputs, the returned evidence and the decision that followed. A command in the reply cannot prove execution. If the task needs no tool, mark that decision untested.

## Compare drafts

Save the first draft. Inspect a successful run for a command or decision the agent had to find. Test one change at a time.

Keep the prompt, fixtures and named assertions with the case. Reuse the project's trial runner. Freeze the inputs and checks before comparison. Run the cheapest development case first. Keep the grader and the reserved case outside the trial workspace. A case used for tuning becomes a development case. If the trial times out, preserve the attempt and increase the time limit for both drafts. Keep the task, review scope and acceptance criteria intact.

### Iterate on a case

Keep stable case and score IDs. For project setup, controls, fixtures, offline score tests and verifiers, use the [suite guide](acp-evals.md). In a trusted project, inspect the full plan and then the affected trials.

```sh
npx acp-evals --plan --format json
npx acp-evals --changed --plan --format json
```

Check `changes`, `trials[].reasons`, `diagnostics` and `excluded`. The changed selection includes local Git edits. Use `--changed --since origin/main` for a branch comparison. Outside Git, supply a path list with `--changed --files-from paths.txt` or select the suite directly. Selection identifies dependencies. A selected trial can still reuse its recording.

Copy the full trial ID into `trial`. Run `npx acp-evals "$trial" --plan --format json`. Filters match substrings. Confirm prompts, staged files, model, condition, repeat and scores. Check `summary.sessions` and `summary.prompts` before retries, `summary.verifications`, `budget.remaining` and `budget.blocked`. Report historical `costs` by currency and `unknownCosts` separately. They cannot predict the next bill.

| What changed? | Next step |
| --- | --- |
| Score, threshold or label | Regrade the same recording with `npx acp-evals "$trial" --verbose`. |
| Prompt, including a follow-up | Keep all messages together. The changed conversation needs new evidence. |
| Skill or staged file | Check the manifest per condition. A control without the changed file can still match. |
| Verifier command or hidden check | Check for a matching process receipt before requesting verification. |
| Agent settings, model or timeout | Check the affected alias and trial keys. Adapter or account changes outside the key can still affect a comparison. |

Use `--state DIR` for another private recording store. For a supplied bundle, [inspect it first](review.md) and add `--from FILE` to both plan and replay. Keep `--from` separate from `--live`, `--fresh` and `--max-sessions`. Use `--matrix` to compare selected outcomes. For full coverage, remove filters and local `.only` selections and run `npx acp-evals --ci --format json`. Exit 1 means a failed check. Exit 2 includes incomplete evidence and runner or grader errors. Exit 130 means cancellation. Check individual scores even when another error sets the exit status.

### Record only on explicit request

Check the adapter, sign-in, model access, permitted inputs and remaining allowance first. Only for a requested development recording, preview one Luna trial and replace `--plan` with `--live --max-sessions 1`. For requested acceptance, select the same case, condition and repeat on Luna and Astra. Preview the pair and use `--live --max-sessions 2` within the remaining allowance. Verify confirmed models and settings afterward. Report each model separately.

A command limit covers that invocation and its retries. For several commands or workers, the host must issue one shared grant for the authorized total. For two sessions, the host runs `npx acp-evals grant --max-sessions 2` once. Pass the printed ID as `ACP_EVALS_TASK` with the same private state directory to every invocation, including restarts. Keep workers offline without the grant. Never renew it to fill gaps. Count nested provider calls separately.

### Compare recordings

By default, `--live` reuses matching evidence. For an explicitly requested fresh attempt, preview with `--plan --fresh` and check the budget before replacing `--plan` with the authorized live options. The first complete recording stays selected by default, even for a failed answer. Keep every attempt and inspect `--verbose` before changing the selection.

Use `npx acp-evals compare "$before" "$after"` with two local recording IDs or two reviewed bundles. This compares saved grades. To test a revised score, use trial filters with the same trusted definitions. Select each recording store with `--state DIR` or supply each bundle with `--from FILE`. Confirm the `recordingId` in each replay. Check unmatched rows and changed inputs before comparing. If the first draft fails, report the correctness change and use the passing draft as the baseline for the next context experiment.

Test a request from `when_to_use`, a paraphrase, and the closest request that belongs elsewhere. Test the authored package in the receiving harness. For a strict-spec package, check the exported file and verify that its description retains the trigger. Report the models and harnesses tested. Record attempts, passes, user follow-ups, model turns, tool calls, elapsed time, input and output tokens, and known cost. Include retries, reference reads, and script output. Mark unavailable measurements unknown.

Record static size once per revision. Sum the body and compulsory reads in o200k_base tokens. For each attempt, report `usage.peakContextTokens.value` when available. Compaction can lower the final reading. Keep failures and retries visible. Compare peaks only when both runs pass the required checks for the same case, model, harness settings, condition and repeat. Keep a context optimization when repeated comparisons show lower peaks and the reserved case confirms the gain. Report missing readings as unknown and mixed results by model. Recheck when supported models change.
