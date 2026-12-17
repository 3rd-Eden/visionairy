# How much should the planner write?

Design recommendation · 17 December 2026 · [Proposal](README.md) · [Earlier planning method](COMPARISON.md) · [Evidence and costs](spend/cases/README.md)

**Decide how precise the requirement must be and who should produce the tests separately.** A planner can specify exactly what 300 fixtures must demonstrate without writing any of them. The planning skill delivers the plan, worker handoffs and a [ready-to-use `/goal`](GOALS.md). A separate verifier checks the integrated product after implementation.

## Decide how much detail earns its place

First settle what counts as correct. When the answer depends on research, assign the discovery work and name the decision it will inform. Keep affected implementation waiting until the evidence or product owner resolves it. Independent work can proceed.

Then apply this matrix **to each decision or deliverable**, even within one assignment. Ask how far a mistake would spread and what the next example costs to produce.

| Cost to produce evidence | Local rule with limited consequences | Shared rule or costly failure |
| --- | --- | --- |
| An existing pattern or a short example suffices | **State the outcome.** Point to the existing pattern. The worker writes and runs the local checks. | **Specify the boundary.** Give a positive case and a near miss with exact results. Consider one executable check if it removes a consequential ambiguity. |
| Each case needs research, adaptation or substantial code | **Delegate the cases.** Specify the source criteria, expected observations and evidence to return. The worker owns the fixtures and tests. | **Define a common method.** Specify the interface, sample records and acceptance rule. Assign the reusable runner once. Delegate the corpus in parallel and verify it independently. |

Use the following tie-breakers.

1. **Can an existing check already distinguish correct behavior from the likely mistake?** Reuse it. Name the command, expected result and stage where it can run.
2. **Can a cheaper worker implement a check from a precise example?** Give it that assignment. Reserve Astra's own executable check for a small, stable decision where the code itself communicates something important, or where a worker has repeatedly misunderstood the example.
3. **What happens when the workload doubles?** If the planner would have to research and write twice as many cases, put that work in the schedule. Keep the shared decision in the plan. A new component family may deserve its own decision.
4. **Still uncertain?** Schedule a small pilot with an ordinary case and a difficult one. Record time, costs, false matches, missed matches and corrections. Adjust only the affected assignments before expanding.

## Worked example with 50 component recognizers

The request is to recognize components from their abstract syntax trees (ASTs) and exercise each recognizer against five or six open-source variants. That means 250 fixtures at five per component or 300 at six, before any negative cases. A new source variant creates more work even when the recognition rule stays fixed.

| Decision or work | Proposed owner | What releases the next assignment |
| --- | --- | --- |
| Decide how to treat aliases, wrappers, nested components and overlapping matches | Planner with the product owner where needed | A small set of labeled examples describes which structures count, which do not and when two labels can coexist. |
| Specify a fixture and the public recognizer API | Planner | One representative input, expected labels and match locations, source reference, and a rule for counting distinct variants. |
| Build or reuse the fixture runner | One eligible worker | The runner accepts a known match, rejects a nearby counterexample and reports a deliberately incorrect label. |
| Find and prepare source variants | Workers assigned by component or family | Each fixture has a stable ID, source URL and revision, usage terms, relevant structure and expected result, with a reason for the label. Flag duplicates and uncertain labels. |
| Implement recognizers and local regression tests | Component workers | Each worker demonstrates its assigned positive cases and relevant lookalikes through the common API. |
| Verify the integrated collection | Separate post-build verifier | Evidence shows which fixtures actually ran, which labels matched and where the recognizers confused two components. |

For example, suppose an agreed rule says a renamed import of a button counts, while a local function named `Button` with unrelated structure does not. Astra can write that pair once. A worker can collect real variants, explain their labels and add them to the shared runner. If reviewers disagree about a wrapper, isolate that decision and identify every affected recognizer.

**Evaluate coverage per component.** If the minimum is five, 49 components with six variants and one with four yield 298 variants. The collection still fails. Count distinct qualifying variants that actually ran. A duplicate fork, skipped file or parse error needs an explicit disposition. Derive expected labels independently of the recognizer under test. Where practical, let the verifier reserve unfamiliar examples to check generalization.

These are proposed controls for the example. The exact minimum, component list, distinction between variants and allowed overlaps belong in the agreed plan. The reporting trials did not measure AST recognition.

## One example from the trial

**Requirement `spend.partial`.** A user must be able to audit a bill even when part of it is unreadable.

- **Given** one passing trial with one bill containing USD 5, a null entry and a nonnumeric EUR amount.
- **When** a caller recomputes spend from saved rows.
- **Then** the USD reported subtotal is 5, there is no EUR subtotal, `unpriced` is 1 and `perAccepted` is null. The call returns normally.

