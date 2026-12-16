# Can developers reuse what they know?

Start with a job the audience has done before. What can they keep doing, what must they learn and when will they discover a difference? A reader who follows the new quick start can succeed without ever testing their old mental model.

## Establish the expected behavior

1. **Find the likely starting point.** Use the vision, migration requests, previous release, adjacent packages, consumer imports or existing examples. Prefer the actual predecessor over an unrelated popular library. If the audience spans frameworks, include a plausible source framework and a comparable API native to the target. Explain the selection. If evidence is limited, name the assumed background.
2. **Check authority and scope.** Identify any applicable specification and the exact behavior it requires, permits or leaves open. Distinguish platform guidance, language idioms, established project conventions and individual library choices. Look for an independent counterexample. Two wrappers over the same implementation supply one line of evidence. If peers differ, report the alternatives. Avoid a majority vote.
3. **Compare one working example per relevant path.** Pin versions where possible. Cite the public guide, declaration, example or run. Mark documentation-only claims. With offline limits, use supplied or installed evidence and state what remains unknown. Keep the comparison private during the test.

For each consequential operation, put the familiar expression beside its target equivalent. Trace who owns state, what happens by default, how inputs and results are represented and when effects occur. Follow a second action that could disprove the apparent match. Include how the developer would discover the difference through completion, a diagnostic, a lookup or a wrong result.

## Test prior knowledge

For new trials, apply the [session rules](sessions.md). Keep a focused trial small. For a plan or desk check, describe the tests without inventing actions. For saved records, preserve the actual prior exposure and limits.

- **Prediction.** In a separate diagnostic, supply a realistic example of previous work or have the participant complete that work first. Then give the target task without its solution. Save the first call and predicted effect before revealing target hints. Avoid the decisive identifiers in the task. This tests a supplied context. A model's existing knowledge is unknown.
- **Integration.** Give a fresh participant the normal target materials and the same job. Let them choose where to start. For a comparison, pair a participant with prior context with another with the same persona without that supplied context. Keep the task, tools, model, time and target version fixed. A forced first guess followed by reference access measures recovery after that guess. Report it separately from ordinary first use.
- **Adaptation.** Record the first working result and change one condition. Inspect state and side effects at the boundary the caller relies on. Try a related task after the correction. Can they reuse the new rule? Keep the same participant to observe learning within a run. Use fresh participants for comparisons across versions.

Record the first expression, the expected and actual effects, the first visible clue, any silent divergence, lookups, unsuccessful calls, adapter code and verified final state. A developer who starts with the docs has supplied no unaided guess. Do not infer a misconception from a lookup alone. Distinguish a prior assumption from a general discoverability problem by checking whether the same obstacle appears without the previous example.

## Worked task for an accordion

> Billing is open when the settings page loads. Switch to Delivery, then close Delivery by activating its heading again. Use the page's reset action to reopen Billing. Keep the page's saved selection in sync. At most one section may be open.

Privately compare the parent state, visible panel, expanded attribute and callback after each action. Does the API control the group or each item? Does it take an ID, an array or a boolean? Does it report the next value directly, in a details object or as a second argument? Distinguish initialization from ongoing control. Check how to represent no open panel and whether closing the last one needs an option. A matching first render proves little.

If the developer also owns keyboard behavior, check focus and activation with the supported input methods. Keep accessibility guidance separate from the framework's prop conventions. A component that intentionally requires one panel open may be a valid rejection for this job.

Apply the same reasoning elsewhere. A cache can accept the same `ttl` option in different units. An immediate read succeeds in either case. Check just before and after the intended expiration with a controlled clock. A callback can have the expected name and still fire before the caller can read the new state.

## Decide whether to align

Lead with the most costly wrong expectation. Show a short mapping from the previous call to the target call and state what the caller must relearn. Give credit for behavior that transfers unchanged. Prefer an existing idiom when it fits the contract and removes observed work. Preserve a deliberate difference that avoids ambiguity, protects existing callers or fits the host framework. Explain it where the user first makes the decision.

Test the smallest plausible remedy, such as a migration example, a type diagnostic, a clearer unit or an adapter. Changing an established default can silently break existing consumers. Compare the same job with fresh participants and a regression check on an existing caller. Report whether the first mistake, silent error or extra lookup disappeared. A difference in spelling alone is weak evidence for a redesign.
