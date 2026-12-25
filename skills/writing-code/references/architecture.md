# Keep the product decisions visible

Before designing a helper, delete its proposed name from the example. If the caller can express the same thing directly, use that expression. Remove getters that only read a property, functions that only forward arguments and wrappers that only rename a native operation.

## Find the work the project owns

Identify the decisions that make the product distinct. Check runtime, host and dependency APIs for the rest. Inspect exports and try the relevant behavior, including the case where a convenient method fails. Check lower-level operations and composition before replacing a dependency. If a capability appears to be missing, apply `build-or-reuse` before taking on maintenance. Check who maintains the provider and what you can change. If the skill is unavailable, inspect the provider’s public API and report any unresolved gap. Leave generic infrastructure with its owner.

## Start with the operation

Write the public operation and its result first. Put the business decisions in execution order. Use the existing interfaces for the mechanics. For example, the product might decide which records qualify for export. The storage client can own transport and retries.

Keep private logic in the operation that owns it. Name an intermediate value when it makes a decision easier to read. A new helper, nested function or private method that only this operation calls adds a jump for every reader.

- Count distinct production callers. Two references in the same function, a loop with many iterations, a test and a hypothetical future use do not establish reuse.
- If one caller repeats the work, try computing the value once, moving common work outside a branch or collecting both results in one pass. Preserve evaluation order and side effects. Keep short expressions inline when combining them makes the flow harder to follow.
- When an API takes a callback, put it at the call site. Name a callback with a body there. Keep a stable reference when the API needs the same identity later, such as for unsubscribe.
- Keep public operations and required extension points available to external callers. Never export a private helper just to justify its existence.

Delete unused helpers. Share a rule across callers only when those callers must change together.

## Choose a unit of responsibility

- Use a function for one operation. Keep required inputs visible. A final options object lets callers vary defaults without remembering positional flags.
- Use a class to collect operations that share state, identity or a lifecycle. Give each distinct class its own file. Keep a log implementation separate from the class that decides when to append. A cohesive class can occupy the entire entry file. Avoid arbitrary limits on lines, methods or arguments.
- Keep a callback local when only the surrounding operation can give it meaning. A collection of unrelated functions in `utils` makes ownership harder to find.
- Keep similar expressions separate when they implement independent rules. Measure the cost of abstractions on hot paths.

## Give the caller control

Start with a change someone would otherwise have to patch into the source. Pick the smallest mechanism that lets them make it.

| Caller needs to | Consider |
| --- | --- |
| Change a value for one operation | A final option with a useful default |
| Decide which records qualify | A predicate that receives the relevant record |
| Specialize behavior across calls | An exported class or an instance option |
| Observe or influence a transition | An event at a documented point before or after the effect |
| Supply storage, transport or another complete strategy | An existing client interface, injected implementation or plugin |

Call the interface twice with different settings in the same process. One caller's choice must stay local. Keep deployment settings at the application boundary. If the application accepts environment variables, define precedence and distinguish omission from invalid input.

For replaceable components, establish who constructs, shares and closes the resource. Check that clones preserve relevant options and subclasses. If an event permits changes to a payload, emit it before consumption and verify the observer's effect. Avoid a registration system when passing the consumer's existing object is sufficient.
