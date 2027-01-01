# Reversible Codemods

## Vision

A maintainer can change a public API and migrate its callers in either direction with a local command. Once the rule exists, the next caller costs no model session. The new API stays easy to change again.

## Problem

A developer can read two calls and infer which one sets a default or registers a callback. A program may need to run the application to tell them apart. A migration that loses this distinction can change what runs, what it costs or what the caller can undo.

## Principles

- Make the common call easy for a person to write and for a tool to recognize. Use a realistic next change to test the design.
- Keep enough information in the new call to recover the old one. Test the result a caller sees at each step. An exact trip back can hide a broken upgrade.
- Apply this standard only when the user invokes the skill. Work must serve an established responsibility and respect explicit exclusions. Do only what the current task requests. Resolve a new responsibility or a conflict with the user before proceeding.

## Scope

### In scope

- Design or assess an API change with its forward and reverse codemods. Cover ordinary calls, variations and the points where a tool must stop.
- Check source recovery, repeat runs and behavior on both versions. Give the maintainer a way to repeat the checks without an agent.

### Out of scope

- Select this workflow from the subject of a request. Writing Code handles ordinary implementation and Writing Tests handles general regression coverage.
- Decide which breaking changes a project accepts, add runtime support for old versions or rewrite a consumer without authorization. The project owner sets those limits.
- Promise that arbitrary future changes are reversible. A feature with no equivalent needs a separate decision.

## Success criteria

- A maintainer can migrate a documented caller, use the result and recover the original bytes from the new source alone. A caller written for the new version passes the same check in the other direction where both APIs can express it.
- Repeating either transform produces no edits. A change to a default that breaks the caller fails the behavior check even if the source returns intact.
- A tool leaves unrelated uses and ambiguous code intact. The maintainer can locate each unresolved use and see how to resolve it. A common call that needs a guess blocks acceptance.
- A request with the same technical terms and no invocation leaves the skill idle.
