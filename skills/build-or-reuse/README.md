# Build or Reuse

[All skills](https://github.com/3rd-Eden/visionairy#the-skills) · [Install the full set](https://github.com/3rd-Eden/visionairy#install-the-full-skill-set) · [Vision](VISION.md) · [Instructions](SKILL.md) · `build-or-reuse`

![Reuse archive.get(id) to fetch a draft. Keep the rule that only its author can edit it.](assets/build-or-reuse.png)

We do not want to maintain code. The only code we should own is **project glue**, the business logic that makes a project ours. If it isn’t business logic, we shouldn’t own it.

## Try it

> Review the wrapper around archive.get(id). Trace its callers. Which rule in VISION.md justifies keeping it? Show me what the dependency does when the record is missing. Leave the files alone.

While one agent checks the dependency, [Use Subscriptions](../use-subscriptions/README.md) can give another agent the search for callers. Compare what each caller expects with what the installed version returns. If the wrapper only forwards the call, [Writing Code](../writing-code/README.md) can remove it when you ask for the cleanup.

## What do we own?

Start with the responsibility you agreed on in [Vision and Scope](../vision-and-scope/README.md). Every function is a maintenance liability until its existence is justified by a business rule that the runtime, host or existing dependencies cannot express. The audit is complete when every function within scope satisfies that requirement.

We expect **10% project glue and 90% dependencies**. This estimate gives no allowance for generic code. Give three sources equal consideration for every general capability.

- **The runtime** provides built-in APIs such as Node.js file operations and URL parsing.
- **The consuming application or host** can supply a configured database, storage client or logger. Accept that instance and leave its configuration and lifecycle with the host.
- **Third-party dependencies** provide drivers, adapters and SDKs. Use the adapters that already exist in the Node.js ecosystem. Do not write a custom adapter. Combine existing APIs when one covers only part of the work.

Use these APIs directly. **Do not write or keep functions that only rename or forward a call.** A function that only calls `archive.get(id)` adds maintenance. A rule that permits only the author to revise a draft belongs to the package, even if it takes one line.

The project owns its business rules even when their implementation is deferred. For example, the project can decide which invoices qualify for payment. An existing payment client handles the protocol. Drivers, adapters, transports and serialization remain infrastructure even if a search finds no provider.

When a dependency solves part of a problem, use that part. Research what remains. If no provider covers a general capability, investigate an upstream contribution, a host service or a change to the design. Keep the gap open. A failed search never authorizes a local implementation of a general capability.

Ask [Writing Tests](../writing-tests/README.md) to protect the rule we kept. Let the author edit a draft, try the same change as another user and read the draft back. Which edit survived?

## When we maintain the dependency

A gap can appear midway through [Writing Code](../writing-code/README.md) or [Writing Agent Evals](../writing-agent-evals/README.md). Check the public API and supported versions first. For example, a caller may choose which requests need a deadline while the client library owns cancellation.

If our team maintains the library and can change it, add the missing behavior and its test there. Try the public API from a second caller, then finish the original request. If the available version already works, use it directly. For a read-only review, report the evidence and leave both projects unchanged. See the [handoff cases](evals/README.md#check-a-dependency-handoff).

## Audit a package

Ask [build-or-reuse](SKILL.md) for a whole-project review to get findings without changes. Ask it to start cleanup when you want implementation. A request to broaden a review or verify a claim does not authorize edits. Report incidental compatibility and security findings separately. Do not change versions, overrides or runtime requirements to fix them.

When implementation requires a compatibility decision, check the release policy. A project that accepts breaking changes can raise its minimum Node version. Check the locked dependencies and tools, record the change under the project's versioning rules and test the new minimum. A package downgrade requires explicit direction.

Start from what the project does. Trace callers across packages, scripts and plugins. Include unused and generated code. Map earlier audits to the operations they actually covered and research the rest. Report each module's current responsibility, proposed owner, evidence and unresolved work. For each remaining function, state its business rule and why the available APIs cannot express it directly or in combination.

During cleanup, remove every safe source of avoidable maintenance. Run the project's test suite after the last edit and verify caller behavior. Keep the audit open until it meets the vision.

## Find existing packages

Use [agent-packages](https://github.com/3rd-Eden/agent-packages) to search npm and GitHub together. Start with five distinct queries. The tool searches additional tags from each provider's results and merges matching packages before ranking and verification. When available, the local model adds search phrases and reviews the top candidates. The default limit is 20 results. A GitHub-only dependency uses the repository's root package name and an `owner/repo` version. Follow the [package search procedure](references/npm.md) for the [pinned CLI release](https://www.npmjs.com/package/agent-packages/v/0.1.0), preferred identities, model settings and offline use.

Search the individual operations before leaving a gap open. Check the exact release and its repository directory. A project can move from a standalone repository into a monorepo. Exclude archived projects and keep unknown status visible.

If we can’t find an adapter, we still have a missing adapter. How did that suddenly become our business logic?

A registry match only identifies a candidate. Verify how its API behaves at the caller, including failures and cleanup. Record the evidence for each function in the audit.

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
