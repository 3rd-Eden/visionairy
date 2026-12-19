# Writing Code

## Vision

Developers can use a small, clear interface to perform the work a project promises. The next maintainer can follow the decision from the caller to its effects.

## Problem

A feature can work while making every caller repeat setup, guess how to recover from a failure or depend on details the project never meant to support.

## Principles

- Design the call around a real task and a variation. Preserve existing contracts when the implementation changes.
- Use the capabilities the runtime, host and dependencies already provide. Make project decisions easy to find in the source.
- Work must serve an established responsibility and respect explicit exclusions. Do only what the current task requests. Resolve a new responsibility or a conflict with the user before proceeding.

## Scope

### In scope

- Design and implement public interfaces, features, fixes, refactors and performance improvements within the project vision.
- Handle failures so the caller can choose a remedy. Check the actual call, examples and supported environments.

### Out of scope

- Choose an unsettled project name or write standalone public copy. Project Naming and Project Marketing handle those requests.
- Conduct an independent study of what developers can discover. Synthetic Developer Testing owns that assessment.
- Turn advice into an edit or extend the product beyond the requested change.

## Success criteria

- A caller can perform the common task and a meaningful variation without reconstructing the project’s own rules.
- A reviewer can trace an error to its cause and see which behavior the change preserves.
