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

For an authoring skill, give the generated package to a fresh agent and grade its output. Run generated commands and test any generated graders on unseen records. For a preferred option with limited access, test a catalog-only entry and a confirmed fallback. Count attempted launches and verify which model returned the result.

## Read the result

Report trials that passed every required check over fully graded trials. Show incomplete attempts separately. An allowed baseline failure still counts. In acp-evals 2.0.0, use `quality` in the JSON report for each case, configuration, mode and grader revision. Follow `checks[].failed_trials` to `rows[].evidence`. Several failed checks can come from one mistake. Inspect the trace before assigning a cause.

Report gains, losses and unchanged outcomes on matched trials. Separate regressions on nearby tasks from gains on intended tasks. Give the number of distinct tasks and repeats. For estimates across tasks, resample matched tasks with their repeats together and report the interval and method. With one task, describe the observation only. A selected regression set cannot establish a production success rate.

## Diagnose a difference

Find the first action that differs. Check which listing, instructions and tool results each agent could see at that time. Separate failure to discover the skill from failure to follow it or use the result. If the listing was identical and the agent skipped the skill, investigate discovery. Leave the cause open if the trace lacks evidence. Repeat matched trials before attributing a change to an edit.

For a default tool, include a real task that leaves tool choice open. Inspect the first relevant call, its inputs, the returned evidence and the decision that followed. A command in the reply cannot prove execution. If the task needs no tool, mark that decision untested.

## Compare drafts

Save the first draft. Inspect a successful run for a command or decision the agent had to find. Test one change at a time.

Keep the prompt, fixtures and named assertions with the case. Reuse the project's trial runner. Freeze the inputs and checks before comparison. Run the cheapest development case first. Keep the grader and the reserved case outside the trial workspace. A case used for tuning becomes a development case. If the trial times out, preserve the attempt and increase the time limit for both drafts. Keep the task, review scope and acceptance criteria intact.

Define the acp-evals suite with prompts, fixtures, native install location, model configurations, and named checks. Use `acp-evals plan`, `record`, and `replay`. Save reviewed recordings. Record again after changing the task, instructions, or model. Match tools, permissions, settings, and visible skills.

When correcting a prompt or a grader, freeze the corrected case. Select the saved first draft and record it into a new directory. Select the revised draft and repeat with the same case, configurations, modes and repeats in a second new directory. Run `acp-evals report revised --baseline first`. Give the number of matched passing pairs and their peak deltas by model. A replay can diagnose old attempts. The comparison needs fresh attempts on both drafts, including for a grader-only correction. If the first draft still fails, report the correctness change and use the passing draft as the baseline for the next context experiment.

Repeat matched trials on the cheapest supported model and a higher-cost model. Run each with the skill absent, explicitly invoked, and available for discovery. Try a close negative that shares the trigger vocabulary. For explicit-only actions, verify that only the named request runs them. Where a host promises to suppress implicit activation, check for a skill read on both prompts. Use `readToolCalls(result)` for actions and `skillActivation(result, { skill })` for reads. Report unknown when the adapter lacks visibility.

Test a request from `when_to_use`, a paraphrase, and the closest request that belongs elsewhere. Test the authored package in the receiving harness. For a strict-spec package, check the exported file and verify that its description retains the trigger. Report the models and harnesses tested. Record attempts, passes, user follow-ups, model turns, tool calls, elapsed time, input and output tokens, and known cost. Include retries, reference reads, and script output. Mark unavailable measurements unknown.

Record static size once per revision. Sum the body and compulsory reads in o200k_base tokens. For each attempt, report the highest observed `usage_update.used` in tokens. Compaction can lower the final reading. Keep failures and retries visible. Compare peaks only when both runs pass the required checks for the same case, model, harness settings, activation mode, and repeat. Keep a context optimization when repeated comparisons show lower peaks and the reserved case confirms the gain. Report missing readings as unknown and mixed results by model. Recheck when supported models change.