This example distinguishes three failures. A summarizer can discard the valid charge, count each bad entry separately, or throw on null. The [earlier implementation](spend/split/README.md#where-the-builds-failed) kept the amount but missed the incomplete bill. A [fresh control](spend/cases/README.md#account-for-additional-repairs) crashed. This rule merits an executable test shared by the library, the serialized report and any consumer that recalculates spend.

A routine change to a CLI help entry can use one outcome sentence. For example, `report --help` lists `spend` and `replay --help` retains its existing formats. Writing a separate test framework for that sentence would add little.

## What goes into a handoff

For each assignment, record the requirement IDs, contract revision, owned outputs, dependencies, exact starting state and the evidence expected back. Include the relevant decisions, examples, file locations, usable commands and remaining uncertainty. A fresh worker should be able to act without reading the planning chat.

When the planner supplies runnable tests, give the worker a command that works at its stage. In the trial, one worker had the CLI without the new library and another had the library without the new CLI. Reserve checks that require both for the integrated build. State which local checks can run immediately. A test file in the checkout is weak evidence that a worker used it.

A handoff can say that the worker must demonstrate `spend.partial` and name the public command to run. The independent verifier still chooses its own inputs and decides whether the result meets the requirement. It can try two bad entries, reverse their order or vary the currency. This reduces the chance that the same mistaken assumption survives planning, implementation and testing.

## Plan for seven days and hundreds of agents

A seven-day project with roughly 700 subagents was the motivating example. These trials measured repeated builds of one feature. They cannot establish a model policy for a project of that size. Generate [one coordinator goal](GOALS.md) for the approved outcome. Keep per-component instructions in the handoffs.

1. **Settle shared decisions early.** Keep one versioned record per interface or business rule. Give each rule an owner and link the assignments that consume it. A change to a rule identifies the packets and evidence to revisit.
2. **Prepare the next independent work in detail.** Record the whole dependency graph at the level known today. Fully specify work that can start. Keep distant work tied to its required outcomes until upstream decisions settle. Generate the next handoffs from the accepted revision.
3. **Release dependencies on observable results.** For a library, require the public import to work. For a migration, require a compatible reader. A completed worker session alone cannot release dependent work.
4. **Keep the coordinator replaceable.** Persist eligible assignments, attempts, outputs, blockers, costs and the last accepted revision outside the conversation. A fresh coordinator can resume by reading the plan and execution records. Use ordinary code for dispatch, file boundaries, receipts, budgets and repeatable checks where possible.
5. **Escalate only the failed assignment.** Give the next tier the packet, current files, failing observation and what passed. Preserve working outputs. If the dependency is missing, repair the dependency first. If the environment is broken, restore it. If the requirement is ambiguous, return the decision to its owner.

For routing, start with the least expensive available model that can use the tools and make a verifiable attempt. Give the same model different work when the evidence supports it. Keep a record of model, effort, comparable task, guidance, check exposure, first result, repair and total cost. A generic model score cannot distinguish a bad test from a missing export or a failed edit command.

## What the verifier should return

Check the user outcome and the promised test coverage separately. Capture the integrated revision, actual command or API call, observed value, expected value and any unverified requirement. For a critical test, try it on an accepted implementation and a known defect. A test that rejects both needs investigation.

The [latest trial](spend/cases/README.md#did-the-tests-protect-the-promised-behavior) illustrates why. Three different test files written from detailed cases rejected good code. A later suite passed every test yet omitted several assigned CLI paths. Observing the commands exposed that omission. The verifier reports it. The coordinator decides which assignment to transfer.

## Judge the economics at the level of a shared decision

Charge setup once to the decision that caused it. Count the worker, integration, verification and repair costs across all affected assignments. Compare the total to what the same outcomes cost without that additional planning.

In the reporting trial, turning cases into executable tests cost an extra **$0.5041**. The observed reduction in implementation and recovery costs was about **$0.1876 per build** under the original criteria. At those rates, three uses pay for the extra work. Each repetition used the same suite unchanged. Five different component implementations can require five different fixtures. Only the shared work earns reuse credit.

Compare the extra planner cost with the downstream work it can actually avoid, including verification and repair. If a worker would otherwise write the same runner once, count that saving once. If a decision prevents a recurring mistake, count the avoided repairs where the decision applies. Treat unknown benefits as uncertain. A small pilot can tell us more than an invented complexity score.

Count how many real consumers benefit from each decision. A shared billing contract might serve many workers. A local rendering change might serve one. The total agent count is a poor denominator for either. Track cost per accepted outcome, elapsed time on the critical path, blocked attempts, defects found after integration and developer intervention. Use that project history to adjust the next set of handoffs.
