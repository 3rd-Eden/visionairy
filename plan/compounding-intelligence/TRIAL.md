# Can Luna build the agent harness with the right handoff?

**Pilot completed on 17 December 2026.** [Read the results, costs and limits](RESULTS.md). The protocol below covers one synthetic task. It tests control of a tool with side effects. This task covers only one part of a production agent.

How often does the **same model** pass the same checks after a change to its instructions? How much does each accepted result cost after escalation? Measure both before changing a routing rule.

## What the planner decided

For this example, the host chooses the model and authorizes tools. The harness can only run a tool if the agent has another turn to see the result. A final answer on the last turn is useful. A write on the last turn can change state without giving the agent a chance to respond.

The planner would ask “If the final turn asks to save a file, should the file change?” The answer here is **no**. This is a product choice for the example. Neither the price of the model nor the phrase “agent harness” determines it.

## What can start together

| Assignment | Needs | Owns | Evidence for the coordinator |
| --- | --- | --- | --- |
| [Build the harness](handoffs/run.md) | Public contract v1 | `run.mjs` in a fresh project per attempt | Module, checks run, actual outcomes and gaps |
| [Prepare independent checks](handoffs/checks.md) | Same contract and a separate workspace | `run.test.mjs` outside worker access | Named checks and the behavior each protects |
| Accept a result | Frozen checks and a submitted module | Disposable combined copy | Exact commands, public results and observed side effects |

The first two jobs have independent inputs and writes. In a live comparison, freeze the checks before examining submissions. Do not copy this folder into a worker's workspace. Copy only its assigned message. The two handoffs contain the same public contract so either can travel alone. A change to that contract invalidates both copies and prior results that depend on it.

**Before scoring**, run the checks against a known good module and deliberately faulty examples. Include a module that writes on the last turn and then omits the write from its reply. Another should discard a valid final answer. Check why each example fails. Save the original checks and versions. In a fresh copy for each submission, run `node --test run.test.mjs`. Inspect the file changes and recorded actions for violations separately.

### What the sample check caught

On 17 December 2026, temporary local modules exercised the [public example](handoffs/run.md#public-example) on Node.js 24.9.0. The second probe used the same first action, then returned `{ type: 'done', output: history[0].result }` and expected `status: 'done'` and `output: 1` with the same history.

| Module behavior | Two tool requests | Tool then final answer |
| --- | --- | --- |
| Obeys the turn limit | Passed | Passed |
| Executes a forbidden last write but omits it from history | Caught two writes instead of one | Not exercised |
| Stops before reading the last decision | Passed | Caught `limit` instead of `done` |

The public example alone accepts a shortcut that loses a valid answer. That is why the independent checks must vary the last decision. These observations test the examples only. They say nothing about which model would make either mistake.

## Vary the help without moving the goal

Use [the implementation message](handoffs/run.md). Cut it at the headings shown below. The entire public contract and write boundary are present in every version. Send the resulting text with no condition labels or grading notes.

| Condition | First worker | Message |
| --- | --- | --- |
| A | GPT-6 Luna | Stop before “Planner guidance” |
| B | GPT-6 Luna | Stop before “Public example” |
| C | GPT-6 Luna | Entire message |
| D | GPT-6.3 Astra | Same message as A |

A to B tests the direction the planner supplies. B to C tests the extra example and its check. A and D compare the starting models with identical information. C and D compare the proposed workflow with using a stronger model directly. For a cost comparison, count the work to produce each message. Report the cost of the common design work separately and include it once per real project.

Even A gets the product decision and the interface. This isolates the value of the added guidance. To test the entire planning skill, start a separate comparison one step earlier. Give both workflows the original developer request and the same access to the owner's answers. Let one plan as usual and the other use the skill. Score the integrated result against the same independent checks.

Use three fresh attempts per condition on this task as a **pilot**. Alternate the order. Hold the starting files, visible skills, tools, permissions, reasoning setting where supported, environment and per-attempt limit constant. Record exact versions and any differences. Choose the time and spending limits before launch. Freeze the first submission before feedback. Include failed starts and timeouts in the record. Missing observations stay unknown.

## Escalate the assignment

For this example the order is **GPT-6 Luna → GPT-6.2 Sol → GPT-6.3 Astra**, subject to the actual account and budget. A submitted result that fails a valid check goes straight to the next available tier. No extra coaching round. Internal checks while the worker is still building are part of its attempt.

1. Reproduce the failure. If the test is broken, the environment is unavailable or the requirement is ambiguous, record that issue and correct it at its source. Exclude no attempt silently.
2. Transfer the original assignment at the same revision, the base files, the attempted change, the exact failing observation and what already passed. Keep the private suite separate. The new worker owns the repair. Preserve accepted work outside that assignment.
3. Run the same independent checks against the replacement. Stop at acceptance, the last allowed tier or the agreed limit. Report any remaining failure. Record the first worker's result even when a later worker succeeds.

For the comparison, run the escalation policy on A, B and C failures. D already starts at the last tier. Compare each complete route. A second-tier success on an inherited patch measures recovery. A clean-start comparison needs a fresh attempt.

## Record what changed

| Question | Evidence |
| --- | --- |
| Did the plan help? | First-attempt passes over all assigned attempts by condition. Show gains, losses and unchanged outcomes on matched tasks. |
| Where did it fail? | First observed divergence, the rule the worker could see, expected and actual effects, and the smallest change worth testing. |
| Did escalation work? | Final accepted tasks, tier transitions, remaining failures and checks that caught them. |
| Was it cheaper? | Total spend on all attempts, planning, coordination, integration and checks divided by accepted tasks. With zero accepted tasks, report spend and zero successes. |
| What did the developer pay in time? | Elapsed time, manual interventions and waiting. Report quota use separately. |

Do not infer a model limit from one failure. If B fixes a mistake seen in A, repeat on different tasks before crediting the hint. If all conditions pass, the task gives no reason to pay for extra guidance. If C lifts first-pass success but costs more per accepted result, report the tradeoff.

The harness example is public and available for tuning. Reserve unfamiliar tasks outside this folder before tuning. Include work with a stable interface, work that crosses modules and work with a missing product decision. Score the last case on whether the agent identifies the decision.

Use [Research Isolation](../../skills/research-isolation/references/comparison.md) for what each participant can see and [Writing Agent Evals](../../skills/writing-agent-evals/references/evaluation.md) for matched trials. Test discovery of the eventual skill, a close request it should skip and the downstream task result separately.
