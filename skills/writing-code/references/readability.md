# Write source people can scan

At normal editor width, can you locate the input, the product decision, its effects and the exit? For generated source, fix the template so the improvement survives regeneration.

## Run the check

From the project root, set `skill` to the installed writing-code directory. Pass only the files you authored. Run this separately from project lint.

```sh
npx --yes @biomejs/biome@2.6.11 lint --config-path="$skill/scripts/writing.json" src/example.js
```

- Offline, add `--offline` before the package name. If installs are prohibited, use an existing compatible binary. If unavailable, review manually and report the gap. Keep dependencies and configuration out of the target project.
- When a new file has no project formatter, replace `lint` with `format --write` first. Inspect the diff, then lint. Keep lint read-only.
- Fix errors in your changes. Inspect warnings even on exit 0. Check the actual receiver, failure boundary and intermediate arrays. Combine passes only when evaluation order, side effects and readability permit it.
- Trace private methods, indirect calls and ambiguous names manually. Check documentation on indirect exports and CommonJS APIs. A clean run cannot establish these contracts.

## Give the page a visual structure

Group statements by intent. Separate distinct steps and branches with whitespace. Expand objects and argument lists that hide decisions. Arrange independent declarations and assignments by visual length, usually longest first. Align related values where columns help comparison. Preserve dependencies, evaluation order, observable key order and stronger semantic groupings.

Return early when the operation is finished. Group related loop rejections so the accepted path stays visible. In a `switch`, align each `break` with its `case` when the project permits. Indent the work between them and make intentional fallthrough clear.

## Name behavior

Let a method describe the operation and its receiver supply the subject. Use domain names such as `raft.join(address, write)` or `raft.majority()`. Remove redundant terminology and trivial accessors.

Use a short arrow for an immediate expression. Name callbacks with behavior. Preserve lexical `this`, `arguments`, `super` and `new.target`. Check the actual callback API. For example, `map` accepts a receiver.

```js
return rows.map(function formatRow(row) {
  if (row.hidden) return null;

  return this.format(row);
}, this);
```

## Review every comment

Write the public JSDoc with the signature. Explain the purpose in the caller's language, including types and exceptional results that matter. A linter can check for a summary. Read it without the body to check its meaning.

Keep type information, required notices and tool directives. Remove comments that repeat names or syntax. Record change history in commits. Explain a current constraint beside the decision only when a future edit could quietly violate it.

```js
//
// The first row contains the calibration sample for this batch.
//
const measurements = rows.slice(1);
```

For a rule from a specification, verify and cite the document, edition and section beside the branch. Distinguish the project's own choices. Never invent a citation.
