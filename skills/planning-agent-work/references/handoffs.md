# Give the next agent a starting point

## Plan index

Keep the decision in one place. Copy the parts a worker needs into its handoff. Give each copy the decision ID and revision. Use the project's terms for the work.

| In the plan README | What the coordinator can recover |
| --- | --- |
| Outcome and limits | Intended user, the public change, exclusions, constraints, approved scope, checkout and plan revision |
| Requirements and decisions | Stable IDs, expected effects, contrary examples, sources, reasons, owner of open questions and what would reopen a choice |
| Schedule | Assignment ID, requirements, dependencies, release evidence, owned files and shared resources, worker and handoff link, integration owner |
| Model choices | Where and when the inventory came from, applicable restrictions, first route and tier, next tier, effort and uncertainties. Share an entry across assignments with identical needs. |
| Completion | Which observations must hold together, required coverage per item, independent verification, stop conditions, budget and cost reporting. Include planning spend or mark it unknown. |
| Run this plan | The generated command for `executing-agent-work` and a link to `GOAL.md`. Identify the integrated build for `verifying-agent-work`. |

Keep requirement, assignment and attempt IDs distinct. An attempt can fail while the assignment and expected result stay the same. A change to the expected result needs a new revision. Preserve prior evidence and mark its scope. Update affected packets, dependencies, checks and the goal together. Reuse unaffected work.

## Work order

- Split on independently useful results. Keep a shared contract with one owner. Name who merges the changes. Check for collisions on code, test files, manifests, generated outputs, ports, services and the Git index. Use isolated copies or a sequence for shared writes.
- Describe the evidence that releases a dependency. A consumer can start from an approved API example. It can test the actual integration once the export loads. Distinguish those stages. A worker saying “done” releases neither by itself.
- Put the first eligible assignments in order. Mark independent work that can run together within capacity. A dependency sets the start time. Once the prerequisite passes, give the next implementation packet to a new subagent with only the accepted inputs it needs. Keep questions, their owners and blocked IDs visible.
- For repeated work, keep a manifest with one row per item, including its scope, owner, required count and specific exceptions. A common handoff plus a concrete row can generate each packet. Include at least one fully expanded packet. Have the coordinator expand the relevant row before dispatch. Do not send a worker a table to search for its assignment.
- Plan distant work to the level the evidence permits. Name the prerequisite, intended outcome, owner and the step that produces a ready packet. A pilot should answer a specific question. Record costs, missed cases, false matches and repairs. Expand only after checking the disputed rule.
- If a pilot covers only part of a packet, issue a separate scoped instruction. Exclude accepted pilot work from later assignments. A repair should not repeat a whole batch.

## Worker handoff

Write this as a direct instruction to one fresh worker. Omit empty sections. Include the following information in the packet, using real project values.

1. **Result.** Give the assignment ID, requirement IDs, revision, user outcome and exclusions. Ask the worker to do its own assignment and return a result to the coordinator.
2. **Starting point.** Name the checkout, accepted inputs, dependencies, working directory, allowed tools and project instructions. Name the exact outputs and write boundaries. List shared files the worker must leave alone.
3. **Decisions.** Include relevant API signatures, data shapes, defaults, side effects, errors and compatibility rules. Explain the decision that would otherwise be easy to reverse. Preserve the owner's applicable preferences even if the worker gets a different solution or name. Give source locations, useful findings and one nearby pattern. Name each applicable skill and the part of the task it governs. Tell the worker to load its instructions before that step. Supply the prerequisite and the check. If a choice is pending, say what releases that step.
4. **Evidence.** Give the expected behavior and a plausible mistake. Name the local command or observation, required setup and expected result. Identify any check that needs the integrated build. State which cases the worker must write, run and account for. Keep hidden verification inputs out.
5. **Return.** Ask for a reference to the skill load in this attempt and the resulting decision or check. Request changed paths, actual checks, observed results, skipped cases, remaining risks and available usage. Specify when to stop for a decision, missing input or conflict. Return partial work and the exact blocker. The coordinator handles escalation.

## Worked example

A project recognizes JSX components. The caller supplies parsed nodes. The owner wants five distinct open-source implementations per component. The plan defines distinct sources as independently maintained implementations. A fork that only changes formatting counts once.

The runner owner supplies the shared fixture reader. A known positive, a lookalike and a deliberately wrong label establish that it loads and grades cases. Button and Link workers can research sources in parallel. Each runs the shared test command after that evidence arrives. The integration owner combines the results.

An expanded packet for a project that already supplies these interfaces could read as follows.

> **Button fixtures · button-sources · coverage · revision 1**
>
> Prepare the Button cases for the JSX recognizer. Use the accepted fixture reader in `test/read.mjs`. Write only under `test/cases/button/`. Leave the runner and recognizers alone. Use the team's approved source list in `sources.md`. Do not execute source code.
>
> Supply five independently maintained open-source implementations. Follow the sample in `test/cases/dialog/`. For each record include `id`, source URL, revision, license, JSX file, expected labels and the reason for the label. Follow the reuse terms. Flag unclear terms before copying. Ignore a reformatted fork. A renamed import counts. An unrelated local function with the same name does not. Label the cases from the source before reading the recognizer output. Add a lookalike separately.
>
> From the project root run `node --test test/button.test.mjs` after the reader is available. Report the source IDs that ran, expected and actual labels, exclusions, skipped cases, changes and usage. Report any shortfall or unclear label. Do not lower the minimum or edit the recognizer to get a pass.

The separate verifier checks the combined build for missing cases, duplicates, parse failures, false matches and confusion between components. Six accepted Button cases and four Link cases still leave Link short. The coordinator can assign the missing Link case without repeating Button.
