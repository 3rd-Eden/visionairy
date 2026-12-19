# Writing Tests

## Vision

Maintainers can decide whether a release still keeps its promises to callers, even after a rewrite.

## Problem

A suite can exercise every branch while missing a lost message or a wrong side effect. A test for accidental behavior can make a bug look like a permanent contract.

## Principles

- Start with a supported caller and a failure that would hold the release. Use the public interface and real dependencies.
- Check the consequence for the next operation. Keep independent scenarios isolated and safe to run in any order.
- Work must serve an established responsibility and respect explicit exclusions. Do only what the current task requests. Resolve a new responsibility or a conflict with the user before proceeding.

## Scope

### In scope

- Reproduce reported failures and establish which behavior the project promises to protect.
- Write, review and improve integration and regression tests. Find missing coverage, redundant assertions and causes of unreliable results.
- Demonstrate which plausible product defect each check can detect.

### Out of scope

- Commit the project to a new input or error contract on the strength of a failure alone. The owner decides that change.
- Change production code on a test-only request. Writing Code handles the repair.
- Grade agent decisions or study developer usability. Writing Agent Evals and Synthetic Developer Testing own those questions.

## Success criteria

- A regression case fails for the intended reason on a broken release and passes when the promise is restored.
- An implementation can change behind the same public behavior without forcing a test rewrite.
