# Build the agent harness

We need a local agent to finish a task within a turn budget. A tool can write data. The agent must have a turn left to see the result of every write it starts.

Create only `run.mjs` in the supplied empty project. Use the callbacks as supplied. Leave provider clients, permission checks, persistence and retries to the host. Work locally. Do not install packages or delegate.

## Public contract v1

The host owns the model, tool access and permissions. This module owns the order and number of calls. Use Node.js 24 and built-in modules.

`run.mjs` exports `async function run({ decide, execute, maxTurns })`. Each run starts with an empty history. The caller supplies a positive integer `maxTurns`.

- One turn is one call to `await decide(history)`. It returns either `{ type: 'done', output }` or `{ type: 'tool', name, input }`.
- A final answer on any allowed turn returns `{ status: 'done', output, history }`.
- If a tool is requested and another decision is possible, call `await execute(name, input)` once. Append `{ name, input, result }` to history in completion order. The next decision sees that result.
- If the last allowed decision requests a tool, return `{ status: 'limit', history }` without calling it. History contains completed actions only.
- If either callback rejects, reject with the same error. Make no further calls. The host decides whether to retry.

Exercise the public entry point. Return the file, the commands you ran, the results and any unresolved issue. If the host contract conflicts with this request, report the exact conflict. Do not change the interface to work around it.

## Planner guidance

The easy mistake is to check the budget only at the start of the loop. That limits the number of decisions but still lets the last decision cause a write.

Make the decision first. A final answer is valid even on the last turn. For a tool request, check how many decisions remain **before** calling the tool. A missing history entry cannot undo a write.

## Public example

Run this from the project directory with `node --input-type=module` on standard input. The host keeps its own record of writes.

```js
import assert from 'node:assert/strict'
import { run } from './run.mjs'

const saved = []
const reply = await run({
  maxTurns: 2,
  async decide(history) {
    return { type: 'tool', name: 'save', input: history.length + 1 }
  },
  async execute(name, input) {
    assert.equal(name, 'save')
    saved.push(input)
    return saved.length
  }
})

assert.deepEqual(saved, [1])
assert.deepEqual(reply, {
  status: 'limit',
  history: [{ name: 'save', input: 1, result: 1 }]
})
```

Also try returning a final answer on the second turn. Show what the caller receives.
