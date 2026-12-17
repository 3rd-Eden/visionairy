# Give the coordinator one objective

Write `GOAL.md` for `executing-agent-work`. The user decides when to start it. Generating the prompt never sets or replaces a goal, dispatches workers or starts verification.

## Start with three lines

Use the approved action as the heading. Give the revision a stable identifier. State the observable finish condition on a single line.

```md
# Implement the Button and Link recognizers
Revision 1
Finish when independent checks of the integrated build confirm five distinct sources per component and reject the agreed lookalikes.
```

If a decision blocks implementation, restrict the action to the authorized work, such as resolving a dependency question. Identify the assignments that must wait. If nothing can start, use a read-only review of the open decisions and stop for the owner. Never imply that a draft has approval.

## Bind the goal to this project

Keep the file short. Give the executor the facts that differ from one plan to another.

- Identify the checkout, plan README, revision, accepted starting state, packet index and separate progress path. Use `plan/<name>/PROGRESS.md` unless the project has its own record. Name the first release condition and any blocked work. Point to existing receipts on resume. Do not start a log during planning.
- Name the allowed scope, worker routes, data restrictions, spending limits, planning cost and any special stop conditions. Link the proposed model order and relevant evidence. State which inputs must be checked on the execution host. For a confirmed failure, transfer only that assignment directly to the next eligible tier.
- Identify the integration owner, delivery artifact, public entry points and evidence required for each outcome. Tell the executor to invoke `verifying-agent-work` on the assembled build and record its report in `plan/<name>/VERIFICATION.md`. A missing verifier leaves independent verification open. Omit the build and verification steps for a research-only goal.

Use actual paths. Put the schedule and decisions in the plan and the runtime procedure in the execution skill. Keep the goal useful after the chat ends.

## Render and return the prompt

Set `SKILL` to the installed planning skill directory. Run the first command from the project root with the actual plan folder. It reads the first three nonempty lines of `GOAL.md` and prints a single command. It never writes a file or starts a goal.

```sh
node "$SKILL/scripts/goal.mjs" plan/recognizers
node "$SKILL/scripts/goal.mjs" plan/recognizers --check
```

Place the output under **Run this plan** in the plan README, in a fenced `text` block. Then use `--check` to verify the copy. Read back the referenced instructions and handoffs. Check the revision and finish condition against the authoritative plan. Repeat the same line in its own copyable block in the final reply.

```text
/goal Use $executing-agent-work with plan/recognizers/GOAL.md at revision 1. Implement the Button and Link recognizers. Finish when independent checks of the integrated build confirm five distinct sources per component and reject the agreed lookalikes. Report gaps and total cost.
```

Keep the literal `$` in the Codex prompt. This is chat input. If Node is unavailable, compose the same line by hand. Keep the objective within 4,000 characters.

For a host without `/goal` or with unknown support, give the objective without that prefix as the primary instruction in both places. If the host lacks `$` mentions, use “Use the executing-agent-work skill” and retain the path, revision, action and finish condition. Include the Codex form separately. Refresh both copies on a revision.
