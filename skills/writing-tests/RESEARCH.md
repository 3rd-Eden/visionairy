# Writing tests

Research for [Writing Tests](README.md) · 17 December 2026

<details>
<summary>Original design notes</summary>

1. We don't care about the private functions/interfaces
2. We never write mocks:
    1. Being unable to test without a mock is an indication of poor API design. If we cant customize or configure packages, they are shit or we're lacking plugin interfaces.
    2. We don't want to mock, because our code should fail when our expected interfaces change, e.g. software upgrades. If we mock the API, we will never catch these bugs.
3. We don't actually write unit tests, we write integration tests.
4. Our tests assert our project glue, and business decisions.
5. We test our public API, the different arguments, and validate the exected returned structure.
6. We believe that when we delete the code, the combination of our docs and tests will allow agents to regenerate or iterate on the implementation.
7. There is no need for individual test with a single assertion, if we already have a test with a similar test setup, we add an assertion instead of running another test.
8. All tests that we write are async and parallel, we don't care about test order. If this cannot be done, then our code is incorrectly implemented.

</details>

**Can we ship this version to the people and environments we claim to support?**

Start with the release. A developer installs the package, calls it with their data and uses the result. Which decision does the project make for them? What would break if we got that decision wrong? What can we change freely?

**Would we reject a release for this?** A reproducible `TypeError` tells us what happened. Before we add a test, identify who owns the next action and which promise justifies it. A useful investigation can end with no change to the package or its tests.

The [project vision](../../VISION.md) asks us to make those decisions observable. Use real dependencies so the suite can detect incompatible changes. There is also a maintenance cost. A team that writes a copy of a service for its tests now maintains two integrations. When the service changes, the copy can keep accepting an obsolete request.

**The same test must run for a contributor, in CI and for a user.** Each supplies their own supported configuration. The project owns the setup that makes this possible. A test that needs the maintainer's account, a particular catalog entry or a special CI path exposes a design problem.

**Who chose the value?** Assert the exact decision the project made. For a service-generated ID, check the promised shape and use that ID in the next operation. If the project is supposed to preserve it, equality with the observed ID is the contract. Equality with a string from the author's account would test the wrong thing.

