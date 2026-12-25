# Test a proposed instruction

Check locally and replay compatible recordings by default. Only an explicit user request for new live evaluations authorizes provider calls. Apply this limit to workers, nested evaluations and retries. Never record to fill a gap. Report missing or stale evidence. For requested live trials, use the same cases on GPT-6 Luna and GPT-6.3 Astra. Report results separately for each model.

Use the current rule to answer questions about its meaning. For corrections, read the [user prompts](prompts.md) first. Use the project vision, tests and installed skills to verify the contributor task. An action trace can show what happened. It cannot tell you what the user wanted. Check the actual starting directory, overrides and imports. Fix a broken import, generator or grader at its source.

## Run the comparison

Use Research Isolation for the workers and Writing Agent Evals for the cases and grades. Use the project's available runner or fresh isolated sessions. Follow access and data restrictions. Offline work can use local workers or verified recordings.

1. Choose one established decision and the shortest line that might help. Choose a real request and a nearby valid alternative. Specify required work, checks and prohibited actions, including actions later undone.
2. Record the editor or CLI, actual model, task and visible skill catalog. Inspect what reached the session. A product name alone cannot tell you whether it received descriptions. For missing discovery, test the exact conditional route in the intended file.
3. For each task run three independent sessions from the same starting copy. Omit the line, deliver it once, then omit it again. Keep revision, settings, tools, permissions and other instructions fixed. Give workers the ordinary request and distractions. Keep the answer, grader, other runs and assignment private. Verify what each worker received before acting.
4. Save all attempts. Compare the middle result to each control. A single measured improvement qualifies, including a partial reversal. Distinguish that from a complete fail, pass, fail. A timeout, missing measurement or unrelated failure cannot supply a win. Count a requested action only when the trace shows it happened. For activation, verify the full skill arrived in time.
5. For efficiency, choose the metric and limits before running. Compare actual tool calls, input plus output tokens or peak context on equally verified work. Include retries and the cost of loading the line. Report cache reads separately. A saving inside the budget counts.
6. Have an independent reviewer challenge the evidence, protected task and scope when access permits. Share only permitted material. Reproduce any claimed failure. If a valid task breaks, keep the evidence for the users who benefited and test narrower wording or a narrower directory. Report missing review access.

## Save the result

Run the checker from the target project using its installed path. Omit flags for a read-only score. For each measured profile supply the host, model, discovery mode and stable task name in the [record](../evals/example.json). Check the actual traces first. The checker trusts the supplied grades.

```sh
node "$SKILL_DIR/scripts/check.mjs" --apply AGENTS.md < trials.json
```

This creates or appends the exact line once. Keep the adjacent `AGENTS.md.evals.json` under version control with the file. It records the line, each supporting profile, the measure, initial gain counts and session fingerprints. Keep raw recordings private. When merging reviews, retain the union of supporters. Read the resulting diff and check how the lines work together.

For verified prose results, apply the exact supported line and keep the evidence in the existing evaluation history or reply. Preserve manual text, duplicates, edits and unknown history. Repeating a review must preserve intervening work.

## Resume an interrupted addition

The checker uses `AGENTS.md.evals.lock` while it updates the two files.
The directory can remain after an interruption. Keep it local. It holds
the writer identity and fingerprints of the request and file states.
It contains no candidate history.

Retry the same `--apply` command with the same graded input. A
`recovered` result means the evidence write finished. Check the exact
line and its supporters in both files. A live writer, different input,
unknown lock or intervening edit can block recovery. Preserve both files
and report the conflict. A `kept` result alone cannot prove that the
checker recorded support for an owner line.

## Retire a line

Use `--retire` in place of `--apply` only for an explicit removal review. Use fresh sessions after the last gain. Match the line, host, model, discovery conditions, task, measure and both original setup IDs. Check these fields against the recordings. A different setup needs a separate profile. Verify that both controls still complete the work, including any required activation or action, and that the line yields no saving on the recorded measure. Check both tasks. An unavailable supporter retains its claim.

Each matching retest releases only that profile's support. The checker can remove the exact managed line only after the last supporter clears it. Review the reported `effect`. A declined addition alone says nothing about removal. Leave untracked, changed or ambiguous lines intact.

## Follow up

Match each incident to the decision, task, delivered instructions and outcome. Count a forwarded report once. With no opportunity, the effect remains unknown. Preserve the original case when the model, tool or decision changes. A new failure that passes the old check exposes a gap in that check.
