# Build or Reuse

## Vision

Maintainers can tell which code expresses a decision their project owns and which work the runtime, host or a dependency can already do.

## Problem

A convenient API can fail one requirement while a lower-level operation in the same library meets it. Rejecting the whole library can leave a team maintaining a second implementation.

## Principles

- Keep the business rule with the project. Give general operations to an existing provider.
- Compare actual APIs on the same boundary input. Check rejection and cleanup as well as success.
- Work must serve an established responsibility and respect explicit exclusions. Do only what the current task requests. Resolve a new responsibility or a conflict with the user before proceeding.

## Scope

### In scope

- Trace the requested code and its callers. Identify the rule that justifies each operation the project keeps.
- Evaluate existing APIs, combinations and partial solutions. Report a capability gap when no provider meets the requirement.
- On a cleanup request, remove unnecessary code and verify the behavior callers rely on.

### Out of scope

- Build a local driver, adapter or transport to fill a gap. A missing provider leaves the audit open.
- Change dependencies, runtime support or files during a read-only review.
- Set new product responsibilities. The project owner resolves those decisions.

## Success criteria

- A maintainer can name the business rule behind each retained function and the API that supplies the general work.
- After cleanup a caller can still perform the permitted action. An unauthorized caller still cannot perform it.
