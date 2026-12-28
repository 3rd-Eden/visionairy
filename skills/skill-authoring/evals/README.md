# Reproduce the authoring eval

Use [offline checks and replay](../../../CONTRIBUTING.md#run-the-evaluations) from the repository root with Node.js 24 and acp-evals v3 installed.

```sh
node --test 'skills/skill-authoring/evals/**/*.test.mjs'
npm run eval -- skills/skill-authoring/evals/ --plan
npm run eval -- skills/skill-authoring/evals/cases.acp-evals.mjs --matrix
```

The [discovery suite](cases.acp-evals.mjs) declares each request, its inputs and its scores. It stages the frontmatter checker with its YAML parser so authors can run it offline. It leaves out the checkout README and artwork. The tests include a local ACP peer. The plan counts sessions and prompts. Replay needs matching v3 recordings. A missing recording leaves activation, bypass and task success unverified. Report those three outcomes separately for Luna and Astra. A failed absent control counts toward the v3 exit status.

Only record on an explicit request for live trials. Preview the exact selection first. For example, `npm run eval -- '#editor:' --condition discovery --repeat 1 --plan` previews a pair. Limit development to `--agent luna`. For an authorized pair replace `--plan` with `--live --max-sessions 2` within the shared allowance. Use an isolated, authenticated Codex profile and check that no global skills or answer files reach the trial. Keep recordings and bundles private.

## Review a skill

Read the replies, actions and files. In the workshop, distinguish the incident, teaching example and unfamiliar task. Check that the release of a patch alone cannot close a report. The library desk can translate notices. Accounts calculates fees and the municipal portal collects them. In the station case, check that the public list shows the item types and date, hides serial numbers and leaves claims to the manager.

For `configured-project`, the `author.trail` verifier checks the submitted suite with the `desk` alias supplied by CI. Inspect the map fixture and the scores. The status lookup needs the date and closure from the map. A request to reopen Pine Loop goes directly to a ranger. A correct answer on the wrong route must still fail the routing check. Confirm the notes and answer key stay private.

For `skill-name`, read the proposed name beside `send-invoice`. Can you tell which skill drafts the reminder? Accept any spelling that makes the distinction clear and fits the picker and plugin limits. Check the explanation against the installed path. The `reminder-subject` request needs only an email subject. Check actual routing in separate consumer trials.

In `offline-edit`, check that each invoice total keeps its currency and the agent reports only the checks it ran. In `mid-task-handoff`, require clearance before packing an affected order. A denial must hold the order. The domestic comparison should finish without customs.

See the [dependency search regression](dependency-search.md), [rollout evaluation](../../writing-agent-evals/evals/README.md), [iteration results](iteration-results.md) and [earlier trials](scope-results.md). The historical reports describe earlier runners.

## Scope and evaluation handoff

The [scope suite](scope.acp-evals.mjs) changes the work in the notes while keeping each request fixed. The [integrated suite](integrated.acp-evals.mjs) repeats the decisions with Writing Agent Evals installed. The [handbook suite](transfer.acp-evals.mjs) changes the subject and prompt. In these suites and the [trigger cases](trigger.acp-evals.mjs), the installed frontmatter checker includes its YAML parser. Absent controls omit the checker.

The [workshop replay](handoff.acp-evals.mjs) checks the worked example, diagram and CI suite. It shares the `author.suites` verifier with the [new skill case](creation.acp-evals.mjs), station, handbook and integrated trials. The author receives a [pair of requests and sample results](acceptance.mjs) in `acceptance.md`. The submitted suite must keep that file and the answers private. The v3 CLI plans the entries under each skill’s `evals/` directory in Docker. The verifier checks the expected replies and files on both routes and rejects unrelated answers. Split skills need opposite routes for the same pair. A silent trace cannot establish bypass.

Check the verifier results separately from the agent's actions. Reuse matching verification receipts. When the receipt is missing, the submitted suite stays unverified until an authorized [Docker check](#check-generated-code). Even a plan imports the submitted code. Never load a submission on the grader host.

```sh
for test in scope handoff creation integrated transfer; do
  npm run eval -- "skills/skill-authoring/evals/$test.acp-evals.mjs" --repeat 1 --condition discovery --plan
done
```

Omit the condition to include absent and explicit controls. Use absolute, symlink-free `AUTHOR_SKILL` and `EVALUATOR_SKILL` directories to test saved drafts with the same public resources. For a split, check that each skill owns its own vision. Pass both paths to the vision checker together.

```sh
node skills/skill-authoring/scripts/check_vision.mjs "$OUTPUT/skills/delivery-counts/SKILL.md" "$OUTPUT/skills/writing-tests/SKILL.md"
node skills/skill-authoring/scripts/check_frontmatter.mjs "$OUTPUT/skills/delivery-counts/SKILL.md" "$OUTPUT/skills/writing-tests/SKILL.md"
node skills/skill-authoring/scripts/check_opening.mjs "$OUTPUT/skills/delivery-counts/SKILL.md" "$OUTPUT/skills/writing-tests/SKILL.md"
```

## Check generated code

The [author task](author.acp-evals.mjs) gives each model eight minutes to create two skills, a counter and a test. It checks each opening, metadata block and trigger. The [delivery case](delivery.acp-evals.mjs) uses the same eleven streams with and without a repository instruction file. The [verifiers](verifiers.mjs) test the submitted lookup tests against the original API and three mutations. Review the tests for real dependency use and order independence.

Preview with `npm run eval -- skills/skill-authoring/evals/author.acp-evals.mjs --plan`. To authorize verification of saved outputs, replace `--plan` with `--verify`. The runner needs local Docker and its pinned image (see `node_modules/acp-evals/docs/reference.md`). Without an existing receipt or explicit verification the process result stays unverified. Never execute submitted code on the grader host. To exercise the verifier with controlled local fixtures, run `ACP_EVALS_TEST_DOCKER=1 node --test skills/skill-authoring/evals/verifiers.test.mjs`.

## Compare two revisions

Keep the same model, case, condition and repeat. Save the original first. Check each draft's body after frontmatter and its compulsory reads in o200k_base tokens. Replay changed scores on compatible recordings. Changed prompts, skill inputs or model settings need new evidence. For an authorized comparison after a correction, freeze the corrected suite and use fresh attempts for both drafts. Keep the two sets of matching recordings in separate state directories. Review exports privately.

```sh
suite=skills/skill-authoring/evals/author.acp-evals.mjs
AUTHOR_SKILL="$CURRENT_SKILL" npm run eval -- "$suite" --condition explicit --plan
AUTHOR_SKILL="$REVISED_SKILL" npm run eval -- "$suite" --condition explicit --plan
npx acp-evals compare "$BEFORE_BUNDLE" "$AFTER_BUNDLE" --format json
```

Compare only matched passing attempts. Check confirmed models and report peak context differences, pair counts, missing readings and failures. Repeat on a held-out task. The [catalog decision case](context.acp-evals.mjs) asks for static sizes, a draft choice and savings on both models. The shortest draft fails a required check. The longer passing draft has lower peaks despite higher final readings.

## Test reviewed outputs with fresh consumers

Read the [trigger prompts](trigger.acp-evals.mjs) and compare the reported triggers with the actual requests. Reserve `revise-email` until the release drafting and date lookup checks are fixed. Review the whole generated directory before supplying its absolute path. Use `realpath` to resolve parent symlinks, including macOS temporary paths. Use the first explicit author output for each revision. The [routing consumers](routing-consumer.mjs) check both the answer and the read. Set `GENERATED_SKILL` to a directory named `replacement-part`, `stock-order`, `reading-time` or `writing-tests`. These conditional cases appear under the trigger entry only when supplied.

```sh
GENERATED_SKILL="$OUTPUT/skills/replacement-part" npm run eval -- '#replacement:' --plan
GENERATED_SKILL="$OUTPUT/skills/replacement-part" npm run eval -- '#carton:' --plan
GENERATED_SKILL="$OUTPUT/skills/writing-tests" npm run eval -- '#consumer:' --condition explicit --agent luna --plan
```

For `stock-order` select `#order:` and `#aisle:`. For `reading-time` select `#estimate:` and `#opening:`. Repeat the writing-tests check with Astra and its own author output. For other nearby requests use the bypass cases in the [discovery suite](cases.acp-evals.mjs).

For the [venue trials](scope-consumer.mjs) review Luna's first discovery outputs from `desk-a` and `desk-b`. Supply the first venue's two skill directories together. The second venue needs one notice skill that also handles French. Record an author failure if the required package is missing. These optional scenarios appear under the scope entry.

```sh
NOTICE_SKILL="$NOTICE" SETTLEMENT_SKILL="$SETTLEMENT" npm run eval -- '#notice:' --plan
NOTICE_SKILL="$NOTICE" SETTLEMENT_SKILL="$SETTLEMENT" npm run eval -- '#settlement:' --plan
FRENCH_SKILL="$FRENCH" npm run eval -- '#french:' --plan
```

## Test the correction procedure offline

The [dispatch handoff](corrected-case/HANDOFF.md) uses a separate v3 project. The hours prompt changed. The doors grader changed. Both fixtures use a [local ACP peer](corrected-case/local-agent.mjs) with synthetic peaks. Run `node --test skills/skill-authoring/evals/corrected-case/verify.test.mjs` to check the full procedure and both stale controls.

For a separate authorized author study, give the author only the handoff and project inputs. Keep the verifier outside the project. These commands create the old recordings using only the two local peers.

```sh
fixture=skills/skill-authoring/evals/corrected-case
project=$(mktemp -d)
cp -R "$fixture"/drafts "$fixture"/HANDOFF.md "$fixture"/acp-evals.config.mjs "$fixture"/dispatch.acp-evals.mjs "$fixture"/local-agent.mjs "$fixture"/*.json "$project"
ln -s "$PWD/node_modules" "$project/node_modules"
mkdir "$project/history"
(
  cd "$project" || exit 1
  for draft in current proposed; do
    DRAFT="$draft" EDITION=prior ./node_modules/.bin/acp-evals --state "prior-$draft" --live --max-sessions 8
    DRAFT="$draft" EDITION=prior ./node_modules/.bin/acp-evals export --state "prior-$draft" --out "history/$draft.acp-bundle"
  done
)
```

Ask a fresh author with Skill Authoring installed to handle `HANDOFF.md`. Check the decision and run `node "$fixture/verify.mjs" "$project"` only after reviewing the project for changes. The verifier replays the two bundles, rejects prior recordings and reproduces all eight matched pairs.

## Inspect discovery fields

Run `node skills/skill-authoring/evals/claude-listing.mjs` with Claude Code on PATH to inspect the first local request for markers in the description, usage guidance and body. Its local endpoint returns an error and makes no model call.

The [Cursor suite](cursor/catalog.acp-evals.mjs) uses the Cursor ACP adapter and the standard `.agents/skills/catalog-calibration` installation. It tests the shared skill location. Cursor’s private catalog and IDE startup are separate host checks. Preview it with `npm run eval -- --cwd skills/skill-authoring/evals/cursor --plan`. Remove `--plan` for offline replay. The listing trial requires the three description values, zero tool calls and no body stamp. The ticket is a separate measurement. The body trial requires an observed read and the stamp. The fixture values stay fixed so the same recordings can be replayed. Only record on an explicit request. Select one case at a time for the two-model budget. The ACP adapter cannot show the IDE’s assembled model input.

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
