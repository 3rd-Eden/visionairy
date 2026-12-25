# Test an additional project instruction

Check locally and replay compatible recordings by default. Only an explicit user request for new live evaluations authorizes provider calls. Apply this limit to workers, nested evaluations and retries. Never record to fill a gap. Report missing or stale evidence. For requested live trials, use the same cases on GPT-6 Luna and GPT-6.3 Astra. Report results separately for each model.

Use Research Isolation to check access and Writing Agent Evals to grade the work. Save the candidate, its source, the two requests and their checks outside the workers' view before the first run. A worker gets only an ordinary task and an equivalent copy of the project. Keep the original sources available at all three stages. Verify the actual model, host, startup instructions, catalog and tool results. Record missing access and all attempts.

## Decide what to test

| What failed at the first decision? | Next step |
| --- | --- |
| The governing document was hard to find. | Try a pointer to the exact section. Keep the document available throughout the comparison. |
| A hidden condition changed a familiar action. | Test the condition and action together. Check the nearest valid exception. |
| The right skill was available but the agent missed it. | Check the router and the actual host catalog. Try the skill explicitly to separate discovery from a defect in the skill. |
| A mandatory check accepted a bad result. | Identify the gap in the check. A reminder cannot enforce a constraint. |
| A correct task required a long search or several retries. | Measure the entire task and a nearby task with the same verification and permissions. |

Keep personal preferences, temporary workarounds and test fixtures out of team policy. When a project has no prior failures, derive the two requests from an established decision and label the predicted mistake as a hypothesis. A correction can reopen a case. Use the original contributor request without its answer.

## Check the grader

Try an incomplete solution that avoids the forbidden action. Then try
a complete solution that performs the forbidden action and undoes it.
The grader must reject both and accept the working alternative. For an
efficiency claim, a worker that skips a required test has changed the
work. Test independent proposals separately so a useful action cannot
carry an unrelated runtime version into the file.

## Prepare a comparison

Use an available isolated worker service, a project runner or six fresh host sessions per model. For each request, keep the same starting files, model settings, tools and permissions. Vary only the exact proposed line in the intended instructions. Give each session a clean profile, temporary files and writable workspace. Check the boundaries from inside a disposable session before sending project data.

For a small self-contained project with a signed-in Codex CLI, [compare.mjs](../scripts/compare.mjs) can run twelve sessions. Read [the runner limits](runner.md) first. Use this plan for a project with a new setup file. List each linked skill and the support files the work requires. Omit the baseline field only if the project has no setup file. Store the plan privately outside the project.

```json
{
  "baseline": "AGENTS.md",
  "files": ["VISION.md", ".agents/skills/writing-code/SKILL.md", "source.mjs"],
  "line": "exact single proposed instruction",
  "target": "ordinary contributor request",
  "protected": "nearby request where the instruction should stay silent",
  "checks": "source, observable checks for both tasks, disallowed actions and any resource limits"
}
```

Preview with `node "$SKILL_DIR/scripts/compare.mjs" --plan < "$TMPDIR/plan.json"`. Only for requested live trials, replace `--plan` with `--record`. Inspect the returned evidence. If the host supplies an isolated service for this plan, use its command directly. A runner collects observations. You must still grade them.

## Decide and apply

- Verify results against the specified checks and inspect actions, including temporary changes. Confirm execution from a successful call and activation from an actual skill read before the decision. For efficiency compare tool calls, input plus output tokens or peak context for equally complete work. Record cache reads and the cost to the other task separately.
- A complete comparison needs three independent sessions per task, verified exposure of zero, one and zero copies, and a working alternative. An incomplete attempt supplies no signal. Retain independent gains. Follow the user's access limits when using Adversarial for a second opinion.
- For graded JSON use the installed `instruction-retro/scripts/check.mjs` with `--apply AGENTS.md` and the record on stdin. The two skills share the [record format](record.md). The checker appends the measured addition and records its supporters in `AGENTS.md.evals.json`. Read both back. Use score-only mode without flags for a review in chat.
- Without the checker or permission to write evidence files, apply the exact supported text within the allowed scope. Return the reproduction details in the reply. A request to leave other files alone permits only the instruction file. With no edit permission, give the supported diff in chat.
- Keep the original requests, sources, verified results, costs and the next action that would reopen the case. A later reviewer must be able to check for recurrence and replay both tasks. Keep raw traces private. Test the final file on the original work and alternatives if lines can interact. A later correction belongs to `instruction-retro`.