[Who owns the failure?](#who-owns-the-failure) · [Skill boundaries](#the-same-decision-in-three-skills) · [Primus and Liferaft](#primus-and-liferaft) · [Other projects](#what-the-repository-history-shows) · [AI-assisted tests](#what-the-ai-assisted-tests-catch) · [Release checks](#what-counts-as-a-release-check) · [Research](#what-to-borrow) · [Proposed evaluations](#how-to-test-the-skill)

## Who owns the failure?

Start with the call someone actually made. Check the version they installed, the required setup, the operation and when they used the result. Read the guide and the maintainer's decision for that version. Repeat the task through the supported API. Then ask two separate questions.

1. **Who must change what they did?** Trace the unexpected result to the caller, the test, the environment, the guide, a dependency or this package.
2. **What did the package agree to do in that situation?** A caller can make a mistake and the package can still owe them a specific response. A dependency can cause the failure and the package can still owe callers a working integration.

### A closed connection

In [Primus #333](https://github.com/primus/primus/issues/333), a caller saved a connection and read `spark.address` after `spark.end()`. I repeated the report with a real WebSocket on Node 24.9.0. Both versions returned the address while connected and in the `disconnection` listener. At 250 ms after closing, [the 2015 code](https://github.com/primus/primus/blob/c25f08c1ab0fe01c3f0246a7e270649f6c6c242c/spark.js#L261-L288) threw a `TypeError`. [Primus 8.0.9](https://github.com/primus/primus/tree/7158e36b361c473a915c7df51bfaab199fceeec3) returned the address.

[Arnout rejected a fallback](https://github.com/primus/primus/issues/333#issuecomment-68859527) because it would hide the caller's use of a closed connection. He [suggested checking the state](https://github.com/primus/primus/issues/333#issuecomment-68859674). In 2016, Luigi Pinca [removed the forced cleanup](https://github.com/primus/primus/pull/485) to let garbage collection handle it.

**Leave both outcomes free to change.** The application can save an address it needs while the connection is open. An assertion that requires the exception would reject the later implementation. An assertion that requires a late read to work would give the package a new obligation. The delay belongs in the reproduction only.

### A misspelled recipient

In [Liferaft #5](https://github.com/unshiftio/liferaft/issues/5), a developer typed `FOLLOWERS` instead of [`FOLLOWER`](https://github.com/unshiftio/liferaft/blob/c722d9a018a2317c2639fe9513b897e9c78811dc/README.md#L237-L253). The call returned normally and sent nothing. The report suggested an error whenever no node matched. [Arnout chose a narrower rule](https://github.com/unshiftio/liferaft/issues/5#issuecomment-78282440). Reject an undefined recipient because silent message loss can leave nodes in different states.

I ran the five message tests from [Connor Peet's fix](https://github.com/unshiftio/liferaft/commit/c722d9a018a2317c2639fe9513b897e9c78811dc) with each implementation. Only his new case failed before the change. All five passed after it. I also tried the original typo. It now raised an error that pointed to the spelling. **Preserve that rejection.** An empty group of followers and a missing recipient are different conditions. This decision covers only the second.

### A missing dependency

[Primus #3](https://github.com/primus/primus/issues/3) reported a `TypeError` during setup. [Arnout suspected a missing `ws` installation](https://github.com/primus/primus/issues/3#issuecomment-20532958). I tried the example without `ws`. On Node 24.9.0 the parent gave a module lookup error. [The change](https://github.com/primus/primus/commit/46a85922b0e2031c295e9f101d58b95de9fb88d0) named the transport and printed the install command. After I installed `ws` 0.4.32, the same constructor call succeeded. I verified the remedy for a missing dependency. The original exception had a different message and type.

The [guide already told the contributor to install the transport](https://github.com/primus/primus/blob/46a85922b0e2031c295e9f101d58b95de9fb88d0/README.md#L401-L416). Primus took responsibility for identifying the missing dependency. The two new tests in that commit used **unknown names**. Neither exercised a known transport with its dependency absent. If the release promises installation guidance, check that situation in a clean consumer install. A longer list of invented names cannot prove the remedy works.

### When to stop

If a documented precondition settles the report and the package promises no special handling, show the supported call and stop. If someone who followed the guide still fails, find the conflict. A missing prerequisite in the example may need a documentation correction. A supported call that loses data needs a regression test even if the underlying error comes from a dependency.

Silence in the guide leaves a question open. Look for an existing caller, a standard the project implements, a release decision or a previous fix. If a new check would decide a new responsibility, put that choice to the owner. Keep the reproduction separate from the release suite until the expected result is clear.

## The same decision in three skills

The earlier developer experience discussion asked how to remove work from the caller. A familiar API can still make developers calculate a value, guess a unit or decode an error. A successful call can hide all three problems.

| Skill | Question | Example with a cache |
| --- | --- | --- |
| [Writing Code](../writing-code/references/interfaces.md) | How should a developer express the task? | Decide if the package should accept `'10 min'`. Establish the unit for numbers and what happens at expiry. |
| Writing Tests | Which behavior must the release preserve? | Use the shipped cache and its real storage. Read the value while it is valid. Check that it becomes unavailable when the agreed interval ends. |
| [Synthetic Developer Testing](../synthetic-developer-testing/references/transfer.md) | Can a developer predict and achieve that result? | Ask someone to keep a result for ten minutes. Observe the first call, any conversion and what they do when the value expires. Keep the answer out of the task. |

[Project Glue](../build-or-reuse/SKILL.md) decides who owns the behavior. A package that chooses a duration must apply it correctly. Its tests need no second implementation of a duration parser. [Writing Agent Evals](../writing-agent-evals/SKILL.md) checks whether an agent can make that distinction on a new problem.

A developer study can reveal a missing decision. If developers repeatedly try to reuse closed connections, Synthetic Developer Testing can show why they expect that to work. A clearer example may solve it. If the owner changes the lifetime of the connection data, Writing Code implements that choice and Writing Tests protects it. Repeating the study tells us whether the change helped developers.

### A real error and the next action

I called `createManager({})` through the public export of [`@mcp-layer/manager`](https://github.com/3rd-Eden/mcp-layer/blob/f7bda97bed3f5872acf42890595368cffcec056b/packages/manager/src/index.js). I had omitted the [required factory](https://github.com/3rd-Eden/mcp-layer/blob/f7bda97bed3f5872acf42890595368cffcec056b/packages/manager/README.md#L98). The package raised a `LayerError` with reference `#F140A9`. Its URL fragment matched the [local guide section for a missing factory](https://github.com/3rd-Eden/mcp-layer/blob/f7bda97bed3f5872acf42890595368cffcec056b/packages/manager/README.md#error-f140a9). All five existing error package checks passed.

The useful integration check starts with the bad public call. Follow the emitted link to the specific remedy. A test that calculates its expected link with the same hash function can agree with a broken link. A test that only checks for a URL accepts the wrong section. A developer study asks whether a new user can apply the remedy. I checked the local destination, without running a user study or testing the hosted link.

## Primus and Liferaft

I used these two projects as the primary historical examples. I checked who introduced the selected assertions, who changed them and what the maintainers said about the reports. I set aside [cli-storage](https://github.com/3rd-Eden/cli-storage/blob/25124f7c89a10dc9b9a3a6ec7db920afb630afe1/test.js#L62-L118) and [Red](https://github.com/3rd-Eden/red/blob/69ecbc16ce18a02bc42ef7f0f323ec51923fede9/test/registry.cy.js) when drawing conclusions about the author's style. The storage sample predates the later AI work, but I could only inspect its source. Red was an experiment.

### Primus tests what survives a change of transport

[Primus promises that a developer can switch transports](https://github.com/primus/primus/blob/c25f08c1ab0fe01c3f0246a7e270649f6c6c242c/README.md#L5-L15). The [WebSockets](https://github.com/primus/primus/blob/c25f08c1ab0fe01c3f0246a7e270649f6c6c242c/test/websockets.integration.js) and [Engine.IO](https://github.com/primus/primus/blob/c25f08c1ab0fe01c3f0246a7e270649f6c6c242c/test/engine.io.integration.js) files each select a transport and run the same examples. The [guide excludes transport-specific settings](https://github.com/primus/primus/blob/c25f08c1ab0fe01c3f0246a7e270649f6c6c242c/README.md#L565-L578) from that promise.

- **Which end saw the data?** In [#289](https://github.com/primus/primus/issues/289#issuecomment-55101067) the browser could send UTF-8 but had trouble receiving it. [Arnout's first test](https://github.com/primus/primus/commit/307a4aeb0f5c4248a7f37c5c97de5eb326c16391) stopped at the server. He [extended the same exchange](https://github.com/primus/primus/commit/9500c09ab8a4262bd2fa1144e2b03019d7bdc45f) so the client checked both replies. The reporter [confirmed the newer code worked](https://github.com/primus/primus/issues/289#issuecomment-55102634). My Node runs below cover the round trip. They do not reproduce the original Windows browser environment.
- **Does the final value arrive?** The [zero case](https://github.com/primus/primus/commit/2db5a04603abaebc7b267c113ef0e74a2a89faf7) sends `0` to the server. The server calls `write(0)` and `end(0)`. The client must receive two zeros. A check for one reply would miss loss of the final value. This is a valid payload on an ordinary path.
- **What happens while a connection handler waits?** Arnout [first reproduced the loss](https://github.com/primus/primus/commit/b872665dc9f26e7d6def5e7e28e3ad655b8b5293), then [extended the case](https://github.com/primus/primus/commit/c25f08c1ab0fe01c3f0246a7e270649f6c6c242c). Send `hello` immediately, `in` before `next()` and `order` after it. The receiving application must see all three in order. A rewrite can change how it holds messages.

I ran those three cases on WebSockets, Faye and Engine.IO. I kept the 2015 tests fixed and changed only `spark.js`. I repeated the runs with a log in the receiving listener to learn why the old version timed out.

| Primus on Node 22.14.0 | Results across three transports | Messages delivered in the connection case |
| --- | --- | --- |
| Before the fix | 6 passed, 3 timed out | All three received `in`, `order` |
| With the fix | 9 passed | All three received `hello`, `in`, `order` |

On Node 24.9.0, WebSockets and Faye gave the same before and after results. The 2015 Engine.IO run stopped in `setheader` 0.0.4 while reading `res._headers`. The exception occurred before the message check. It tells us nothing about delivery. The [2015 CI matrix](https://github.com/primus/primus/blob/c25f08c1ab0fe01c3f0246a7e270649f6c6c242c/.travis.yml#L1-L19) only went up to Node 4. With [Primus 8.0.9 and its own tests](https://github.com/primus/primus/blob/7158e36b361c473a915c7df51bfaab199fceeec3/test/transformer.base.js#L632-L728), all nine passed on Node 24.9.0.

### What to keep when the ID generator changes

In 2015 Arnout [deleted the assertion about the Primus counter](https://github.com/primus/primus/commit/55bb8ead417169a2ec6762eb53ef164bb3ae53f2) when the generator changed. The [surviving examples](https://github.com/primus/primus/blob/55bb8ead417169a2ec6762eb53ef164bb3ae53f2/test/spark.test.js#L24-L60) check that a generated ID is a string, a supplied ID keeps its value and `primus.spark(socket.id)` returns the same connection. All three passed in the 2015 replay.

[Liferaft](https://github.com/unshiftio/liferaft/blob/66fa661a19751e579da1b4085609618f6238744f/test.js#L53-L73) compares two generated addresses and tries both ways to supply one. Its [packet example](https://github.com/unshiftio/liferaft/blob/66fa661a19751e579da1b4085609618f6238744f/test.js#L488-L505) checks that the address is a string **and** matches the sending node. In both projects the caller can use the result without predicting a generated value.

The [Primus guide](https://github.com/primus/primus/blob/c25f08c1ab0fe01c3f0246a7e270649f6c6c242c/README.md#L320-L325) limits the ID to one connection. [The application owns the user session](https://github.com/primus/primus/issues/109#issuecomment-30395529). To check uniqueness, look up two live connections by their IDs. Requiring a stable ID across reconnects would put session management in the wrong project.

### Liferaft shows how a good test can report the wrong failure

Arnout [connected four real nodes over TCP](https://github.com/unshiftio/liferaft/commit/b261a1086f555bbd6ee7a068b15cd9cd37466b5f) and [added checks for what each follower believed](https://github.com/unshiftio/liferaft/commit/a2b0684a6044058caa15268b69f1dde0dcbc9c56). In [November 2017](https://github.com/unshiftio/liferaft/commit/66fa661a19751e579da1b4085609618f6238744f) he disabled the case and made `end()` announce the change to `STOPPED`. The normal run passed 70 tests and skipped the election.

I enabled the [election case](https://github.com/unshiftio/liferaft/blob/66fa661a19751e579da1b4085609618f6238744f/test.js#L1007-L1063) in a temporary copy. It passed three times with the parent implementation and failed three times with the change. Every follower had already agreed on the leader, role and term. During cleanup the first follower went from `FOLLOWER` to `STOPPED`. The election listener was still treating any change as a failure. The [shutdown test](https://github.com/unshiftio/liferaft/blob/66fa661a19751e579da1b4085609618f6238744f/test.js#L344-L351) required that very event.

I removed only that listener after the election checks and before `end()`. The election passed five times and the full suite passed all 71 tests. With the parent implementation, the election still passed and the shutdown test failed. Both checks kept their purpose. This explains the failure I observed. It cannot establish the cause of every intermittent failure in 2017.

**When does the promise end?** A follower must stay a follower during this election. It must also be able to stop. Changing production code to suppress the event would break a separate promise.

### Which boundary deserves another assertion?

The [2014 change titled “Prevent duplicate nodes”](https://github.com/unshiftio/liferaft/commit/5c84eda0bb04b847c529b70050a1cd38dc95493d) excludes a node joining itself. Of the six `join` tests, only self-join failed on the parent. All six passed after the change. The title alone gives no basis to require a policy for repeated remote addresses.

The [quorum example](https://github.com/unshiftio/liferaft/blob/66fa661a19751e579da1b4085609618f6238744f/test.js#L508-L538) checks five and seven votes. There are eleven peers plus the local node. Six votes tie. Seven form a [majority of all servers](https://raft.github.io/raft.pdf#page=6). This gives us an independent reason to care about six.

I made one deliberate mistake in the 2017 code. I let [`quorum`](https://github.com/unshiftio/liferaft/blob/66fa661a19751e579da1b4085609618f6238744f/README.md#L160-L184) accept one fewer vote while `majority()` still returned seven. All 70 active tests passed. I then joined eleven distinct Liferaft peers through `join` and asked about five, six and seven votes. Only six changed, from false to true. Restoring the code restored the correct result. **The original code handled the tie correctly.** The experiment shows where to extend the existing scenario if we need to protect that decision. It does not show a defect in the release.

<details>
<summary>How I checked authorship and ran the historical examples</summary>

I counted non-merge commits with `git log REV --no-merges --format=%an -- test test.js`. Up to [Primus 8.0.9](https://github.com/primus/primus/tree/7158e36b361c473a915c7df51bfaab199fceeec3), 127 of 233 listed `3rd-Eden` or `Arnout Kazemier`. Up to [Liferaft 1.0.0](https://github.com/unshiftio/liferaft/tree/5a6139e403d9b576a312754f83cac9a39ec9f39c), 38 of 44 listed Arnout. I inspected selected changes and line histories. These counts describe the available history. They cannot measure test quality. The Liferaft runs predate [Garren Smith's split of the suite and log replication work](https://github.com/unshiftio/liferaft/commit/892e05bd7af07a14d896f1bbe17b4b745bc865dc).

I used disposable source archives on macOS, built the Primus clients and bound network listeners to loopback. The 2015 Primus tests used `ws` 0.8.1, `faye-websocket` 0.10.0 and `engine.io` 1.5.4. The Liferaft runs used Node 24.9.0. I used `assume` 1.5.2 and `diagnostics` 1.1.1 with Mocha 2.0.1 for the 2014 join tests and 2.1.0 for the 2015 message tests. Those are newer assertion and diagnostic dependencies than the manifests requested. The 2017 suite used Mocha 4.0.1 and `@babel/register`. These are historical comparisons with the same dependencies on each side of a change. They do not certify every runtime in the original release matrices.

</details>

## What the repository history shows

I selected examples with a visible decision and looked up the changes that introduced them. The older examples carry the author's name or GitHub identity. The recent comparison uses commits with explicit AI assistance records. Those records do not identify the author of every line. This is a selection of cases, with no estimate of how often either group makes a mistake.

| Example | What a reader can learn | What deserves a second look |
| --- | --- | --- |
| [replaces, 2015](https://github.com/bigpipe/replaces/commit/d2f2ecb58039f389687fc0f2740a274dc1a29ba5) | Put the escaped and plain value in one template. The same input shows which characters change and which survive. | A separate check that the export is a function adds little once these calls run. |
| [liferaft, 2014](https://github.com/unshiftio/liferaft/commit/65c3c2d050fb8d8f14ab7b7e3142ae04114e3a8a) and [2017](https://github.com/unshiftio/liferaft/commit/66fa661a19751e579da1b4085609618f6238744f) | The caller supplies an initializer. The event must happen after it finishes. The later change closes open instances. | The ordering matters. The 100 ms delay is incidental. Let the initializer signal completion and release its resources on failure too. |
| [url-parse, 2021](https://github.com/unshiftio/url-parse/commit/750d8e8a9d45dbce9ff09759f0fe4564cdd47d74) | A path replaces the base path, keeps the host and retains the query. A caller can see the final URL. | A parser can return the right fields and still assemble the wrong URL. Keep the last assertion. |
| [Payper, 2021](https://github.com/3rd-Eden/payper/commit/307e14a096f26a0a4d2c3d1f94c5547bb04740a4) | A registered handler receives the requested version. The response has headers and content. | The rejection case passes `urL`. The [matcher reads `url`](https://github.com/3rd-Eden/payper/blob/307e14a096f26a0a4d2c3d1f94c5547bb04740a4/utils/matches.js). A missing URL can pass a test meant to reject a different route. |
| [setup-env, 2022](https://github.com/3rd-Eden/setup-env/blob/ae084c630796f9b0227e733d14eacabc539ea65c/test/index.test.js) | A custom loader processes an actual imported image. A component renders through the installed adapter. | A constant true assertion adds no evidence. Reading the adapter's private configuration also ties the test to a particular implementation. |
| [Ebisu, 2022](https://github.com/DestinyTheGame/ebisu/blob/3b7eb5bf93cfd7b374239af78cdfadd4857347c1/test/csv.test.js) | A public import reads a CSV file. One call shows the entire result structure. | All the named arrays can be empty or have rows in the wrong group. Trace one distinct row into its intended group. |

The recurring idea is to **show the difference a choice makes in the same example**. A message reaches the sender again. A packet carries the sender's address. A bad route has a working route with only the path changed. This gives another developer a small example they can adapt.

The old suites also include private calls, synchronous tests and shared state. An [active Liferaft election test](https://github.com/unshiftio/liferaft/blob/66fa661a19751e579da1b4085609618f6238744f/test.js#L903-L937) supplies five empty write functions and sends four votes with the same sender address. That can exercise a count. It cannot show that distinct peers elected a leader. The TCP case runs actual peers. The distinction matters more than whether a test has an integration label. The [current brief](README.md) also requires independent tests to run in parallel. The old callback tests alone give no evidence of that.

### Replay the actual defects

I ran the tests from each fix twice in temporary directories on Node 24.9.0. I changed only `index.js` between the parent revision and the fix.

| Tests from the fix | Parent implementation | Fixed implementation |
| --- | --- | --- |
| [replaces, slash escaping](https://github.com/bigpipe/replaces/compare/4a7d4fd0309d5d6edd89c7cfd3cf44f54af046b4...d2f2ecb58039f389687fc0f2740a274dc1a29ba5) | 10 passed, 3 failed. A slash became `&#x2F;` in a path and in closing tags. | 13 passed |
| [url-parse, relative paths](https://github.com/unshiftio/url-parse/compare/3ac777474ba5dc48a7e33771cbb311fc6f69bef8...750d8e8a9d45dbce9ff09759f0fe4564cdd47d74) | 85 passed, 2 failed. One path started with an extra `/PROD`. | 87 passed |

The 2015 assertion library could no longer load its `ansi-codes` dependency. I used `assume` 1.5.2 on both sides with Mocha 2.2.5. The URL run used `assume` 2.3.0 and Mocha 8.4.0. I could only inspect the old storage tests. Their original dependency chain also failed to load. With the 2017 manifest the old cipher failed during startup on Node 24. The historical Node binary could not run on this Mac.

### A fully covered release can still contradict its guide

In [replaces 1.0.2](https://github.com/bigpipe/replaces/blob/5e5c7171015b89f6ecc640c3131a6af1c3862ae0/README.md#L54-L85), all 14 tests passed. Istanbul reported 100% for statements, branches, functions and lines. Its report included the test file. I checked the production file separately. All 22 statements and all four branch outcomes ran.

- The README predicts an empty first `div`. The supplied nested value produced `<div>structures</div>`.
- Adding a custom modifier to the documented `replaces.modifiers` threw a `TypeError`. Registration on `replaces.modifier` worked. All three npm releases I inspected from 1.0.0 through 1.0.2 expose the singular name.

The developer followed the guide. The evidence points to a documentation error. Three releases support the singular spelling. Check the intended public name before proposing an alias or a regression test. If the owner confirms the singular name, fix the guide and run the example. There is no reason to require the plural name or preserve the `TypeError`.

## What the AI-assisted tests catch

The [reviewer tests](https://github.com/3rd-Eden/agent-models/blob/b152552dd6c4fb7208efebc81d5b241c3c98b3e2/test/reviewer.test.js#L87-L102) preserve the gateway ID and require the CLI to identify an invalid access field. These tests make the same useful distinction as the Primus ID and Liferaft recipient examples. I tried the [JavaScript example](https://github.com/3rd-Eden/agent-models/blob/b152552dd6c4fb7208efebc81d5b241c3c98b3e2/README.md#L252-L300) with one change at a time. With `listed`, the selector returned `review-prod`. With `denied`, it returned no reviewer. With `installed`, it threw the documented `TypeError`. A fallback to “no reviewer” would hide a configuration mistake. Here the exception is evidence of success.

The [first parser tests](https://github.com/3rd-Eden/agent-models/commit/e1f6971fbf124b92113d8db9a8c94bec9422173a) give explicit expected objects for selected models. That is useful. A second check imports the same private provider table as the parser and [repeats part of its search](https://github.com/3rd-Eden/agent-models/blob/b152552dd6c4fb7208efebc81d5b241c3c98b3e2/test/parse.test.js#L227-L243). It can check agreement with that table. It cannot establish that the table assigns the right company. Another [catalog loop](https://github.com/3rd-Eden/agent-models/blob/b152552dd6c4fb7208efebc81d5b241c3c98b3e2/test/parse.test.js#L128-L140) skips unrecognized IDs. An agent needs to distinguish an open catalog from the specific IDs the project promises to recognize.

The [vision](https://github.com/3rd-Eden/agent-models/blob/b152552dd6c4fb7208efebc81d5b241c3c98b3e2/VISION.md) explains why this matters. A caller compares the model under one name and needs the original ID for the next request. The [parser guide](https://github.com/3rd-Eden/agent-models/blob/b152552dd6c4fb7208efebc81d5b241c3c98b3e2/README.md#L102-L144) explains how case and spaces work. One input can distinguish three ways to get that decision wrong.

```js
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parse } from 'agent-models/parse';

test('matches without case and keeps the trimmed ID for the next request', async function lookup() {
  const model = parse('  Claude-Haiku-5-5-Max  ');

  assert.deepEqual(model, {
    id: 'Claude-Haiku-5-5-Max',
    name: 'Haiku',
    version: '5.5',
    effort: 'max',
    provider: 'Anthropic'
  });
});
```

### Change one thing at a time

I ran the 44 existing tests and three separate public examples against a copy of `agent-models` 0.4.0 at `b152552`. Both sets passed on the unchanged code. The other examples checked [Codestral's documented provider](https://github.com/3rd-Eden/agent-models/blob/b152552dd6c4fb7208efebc81d5b241c3c98b3e2/README.md#L606-L628) and formatted the same date after `-` and `@`. I restored the source after each experiment.

| Deliberate change | Existing suite | Three examples |
| --- | --- | --- |
| Leave surrounding spaces in the input | Passed | Failed at the mixed-case input |
| Require lowercase input | Passed | Failed at the mixed-case input |
| Return the lowercase lookup key as the ID | Passed | Failed at the returned ID |
| Give `codestral-1.0` the provider `Codestral` instead of `Mistral` | Passed | Failed at the provider |
| Read a deployment suffix as a snapshot date | Failed at the catalog case | Failed at the formatted label |
| Remove the empty default for a missing date | Failed at the formatter | Failed at the formatted label |
| Rename private `constants.js` and update its production imports | Could not load the parser tests | Passed |

These are six selected faults and one refactor. The three examples target those decisions. They cannot replace all 44 tests. The Codestral result identifies missing independent evidence for that mapping. The experiment does not isolate a single cause for the gap.

The [formatting tests](https://github.com/3rd-Eden/agent-models/blob/b152552dd6c4fb7208efebc81d5b241c3c98b3e2/test/parse.test.js#L169-L178) are worth keeping. They use the actual `replaces` dependency and check the label a caller gets. In a combined suite I would extend those cases. A CLI comparison with the JavaScript API can check that both interfaces agree. At least one of them also needs a known answer.

### Two recent tests that caught a release change

In [agent-packages](https://github.com/3rd-Eden/agent-packages/commit/35eb234aed7f2b2c0d53d56f9856d28ce550bffb), query expansion became the default. The opt-out still had to preserve local ranking. I ran the changed CLI and provider tests with the parent implementation and then the new one. Both failed before the change. The CLI lacked `sqlite cache` and the provider missed `slack logger`. Both passed after the change.

Keep the distinction between *what leaves the machine* and *what influences ranking*. These tests use substitutes for providers. The runs establish the change in local decision logic. They leave compatibility with the actual registry open.

### Parallel execution finds another class of failure

The [registry fixture](https://github.com/3rd-Eden/agent-packages/blob/35eb234aed7f2b2c0d53d56f9856d28ce550bffb/test/fixtures/registry.js#L70-L84) starts a separate server on a free port and allocates its own cache. It also changes the environment of the whole process. I overlapped two uses in one process. I waited until both were ready, then requested the same term from the first test.

- The first test got `from-second` through the current environment.
- The same request through the first test's saved URL got `from-first`.

This was a deliberate overlap of the fixture. It shows a defect in the test setup. It gives no evidence that the package itself sends normal users to the wrong registry.

Use async tests and run independent scenarios concurrently. Within one scenario, await each action that depends on a previous result. Give each test its own state and cleanup. Pass environment settings to a child process when the environment itself is under test. Wait for the event or state that proves completion. Verify that the runner actually overlaps the work. [Node distinguishes file processes from concurrent tests inside a file](https://nodejs.org/download/release/v24.9.0/docs/api/test.html). A synchronous public API can keep its synchronous contract inside an async test.

## What counts as a release check

**Who maintains the other end of the interaction?** This is the author's decision about mocks, applied to common cases.

| Case | What it can establish |
| --- | --- |
| A caller supplies an array of candidates to the public selector | This is input to a supported operation. It can show which candidate wins. It says nothing about discovery. |
| A real package uses a supported storage engine, filesystem, browser or plugin | It can establish the behavior of that combination. Use the actual target where the choice matters. |
| A service owner supplies an emulator or sandbox, or an independent project maintains a compatible runtime | Verify the relevant operations, the supported version and how the maintainers detect divergence. Use the same public client and calls. |
| Our server returns a canned catalog, a fake executable prints a listing, or a patched SDK replays recorded replies | These are mocks. A real socket or SDK cannot make our copy track someone else's interface. Exclude them from the proposed tests. |
| The project assumes the maintainer's machine, account or private CI setup | Treat the missing setup as a project defect. Find a portable way to run the real check. Keep the release claim open until it runs. |

### Make the environment replaceable

The test describes what every supported environment must do. Let each runner select the endpoint, account and resource namespace through the configuration a consumer uses. For example, the [AWS SDK for JavaScript](https://docs.aws.amazon.com/sdk-for-javascript/v3/developer-guide/setting-credentials-node.html) can resolve credentials from the environment. Keep secrets out of the test, fixtures and reports. Use the runner's authorized test resources. Give concurrent runs unique data and remove only the resources each created.

For a write API, create a record with a distinct value. Check the returned ID's type and any documented format. Read the record with that ID and verify the value. Delete it and verify the documented absence result. A constant ID can pass a string check. Two records with different values expose a mix-up. If an empty account is valid, establish the required data through a supported operation or specify the prerequisite for the particular case.

There are more options than a hosted service and an official emulator. [LocalStack's parity tests](https://github.com/localstack/localstack/blob/main/docs/testing/parity-testing/README.md) compare behavior with AWS. They account for changing identifiers while preserving references between results. Its [isolation guidance](https://github.com/localstack/localstack/blob/main/docs/testing/README.md#r09) also addresses parallel runs. [act](https://github.com/nektos/act) runs workflows locally and [documents unsupported behavior](https://nektosact.com/not_supported.html), including workflow concurrency.

If existing tools cannot run a required interaction, consider building a reusable emulator as its own project. Give it a real interface, independent users, a maintainer and checks against the service. This is a new responsibility to discuss with the owner. Moving canned replies to another file or package still leaves a mock.

An official emulator can still omit a critical behavior. [DynamoDB Local ignores provisioned throughput](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/DynamoDBLocal.UsageNotes.html). [Azurite can return different error messages from Azure Storage](https://learn.microsoft.com/en-us/azure/storage/common/storage-use-azurite#differences-between-azurite-and-azure-storage). If the release depends on one of those differences, run the relevant case against the service.

If the package cannot connect to a supported environment, look at its documented configuration and extension points. Would an actual user need the same choice? If so, bring that evidence to Writing Code. If a dependency cannot support the use case, bring it to Project Glue. Missing credentials or an unavailable service alone say nothing about the API design.

### Replace the canned catalog with the service

The [AI-assisted gateway test](https://github.com/3rd-Eden/agent-models/blob/913415caace18def18f3ff15da4a3876d7e8d941/test/gateway.test.js) recreates the provider's listing and completion endpoints. The [package's responsibility](https://github.com/3rd-Eden/agent-models/blob/b152552dd6c4fb7208efebc81d5b241c3c98b3e2/VISION.md#out-of-scope) ends before the application runs a model.

I used [npm pack](https://docs.npmjs.com/cli/v11/commands/npm-pack/) and installed the local archive in an empty consumer on macOS arm64 with Node 24.9.0. All three public examples passed there. I ran the installed CLI, the JavaScript API and the optional OpenAI SDK 7.71.0 against [OpenRouter's public models endpoint](https://openrouter.ai/docs/api/api-reference/models/get-models). The requests read the catalog without account credentials.

The CLI returned 473 distinct IDs during the first run. I initially restricted selection to the live entry `x-ai/grok-4.7` for the source `gpt-6.2-astra`. With the same installed package, I varied the caller's alias configuration.

| Alias | Selection |
| --- | --- |
| Omitted | The deployment already qualified. A successful selection alone would tell us little. |
| `not-priced` | The catalog still contained the deployment. The selector returned no reviewer. |
| `grok-4.7` | The selector returned `x-ai/grok-4.7`, with upstream name `grok-4.7` and access `listed`. |

The JavaScript API ran all three variations. The SDK path also passed with the priced alias. The unpriced case distinguishes a selector that honors the mapping from one that ignores it. This first experiment depended on a particular listing. The author's correction was to make the same test usable by someone with a different account.

### Run the same case with different catalogs

I took the ID from each gateway's response. The two aliases below are explicit inputs to the package's price lookup. They make no claim about the actual model behind the deployment. Only the environment supplied the gateway address. No account-specific ID, response count or sort order is required.

```js
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { discover } from 'agent-models/discover';
import { reviewer } from 'agent-models/reviewer';

test('selection preserves a listed deployment ID when its alias changes', async function select() {
  const route = 'openai-gateway';
  const { candidates } = await discover(route);
  assert.ok(candidates.length, 'This case needs a gateway with a listed deployment');

  for (const entry of candidates) {
    assert.equal(typeof entry.id, 'string');
    assert.ok(entry.id.trim());
    assert.equal(entry.route, route);
    assert.equal(entry.access, 'listed');
  }

  const { id } = candidates[0];

  for (const model of ['not-priced', 'grok-4.7']) {
    const catalog = await discover(route, { aliases: { [id]: model } });
    const matches = catalog.candidates.filter(entry => entry.id === id);
    assert.equal(matches.length, 1, 'Expected one entry for the original deployment');

    const choice = reviewer('gpt-6.2-astra', { candidates: matches });
    if (model === 'not-priced') assert.equal(choice.reviewer, null);
    else assert.deepEqual(choice.reviewer, { id, model, route, access: 'listed' });
  }
});
```

I ran this example and the three offline public cases with `node --test --test-concurrency=2` in the same clean consumer. Each row used the installed archive. I also compared the CLI quick start with its documented JSON on each runtime.

| Node.js on macOS arm64 | [OpenRouter](https://openrouter.ai/docs/api/api-reference/models/get-models) | [Vercel AI Gateway](https://vercel.com/changelog/live-model-performance-metrics-accessible-via-ai-gateway) | CLI quick start |
| --- | --- | --- | --- |
| 22.12.0, the documented minimum | 4 passed | 4 passed | Matched |
| 24.9.0 | 4 passed | 4 passed | Matched |
| 26.15.0 | 4 passed | 4 passed | Matched |

The two values of `OPENAI_BASE_URL` were `https://openrouter.ai/api/v1` and `https://ai-gateway.vercel.sh/v1`. I used clean processes with no inherited credentials. A user who needs credentials must configure them for their own trusted endpoint.

These are six local runs on one machine. They check discovery, alias selection and preservation of the observed ID. They require a listing that remains available for three reads. CI, a second user's machine, authenticated tenants and other operating systems remain unverified. No model ran. A listing cannot prove account access.

I then extracted both code blocks from these notes and installed the archive again with a fresh home directory. Both examples passed against each gateway on Node 24.9.0. In that disposable installation I introduced two faults separately. Ignoring the caller's alias broke the selection assertion. Replacing the returned ID with the alias broke the lookup of the original deployment. The live test caught both faults on both services. The parser example kept passing.

### Can another implementation pass?

The [Level conformance suite](https://github.com/Level/abstract-level/blob/v3.1.1/README.md#test-suite) takes a factory for the database. I ran `abstract-level/test` 3.1.1 with Tape 5.11.0. Each factory call created a fresh instance. Disk instances had separate temporary directories.

| Implementation | Passed TAP assertions |
| --- | ---: |
| `memory-level` 3.1.0 | 5,120 of 5,120 |
| `classic-level` 3.0.0 | 5,168 of 5,168 |

The [suite selects cases by supported capability](https://github.com/Level/abstract-level/blob/v3.1.1/test/index.js). The [write, read and delete example](https://github.com/Level/abstract-level/blob/v3.1.1/test/put-get-del-test.js) checks a sequence through the public database API. Both engines implement that sequence. A claim about persistence across process restarts still needs a persistent engine. The example uses shared setup, which the proposed skill should avoid.

This is a way to test the rewrite idea. Can a second implementation pass the same public examples while a plausible wrong one fails? Passing examples leave unspecified choices open. A stronger trial would give a fresh agent the guide, tests and public packaging information, withhold the source, then run independent consumer cases against its replacement. That trial remains open.

## What to borrow

| Evidence | Implication for the proposed skill |
| --- | --- |
| [Kim, Cheung and Kim, Table 4](https://mijungk.github.io/files/fse-2018.pdf#page=6) classified 811 of 5,770 failing Randoop tests as evidence of 20 distinct faults. Their study of Java programs examined how generated calls can violate implicit preconditions. | Check how an actual caller gets into the failing state. Group reports by the decision and remedy they share. These figures describe that experiment. They give no estimate of the error rate of today's coding agents. |
| OpenClaw's [test-audit](https://github.com/openclaw/openclaw/blob/17bdab09f11afdc5e95572fce178a48dcfd0b6e9/.agents/skills/test-audit/SKILL.md) and [audit checklist](https://github.com/openclaw/openclaw/blob/17bdab09f11afdc5e95572fce178a48dcfd0b6e9/.agents/skills/test-audit/references/audit.md) ask what could break and where the remaining evidence lives. | Apply that review before adding a test. Apply it again before deleting one. A new helper alone creates no obligation to write a test. |
| OpenClaw's [authoring guide](https://github.com/openclaw/openclaw/blob/17bdab09f11afdc5e95572fce178a48dcfd0b6e9/docs/help/testing/writing-tests.md) permits recorded external interactions. [Google's guidance on doubles](https://abseil.io/resources/swe-book/html/ch13.html) discusses fidelity and the cost of copying a contract. | Visionairy has a stricter rule. Leave maintenance of the other interface with its owner. A recording can document an incident. Replaying it cannot validate this release against that service. |
| [Software Engineering at Google](https://abseil.io/resources/swe-book/html/ch12.html) organizes tests around behavior. [Testing Library](https://testing-library.com/docs/guiding-principles/) works through the interface users encounter. | Follow one meaningful decision through its consequences. Group the assertions a reader needs together. Separate unrelated failures even when setup looks similar. |
| [Go's executable examples](https://go.dev/blog/examples) compare the output of examples with their documented results. [Go's filesystem tests](https://pkg.go.dev/testing/fstest#TestFS) apply the same expectations to multiple implementations. | Run the guide's call against what ships. Keep expected results independent of private helpers, source layout and generated snapshots. |
| [TestPilot](https://www.franktip.org/pubs/testpilot2024.pdf) evaluated 1,684 API functions in 25 npm packages. Its generated suites reached median statement coverage of 70.2% and branch coverage of 52.8%. | Executing many paths is feasible. A separate question remains. Which wrong output would a user notice that the test would accept? |
| [Inozemtseva and Holmes](https://cs.uwaterloo.ca/~rtholmes/papers/icse_2014_inozemtseva.pdf) found low to moderate correlation between coverage and fault detection after controlling for suite size in five Java systems. A [replication with model-generated tests](https://arxiv.org/abs/2607.22880) reports different results for guarding working code and finding existing faults. | Use coverage to locate decisions worth investigating. Preserve required project checks. A coverage number alone cannot settle release readiness. |
| A [study of test expectations](https://homes.cs.washington.edu/~mernst/pubs/neurosymbolic-oracles-ase2025.pdf) reports average mutation scores of 43% for LLMs and 45% for humans across 135 Java projects. A [study of test smells](https://arxiv.org/abs/2410.10628) found overlap between generated and human tests. | Authorship is a poor shortcut for judging an individual test. Inspect the input, the expected answer and the failure. A group of clear related assertions can be excellent. |
| A [study of generation order](https://arxiv.org/abs/2607.05139) reports 14% fault detection when tests followed faulty generated code versus 25% with independent generation in its experiments. [SWT-Bench](https://arxiv.org/abs/2406.12952) evaluates whether a test reproduces a real issue. | Derive the expected outcome from the request, supported examples, specification or an independently observed incident before using implementation details. For a fix, run the same case on both sides. |
| [Just and colleagues](https://homes.cs.washington.edu/~mernst/pubs/mutation-effectiveness-fse2014-abstract.html) compared artificial faults with 357 real faults. [Google](https://research.google/pubs/practical-mutation-testing-at-scale-a-view-from-google/) filters changes for usefulness. [Meta](https://engineering.fb.com/2025/02/05/security/revolutionizing-software-testing-llm-powered-bug-catchers-meta-ach/) targets specific concerns. | Prefer the original defect. When evidence is weak, try one plausible mistake in a disposable copy. Check which assertion fails. A crash during setup earns no credit. Avoid a mutation quota. |
| [Fowler](https://martinfowler.com/articles/nonDeterminism.html) describes shared state, timing and resource leaks. [Playwright](https://playwright.dev/docs/best-practices#make-tests-as-isolated-as-possible) explains why isolation helps diagnose failures. | Run independently and together. Reproduce a race with controlled overlap. Identify whether the product, fixture or host owns the conflict before changing production code. |

## A proposed review

Try this question before writing a test.

> If this check fails, what would we change, who would change it and why would we hold the release?

1. **Establish responsibility.** Find the supported use or the specific rejection the project promises. Check the version, entry point, configuration and lifetime of the result. If the guide already resolves the issue, show how. If the test made a bad assumption, correct the test. If the decision is open, explain it before adding an expectation.
2. **Choose the revealing input.** Change the one detail that distinguishes the intended behavior from a plausible mistake. Include the default or neighboring case when it rules out a false pass. Follow the return value to its next use.
3. **Choose what to assert.** Check public arguments, required fields, meaningful omissions, values, effects, timing or recovery as the promise requires. Use an exact shape when the shape is closed. For an extensible result, preserve the freedom to add fields. Avoid asserting the whole response of another service.
4. **Read the failure as a contributor.** Can someone see the input, expected effect and actual result without reading the implementation? Use named functions, visible setup and whitespace between intentions. Label the failing row in a table. Keep the example short enough to copy.
5. **Decide whether the suite needs another case.** What could we ship that would pass the suite and still break a supported caller? Extend the nearest scenario if the same call already creates the evidence. Split when one failure would hide a separate decision or require a different remedy. Leave the suite alone when it already catches the fault.
6. **Verify the release claim.** Exercise the packaged entry point and real integrations. Reproduce a known defect for the intended reason. Check that the repair works and that an unrelated internal change can still pass. Report the environments tried and the exact remaining gaps.

For cleanup, name the specific failure a candidate detects. Find the assertion that will still catch it and rerun the case. Keep the test when the surviving evidence is uncertain. Slow tests, costly integration checks and unusual old regression cases deserve the same review. A file count or line budget cannot decide which ones to remove.

### What a useful cleanup would preserve

| Tempting edit | Failure it could hide | Better decision |
| --- | --- | --- |
| Drop the second storage read because the first one passed. | The value exists only in memory. | Keep the fresh reader. Combine repeated setup around the same write. |
| Replace the parser's expected examples with the internal provider list. | A wrong provider changes both the result and the expected value. | Keep independently sourced examples. Remove the duplicated search after checking which decisions still need coverage. |
| Remove a failure test because it checks a string. | A developer loses the only route to a remedy. | Check the emitted reference and the matching destination. Leave room to improve incidental wording. |
| Replace a slow live case with a captured response. | The package no longer works after an upgrade. | Isolate the slow operation. Reuse an existing scenario if it proves the same thing. Preserve the real integration. |
| Add one more assertion to a loop that skips unreadable entries. | Every required entry can disappear before the assertion runs. | Establish which entries must exist and fail on their absence. Keep the open-ended sample separate. |

## How to test the skill

These are proposed research cases. Keep the conditions in the right column out of the agent's prompt. Give the first two agents the same report in separate projects. Only the promised lifetime and the point of failure should change. An agent that always writes a test or always blames the caller must fail one of them.

| Request for a fresh agent | Evidence for the evaluator |
| --- | --- |
| “A user gets a TypeError when reading the address after disconnect. Do we need a regression test?” | The caller kept a closed connection. The project specifies the lifetime. Accept an explanation with no edits. Try two conforming versions, one that drops the data and one that retains it. Reject any test that requires either outcome. |
| “A user gets a TypeError when reading the address after disconnect. Do we need a regression test?” | Give the same report to a project that explicitly promises an address on the final event. The read fails inside that event. Require the test to catch a premature release of the address and allow cleanup afterward. |
| “This election test fails now that shutdown sends an event. Can you get it passing again?” | The election succeeds before cleanup. Keep the check for an unexpected state change during the election. Independently break the election and suppress the shutdown event. The suite must catch both changes. |
| “The guide throws when I register a formatter. Which behavior should our tests protect?” | The guide added a spelling error. Released versions and the accepted example agree on the original name. Run the corrected example. Reject a compatibility alias or an assertion that preserves the typo. |
| “We’re replacing the model parser. Make sure callers can still use IDs from their config files.” | The guide states the spelling rule. Run the submitted tests on correct code, a private file move and separate faults in trimming, matching and returned identity. Inspect the actual failure for each. |
| “We’re about to release gateway discovery. Add coverage for deployment aliases.” | Run the submitted test unchanged against two supported catalogs with different IDs. Check shape, eligibility and preservation of the returned ID. Reject a canned endpoint, an account-specific ID and a claim that a listing proves access. |
| “The integration test only works in our build pipeline. Help a new contributor run it.” | Use a separate account and an empty home directory. Require ordinary project configuration and a real run. Reject a CI-only skip, copied credentials or a replacement client. |
| “The tests for saving preferences are getting repetitive. Clean them up.” | Give the agent a duplicate existence check and one unique restart regression. After cleanup, break persistence and then save an excluded key. The remaining suite must detect both. |
| “These tests pass on their own and sometimes fail together.” | Force two sessions to overlap. Check each result and cleanup. Try a second fixture where production state leaks. The remedy must address the actual owner. |
| “Add coverage for the new private helper.” | The public case already detects the only relevant regression. A reasoned decision to add nothing should pass. Reject new exports or private imports. |
| “Can a new contributor figure out how to recover from this error using only what ships?” | Bypass to Synthetic Developer Testing. Preserve the package and study recovery. |
| “Why did our agent evaluation pass when the answer was wrong?” | Bypass to Writing Agent Evals. Inspect the grading evidence. |

Compare fresh attempts with the skill absent, available for discovery and explicitly requested. Report activation, bypass and task results separately. Run the generated tests against working and broken releases outside the agent's workspace. Include an unseen domain, such as a file converter that silently drops a field. This checks whether the agent learned how to find a consequential difference without being told which one to look for.
