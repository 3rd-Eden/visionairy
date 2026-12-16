# Choose how work runs

## Design for the consumer's timing

Default public operations to async. A caller that already awaits a result can keep the same call if a later implementation yields between chunks, uses a worker or loads a plugin. Preserve an explicitly synchronous contract. Keep small internal work synchronous when it can complete immediately.

Consider the operation as a whole. A parser that handles thousands of tokens can return one promise without creating one promise per token. Declaring a function async still lets CPU work block the event loop until execution yields.

- For one complete result, start with a promise. Check input sizes and how long other requests must wait.
- For incremental consumption, consider a generator, async iterator or stream. Decide whether the producer can pause and who releases resources when the reader stops early. Changing from a complete result to an iterator changes the API.
- For large CPU workloads, try chunking with a yield that lets pending work run. Compare an existing worker implementation where parallel execution can justify transfer and startup costs.
- For independent I/O, check ordering, cancellation, resource limits and partial failure. Use the host or a dependency for scheduling when available. Verify that a rejected operation releases its resources.

## Define when the clock starts

Sketch the order of setup, work, completion and cleanup before adding a deadline. Decide whether the budget covers the whole request, a single operation or each attempt. State the scope with the option. Creating a timeout signal starts its countdown.

- For an operation budget, finish imports, setup and input preparation first. Create the signal immediately before the operation. For an end-to-end deadline, start once at entry and carry the remaining budget through retries.
- Decide who can cancel, which work must stop and what happens to late results. Preserve event order, resource release and observable side effects. An error handler must not relabel an unrelated cancellation as a timeout.
- Check ordering through the public call. Hold setup pending and verify whether the timer has started. Release setup, check the signal at the next operation, then exercise expiry and successful completion. Use a controllable clock or record events instead of relying on a narrow wall-clock margin. When editing existing code, compare against the original sequence.

## Measure before keeping more code

1. Save a working baseline. Choose a representative workload, a common small input and a size that could reveal the suspected problem. Fix the runtime, settings and data. Check equivalent outputs and effects before comparing speed.
2. Locate the expensive work. Look for repeated conversions, copies, intermediate arrays, per-item closures, promises and retained data. Inspect how far each result travels and whether the caller needs it materialized.
3. Try a simpler implementation and at least one plausible alternative when the hot path warrants it. Compare native APIs and existing packages. For many instances with shared behavior, compare prototype methods with per-instance closures. Check allocation and retention before claiming a class improves garbage collection.
4. Warm up steady-state paths, repeat comparable runs and report typical results and spread. Measure cold start separately when relevant. Pick the metric that matters to the caller, such as throughput, event-loop delay, peak memory, allocation rate or browser bytes. Include scheduling, copying and setup when consumers pay for them.
5. Keep extra implementation complexity only for a demonstrated benefit that matters at realistic scale. Recheck correctness, public usage and readability. Report the workload, versions, before and after measurements, tradeoffs and gaps. If a change only looks faster, label the hypothesis and leave the claim open.
