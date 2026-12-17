# What should survive a change of agent?

Design review · 17 December 2026 · [Current proposal](README.md) · [Harness trial](RESULTS.md) · [Reporting trial](spend/README.md)

**Borrow the earlier skill's way of tracking work. Keep the current proposal's way of learning which model can do it.** Give a separate verification skill the job of checking the integrated build against the agreed requirements.

The earlier `writing-project-plans` skill and its seven references describe a planning method. This review followed our first two experiments. Neither experiment ran the earlier skill. We can compare what the two designs ask a planner to deliver. We have no measured winner.

## The most important gap

The earlier skill distinguishes a **requirement** (what the user needs), a **unit** (a change that can land together) and a **packet** (what one worker receives). The current proposal leaves the links between them implicit. One more distinction matters when we escalate. An **attempt** records what one worker did with a packet.

In the [reporting trial](spend/README.md#what-we-asked-for), every Luna worker owned the report calculation, package export, CLI, regression tests and reference update. We varied the guidance and held that bundle fixed. All six submissions failed a functional check. All six Sol repairs passed with the earlier patch and observed failures. We still have little evidence about the main promise of the planning skill. Can a better division of the work make a less expensive model effective?

Keep the requirement stable when work moves. A new model means a new attempt. A change to the expected behavior means a new contract revision. Those events have different consequences for cost, scheduling and prior evidence.

The [mean cost per accepted result](spend/README.md#cost-after-escalation) was $0.234 from the raw request and $0.352 with the shared handoff, before study overhead. Extra planning needs a reason to pay for itself. A decision that coordinates two workers is one such candidate. Repeating instructions the worker already has is a weak one.

## Comparison checklist

The middle column describes the proposal before this review. The last column gives a recommendation for the design.

| Question | Earlier skill | Current proposal and trials | Recommendation |
| --- | --- | --- | --- |
| Who decides what to build? | Uses existing requirements and raises gaps about the user, current workaround and smallest useful outcome. | Starts with the project vision and walks through a caller's decision. | Combine them. Ask only about an unresolved choice that changes scope or behavior. Mark assumptions and name who can settle them. |
| Can a requirement survive a split? | Stable references connect requirements, decisions, units and packets. | Keeps a contract revision. The link to all affected assignments is implicit. | Give each independently changeable requirement and unit a stable name. Keep the names when work moves or the schedule changes. |
| Can a worker tell why a choice was made? | Records the goal, alternatives, consequences and affected work. | Carries relevant rationale and public examples into the prompt. | Keep one authoritative decision. Include the reason, the strongest rejected option when useful, the affected units and what would reopen it. |
| Is the research useful on its own? | Requires dependency research, source capture and a manifest. The detailed reference favors focused excerpts. | Saves research when it influences a choice. | Attach the decisive fact, version, source and uncertainty to the decision. Check existing project and dependency behavior first. Scale external research to the gap. |
| Can a new worker start immediately? | Lists required reading, allowed files, existing patterns and test locations. | Sends a self-contained prompt and a starting project. | Keep the short prompt. Include exact interfaces, owned files, nearby tests, non-goals and a stop condition. Make longer evidence available on demand. |
| Can the coordinator schedule safely? | Maps shared writes, including tests, and considers the Git index and shared test runs. | Names dependencies, owners and release conditions. | Combine the file map with shared services, fixtures, ports and contract dependencies. Isolation prevents accidental overwrites. It cannot settle incompatible API choices. |
| Which model starts? | Uses a live inventory, work categories and model traits. Bounded multi-file edits generally go to an integration tier. | Starts at the cheapest eligible tier for reversible, observable work and records actual outcomes. | Use inventory to check availability, tools, price and limits at dispatch. Use comparable attempts to judge capability. Leave confidence unknown when evidence is thin. |
| What warrants escalation? | Groups open decisions, conflicting evidence, collisions and failed checks under upgrade conditions. | Transfers a verified failure directly to the next tier with the patch and observation. | Keep direct escalation for a valid implementation failure. Route scope questions to the owner, collisions to the coordinator and broken environments to setup repair. |
| Is the plan ready? | Reviews gaps by risk and looks for missing error paths and affected interfaces. | Asks whether a fresh coordinator can release the next assignment. | Use both questions. Trace the most consequential requirement to a worker and back. Check the interfaces the change must leave alone. Skip a numerical score. |
| Did the integrated product work? | Describes observable results and verification per unit. | The trial coordinator prepared checks, ran them and assessed failures. | Preserve the public outcome in the plan. A dedicated skill checks the combined build after implementation and returns evidence. |

The earlier worked example illustrates why a review needs to follow the links. It names three requirements. The one unit shown covers the first two. The example is abbreviated. In a full plan, a reviewer would need to know who owns the third.

## Apply the checklist to the reporting change

This is a proposed split of the [original request](spend/raw.md). We left this two-unit design untested. In the [follow-up trial](spend/split/README.md), Astra independently assigned the library, CLI, regression tests and reference to four workers. The single test owner avoided overlapping edits. In one build that worker received code with a missing export and could not run the tests.

**Requirement `spend`.** A CI user can see what selected trials cost across retries. The library, exported summary function and `report --format spend` must agree. Reported and estimated amounts must remain distinct. The current text output, exit codes, evidence checks and baseline behavior must remain intact.

**Decision `cost-source`.** Use the package's existing telemetry for each attempt. The latest attempt alone loses earlier spend. Summing cumulative updates can count the same charge twice. The [handoff](spend/handoff.md) identifies the existing source and the meaning of `estimate` and `estimated`.

| Unit | Worker owns | Dependency and release condition |
| --- | --- | --- |
| `accounting` | `report.mjs`, `index.mjs` and library regression cases | Starts once the spend object is agreed. Supplies the public export, serialized attempt costs and examples of the expected object. |
| `command` | The `report` command in `cli.mjs`, CLI regression cases and the reference update | Can start from the agreed object. Integration needs the actual library export. Preserve the adjacent `replay` command. |

Both units can extend `test/recorded-behavior.test.mjs`. With one checkout, sequence edits to that file. In isolated copies the coordinator can merge both sets of tests before the build. If the cost of managing the overlap exceeds the value of independent work, keep one packet for both units.

**What the plan promises.** With one accepted trial, an earlier reported charge of $6 and a later estimate of $0.0042, the user sees $6 reported, $0.0042 estimated and $6.0042 per accepted trial.

**What the post-build verifier does.** Exercise the installed command against the same selection as the library. Recompute from the saved rows. Compare all three results with the expected amounts. Check stdout and exit status separately. Agreement alone is insufficient. [Three raw attempts](spend/README.md#where-luna-failed) put the estimate in the wrong subtotal while preserving the total.

**What the coordinator does with the result.** If the library is correct and the command rejects the format, transfer `command` with its patch and the observed error to the next tier. If every surface repeats the same wrong subtotal, investigate `accounting` first. Preserve unaffected work. Rebuild and ask the verifier to check the affected flows again.

## Where the planning skill stops

Keep the output in `plan/<name>/`. The plan holds the goal, scope, public outcomes, decisions and work order. Each worker gets one relevant handoff. A larger project can use a separate decision log or a generated index when a real consumer needs it. The earlier folder naming scheme, fixed search counts, complete source archives and model-name heuristics add little to this example.

Before releasing a plan, ask these questions.

- Can a new coordinator identify the next eligible unit, its owner and the evidence that releases its dependents?
- Does every requirement have an owner, including behavior that crosses two units?
- Does each packet name the decisions it inherits and what the worker must stop to ask about?
- If a decision changes, can we find the affected packets without reading the full planning chat?
- Could an independent verifier tell what a caller should observe without inheriting the implementer's solution?

A worker still writes and runs the requested regression tests. The coordinator assembles the build. The separate verification skill receives the agreed revision, the integrated build and the user-visible outcomes. It chooses the checks and reports what it observed, what failed and what it could not verify. The coordinator owns release, repair and escalation. Execution records stay separate from the plan.

## Source guide

The comparison uses the supplied `writing-project-plans/SKILL.md` and these files under its `references/` directory. The supplied folder remains separate from this project.

| Topic | Earlier reference |
| --- | --- |
| Scope, questions and stable references | `requirements-first.md`, `planning-method.md` |
| Artifacts, evidence and the worked example | `handoff-package.md`, `handoff-package-example.md` |
| Delegation and parallel work | `execution-handoff.md` |
| Availability, tiers and upgrade conditions | `evaluating-live-models.md` |
| Reviewing the plan as its next reader | `package-review.md` |
