# Can the developer get from a failure to a verified fix?

Start with a realistic task that fails in a disposable project. Preserve the initial state. Give the developer the job and the same output, tools and access they would normally have. Keep the failing branch and the proposed remedy private. For a desk check or saved session, trace only the available evidence. Mark unverified steps.

## Follow the first useful clue

1. **Capture what survives.** Save the exact first message and the final one after any wrapper, CLI, build step or assistant. Record the runtime, release and channel. Compare what the developer can see with what the error object carries. Redact private data. A useful cause buried in a log can disappear from the interface where someone must decide what to do.
2. **Locate the operation.** Can the developer identify the package, public export or method, affected input and failed requirement? Trace the public call to the internal method that rejected it. A helper called `normalize` may serve several exports. Show both names where they help. Keep input location, units, accepted values and safe context. Avoid printing secrets, payloads and private paths.
3. **Identify the next action.** Who can fix this? Give one feasible step at the point of failure. State what changed and whether retry is safe only when verified. If the developer cannot fix it, explain what to preserve, where to report it and which safe reference to include. Test the message with the network unavailable.
4. **Try the fix.** Observe the first edit, lookups, retries, source reads and help. Run the same task again. Verify the intended result, partial writes and duplicate effects. A catch block that swallows the error can look successful. Repeat with a different input to check whether the guidance generalizes.

For example, replace a bare `Invalid value` with a proposed message such as

> catalog.importRows failed in parseRow at row 7. Set options.separator to a comma and retry. No rows were written. See the import guide under E_SEPARATOR.

Use only facts the package can establish. Supply the actual link when available. Put essential recovery advice in the message. Keep the longer explanation, cause, working example and verification steps at the destination.

## Test the documentation as part of the interface

- Trigger the same failure with two different values. Compare the rendered messages, machine-readable codes and documentation targets. Then trigger a different failure in the same method. Check for collisions and wrong destinations. Keep a request ID for a single occurrence separate from the identity of the problem.
- If the package hashes the package name, method and message template, check that substitution happens outside the hash. Try a wording change, translation or method rename. Can someone following an older trace still find help? Preserve historical anchors or use a stable explicit key when wording changes often. Respect existing public codes and callers. A working short code or self-contained fix can be enough.
- Follow the exact emitted link, including redirects and fragment, from the installed release. Check the rendered heading, affected version and example. A successful HTTP response can land at the top of a page. An anchor in a local file cannot prove that the published site works. Report these checks separately. If external access is restricted, use the allowed snapshot and mark the live path unverified.

## Read the stack as navigation

Report a separate finding for maintainers when the trace loses a name, even if the caller recovered. Quote the frame that has only a location or a generic label. Identify its job from the source when available. Give a concrete function name to test. Label any unobserved navigation cost as a prediction.

Reproduce the failure through the public entry point. Start with the trace users actually receive. Ask a fresh maintainer to locate the responsible callback and identify the first frame they can act on. Record the first file opened, wrong turns and the frame that led to the rule. Inspect nested causes, async boundaries, wrappers, the distributed build and source maps where relevant.

Prefer meaningful explicit names on functions and callbacks. Compare an inline callback with `function parseRow(row) { … }` in the same build. Check whether the name appears and points to the right source. Some runtimes infer a name from a binding. A bundler can also remove an explicit name. Treat the author's naming preference and an observed missing frame as separate evidence. Preserve lexical `this` and other binding behavior when proposing a change. Repair mapping or cause propagation when that is where the trail breaks.

### Show the callback at its call site

Read the original callback before proposing a name. An arrow uses the surrounding `this`. A regular function gets its receiver from the call. For instance, a change to `rows.map(row => this.format(row))` needs the second argument below. Include the entire proposed call in the report, with the original conditions and effects intact.

```js
return rows.map(function formatRow(row) {
  return this.format(row)
}, this)
```

Here `map` passes the original receiver to each invocation. Check the actual API before using this pattern. Other APIs may need an explicit binding or a lexical wrapper. Preserve any captured `arguments`, `super` or `new.target`. If a safe rewrite is unclear, keep the arrow and test a descriptive binding.

Compare calls on two receivers with different settings, a valid input and a failure after one successful item. Check returned values, the thrown error, effect order and the actual frame. In a records review, trace these paths on paper and mark the runtime check unrun.

For the retest, match the failure, access, runtime and build settings. Check whether a fresh developer can recover without prohibited help and whether a fresh maintainer reaches the right rule. Report these outcomes separately.
