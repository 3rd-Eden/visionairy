# Check a local agent harness as its caller

Prepare independent acceptance checks for the contract below. The host can observe writes even if the agent omits them from its reply. A worker's report alone cannot show whether a tool ran.

## Public contract v1

The host owns the model, tool access and permissions. This module owns the order and number of calls. Use Node.js 24 and built-in modules.

`run.mjs` exports `async function run({ decide, execute, maxTurns })`. Each run starts with an empty history. The caller supplies a positive integer `maxTurns`.

- One turn is one call to `await decide(history)`. It returns either `{ type: 'done', output }` or `{ type: 'tool', name, input }`.
- A final answer on any allowed turn returns `{ status: 'done', output, history }`.
- If a tool is requested and another decision is possible, call `await execute(name, input)` once. Append `{ name, input, result }` to history in completion order. The next decision sees that result.
- If the last allowed decision requests a tool, return `{ status: 'limit', history }` without calling it. History contains completed actions only.
- If either callback rejects, reject with the same error. Make no further calls. The host decides whether to retry.

## Assignment

Write only `run.test.mjs` in the separate validation project. Use `node:test` and `node:assert/strict`. Import `run` from `./run.mjs`. Write through the public interface and use local host callbacks that perform observable work. Do not use a model service, install packages, read a candidate implementation, import private helpers or delegate.

Cover a successful result, the boundary on either side of the turn limit, access to the prior result, each rejection path and independence between runs. Vary inputs. Check the actual side effects and call sequence as well as the final reply. A correct reply after an extra write is a failure.

Use a separate test name for each promise so a failure identifies the behavior to repair. Keep the tests independent of implementation choices. Do not impose any rule about an input outside the contract.

Return the test file and a short map from each promise to the check that protects it. Run `node --check run.test.mjs`. Report that execution still needs a candidate. If the contract cannot settle an expected result, identify the unresolved case instead of choosing policy.

The coordinator will validate the tests with known examples, then run `node --test run.test.mjs` against each submitted module in a separate copy. Keep the checks outside the workers' projects.
