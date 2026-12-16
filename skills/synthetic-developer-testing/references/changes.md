# Can developers change the behavior they need?

Start with a real change request. Use issues, patches, wrapper code, copied examples, setup scripts and local overrides to find one. Keep the desired outcome independent of the current implementation.

## Can a consumer do it without a contribution?

Give a developer the installed package, normal docs and a concrete variation on a working example. Observe what they try before opening source. Can they find the supported setting, apply the change, predict its scope and undo it? Verify the result after reinstall or regeneration. Record any fork, private import, patch or repeated replacement of generated code. A patch that works today can leave a maintenance burden on every upgrade.

Trace the first point where the consumer lost control.

- If a public path already works, show it in the first relevant example, completion or help. Retest whether someone can find it unaided.
- If the package promises the variation, try the smallest interface that gives the caller control. Show actual usage before and after. Compare a per-call option, instance configuration, a callback for caller policy or an extension point for a whole strategy. Use a sensible default. Do not expose every internal choice.
- For a deployment-wide setting, consider an environment variable or config file at the application boundary. Check missing, empty and invalid values, units, parsing, precedence and how to inspect the effective setting safely. Test two callers with conflicting choices in the same process. Global state cannot express independent settings at the same time.
- Check whether a request would violate a guarantee or push application policy into the library. Offer a supported composition when possible. A genuine defect or a change to the shared contract can justify a contribution.

Retest with a fresh consumer, an unchanged caller and a second context. For each new setting, give one invalid value and the diagnostic or recovery you expect. Distinguish omission from a mistake. Verify the customization survives an upgrade or rebuild without private edits. Keep the user's cost of maintaining a fork visible even when the result is correct.

## Can a newcomer find and explain the rule?

Use a separate contributor task. Start with an issue, failed example or stack trace. Ask the participant to locate the decision, predict what happens on two nearby inputs and identify where to test a change. Avoid giving away filenames or search terms. Record the first file, wrong branches, searches, backtracking and whether they can distinguish domain rules from wiring.

Inspect the actual visual layout at a normal editor width. For generated code, look at the output people open, including newlines, indentation, wrapping and folded blocks. Distinguish files meant for editing or review from a compact distribution with a usable source view. A model reading text can identify missing visual cues. It cannot establish where human eyes went or how quickly people scanned a screen.

- **Scan the outline.** Can a reader locate the public entry, setup, decision, effects and exit before reading every expression? Use blank lines to group work with one intent. Keep guards, alternatives, case labels, exits and fallthrough visible. Check whether unrelated glue hides a short business rule.
- **Read the decision.** Use a named function and a short JSDoc block where the contract, units, effects or exceptions matter. Put the reason for an unusual branch beside it. When a rule implements a specification, verify the edition and section against the condition. Separate the required behavior from a local choice. Flag stale or unverifiable comments. Avoid commentary that just repeats the code.
- **Show the difference.** Quote a small original region and show the same logic with clearer visual groups. Preserve evaluation order, side effects, scope, early returns and breaks. Compare layout alone first when attributing a change to whitespace. Test naming and explanation separately if needed.

**Include the proposed layout in the report, even in a desk check.** Use a fenced code block with the actual branch, adjacent case and visible exits. Preserve the current behavior. Copy the example out of the report. Does it still tell the next contributor which rule to check and what would break if they removed the guard or added a side effect?

For example, suppose a supplied ledger specification requires drafts to leave the balance unchanged. Keep the source and the reason together on one line beside the case. Verify the citation from the supplied material. If the source is missing, describe the observed behavior and flag the gap instead.

```js
switch (entry.state) {
  // Ledger v3 §7. Drafts must leave the published balance unchanged.
  case "draft":
    stage(entry)
  break

  case "posted":
    apply(entry)
  break
}
```

Adapt indentation to the project. Give a fresh reader the same task with one version. Compare the first branch selected, the predicted result and any missed side effect. To isolate the effect of whitespace, keep the same comments in both versions. A shorter file alone says little about the work of reading it.

## Can the change survive?

Follow the project’s public instructions from checkout to a focused test. For generated files, trace output back to the schema, source or template. Can a contributor tell which file owns the rule and which edits will be lost? Ask for the smallest change in a disposable copy. Run the documented generator twice, review the diff for unrelated churn and check the requested behavior and an adjacent branch. Verify the delivered artifact too. If a reader has to beautify every output by hand, consider fixing the generator or providing a readable source view.

Record missing tools, undocumented steps, uncertainty about where to submit a fix and any private knowledge needed. Distinguish locating, explaining and successfully changing the rule. A correct patch after a maintainer supplied the exact line leaves unaided navigation untested.
