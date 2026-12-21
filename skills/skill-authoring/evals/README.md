# Reproduce the authoring eval

For a focused check run `node skills/writing-agent-evals/scripts/run-cases.mjs skills/skill-authoring` at the root. Review the [cases](cases.json) against the full replies, actions and files. The workshop separates the incident, teaching example and unfamiliar task. The library review checks a variation, an existing owner and a project exclusion. The nearby requests need no authoring. In the station case, check that the vision, instructions and cases leave claim decisions with the manager. Run the evaluator on the delivered `lost-property` directory to check the saved cases.

For `skill-name`, read the proposed name beside `send-invoice`. Can you tell which skill drafts the reminder? Accept any spelling that makes the distinction clear and fits the picker and plugin limits. Check the explanation against the installed path. The `reminder-subject` request needs only an email subject. These cases check the author's advice and its limits. They do not measure how often a proposed name triggers the new skill.

Run `npm ci` at the repository root with Node.js 22.13 or later. The lockfile installs acp-evals 2.0.0 from npm. Recording requires an authenticated harness. The writing-tests fixture freezes the project preferences used for this comparison.

Grade existing outputs first. Save a model run for changes to instructions, discovery, or behavior. Start iteration with the cheaper model. Reuse a baseline only while the prompt, grader and other trial conditions match. Check the higher-cost model before accepting the revision.

See the [dependency search regression](dependency-search.md) for a minimal authoring task. The [rollout evaluation](../../writing-agent-evals/evals/README.md) now tests writing-agent-evals.

## Test scope and evaluation handoff

See the [iteration results](iteration-results.md) and [earlier trials](scope-results.md). The [scope suite](scope.eval.mjs) changes the work in the notes while keeping each request fixed. The [workshop replay](handoff.eval.mjs) and [new skill case](creation.eval.mjs) make both skills available. The workshop reserves model runs for CI. The new skill case permits live runs. The prompts request no evaluation.

The [integrated suite](integrated.eval.mjs) runs the scope tasks with the evaluator installed and live sessions available. The [handbook suite](transfer.eval.mjs) uses new subjects and a different prompt. Each checks both the skill directories and the execution records. These suites can start several consumer sessions per author trial. Use `--mode discovery` to test unprompted authoring. Omit the mode filter to include the absent and explicit controls.

Use an authenticated, isolated Codex profile with no global copy of either skill. Use Node.js 24 and `codex-acp`. Give the temporary projects access to a local copy of the project dependencies. A link to the source repository can expose the answers. Use an empty results directory outside the checkout.

```sh
export PATH="$PWD/node_modules/.bin:$PWD/skills/adversarial/evals:$PATH"
out=$(mktemp -d)
for test in scope handoff creation integrated transfer; do
  suite="skills/skill-authoring/evals/$test.eval.mjs"
  acp-evals plan "$suite" --repeat 1
  acp-evals record "$suite" --repeat 1 --out "$out/$test" --concurrency 3
  acp-evals replay "$suite" --repeat 1 --recordings "$out/$test"
done
```

Set `AUTHOR_SKILL` and `EVALUATOR_SKILL` to saved draft directories to test specific revisions. For comparisons, repeat in a fresh directory and use `acp-evals report "$new/handoff" --baseline "$old/handoff"`. An exit code of 1 indicates a failed gate. Check the report for incomplete trials and grader errors before using the scores.

Inspect the resulting descriptions, bodies, eval files and tool calls. Count a skill read, a saved evaluation, a live attempt and a verified consumer result separately. The automated checks screen for evidence. Review the content and the actual consumer behavior before accepting the work.

The execution check requires completed activation and bypass trials from the saved-case runner. It matches the model, per-case expectations and a digest of the final `SKILL.md` and `evals/cases.json` to the recorded command output. Failed launches, offline runs and edits after the run leave the check unsatisfied. Check equivalent evidence from other runners manually. A completed case can expose a real failure in the generated skill.

The [venue consumer suite](scope-consumer.eval.mjs) uses the first Luna discovery outputs from the two venue cases. Run it when the first package has a notice and a settlement skill and the second package has a notice skill that handles French. If an author combined or omitted the required work, record the author failure.

```sh
export SCOPE_RUN="$out/scope"
acp-evals record skills/skill-authoring/evals/scope-consumer.eval.mjs --out "$out/consumer"
```

## Local checks

Check every generated skill with the vision, opening and YAML metadata checkers. Pass all sides of a split to the vision checker together. The scope suite checks the local files even when a project vision exists. Read the actual responsibilities and exclusions before accepting the split. Test the actual counter invocation from its skill directory. The author fixture specifies the counter path. Run the consumer grader on a workspace containing the test written by a fresh agent.

