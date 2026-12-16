# Test the public interface

## Names and calls

For a disputed name, run a separate prediction task before exposing any candidate. Give a fresh participant only the problem, language, existing receiver or import and input. Ask for the first call they would write and what they expect back. Avoid the target verb in the brief. Save spelling, arguments, sync or async assumptions and predicted effect. Classify this as a design hypothesis. Never count it as a failed use attempt or reuse that participant for the unprompted trial.

Read the import, call and result together. Inspect the names visible in completion, documentation and search. What would the caller type with only that context? Capture actual first attempts before showing alternatives. Compare verbs, argument order, casing, async behavior, units and return shapes across related operations. Look for choices that require reading implementation details.

- With one loader under a namespace, `import * as plugin from "kit/plugin.js"` already supplies the subject. Compare `plugin.LoadPluginFile(path)` with `plugin.load(path)`. Does the first spelling suggest a constructor? Does the extra noun distinguish anything? A failed guess or repeated local alias strengthens the case.
- Try a named import in a second caller. The file name disappears at `load(path)`. If there are several loaders, `loadFile`, `loadURL` or a local alias may carry useful information. Check existing call sites before proposing an additive alias, migration or removal. Preserve old imports and types in a compatibility test.
- A private function only affects people who encounter it. For a contributor task, follow navigation from the file or stack trace to the definition. For a consumer task, show how the name reaches the user or leave it out.

## Editor support

Test from the project that installs the release or a packed candidate. State which one. A source tree can supply types the published archive omits. For JavaScript and TypeScript, check the following for the actual import paths and supported module formats.

1. Inspect the archive and manifest. Look for declarations, the `types` field, export conditions and subpaths. Account for separate type packages, JavaScript inference and JSDoc. Record what resolves in the consumer. A root declaration can coexist with an untyped subpath.
2. Use a representative editor or language service. Inspect the member list after the receiver, signature help at the call, option keys and values, hover help and the inferred result. Record the version, settings, cursor location and suggestions. Check a useful member on the result too. Check the inferred contract against runtime behavior with a missing field, an empty result or another boundary value. A declaration that promises a string when the runtime returns `undefined` makes bad advice easier to follow. Decide whether to narrow the promise or validate the input using the intended contract.
3. Compile a valid call and a separate plausible mistake under the consumer's settings. Check the exact diagnostic and where it appears. Look for `any`, casts, manual declarations and false errors. If available, use `tsc --noEmit --traceResolution` to investigate a mismatch. A compiler run alone leaves interactive completion unverified.
4. Recommend a fix at the broken step. Packing a missing declaration, correcting one export condition and adding parameter documentation solve different problems. Recheck the installed artifact, valid and invalid calls, and suggestions without local workarounds.

### Probe a TypeScript consumer without an editor

Use the bundled [editor probe](../scripts/inspect-editor.mjs) in a disposable consumer with a trusted local TypeScript installation that provides the JavaScript language service API. Use a simple project with its own `tsconfig.json`. Put one `/*cursor*/` marker in an included file such as `check.ts`. Adapt this example to the actual import.

```ts
import * as plugin from "kit/plugin.js"
const result = plugin./*cursor*/load("sample.json")
```

From that consumer directory, run `node "$skill_dir/scripts/inspect-editor.mjs" check.ts` with `skill_dir` set to this skill's absolute path. Pass a different config as the second argument if needed. The script removes the marker in memory and reports member candidates, hover text and diagnostics. Repeat with an invalid argument. Compare the same position in both builds. Check the project separately with its normal compiler. Record unsupported setups as untested. This probe cannot show which suggestion a person saw or selected in an IDE.
