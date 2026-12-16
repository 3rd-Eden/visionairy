# Design from the call site

For a new package, write down the outcome in the caller's words. Choose a real input and the result they need next. Sketch the import, setup, operation and use of the result before choosing internal types, files or helpers.

Try a second call with a different requirement. Look for an option, event or extension point only where the two calls need different behavior. Read both calls aloud. Could someone predict the effect, the return value and who owns the next step? Let the answer shape the public names and contract.

For a new feature, fit that call into the surrounding code. If an existing interface changes, compare its old and new usage. A failing test can supply the call for a focused fix.

## Read the call without its explanation

- Use the chosen package name and its theme to suggest names for classes, methods and events. Keep the meaning clear to a reader who misses the reference. Read names with their receiver or import. In `plugin.load(path)`, the receiver already supplies “plugin”. First check whether `import(path)` does the entire job.
- Start with the API the audience already knows. Check a real use in that ecosystem. Compare defaults, units, argument order, ownership, return shape, event timing and failure behavior. A familiar name that changes the meaning of an argument can produce a plausible wrong result. Try a second action that reveals the difference.
- Underline each calculation, manual conversion, dependency, configuration file and piece of setup the caller supplied. Which work could the package eliminate? Can a reviewer reconstruct the intent from the saved code? Preserve distinctions that carry meaning, such as leading zeros in an identifier.
- Make the common call useful with defaults. Change one requirement from an actual integration. If the caller now needs a fork, private import or copy of the implementation, revisit the [extension point](architecture.md).

For example, a caller who wants a 16:9 preview might have to calculate the height.

```js
await preview(source, { width, height: Math.round(width * 9 / 16) });
```

Let the next reader see the intended ratio directly.

```js
await preview(source, { width, ratio: '16:9' });
```

Check who owns rounding and cropping before adopting the second call. If the caller already knows exact dimensions, preserve that use case. Apply the same reasoning to internal interfaces. Follow a returned object to its next use and see which facts the caller has to rebuild.

## Make the contract discoverable

For a new public operation, start the example with the caller awaiting the result. This leaves room for scheduling or I/O later. Keep synchronous contracts where callers or host APIs require them. Decide separately whether a caller-supplied callback can return a promise. Check that a rejected or false result actually prevents the effect. A synchronous predicate API treats a promise as a truthy object.

State units, defaults, side effects, mutation, identity and the no-result case where they matter. If selection returns an original entry, tell the caller whether selection mutates the inventory and what editing that entry will change. Verify both claims. A clear ownership guarantee can eliminate a defensive copy in every consumer.

For a new package, make the first example runnable as written. Include the public entry point and the metadata needed to install it. Run the smallest example against the actual distribution. For npm, pack locally and install the archive in an empty temporary project. Use only declared public exports. Check the editor's completion, hover text, inferred result and an invalid call using the installed types. Check a second use after the first success. If callers need private source, a hand-written declaration or a project-specific alias, fix the package. Report any packaging or editor check you could not run.

## Change the interface deliberately

Within the requested scope and project vision, take a breaking change when it makes the design simpler. Respect explicit compatibility requirements. Add legacy signatures, aliases, overloads or migration wrappers only with the author's explicit direction. Remove obsolete paths and update in-scope callers together.

Show the old call, its replacement and any changed behavior. Put alternative examples in separate code blocks so each can be copied intact. Identify the version impact under the project's SemVer policy. Follow its release workflow when a release is requested. Implementation alone does not authorize publication.
