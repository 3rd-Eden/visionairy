# Can these tests run together?

Use an async function for the test itself. Inside it, call synchronous methods directly. If a method emits an event before it returns, capture the value in the listener and check it after the call. Preserve the actual return and throw behavior.

Run independent scenarios concurrently with the project's runner. Within one scenario, put data in the first session before you open the second. Interleave their work. If both can save independently, use `await Promise.all([first.save(), second.save()])` and read both results. Awaiting the first save before starting the second hides interference during a write.

Give each scenario its own directory, account namespace, connection and data as needed. Let the operating system allocate a port and use the bound address. Pass process-wide settings to an isolated child process. Avoid global patches, fixed names and shared mutable setup.

Register cleanup as soon as the test acquires a resource. Close owned clients and listeners on failure too. Remove only data the scenario created. Respect the host's ownership of supplied resources.

## Diagnose an intermittent failure

1. Run each case alone, together and in a different order. Check actual overlap. An async function or a concurrency flag alone cannot establish that the operations overlapped.
2. Wait until both operations reach an observable point, then let them continue. Use a public event, completion callback or real resource state. A bounded timeout can fail a stalled test. Elapsed time alone cannot prove success.
3. Identify the shared resource and its owner. Fix the fixture if it shares a directory. If independent public calls interfere, preserve that reproduction and report the product defect. Serial execution hides the conflict.
4. Check when each assertion applies. Stop an election listener after consensus and before shutting down the nodes. Keep the separate check that shutdown announces the stopped state. Verify both transitions still have a test.

For Node, distinguish separate test files running in child processes from concurrent tests inside one process. A failure caused by sharing process state can disappear in separate workers. Use the arrangement that exercises the supported caller's concurrency.
