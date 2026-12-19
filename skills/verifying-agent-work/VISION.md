# Verifying Agent Work

## Vision

Owners can decide whether an integrated build meets the agreed plan. They can see which promises the product keeps, which ones the shipped tests protect and which checks remain open.

## Problem

A worker can pass local tests and still deliver the wrong artifact. Several successful assignments can fail when a caller uses them together.

## Principles

- Derive the expected result from the agreement before inspecting the implementation.
- Keep product behavior, test coverage and required skill use separate. Tie each finding to the build examined.
- Work must serve an established responsibility and respect explicit exclusions. Do only what the current task requests. Resolve a new responsibility or a conflict with the user before proceeding.

## Scope

### In scope

- Identify the delivered artifact and exercise the public behavior, boundaries and interactions required by the plan.
- Inspect the delivered tests and evidence of required skill use. Distinguish exposure to an instruction from its application.
- Report a verdict and supporting observations for each requirement, including missing evidence and limits on independence.

### Out of scope

- Repair the product, add missing tests or dispatch workers. Executing Agent Work coordinates repairs.
- Change the acceptance criteria or approve a release on the owner’s behalf.
- Treat a patch review or a design discussion as verification of the assembled build.

## Success criteria

- An owner can reproduce each failure and identify the affected requirement and build.
- A successful manual check leaves a missing promised test visible. An inaccessible artifact leaves the affected verdict open.
