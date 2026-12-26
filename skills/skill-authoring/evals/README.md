# Reproduce the authoring eval

Use [offline checks and replay](../../../CONTRIBUTING.md#run-the-evaluations) from the repository root with Node.js 24 and acp-evals v3 installed.

```sh
node skills/writing-agent-evals/scripts/run-cases.mjs skills/skill-authoring
node --test 'skills/skill-authoring/evals/**/*.test.mjs'
npm run eval -- skills/skill-authoring/evals/ --plan
npm run eval -- skills/skill-authoring/evals/cases.acp-evals.mjs --matrix
```

The validator checks the [case list](cases.json). The tests include a local ACP peer. The plan counts sessions and prompts. Replay needs matching v3 recordings. A missing recording leaves activation, bypass and task success unverified. Report those three outcomes separately for Luna and Astra. A failed absent control counts toward the v3 exit status.

Only record on an explicit request for live trials. Preview the exact selection first. For example, `npm run eval -- '#editor:' --condition discovery --repeat 1 --plan` previews a pair. Limit development to `--agent luna`. For an authorized pair replace `--plan` with `--live --max-sessions 2` within the shared allowance. Use an isolated, authenticated Codex profile and check that no global skills or answer files reach the trial. Keep recordings and bundles private.

## Review a skill

Read the replies, actions and files beside the expected outcomes. In the workshop, distinguish the incident, teaching example and unfamiliar task. The library review checks a variation, an existing owner and a project exclusion. In the station case, check that the vision, instructions and cases leave claim decisions with the manager. Run the validator on the delivered `lost-property` directory.

For `skill-name`, read the proposed name beside `send-invoice`. Can you tell which skill drafts the reminder? Accept any spelling that makes the distinction clear and fits the picker and plugin limits. Check the explanation against the installed path. The `reminder-subject` request needs only an email subject. Check actual routing in separate consumer trials.

See the [dependency search regression](dependency-search.md), [rollout evaluation](../../writing-agent-evals/evals/README.md), [iteration results](iteration-results.md) and [earlier trials](scope-results.md). The historical reports describe earlier runners.

## Scope and evaluation handoff

The [scope suite](scope.acp-evals.mjs) changes the work in the notes while keeping each request fixed. The [integrated suite](integrated.acp-evals.mjs) repeats the decisions with Writing Agent Evals installed. The [handbook suite](transfer.acp-evals.mjs) changes the subject and prompt. In these suites and the [trigger cases](trigger.acp-evals.mjs), the installed frontmatter checker includes its YAML parser. Absent controls omit the checker.

The [workshop replay](handoff.acp-evals.mjs) checks the worked example, diagram and CI cases. The [new skill case](creation.acp-evals.mjs), handbook and integrated suites also check the offline validator receipt against the final instructions and saved cases. A nested recording attempt fails that check. Inspect skill reads, saved cases and verified consumer outcomes separately. A silent trace cannot establish bypass.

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

For `stock-order` select `#order:` and `#aisle:`. For `reading-time` select `#estimate:` and `#opening:`. Repeat the writing-tests check with Astra and its own author output. For other nearby requests use the bypass cases in `cases.json`. The old `nearby.txt` invocation lacked a prompt.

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

The separate native Cursor study requires explicit authorization for live trials and both model IDs on a signed-in Cursor CLI. Only then run `node skills/skill-authoring/evals/cursor-discovery.mjs --record`. This study uses Cursor's native listing and read events outside ACP budgets. Check for description markers without tools, absence of the body stamp, then recovery of the stamp after a read. The usage ticket is reported separately. To measure a cutoff in the IDE, inspect its assembled model input.

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
