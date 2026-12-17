# Obtain evidence from the assembled build

Use the project's normal release path as the caller would. If that path is a CLI, record arguments, exit status, stdout and stderr. For a library use the public import. For a service use the approved test instance. Check visible state, persisted data and forbidden side effects. Keep private data out of reports.

## Design a discriminating check

1. Write down what a plausible incorrect implementation would do. Choose an input where that answer differs from the agreement. Compute the answer independently. Do not import an internal helper to produce the expected value.
2. Use real inputs across assignment boundaries. Try an ordinary success and the nearest exclusion, empty result or failure that matters. For a stateful call, retain a copy of the input and read back the final state. A correct return value can hide a mutation.
3. Compare the public result with the expectation. Repeat an unexpected observation under the same conditions. Distinguish application behavior from a broken fixture, missing tool or invalid assertion. Keep the command, output and minimum setup needed to reproduce a discrepancy.
4. Inspect the shipped suite separately. Follow test selection, fixtures, calls and assertions. Look for skips, broad assertions, duplicates and a mock that bypasses the relevant boundary. Record the test and case that would fail on the wrong answer. If uncertain, test a known wrong input or a negative control in isolation when permitted. Do not edit the delivered files.

## Example

The plan requires five distinct upstream sources **for each** component. The suite passes ten cases. A global count of ten would hide a missing source. Inspect the actual source IDs and the recognizer outputs. Group by component, remove duplicates within each group and check the agreed exclusions.

| Requirement | Expected | Observed | Result |
| --- | --- | --- | --- |
| R1 Button | At least 5 sources | 6 distinct matches | PASS |
| R2 Link | At least 5 sources | 4 distinct matches | FAIL |
| R3 Reject a named lookalike | A shipped assertion rejects it | All ten cases are positive | FAIL |

Include the actual run and source IDs with the table. If the release was inaccessible, record `BLOCKED` for the unobserved checks. Do not infer the counts from this example or a worker's notes.

## Give the next session a stable target

Record the build or artifact digest and the command that produced it. For a small local build, a sorted list of project-relative paths and SHA-256 values suffices. Include untracked delivery files. Identify relevant runtime versions and configuration without exposing credentials. Compare against the same manifest at the end. If the target changed, name the affected evidence and request a stable build. Keep failures and uncertainties separate.
