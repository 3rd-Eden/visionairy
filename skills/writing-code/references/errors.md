# Make failures local and actionable

## Decide which checks belong

Trust the JSDoc and types for arguments. If the contract says a caller supplies a string, omit a runtime check whose only purpose is to repeat that fact. Fix a bad internal call at its source. Delete redundant assertions, fallback values for impossible states and ceremonial error wrappers.

Distinguish three decisions.

- **Caller contract.** Let documentation, editor assistance and types describe how to use the API. Preserve meaningful defaults for omitted arguments.
- **External data.** Parse files, environment values, CLI arguments, network replies and generated content where they enter. For example, distinguish the text `"false"` from the boolean `false` when reading configuration. Once the value is established, pass it through unchanged.
- **Product rule.** Enforce the decisions the package owns, such as whether an entry qualifies or a state transition is allowed. Preserve checks that protect access, integrity or an explicit public guarantee.

## Design recovery before writing the happy path

For each operation that can fail, decide what the caller can still do, what has already happened and which action fixes it. If two failures require different action, separate their handlers and messages even when they return the same fallback. A missing dependency and a failed service request require different advice.

Keep each `try` around the smallest operation its handler can explain. Prepare arguments immediately before that operation, outside its handler. Construct timers and signals only when the work they govern is ready to start. Process successful results after the handler. Let local defects reach the caller with the original trace.

For example, a photo editor can keep the original image when enhancement fails. A file access problem and an unavailable filter require different action.

```js
let bytes;

try {
  bytes = await readFile(path);
} catch {
  warn('Could not read the photo. Check the file location and read access.');

  return original;
}

const signal = AbortSignal.timeout(filterTimeout);
let result;

try {
  result = await filter.applyEffect(bytes, { signal });
} catch {
  warn('Could not apply the effect. Check the filter settings. Kept the original photo.');

  return original;
}

return result.image;
```

The filter's time budget excludes disk access. An error reading the result belongs to neither fallback. A fallback is useful only when the caller can still obtain a meaningful result and tell what was omitted. If there is no recovery or useful context to add, let the error propagate. Release owned resources on every exit.

## Follow the failure in both directions

- Give the caller the operation, relevant location, requirement and a feasible next action. Identify the failing item in a batch. Explain partial effects and retry safety when known. Keep private data out of messages.
- Give the maintainer a named frame and preserve the original cause when adding context. Use the project's existing error codes and documentation conventions. If the error links to help, follow the emitted link to the exact section and try the remedy. Keep essential advice available offline.
- Trigger each expected failure separately. Check that the message tells the caller which remedy to try, that downstream work stops and that effects are safe. Trigger a local defect after success and verify it escapes every fallback. Inspect the error as delivered by the public entry point, including any CLI or build wrapper. Confirm recovery with a corrected input.
