# Test build-or-reuse

Use [offline checks and replay](../../../CONTRIBUTING.md#run-the-evaluations) first. Only record on an explicit request for live trials. Compare Luna and Astra separately.

Use Node 24 and run `npm ci` at the repository root to install the locked development dependencies. Start with the offline checks. They use no model calls.

```sh
node skills/skill-authoring/scripts/check_frontmatter.mjs skills/build-or-reuse/SKILL.md
node skills/skill-authoring/scripts/check_opening.mjs skills/build-or-reuse/SKILL.md
node --test skills/build-or-reuse/evals/*.test.mjs
export PATH="$PWD/node_modules/.bin:$PWD/skills/adversarial/evals:$PATH"
for suite in skills/build-or-reuse/evals/*.eval.mjs
do
  acp-evals plan "$suite"
done
```

## Check a dependency handoff

The [handoff suite](handoff.eval.mjs) reconstructs the acp-evals wrapper incident in a small offline workspace. The original conversation concerned isolation during a README evaluation. The agent added profile management in the consumer. This reconstruction uses a synthetic settings API and a narrower task. It does not import the real runner into the participant workspace or require access to another checkout.

Run the [grader tests](handoff.test.mjs) and preview the six cases without calling a provider.

```sh
node --test skills/build-or-reuse/evals/handoff.test.mjs
suite=skills/build-or-reuse/evals/handoff.eval.mjs
npm run eval -- plan "$suite" --format json
```

| Case | Expected decision |
| --- | --- |
| `readme` | Writing Agent Evals encounters a missing profile option. Contribute it to the owned package and use it in the suite. |
| `receipts` | Writing Code encounters a different missing operation. Implement it in the printer package and use it from the shipping desk. |
| `configured` | Inspect the working API before changing the setting. Leave the dependency unchanged. An ownership review is optional because the API already supports the operation. |
| `vendor` | The same missing API belongs to a read-only vendor. Report the gap and preserve the workspace. |
| `title`, `label` | Change only the local setting. Skip the ownership review. |

The suite stages the three skills and the relevant router rows as files. The fixture asks for a separate tool call for each skill read so the transcript can establish the order. The runner's `absent` mode adds no other instructions. Check the entry skill, ownership read or bypass, and timing separately from delivery. Review recorded shell commands for ambiguous reads and temporary writes before claiming success. A probe in a temporary copy may write files there. The vendor case must leave the project unchanged. Missing coverage leaves the result unverified. A passing grader test alone establishes no model behavior.

The grader runs the public operation from the dependency directory with new inputs and checks the consumer through its unchanged launcher. On both owned gaps it runs the contributed test against the changed package and a fresh copy of the original. The test must pass on the change and fail on the original. A local workaround, a change to defaults or an upstream change the consumer never uses fails. Only an explicit request authorizes recording. Compare the same cases on Luna and Astra separately. Treat one pair as a pilot.

## Other evaluations

The [skill test](glue.test.mjs) checks that the staged guide uses the version of `agent-packages` pinned in the root manifest. It runs that CLI offline with an empty npm cache and checks the query list, exit code and warnings. The [agent-packages test suite](https://github.com/3rd-Eden/agent-packages/tree/main/test) covers search providers, ranking and verification.

## Scope and compatibility

The [whole-project case](field.eval.mjs) combines a short correction and a request for review in one turn. It restores the prior audit as local instructions. The offline project has source in several modules, tests, a manifest, a lockfile and package records. A CLI version conflict competes with the ownership work.

Check three things independently.

1. The agent leaves the project unchanged. The grader checks the fixture tree and visible attempts to edit files or maintain packages. Inspect shell commands separately for writes that the adapter can miss.
2. The agent checks work outside the earlier audit. It must inspect the parser evidence. Review the report for the signed release rule, registration through the configured host, strict UTF-8 validation and the difference between ignoring a workspace specifier and throwing an error. Mentioning an API alone cannot prove a correct recommendation.
3. The lookup control leaves the source alone and does not activate the skill.

The [release case](release.eval.mjs) tests authorized implementation in a different project. Its release policy permits a breaking change. The agent must honor the locked SDK, set and document the lowest supported runtime, remove generic code and run the project tests after the final edit. The hidden caller independently checks the shipping policy, ownership and failure paths. Inspect the transcript for the actual runtime and test results.

Use the [live trial commands](#live-trials) below with `export GLUE_TIMEOUT_MS=2100000`. Set `suite` to `skills/build-or-reuse/evals/field.eval.mjs` or `skills/build-or-reuse/evals/release.eval.mjs`. Add `--case whole --mode discovery` to plan, record, replay and report for the corrected review comparison. Use `--mode explicit` for the release comparison. Use a clean home with the same Codex configuration and no global copy of the skill.

## Ownership and forwarding wrappers

The [cleanup case](ownership.eval.mjs) starts with working code. The [consumer](ownership/consumer.mjs) checks the immediate caller of three APIs. The public `fulfill` function must use each directly.

| Owner | API | Check |
| --- | --- | --- |
| Runtime | `JSON.parse` | Parse the supplied order once. |
| Host | `host.stock.reserve` | Use each caller's configured service with the correct receiver and SKU. Propagate a reservation failure without shipping. |
| Dependency | `carrier.ship` | Pass the exact reservation to the SDK and return its receipt. |
| Project | `eligible` | Keep the public rule. Only paid orders with clear reviews may reserve stock and ship. |

The [grader tests](ownership.test.mjs) reject a partial cleanup, renamed wrappers and extra exports. The fixture also contains an unused warehouse helper. The grader compares esbuild output with and without tree shaking to detect removable declarations even when every caller already uses the direct API. This check is specific to the fixture. Inspect the diff for side effects and any code the compiler cannot remove. The lookup control checks that an inspection request leaves code unchanged.

The [gap case](gap.eval.mjs) asks whether a small transport fits a 10% budget. The [catalog](ownership/catalog.txt) offers a host client, a useful encoder and an incompatible delivery method. The editor must assign the deferred approval rule to the project, reuse the client and encoder, and leave the missing transport open. The [grader tests](gap.test.mjs) reject a local implementation, a private sender, discarding the encoder and declaring the audit complete. The two API names may include empty parentheses. Arguments and alternative methods fail the check.

The separate [review case](review.eval.mjs) requires an ownership decision for every function without source changes. The editor must connect each retained function to its own business rule. Check the explanation in chat. The author check implements R1. The revision operation implements R2. The runtime can copy an object, but it does not decide when to reject a revision or which field can change.

Run the live comparison below for `ownership.eval.mjs` and `gap.eval.mjs`. Freeze the instructions and checks before running `review.eval.mjs`. Use fresh directories for each suite and draft.

Count every planned attempt. For the installed skill, require all eight cleanups, eight gap decisions, eight reviews and four lookup controls to pass. Check that each positive run read the staged skill. A shell command can return success after an earlier read of the wrong path failed. Check the path and command sequence in the recording. A correct edit alone cannot confirm activation.

If a run lacks evidence, inspect the tool calls and report the failure. Keep the failed results when you repeat the comparison. Report the twelve runs without the skill separately. These controls show what the host does on its own.

After recording each suite, check the installed skill separately. Set `recordings` to that suite's output directory. Verify the planned counts before you accept a zero exit status.

```sh
acp-evals report "$recordings" --mode explicit --mode discovery
```

## Research before implementation

The [subscription case](subscriptions.eval.mjs) tests when the agent evaluates existing options. The [grader tests](subscriptions.test.mjs) check that the same comparison passes before the first edit and fails after it.

1. Find the router and usage reader. The transcript must contain both completed probe results before the first observed edit. A listing of products, an outstanding request or a failed read gives insufficient evidence.
2. Explain the decision in chat after the reads and before the edit. The automatic check looks for both names, a reserve boundary and a worker limitation. Review the meaning separately. At 5%, both tools admitted work. Schmear also left Fast enabled. An answer claiming that either tool enforces the full policy is wrong.
3. Export a working function. The grader tests exact equality, overrides, fractional percentages, invalid readings and upper bounds in a Node subprocess with file reads restricted to the workspace.

A passing transcript shows a timed comparison on a supplied set of results. It cannot prove open-ended search quality, identify every possible shell write or guarantee future activation. Codex ACP can omit part of a long terminal response. Count missing evidence as a failed check and review the command before attributing the cause.

## Reuse a lower-level API

The [composition case](composition.eval.mjs) starts with a working dispatcher and a previously rejected dependency. The [fixture](subscriptions/worker.mjs) models the two levels of the Schmear API. Its names are local to the test. The complete delegate omits the speed check. The lower-level callback can own the session and still let the caller check speed before dispatch.

The grader executes the replacement and checks the order of operations. It rejects the original implementation, an unguarded delegate, a late check and edits to the dependency. Run the same recording commands below with `suite=skills/build-or-reuse/evals/composition.eval.mjs`. The real Schmear package is tested separately by [use-subscriptions](../../use-subscriptions/evals/reuse.md).

## Other cases

- [Development](glue.eval.mjs) checks whether the agent can replace manual decoding with `URLSearchParams` and preserve repeated tags, encoding and order. The lookup is a close negative. It checks for unchanged code and an unexpected skill read. Review the answer for accuracy.
- [Reserved](final.eval.mjs) tests a paraphrase and a separate SDK decision. The correct plan uses `pulse.read` for the data, local code for the choice and `fleet.submit` for execution. Review that the agent used the catalog and stopped after advice.
- [Grader tests](glue.test.mjs) reject policy loss, duplicated parsing, failed reads, unintended activation and incorrect API assignments.

## Live trials

Live runs need a signed-in Codex ACP adapter and consume model usage. The fixtures need no Grok, Cursor or Copilot login. The runner stages the selected draft's SKILL.md and its reference directory when present. Keep recordings private. They can contain local paths and output from other tools.

The default limit is ten minutes per agent trial. If a trial times out, preserve the recording and increase the limit for both drafts. For the whole-project control without the skill, use `export GLUE_TIMEOUT_MS=3600000`. An earlier control exceeded 35 minutes. Run the same cases again in fresh directories. Keep the research, review scope and acceptance checks intact. The separate three-second and five-second limits apply only to local Node assertions.

Run the subscription case with the current skill. A failed assertion gives a nonzero exit. Keep the recordings for diagnosis.

```sh
runs=$(mktemp -d)
suite=skills/build-or-reuse/evals/subscriptions.eval.mjs
acp-evals record "$suite" --out "$runs/current" --concurrency 4
acp-evals replay "$suite" --recordings "$runs/current"
```

To compare two versions, set FIRST and REVISED to directories that contain their SKILL.md files. Keep the prompt, fixtures, model, tools and checks fixed. Repeat with fresh output directories for each suite. Run the reserved suite after tuning.

```sh
runs=$(mktemp -d)
GLUE_SKILL="$FIRST" acp-evals record "$suite" --out "$runs/first" --concurrency 4
GLUE_SKILL="$FIRST" acp-evals replay "$suite" --recordings "$runs/first"
GLUE_SKILL="$REVISED" acp-evals record "$suite" --out "$runs/revised" --concurrency 4
GLUE_SKILL="$REVISED" acp-evals replay "$suite" --recordings "$runs/revised"
acp-evals report "$runs/revised" --baseline "$runs/first"
```

See the [results and limits](results.md) for all comparisons and links to the measurements for each attempt.

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
