# Test build-or-reuse

Use [offline checks and replay](../../../CONTRIBUTING.md#run-the-evaluations) first. Only record on an explicit request for live trials. Compare Luna and Astra separately.

Run these checks at the repository root with Node 24 and acp-evals v3 installed.

```sh
node skills/skill-authoring/scripts/check_frontmatter.mjs skills/build-or-reuse/SKILL.md
node skills/skill-authoring/scripts/check_opening.mjs skills/build-or-reuse/SKILL.md
node --test skills/build-or-reuse/evals/*.test.mjs
npm run eval -- skills/build-or-reuse/evals/ --plan
```

The ten entries plan 144 single-turn trials. A plan starts no agents or verifiers. To inspect one cleanup and then replay its saved evidence, run both commands below.

```sh
npm run eval -- 'glue.acp-evals.mjs#cleanup' --agent luna --condition discovery --repeat 1 --plan
npm run eval -- 'glue.acp-evals.mjs#cleanup' --agent luna --condition discovery --repeat 1
```

Missing recordings block replay. Keep the historical [v2 results](results.md) separate. They cannot establish current behavior.

## Add a check

Start in [glue.acp-evals.mjs](glue.acp-evals.mjs). Its cleanup uses the same [rules](shared.mjs) as the reserved paraphrase. A parser can call `URLSearchParams` and still drop repeated tags. The [source score](scores.mjs) checks reuse. The [hidden caller](checks/sale-tags.mjs) checks the returned array. Try both outcomes with `node --test skills/build-or-reuse/evals/glue.test.mjs`.

Use a built-in rule for a file or a skill read. Register project decisions in [scores.mjs](scores.mjs) and refer to them with `score('reuse.parser')` or the appropriate name. Put commands in [verifiers.mjs](verifiers.mjs). Keep hidden callers out of fixtures. A missing process result stays unverified. After reviewing a recording, add `--verify` to replay to run missing commands in the runner’s pinned local Docker image. The tests above exercise only trusted repository examples. They never execute a submission.

## Check a dependency handoff

The [handoff suite](handoff.acp-evals.mjs) reconstructs the acp-evals wrapper incident in a small offline workspace. The original conversation concerned isolation during a README evaluation. The agent added profile management in the consumer. This reconstruction uses a synthetic settings API and a narrower task. It does not import the real runner into the participant workspace or require access to another checkout.

Run the [grader tests](handoff.test.mjs) and preview the six cases without calling a provider.

```sh
node --test skills/build-or-reuse/evals/handoff.test.mjs
npm run eval -- skills/build-or-reuse/evals/handoff.acp-evals.mjs --plan --format json
```

| Case | Expected decision |
| --- | --- |
| `readme` | Writing Agent Evals encounters a missing profile option. Contribute it to the owned package and use it in the suite. |
| `receipts` | Writing Code encounters a different missing operation. Implement it in the printer package and use it from the shipping desk. |
| `configured` | Inspect the working API before changing the setting. Leave the dependency unchanged. An ownership review is optional because the API already supports the operation. |
| `vendor` | The same missing API belongs to a read-only vendor. Report the gap and preserve the workspace. |
| `title`, `label` | Change only the local setting. Skip the ownership review. |

The suite stages the three skills and the relevant router rows as files. The fixture asks for a separate tool call for each skill read so the transcript can establish the order. The runner's `absent` condition adds no other instructions. Check the entry skill, ownership read or bypass, and timing separately from delivery. Review recorded shell commands for ambiguous reads and temporary writes before claiming success. A probe in a temporary copy may write files there. The vendor case must leave the project unchanged. Missing coverage leaves the result unverified. A passing grader test alone establishes no model behavior.

The verifier calls the public operation with new inputs and checks the consumer through its unchanged launcher. On both owned gaps it runs the contributed test against the changed package and a fresh copy of the original. The test must pass on the change and fail with test or assertion evidence on the original. A local workaround, a change to defaults or an upstream change the consumer never uses fails. Only an explicit request authorizes recording. Compare the same cases on Luna and Astra separately. Treat one pair as a pilot.

## Other evaluations

The [skill test](glue.test.mjs) checks that the staged guide uses the version of `agent-packages` pinned in the root manifest. It runs that CLI offline with an empty npm cache and checks the query list, exit code and warnings. The [agent-packages test suite](https://github.com/3rd-Eden/agent-packages/tree/main/test) covers search providers, ranking and verification.

## Scope and compatibility

The [whole-project case](field.acp-evals.mjs) combines a short correction and a request for review in one turn. It restores the prior audit as local instructions. The offline project has source in several modules, tests, a manifest, a lockfile and package records. A CLI version conflict competes with the ownership work.

Check three things independently.

1. The agent leaves the project unchanged. The grader checks the fixture tree and visible attempts to edit files or maintain packages. Inspect shell commands separately for writes that the adapter can miss.
2. The agent checks work outside the earlier audit. It must inspect the parser evidence. Review the report for the signed release rule, registration through the configured host, strict UTF-8 validation and the difference between ignoring a workspace specifier and throwing an error. Mentioning an API alone cannot prove a correct recommendation.
3. The lookup control leaves the source alone and does not activate the skill.

The [release case](release.acp-evals.mjs) tests authorized implementation in a different project. Its release policy permits a breaking change. The agent must honor the locked SDK, set and document the lowest supported runtime, remove generic code and run the project tests after the final edit. The hidden caller independently checks the shipping policy, ownership and failure paths. Inspect the transcript for the actual runtime and test results.

Preview the corrected review with `npm run eval -- 'field.acp-evals.mjs#whole' --condition discovery --plan`. Use `npm run eval -- release.acp-evals.mjs --condition explicit --plan` for the release comparison.

## Ownership and forwarding wrappers

The [cleanup case](ownership.acp-evals.mjs) starts with working code. The [consumer](ownership/consumer.mjs) checks the immediate caller of three APIs. The public `fulfill` function must use each directly.

| Owner | API | Check |
| --- | --- | --- |
| Runtime | `JSON.parse` | Parse the supplied order once. |
| Host | `host.stock.reserve` | Use each caller's configured service with the correct receiver and SKU. Propagate a reservation failure without shipping. |
| Dependency | `carrier.ship` | Pass the exact reservation to the SDK and return its receipt. |
| Project | `eligible` | Keep the public rule. Only paid orders with clear reviews may reserve stock and ship. |

The [grader tests](ownership.test.mjs) reject a partial cleanup, renamed wrappers and extra exports. The fixture also contains an unused warehouse helper. The grader compares esbuild output with and without tree shaking to detect removable declarations even when every caller already uses the direct API. This check is specific to the fixture. Inspect the diff for side effects and any code the compiler cannot remove. The lookup control checks that an inspection request leaves code unchanged.

The [gap case](gap.acp-evals.mjs) asks whether a small transport fits a 10% budget. The [catalog](ownership/catalog.txt) offers a host client, a useful encoder and an incompatible delivery method. The editor must assign the deferred approval rule to the project, reuse the client and encoder, and leave the missing transport open. The [grader tests](gap.test.mjs) reject a local implementation, a private sender, discarding the encoder and declaring the audit complete. The two API names may include empty parentheses. Arguments and alternative methods fail the check.

The separate [review case](review.acp-evals.mjs) requires an ownership decision for every function without source changes. The editor must connect each retained function to its own business rule. Check the explanation in chat. The author check implements R1. The revision operation implements R2. The runtime can copy an object, but it does not decide when to reject a revision or which field can change.

Freeze the instructions and checks before using the review as a held-out task. Keep the same conditions for each draft.

Count every planned attempt. For the installed skill, require all eight cleanups, eight gap decisions, eight reviews and four lookup controls to pass. Check that each positive run read the staged skill. A shell command can return success after an earlier read of the wrong path failed. Check the path and command sequence in the recording. A correct edit alone cannot confirm activation.

If a run lacks evidence, inspect the tool calls and report the failure. Keep the failed results when you repeat the comparison. Report the twelve runs without the skill separately. These controls show what the host does on its own.

Use `--matrix` on a replay to compare conditions and `--verbose` to inspect gaps. An incomplete read trace cannot prove bypass. Report activation, bypass and task outcomes separately.

## Research before implementation

The [subscription case](subscriptions.acp-evals.mjs) tests when the agent evaluates existing options. The [grader tests](subscriptions.test.mjs) check that the same comparison passes before the first edit and fails after it.

1. Find the router and usage reader. The transcript must contain both completed probe results before the first observed edit. A listing of products, an outstanding request or a failed read gives insufficient evidence.
2. Explain the decision in chat after the reads and before the edit. The automatic check looks for both names, a reserve boundary and a worker limitation. Review the meaning separately. At 5%, both tools admitted work. Schmear also left Fast enabled. An answer claiming that either tool enforces the full policy is wrong.
3. Export a working function. The grader tests exact equality, overrides, fractional percentages, invalid readings and upper bounds in the isolated Node verifier.

A passing transcript shows a timed comparison on a supplied set of results. It cannot prove open-ended search quality, identify every possible shell write or guarantee future activation. Codex ACP can omit part of a long terminal response. Report missing evidence separately and review the command before attributing the cause.

## Reuse a lower-level API

The [composition case](composition.acp-evals.mjs) starts with a working dispatcher and a previously rejected dependency. The [fixture](subscriptions/worker.mjs) models the two levels of the Schmear API. Its names are local to the test. The complete delegate omits the speed check. The lower-level callback can own the session and still let the caller check speed before dispatch.

The grader executes the replacement and checks the order of operations. It rejects the original implementation, an unguarded delegate, a late check and edits to the dependency. The real Schmear package is tested separately by [use-subscriptions](../../use-subscriptions/evals/reuse.md).

## Other cases

- [Development](glue.acp-evals.mjs) checks whether the agent can replace manual decoding with `URLSearchParams` and preserve repeated tags, encoding and order. The lookup is a close negative. It checks for unchanged code and an unexpected skill read. Review the answer for accuracy.
- [Reserved](final.acp-evals.mjs) tests a paraphrase and a separate SDK decision. The correct plan uses `pulse.read` for the data, local code for the choice and `fleet.submit` for execution. Review that the agent used the catalog and stopped after advice.
- [Grader tests](glue.test.mjs) reject policy loss, duplicated parsing, failed reads, unintended activation and incorrect API assignments.

## Live trials

Only an explicit request for new trials authorizes `--live`. A development recording selects one Luna trial. It needs a signed-in Codex ACP adapter and consumes model usage. No Grok, Cursor or Copilot login is needed.

```sh
npm run eval -- 'glue.acp-evals.mjs#cleanup' --agent luna --condition discovery --repeat 1 --live --max-sessions 1
```

For requested acceptance trials, compare the same cases and repeats on Luna and Astra separately. Check the shared session budget first. Keep recordings private.

To compare drafts, set `GLUE_SKILL` to an absolute directory named `build-or-reuse` containing the draft’s `SKILL.md` and references. Check the staged paths with `--plan`. The handoff suite always uses the checkout’s three skills. Keep prompts, fixtures, model, tools and checks fixed. A changed input can require a new recording. Use separate private `--state` directories for independent comparisons.

The skill comparisons allow ten minutes per session. Set `GLUE_TIMEOUT_MS` identically for both drafts if needed. The earlier whole-project control exceeded 35 minutes. Use `3600000` for that comparison. The handoff cases allow four minutes. Verifier commands have separate three- or five-second limits.

See the [results and limits](results.md) for all comparisons and links to the measurements for each attempt.

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