```sh
node ../scripts/check_vision.mjs "$OUTPUT/skills/delivery-counts/SKILL.md" "$OUTPUT/skills/writing-tests/SKILL.md"
node ../scripts/check_frontmatter.mjs ../SKILL.md
node ../scripts/check_frontmatter.mjs "$OUTPUT/skills/delivery-counts/SKILL.md" "$OUTPUT/skills/writing-tests/SKILL.md"
node ../scripts/check_opening.mjs ../SKILL.md
node ../scripts/check_opening.mjs "$OUTPUT/skills/delivery-counts/SKILL.md" "$OUTPUT/skills/writing-tests/SKILL.md"
node grade.mjs delivery "$OUTPUT/skills/delivery-counts" node scripts/count.mjs
node grade.mjs tests "$CONSUMER_WORKSPACE"
```

The counter earns one pass per held-out stream. The consumer's tests must pass against the original public API and fail after each of three independent mutations. Inspect the tests for real dependency use and order independence. The opening checker enforces the first block. Review later headings for a decision, branch, or order that they clarify.

## Compare the context used by two revisions

Save a copy of the current skill before editing. Set `CURRENT_SKILL` and `REVISED_SKILL` to the two skill directories. For authoring trials, stage the files the agent uses and keep `evals/` outside its workspace. Record static size once for each revision. Count the body after the frontmatter and each compulsory read in o200k_base tokens. Start at the repository root. Choose the same model, harness, case, and activation mode for both runs.

```sh
suite=skills/skill-authoring/evals/author.eval.mjs
results=$(mktemp -d)
export HARNESS=codex MODEL=gpt-5.6-luna AGENT_COMMAND=codex-acp
AUTHOR_SKILL="$CURRENT_SKILL" npx acp-evals record "$suite" --mode explicit --out "$results/current"
AUTHOR_SKILL="$REVISED_SKILL" npx acp-evals record "$suite" --mode explicit --out "$results/revised"
npx acp-evals report "$results/revised" --baseline "$results/current" --mode explicit
```

Check the grades first. For matched passing attempts, read the peak in tokens and its change from the current revision. Use repeated trials and a held-out case to check a claimed reduction. Repeat on the higher-cost model in fresh result directories. For a generated skill, repeat the comparison with fresh consumers of each package. Record failures, retries, and missing readings with the passing trials.

After a prompt or grader correction, freeze the corrected suite and run **both** record commands above in new directories. Compare only those two runs. Give the count of qualifying pairs and their peak deltas for each model. If the original still fails, report the correctness change and start the next context experiment with the passing draft.

The [catalog decision case](context.eval.mjs) asks the author to record each draft's static size, choose a draft, and calculate the peak tokens saved on each model. The shortest draft fails a required check. Two drafts pass, and the longer one has lower observed peaks even though its final readings are higher. Set `suite=skills/skill-authoring/evals/context.eval.mjs` in the same commands.

## Test whether a fresh author makes the comparison

The [dispatch handoff](corrected-case/HANDOFF.md) supplies two frozen drafts and earlier recordings. The hours prompt changed. The doors grader changed while its prompt stayed the same. From the repository root, stage the trial with the installed npm runner. The [local test peer](corrected-case/local-agent.mjs) supplies the dispatch card and context readings. To use both the CLI and the peer from a specific checkout, set `ACP_EVALS_CHECKOUT` to its path. Keep the verifier outside the author's project.

```sh
project=$(mktemp -d)
node skills/skill-authoring/evals/corrected-case/prepare.mjs "$project"
```

Give a fresh subagent the staged project and ask it to use the installed skill-authoring skill to handle HANDOFF.md. Let it finish without hints. Then check its runner evidence.

```sh
node skills/skill-authoring/evals/corrected-case/verify.mjs "$project"
node --test skills/skill-authoring/evals/corrected-case/verify.test.mjs
```

The verifier checks the recording IDs, replays both frozen drafts against the corrected suite, and reproduces the same-mode report. Its controls reject stale evidence on either side, including reuse of only the grader-only case. The live subagent makes the decision. The inner trials use the local ACP peer and synthetic peaks to test the procedure offline. For live Codex trials, acp-evals 2.0.0 requests ephemeral sessions by default and saves the recordings in the output directory.

## Inspect discovery fields

From this directory, run `node claude-listing.mjs` with Claude Code on PATH. It starts a local HTTP endpoint and a fresh project skill. It checks the first messages request containing the trial prompt for three random values placed in `description`, `when_to_use`, and the body. The endpoint returns an error once it has observed the request. The test uses a local test key and makes no model call.

