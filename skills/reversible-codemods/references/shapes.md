# Design from the call and its inverse

Write down the two calls a user would actually make. Mark the smallest piece of syntax that identifies the operation. Circle every fact the inverse needs. If a fact is missing, fix the call before you write the transform.

## Preferred shapes

| Decision | Start here | Try this change |
| --- | --- | --- |
| Identify an operation | One public named export per role. Support a local alias or a static namespace member. | Rename the export. Keep the local binding and unrelated names intact. Check a collision with an existing import. |
| Add a choice | Keep a required subject in a stable position. Use named arguments or one trailing options object with a documented default. | Add an optional field. Old callers that omit it must still work. Check whether an existing caller already passes that key. |
| Distinguish two meanings | Use different operations or an explicit tag. Keep a callback in one role. | Pass the same callback by identifier. Can the tool distinguish registration from execution without guessing its arity or return type? |
| Combine work | Accept explicit values or lists. Keep asynchronous effects inside the operation that owns them. | Nest a list and reuse a value. Moving it must preserve order, timing, exceptions and execution count. Importing it must not register unrelated work. |
| Support extensions | Separate definition from lookup. Use stable IDs and a public registration point. | Rename the constructor. Leave references, third-party implementations and display text intact. |
| Return several facts | Name the fields a caller consumes. Follow destructuring, renames and subsequent uses. | Add a result field. Then rename one in a consumer that uses a local alias. Check serialization and object identity if promised. |

These are starting points. Use a simple parameter for a single required value. Keep a host’s required callback signature. A method with a known receiver can be as clear as an import. A dynamic receiver, overloaded string or chain that depends on ambient state needs stronger evidence.

Apply the same test inside the package. Keep calls to a dependency behind the module that owns the decision. Separate declarations from side effects. Let a tool follow ordinary imports to the implementation. A registry populated at import time, a name built from a string or a wrapper that silently changes a default makes the next change harder to inspect.

## When an options object helps

A label printer makes one label unless the caller specifies a quantity. A second setting lets the caller add a prefix.

```js
labels('Tea')
labels('Tea', { count: 0 })
labels('Tea', { count: 2, prefix: 'Iced ' })
```

Adding `prefix` with an empty string as the default requires **zero edits** to the first two calls. Verify this with the old callers. Renaming `copies` to `count` is a different change. The tool can replace just the key in a literal. The [example](../examples/rename.mjs) covers the single quantity option before the prefix exists. It reports the third call as unresolved.

- An omitted value, an explicit default, `undefined`, `null`, zero and false can have different meanings. Preserve each supported form. Never use truthiness to decide whether the caller supplied a value.
- In `{ copies }`, the key and the local value share a token. Expanding it to `{ count: copies }` may collide with the rewrite of `{ copies: copies }`. Check both before allowing the edit.
- In `{ copies: next(), ...prefs }`, a later property can override the first one. In `{ ...prefs, copies: next() }`, the order is different. Trace all producers and consumers before editing shared options. If that is impossible, leave the affected unit intact.
- A new option can conflict with existing forwarded keys. Reordering properties can change evaluation order. A getter can run twice. A new default can change costs. Check the real effects.

## A change that loses information

Suppose a package used to keep files for 7 days and now keeps them for 30. A tool wants to preserve the old retention period.

| Old call | Tempting rewrite | Reversible design for the new version |
| --- | --- | --- |
| `save(file)` | `save(file, { days: 7 })` | `save(file, { policy: 'legacy' })` |
| `save(file, { days: 7 })` | `save(file, { days: 7 })` | `save(file, { days: 7 })` |

Both tempting rewrites keep files for 7 days. The inverse cannot tell which author set a value. A named policy works only if the product already has a meaningful, stable policy for that duration or the owner approves one. The new 30-day default still needs its own reverse check. Often the smaller change is to keep the old default and offer 30 days explicitly. Do not invent a runtime feature to pass the test.

## What to keep with a change

For each public form, save a small caller, independent expected output and the observation that would expose a bad edit. Use real downstream callers where permitted. Include one distinct native target example. Use the same fixed inputs, clocks or recorded evidence on both versions. Check subscriptions, work scheduled, data written and other costs where relevant.

| Check | Evidence |
| --- | --- |
| Forward | Expected B equals the actual result of applying F to A. The target accepts it and produces the expected effects. |
| Reverse | R(F(A)) equals A byte for byte. F(R(B)) equals an independently authored B in the shared subset. Check the intermediate results too. |
| Repeat | F(F(A)) equals F(A). R(R(B)) equals R(B). Both second runs report zero edits. |
| Boundaries | An unrelated caller is unchanged. An ambiguous caller is unchanged with an actionable diagnostic. A supported ordinary caller changes when required. |

For a new API without a predecessor, use the same checks against a plausible successor in a fixture. State which versions exist. If an intentional behavior change prevents equivalence, report exactly which observations differ. Keep the source verdict separate. A future thought experiment cannot certify an untested release.
