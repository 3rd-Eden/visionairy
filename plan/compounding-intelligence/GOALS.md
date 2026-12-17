# From an approved plan to one Codex goal

Design for the planning skill · [Planning decisions](DIRECTION.md) · [Plan contents](README.md#what-goes-in-the-folder)

**Generate the execution prompt with every plan.** The person who planned the work should be able to open a fresh Codex chat in the intended checkout and paste one complete line. Selecting the coordinator model stays with the person running the plan.

## What the skill returns

1. Write `plan/<name>/GOAL.md` for the coordinator. Resolve the real folder, plan revision, outcome, scope, handoff locations and completion evidence from the agreed plan. Reference the authoritative decisions in `README.md`. Keep the initial instructions useful after the chat history is gone.
2. Put one rendered `/goal` command under **Run this plan** in the plan README. Return that same command in its own copyable block in the final answer. Include the outcome, the exact project-relative path to `GOAL.md`, the revision and the stopping condition. Keep long instructions in the file. [Codex documents a 4,000-character limit on goal objectives](https://learn.chatgpt.com/docs/developer-commands?surface=app).
3. Generate the text automatically. A planning request ends at handoff. If the owner also requests execution, use the authorized workflow to [set the goal and start work](https://learn.chatgpt.com/docs/use-cases/follow-goals) where supported. Preserve an unrelated active goal. Report whether a goal was actually set.
4. On revision, refresh both the coordinator file and the displayed command. If the plan still has unresolved decisions, make the current goal cover only the work the owner has authorized. Name what remains blocked. Never present an incomplete design as ready for full implementation.

## Example output

Suppose the recognizer project has an approved revision 1 in `plan/component-recognizers/`. Its manifest names 50 components and sets the required count for each. The following illustrates what the skill would return in that project.

### Run this plan

```text
/goal Implement the AST recognizers for all 50 listed components. Follow plan/component-recognizers/GOAL.md for revision 1. Finish when independent verification of the integrated build confirms the required distinct source variants and expected matches and exclusions for every component. Report remaining gaps and total cost.
```

### Example contents of GOAL.md

> Coordinate implementation of revision 1 of `plan/component-recognizers/README.md`. Read the component manifest, shared recognition rules and handoff index linked there. Use the approved scope and budget. If the checkout or revision differs, resolve the mismatch before dispatch.
>
> Recover progress from the execution record. Check completed work against the current revision. Preserve accepted outputs and resume the next eligible assignments. Give each worker its own handoff and accepted dependencies. Dispatch independent work together where resources and file ownership permit.
>
> Start each assignment on the least expensive eligible tier. On a confirmed failure, transfer only that assignment, its attempted changes, the failing observation and what passed directly to the next available tier. Repair a missing dependency or tool problem at its source. Continue independent work. Record attempts, costs, evidence and blockers as work proceeds.
>
> Integrate the recognizers and request the separate post-build verification skill. Require a result for each listed component, with the distinct source variants actually exercised, expected and observed matches, exclusions, skipped inputs and unresolved conflicts. A passing test run alone cannot establish that the assigned cases ran.
>
> Finish when all 50 components meet the approved criteria on the integrated revision. Report the evidence, changes and total cost including planning and escalation. Identify any amounts that could not be measured. If no eligible work remains and completion is blocked, preserve progress and report the exact blocker and affected components.

The generated coordinator file should name the project's actual progress record and verifier when available. Keep the command stable when a single worker retries. Change it when the approved objective or revision changes.

## Check the handoff before returning it

- The command can be copied as written. It has no template fields, stale folder names or dependency on the planning chat.
- The referenced file exists in the target checkout. Its revision and finish condition agree with the plan. A missing component or shortfall in one component keeps this example open.
- A fresh coordinator can identify what to read, what can run together, how to recover from an interruption and which evidence closes the goal.
- A plan-only request produces the files and command without dispatching workers or changing the active goal.
