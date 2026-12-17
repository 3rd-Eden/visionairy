# Compounding intelligence

Design notes for a planning skill · 17 December 2026

**What can we decide now so a less expensive agent can do the work?**

“Write an agent harness” tells us very little about which model to use. It could mean choosing a permission model, designing a provider interface or implementing a loop with a known stopping rule. The planner can settle a consequential choice once and make it useful to every worker.

The proposed skill ends with **a plan and a handoff package in `plan/<name>/`**. It automatically returns a [copyable `/goal` command](GOALS.md) for a fresh coordinator. A request to plan grants no permission to start implementation. A separate verification skill checks the integrated product after the build.

[Read the design recommendation](DIRECTION.md) · [Decide when the planner should write tests](DIRECTION.md#decide-how-much-detail-earns-its-place) · [Plan for a long project](DIRECTION.md#plan-for-seven-days-and-hundreds-of-agents)

[Apply the decision matrix to 50 component recognizers](DIRECTION.md#worked-example-with-50-component-recognizers) · [See the generated coordinator prompt](GOALS.md#example-output)

[Compare the earlier planning skill](COMPARISON.md) · [See the proposed division of work on a real request](COMPARISON.md#apply-the-checklist-to-the-reporting-change)

[Read the research](RESEARCH.md) · [Inspect the trial](TRIAL.md) · [See the results and costs](RESULTS.md) · [Read the worker prompt](handoffs/run.md) · [Read the independent check assignment](handoffs/checks.md)

**First trial.** Luna built the specified loop in all nine attempts. Acceptance was the same with and without extra guidance. The workers who received the example checked both sides of the turn limit more consistently. [See which errors their checks missed](RESULTS.md#what-the-workers-missed) before using a worker's own checks to approve its work.

**Second trial.** Luna changed a real evaluation package across the library and CLI. All six submissions failed independent checks. Sol repaired all six. [Compare the raw request, Astra handoff and full costs after escalation](spend/README.md).

**Third trial.** Astra split the same request into four assignments. We ran three builds with separate Luna sessions. Each needed one production repair and one test repair to meet the previous criteria. The split cost 6.4% more than one handoff. [See the integrated results, the extra example repairs and the full cost](spend/split/README.md).

**Fourth trial.** We compared concrete cases, executable tests and Sol from scratch. Astra's suite caught a crash in a Sol build that had passed all previous checks. The recorded commands showed that workers could receive tests without running them. [Compare the costs, test coverage and observed behavior](spend/cases/README.md).

## Two decisions at different times

**Compounding intelligence** happens before dispatch. Spend the stronger model's effort where one decision affects several assignments. Record the decision, the evidence behind it and an example that makes a plausible mistake visible. Reuse that work across the implementation, tests, integration and review.

**Escalating intelligence** happens after an attempt. When a submitted change fails a valid check, move that assignment directly to the next model tier. The new worker gets the attempted change and evidence of the failure. Keep the rest of the plan in place.

The two approaches can work together. The test is whether the additional planning pays for itself in fewer failed attempts, cheaper execution or less work for the developer.

## What changes during the conversation?

1. **Establish the product boundary.** Read the request, [project vision](../../VISION.md), callers and relevant code. Identify the user's intended result and what must stay unchanged. Ask the owner about unresolved choices that change the product.
2. **Try the public interface.** Walk through the ordinary call and a variation that forces a decision. Identify which behavior belongs to the project, host or dependency. Record the dependency version and the observed behavior when they matter.
3. **State the expected outcome.** Give the input, the action and what the caller should observe. Use the [decision matrix](DIRECTION.md#decide-how-much-detail-earns-its-place) to choose between an existing pattern, a precise example, a small executable check or a separate test assignment. Leave independent checks to the post-build verifier.
4. **Divide the work.** Give each assignment one result a coordinator can check. Split independent results when their inputs are settled. Keep tightly coupled edits together. If one worker can handle the whole request, a single handoff is enough.
5. **Leave the coordinator a schedule.** Give each dependency a release condition and each shared interface an owner. Show which tasks can proceed together, which must wait and which outcomes depend on several units.
6. **Generate the execution prompt.** Write `GOAL.md` and return a complete `/goal` command with the actual plan path, revision, outcome and finish condition. Include it in the plan README and the final reply.

For example, the [package search story](../../README.md#the-tests-pass-did-we-build-the-right-thing) gives installation to the host. The planner records that a search must leave the project unchanged. The post-build verifier can compare `package.json` before and after a search. A correct search result alone would miss the problem.

## What goes in the folder?

This folder illustrates the proposed structure. The [trial](TRIAL.md) uses a small agent harness to make the decisions concrete. The file names below are suggestions.

| Reader | What they receive | What they should be able to do |
| --- | --- | --- |
| Developer and coordinator | `README.md` with the goal, scope, decisions, dependencies, work order and acceptance rules | Review the plan or resume in a fresh session. |
| Coordinator | `GOAL.md` with execution, recovery and completion instructions, linked by the [generated command](GOALS.md#run-this-plan) | Start or resume the agreed work without reconstructing the planning conversation. |
| Planner and coordinator | `RESEARCH.md` when research influenced a choice | Check sources, versions, uncertainty and reasons to revisit the choice. |
| Each worker | One `handoffs/<task>.md` and the designated starting project | Start work with no access to the planning conversation or other workers' answers. |
| Post-build verifier | The agreed requirements, public examples and plan revision, together with the integrated build from the coordinator | Exercise the product through its public interfaces. Report evidence for each requirement and any gaps. |

Each handoff carries the relevant rationale, exact public contract, inputs, available dependencies, write boundary, expected effects, examples, check commands, stop conditions and evidence to return. Put the facts needed for the task in the message. Keep source links for checking those facts. A link to a long plan leaves the next agent to do the planning again.

Keep a single authoritative decision in the plan. Include its revision with any copies in worker prompts. If a contract changes, regenerate the affected prompts and repeat dependent checks. Unrelated work can continue. Keep live execution results separate from the original instructions.

**Review the handoff as its next reader.** Give a fresh coordinator only the folder and the designated checkout. Can it identify the next eligible assignment, send the prompt unchanged, and tell which evidence would release the next task? If it needs a decision from the chat, the plan is incomplete.

The [independent check assignment](handoffs/checks.md) and [trial protocol](TRIAL.md) document how we ran the first experiment. They are research materials. A new plan can hand the same public requirements to the coordinator and verifier without prescribing a verification suite.

## Which model gets the work?

Start with the least expensive permitted model that has the required tools and can receive the assignment. Select reasoning effort separately. Price and context length are observable constraints. A title like “agent harness” is weak evidence of capability.

A recommendation to skip a cheaper tier should identify a concrete reason. Examples include unavailable tools, a hard context limit, or repeated failures on comparable work with the same guidance and checks. With no history, mark capability unknown. For reversible work with a reliable check, give the cheaper model the first attempt. If no check can distinguish success from a damaging mistake, improve the check or resolve the decision before dispatch.

## Who acts after planning?

The coordinator dispatches work, integrates the changes and requests verification after the build. Workers own their local regression tests. The verifier reports observed behavior against the agreed revision. The coordinator decides which dependencies can proceed and which failed assignment to transfer.

```mermaid
flowchart TD
    A[Planner delivers the plan and handoffs] -->|Execution authorized| B[Coordinator dispatches eligible work]
    B --> D[Workers implement and run local tests]
    D --> E[Coordinator integrates and builds]
    E --> V[Separate verifier exercises the integrated product]
    V --> F{What does the evidence show?}
    F -->|Requirements met| K[Coordinator accepts the result]
    F -->|Blocked check| G[Repair the check or environment]
    G --> V
    F -->|Unclear requirement| C[Owner resolves the decision and planner revises affected handoffs]
    C --> B
    F -->|Valid failure| H{Another allowed tier and budget?}
    H -->|Yes| I[Coordinator transfers the failed assignment and evidence to the next tier]
    I --> D
    H -->|No| J[Report the unresolved failure]
```

The [trial](TRIAL.md#escalate-the-assignment) uses Luna → Sol → Astra as an example. The coordinator must use the models and budget available at execution time. If the host cannot select another model, say so. A fresh context can still help, but it does not demonstrate a cost reduction.

## What should survive the next session?

A useful record answers “Under which conditions did this model solve this task?” Preserve the first failure and the final outcome separately. The coordinator can record the following information without retaining a full transcript.

| Record | Example of what to retain |
| --- | --- |
| Assignment | Turn budget for a tool loop, contract v1, exact prompt and checkout revision |
| Conditions | Model ID, reasoning effort, available tools, limits and visible tests |
| First failure | Expected one write, observed two, even though the history showed one |
| Recovery | Which tier took over, what it changed and which checks then passed |
| Cost | Calls, cache usage, spend, elapsed time and developer help for all attempts |

The failure above comes from a deliberately faulty local module. A successful takeover would show that escalation worked. It would leave the cheaper worker's ability with different guidance open.

Use repeated failures to improve the next plan. For example, if workers keep checking only a returned history, include a check against the actual write. Repeat the comparison on unfamiliar work before changing the default model. The [sample check](TRIAL.md#what-the-sample-check-caught) shows why even a useful test can miss a different failure.

## How this fits Visionairy

- [Project Glue](../../skills/project-glue/SKILL.md) and [Writing Code](../../skills/writing-code/SKILL.md) supply ownership decisions and caller examples. [Writing Tests](../../skills/writing-tests/SKILL.md) turns a promise into a public check.
- [Use Subscriptions](../../skills/use-subscriptions/SKILL.md) can route an independent assignment to eligible spare capacity. [Red Alert](../../skills/red-alert/SKILL.md) compares complete alternatives when requested. Neither result defines the work breakdown.
- For a requested independent challenge, [Adversarial](../../skills/adversarial/SKILL.md) gets the original intent and the change to inspect. For a usability study, [Synthetic Developer Testing](../../skills/synthetic-developer-testing/SKILL.md) gets the developer's goal without hints from the worker prompt.
- [Writing Agent Evals](../../skills/writing-agent-evals/SKILL.md) can check whether required actions happened as well as whether the result works. [Research Isolation](../../skills/research-isolation/SKILL.md) keeps answers and private checks out of the participant's view.

An ordinary implementation request, a request to run an approved plan or a question about remaining quota has a different result. Keep dispatch, retries and final acceptance with the coordinator. Keep the first skill focused on producing a plan someone else can use.
