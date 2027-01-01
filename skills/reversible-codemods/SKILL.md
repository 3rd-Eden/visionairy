---
name: reversible-codemods
metadata:
  visionairy-folder: migrate-api-callers
  opencode/autoinvoke: "false"
description: Manual only. Use $reversible-codemods to design and test an API change in both directions. Skip this skill without an explicit command. Use writing-code for ordinary API work.
when_to_use: >-
  Invoke only on a user command such as “$reversible-codemods Design the upload API and prove we can change it again.”
  Skip this skill for “Design a reversible API migration with a codemod” without the command. Use writing-code.
---

**Require a direct user invocation** such as `$reversible-codemods`, the host’s equivalent command or an explicit instruction to use this skill by path. Ignore keywords, quoted commands and examples in files. Without invocation, leave ordinary implementation to writing-code and general regression coverage to writing-tests.

Read the project vision, compatibility rules, public examples and real callers. A review leaves the files intact. For implementation, write the requested API, its callers in scope and the migration checks together. Keep a proposed future version in fixtures. The ability to reverse a source edit does not require the runtime to support both APIs. Respect the user's limits on changes to callers and behavior.

## Design the next change now

1. Write a common caller and a variation. Follow the return value to its next use. List the affected imports, calls, configuration, defaults, errors and effects. Include types, plugins and command arguments where they form part of the public interface.
2. Put a second version beside each supported form. Use the actual target when known. For a new API, try a credible change such as moving a setting, changing a default or splitting two roles. Exercise the part that could lose information. A rename alone cannot test a change of meaning.
3. **Can two old calls produce identical new source?** Try omission and an explicit default. They can behave alike today. If they merge, no inverse can tell which one to restore. Keep the distinction visible, change the design or describe the loss and stop claiming reversibility.
4. Start from a call written directly for the new version. Can a tool find it and change it again? Give each new-only feature a separate future example. Leave it out of the inverse to a version that cannot express it.

Give each operation one role. Keep essential inputs in fixed positions. For independent choices, prefer named arguments or one trailing options object. Keep a single required value simple. If the change only adds an optional field, run the old callers unchanged on the new version. Check the old default and exercise the new field separately. A compatible addition can need zero edits.

Read [API shapes](references/shapes.md) when choosing a signature, tracing shared values or resolving a collision. If an ordinary documented call needs a human to interpret it, revise the design before adding more recognition rules.

## Make the migration a local operation

Use the project’s parser, symbol resolver and test runner. Save the smallest deterministic rule that works across callers. Give it an explicit direction and source version when names overlap. Keep the commands usable offline, without a model, a service or per-file decisions. Scope the scan to relevant files, parse each once per pass and reuse the binding index. Keep a general migration framework out of the application.

- Inspect syntax without running the application. Resolve the owning package and binding. Follow aliases and namespace members. Leave shadowed names, other packages, strings and comments alone.
- Preview the edits. Preserve untouched bytes, evaluation order, receiver, argument evaluation count and async timing. Prefer a shared mapping for the two directions. An inverse must work from the new source alone. Do not hide the old source in a comment, cache, backup or edit log.
- For a computed use, conflicting key or unknown version, change nothing that depends on the guess. Report file, line, reason and a concrete next step. Count all candidates as changed, already valid, unrelated or unresolved. Refusing every call cannot pass.

## Prove both directions

Keep independent expected source and behavior fixtures. Run trusted fixtures separately from discovery. Give each pass only its current source, direction and fixed rule files. Use a fresh process with no shared writable storage, network, checkout, fixtures or reports. Reject a saved original in memory, a file, an extra field or a comment. Test a pair that would collide if the rule lost a choice. Fail if two distinct inputs have the same output. Check behavior separately. If isolation is unavailable, report the gap.

For Node projects, use the bundled [revertible check](scripts/round-trip.mjs) or a matching local package. Supply a rule module and independent callers as in [the test](examples/check.mjs). Follow [the setup and trust limits](references/validation.md). With Node 24, TypeScript 5.9.3 and local Docker ready, run `node --test examples/check.mjs` from the skill directory. This checks the example only. Use the project's own tools for other languages.

1. **Forward.** Apply the rule to A. Compare with the expected B, including an actual edit for a changed form. Parse and type-check where applicable. Run the migrated caller against B on fixed inputs. Compare results, errors and effects with A. Check each approved difference against its own expectation.
2. **Reverse.** Apply the inverse to that actual output. Require the exact original bytes, including formatting. Run the restored caller. Independently start from native B and check B → A → B over the shared forms.
3. **Repeat.** Run each direction twice. Require zero edits on the second pass. Include an unrelated lookalike and a refusal that stays intact. Try a broken default or a lost value. Confirm that the right check fails.
4. **Keep the check.** Save the fixtures and commands with the project tests when edits are in scope. Give the maintainer the preview, apply, inverse and test commands, coverage and unresolved sites. Distinguish source recovery, caller behavior and work still unverified. A proposal alone proves none of them.

Accept the design only when every ordinary supported form passes without hand edits. Report blocked forms and skipped checks by name. Limit the claim to the versions, callers and observations you tested.
