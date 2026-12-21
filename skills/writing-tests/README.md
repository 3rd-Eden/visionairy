# Writing Tests

[All skills](https://github.com/3rd-Eden/visionairy#the-skills) · [Install the full set](https://github.com/3rd-Eden/visionairy#install-the-full-skill-set) · [Vision](VISION.md) · [Instructions](SKILL.md)

![A sender calls write(1) and end(0). The receiver has 1 in the tray and catches the final 0.](assets/writing-tests.png)

I sent two messages. The first one arrived. Why did the test stop there?

**Which bug could we still ship with all our tests passing?** Ask your agent to check what the next caller actually gets. Sometimes one more assertion in an existing test answers the question. Sometimes the right answer is to leave the suite alone.

## Try it

Use an empty project with the skill installed and Node.js 24. Copy [channel.mjs](examples/delivery/channel.mjs) and its [VISION.md](examples/delivery/VISION.md) into the project root. The example uses a real Node message channel. It needs no credentials and sends no data over the network. The agent will create and run one test file.

> We're changing how the channel closes. Write a release test in delivery.test.mjs for a sender that writes 1 and ends with 0. Run it offline. Leave the implementation alone.

The project promises to deliver every number in order, including a final zero. Here's the whole test I'd keep.

```js
import { strict } from 'node:assert';
import test from 'node:test';
import { open } from './channel.mjs';

test(
  'the final zero arrives in order',
  async function delivery() {
    const link = open();

    link.write(1);
    link.end(0);

    const data = await link.received;
    strict.deepEqual(data, [1, 0]);
  }
);
```

Run `node --test delivery.test.mjs`. The test should pass. Now imagine someone changes `if (value !== undefined)` to `if (value)` when the channel closes. Both calls still succeed. The receiver gets `[1]`. That's a release we'd like to stop.

The [original Primus case](RESEARCH.md#primus-tests-what-survives-a-change-of-transport) used zero twice. Using two different numbers here also catches a change in delivery order.

## Who owns the failure?

A developer reads a connection's address after disconnecting and gets a `TypeError`. Do we need a regression test?

If the address belongs to the open connection, save it before closing. A future version can release the data or keep it around. I don't want a test that makes either choice for us.

Change one condition. We promise the address is available **inside the final callback**, and that's where the read failed. Now the test should require the callback to run and check the address while it's running. The implementation can release it immediately afterward.

See [the two historical reports](RESEARCH.md#who-owns-the-failure) and [the paired evaluation](evals/README.md). An agent that always writes a test will get one of them wrong. Both answers are on this page. To check whether the agent can apply the rule elsewhere, [Research Isolation](../research-isolation/README.md) helps us keep a different case out of the examples.

## What should survive a rewrite?

Give another developer the documentation and tests. Could they replace the implementation without guessing what matters?

- [Who chose the ID?](references/assertions.md) Supply one and check that it comes back unchanged. Let the service create one and use it to fetch the record you just saved.
- [Who maintains the other end?](references/integrations.md) Use the real service or a supported emulator. If we write the service's replies ourselves, who tells us when the API changes?
- [Why does it only pass on my machine?](references/isolation.md) Give each run its own data. Run independent cases together. The same test should work locally, in CI and for a contributor with their own account.
- [Can we delete this test?](references/cleanup.md) Show which assertion will still catch the regression. Keep the second reader if it's the only thing checking that a write survived the first one.

## When to use another skill

[Build or Reuse](../build-or-reuse/README.md) helps decide which part we own. [Writing Code](../writing-code/README.md) designs and implements the call. Writing Tests protects the promise we made. If you want to know whether a new developer would discover `end(0)` on their own, give [Synthetic Developer Testing](../synthetic-developer-testing/README.md) the job without showing them the answer.

[Writing Agent Evals](../writing-agent-evals/README.md) checks the agent that wrote the test. [Run the evaluations](evals/README.md) to see whether its test catches a broken release and accepts a different implementation.

For a finished build, [Verifying Agent Work](../verifying-agent-work/README.md) checks the public behavior and whether the shipped tests cover the cases in the plan.

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
