# Who owns the failure?

Start with the exact operation, input, version, environment and point in the resource's lifetime. Find the first place the caller's expectation and the documented behavior diverge. Try the supported call. Keep an investigation separate from a permanent test.

## Ask two questions

1. What caused the failure? Check the caller, setup, test, guide, dependency and package.
2. What must our release do here? Look for an explicit guarantee, a business decision, a standard the project adopts, or an accepted fix for a real caller. A stack trace shows where execution failed. It cannot answer this question.

| Observation | Decision |
| --- | --- |
| A caller passes an object to a documented string argument. | Show the supported call. Omit a test for the runtime's incidental exception. |
| A documented invalid configuration must stop a write. | Check the rejection and that the destination still contains the original data. Correct the input and verify recovery. |
| A guide uses a spelling absent from released versions. | Show the discrepancy. Confirm which spelling the project supports before adding an alias or freezing a failure. |
| A dependency upgrade loses the last message on a supported transport. | Protect delivery at the receiver. The dependency may own the repair. The package owns its compatibility claim. |
| The setup fails before the operation runs. | Report the setup problem. Keep the release check open until it exercises the operation. |

## Look at the lifetime

A developer needs a connection's address later. If the address belongs to the open connection, save it while connected. Allow a future implementation to retain or release it after close. Neither outcome needs a test.

If the final callback promises that address, capture it **in that callback**. Require the callback to run and check the captured value. Allow cleanup immediately afterward. A check that only runs inside an optional callback can pass when the callback never fires.

The same applies to error messages. If the project promises a remedy, try it. Check the field, reference or action the caller needs. Keep incidental wording free to change. Whether a new developer understands the remedy is a separate usability question.