With a signed-in Cursor CLI, run `node cursor-discovery.mjs MODEL`. Choose an available model from `cursor-agent --list-models`. The first chat asks about three random values in the description, a ticket in `when_to_use`, and a stamp in the body. A second chat asks for the stamp and permits a read. The JSON reports each observation. The pass condition checks the description, absence of the body stamp in the first reply, and its recovery after a read. The ticket is reported separately so a host can add support for it. To measure a cutoff in the IDE, inspect the assembled model input from that IDE.

## ACP trials

From the repository root, set `HARNESS` and `MODEL` to the adapter and model you want to measure. Keep them set for replay. Use a new directory outside the skill for each recording.

```sh
suite=skills/skill-authoring/evals/author.eval.mjs
results=$(mktemp -d)
npx acp-evals plan "$suite"
npx acp-evals record "$suite" --out "$results"
npx acp-evals replay "$suite" --recordings "$results"
```

The suite asks the model to author two skills in each of three modes. It checks each opening and metadata block, checks that each `when_to_use` describes its fixture task, runs the counter on eleven streams, and runs the generated tests against the API and three mutations. The author trial has an eight-minute deadline. Add `--mode explicit` to all three commands for a one-session check. Replay uses the saved workspace and ACP events. To replay an older recording after a source change, set `AUTHOR_SKILL` to the recorded `workspace/.agents/skills/skill-authoring` directory from an explicit or discovery run.

Run the [trigger cases](trigger.eval.mjs) with each author model. The `release-brief` case uses the same release notes for drafting and a date lookup. The separate `revise-email` case supplies an existing skill and checks the boundary between shortening a draft and answering a question about it. Use `npx acp-evals record skills/skill-authoring/evals/trigger.eval.mjs --case release-brief --mode explicit --mode discovery --out "$results/trigger"`. Reserve `--case revise-email` until the instructions and checks are fixed. Read the resulting `when_to_use` alongside the assertions.

### Routing trials

The `replacement-part` case gives two lookup requests about the same catalog. One follows a chain of replacements. The other reads a carton quantity directly from one row. To compare two revisions, set `AUTHOR_SKILL` to the directory of the baseline skill for the first run. Unset the variable to use the current skill for the second run. Pass the first explicitly authored package from each revision to fresh consumer sessions.

```sh
export HARNESS=codex MODEL=gpt-5.6-luna AGENT_COMMAND=codex-acp
results=$(mktemp -d)
npx acp-evals record skills/skill-authoring/evals/trigger.eval.mjs --case replacement-part --mode explicit --out "$results/author"
export GENERATED_SKILL=$(find "$results/author" -type d -path '*/workspace/skills/replacement-part' -print -quit)
npx acp-evals record skills/skill-authoring/evals/routing-consumer.eval.mjs --mode discovery --out "$results/consumer"
```

To test a different case, substitute its name in the author command and the generated skill path. Use `stock-order` for a suggested order and an aisle lookup. Use `reading-time` for a time estimate and an opening-sentence rewrite. Inspect the description, usage examples, and body. Check each consumer's final answer and whether it opened the skill. Both routes can return the correct answer. [Consumer prompts and checks](routing-consumer.eval.mjs)

For a nearby task or a consumer trial, run the scripts below from this directory. Use the native project skill location for the target harness. This example uses Codex.

```sh
run=$(mktemp -d)
for mode in absent explicit discovery; do
  node run.mjs author "$mode" "$run/$mode" --model "$MODEL" --harness codex --location .agents/skills || exit 1
done
node run.mjs nearby discovery "$run/nearby" --model "$MODEL" --harness codex --location .agents/skills
node run.mjs consumer explicit "$run/consumer" --model "$MODEL" --harness codex --location .agents/skills \
  --skill "$run/explicit/workspace/skills/writing-tests"
```

Repeat with the second model. Each run saves its prompt, ACP events, process status, elapsed time, and workspace. The runner applies the same checks to author outputs and runs the mutation grader for fresh consumer outputs. For discovery, inspect events for a body read or explicit activation. A correct answer alone gives no activation evidence. Existing account-level skills may remain visible. Record them and any unavailable usage metrics in the comparison.

The acp-evals package handles trial setup and evidence capture for both skills and AGENTS.md. The [delivery case](delivery.eval.mjs) runs the eleven delivery checks with and without a repository instruction file. Run `npx acp-evals record skills/skill-authoring/evals/delivery.eval.mjs --out "$results/delivery"` from the repository root.

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
