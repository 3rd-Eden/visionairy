# Which regression could we ship?

Use the coverage report to locate an unexamined decision. Keep required project checks. A missed branch alone gives no reason to invent an input or expose a helper.

## Before removing or combining a test

Identify a concrete caller and failure the test can detect. Locate the surviving assertion. Compare its input, environment and point of observation with the old one.

- A real write and a second reader exercise both operations. Separate checks that each method exists add little. A read from the same instance alone can hide a persistence failure.
- An example that silently skips every unknown item can pass on an empty result. Establish required entries separately from an open-ended sample.
- A slow integration may be the only check of compatibility after a dependency upgrade. Preserve the integration. Remove repeated setup only where the same exchange supplies the evidence.
- A private import can fail on a file move. Replace it with a call through the public export. A normal refactor should leave the test useful.

When the remaining evidence is unclear, keep the test and explain the gap. A target line count, assertion count or coverage percentage cannot settle the decision.

## Check that the right change fails

Prefer a confirmed defect. Run the same public example on the broken and corrected implementations with the same setup. Read the failure. If the client never connected, a timeout provides no evidence about message order.

When useful and permitted, introduce one plausible mistake in a disposable copy. Drop the final value or accept a tied vote. Verify the intended assertion fails and the unchanged version passes. Try an equivalent implementation too. Never edit the user's working source for this experiment. A missed artificial fault identifies a question about the suite. It cannot establish a defect in the release.
