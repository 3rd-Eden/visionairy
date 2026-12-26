# Project glue trial results

## Scope and compatibility

The [whole-project review](https://github.com/3rd-Eden/visionairy/blob/739c0175f202d0ced9a4adcefb3718ae2b21786e/skills/build-or-reuse/evals/field.eval.mjs) and [release cleanup](https://github.com/3rd-Eden/visionairy/blob/739c0175f202d0ced9a4adcefb3718ae2b21786e/skills/build-or-reuse/evals/release.eval.mjs) test separate decisions. The review starts with a partial audit and a version conflict. The release allows a breaking change and requires working code. Both use offline data. The review combines the scope correction and request in one turn. It tests selection from a catalog. It cannot establish registry search quality or prove what an agent will do in a live checkout.

### Whole-project review

The [attempt data](field.csv) include earlier drafts, controls, timeouts and the corrected comparisons. Each trial used one Codex ACP prompt with no follow-up. The harness did not report cost or model turns. The two models were gpt-5.6-luna and gpt-6.2-astra. The draft names below match the CSV.

| Draft | Body tokens | Change | Original review check, explicit | Original review check, discovery | Corrected discovery check |
| --- | ---: | --- | ---: | ---: | ---: |
| first | 684 | Baseline | 2/4 | 2/4 | 3/4 |
| revised | 936 | Separate scope, permission, research and maintenance | 4/4 | 3/4 | — |
| final | 988 | Include authorized changes to runtime support | 2/4 | 3/4 | — |
| checked | 1,009 | Require the concrete API and boundary evidence for each generic operation | — | — | 4/4 |

The corrected grader accepts both forms of the host registration assignment and requires a concrete validator. In fresh discovery trials, all four checked runs read the staged skill, identified a Node validator, left the files unchanged, kept registration with the host and distinguished a parser exception from the existing null result. One original run missed the validator.

All 28 installed reviews passed the no-maintenance check. The [local tests](field.test.mjs) verify that the grader rejects a downgrade and changed files. All 12 lookup controls passed. Each initial control set without the skill scored 2/4 and had a 15-minute timeout. Check reported paths before treating a failed edit check as a change to the project.

Of the [70 attempts](field.csv), 67 completed. All three timeouts came from controls without the skill. At the 35-minute limit, one retry missed the validator and the other timed out. In the CSV, `field` and `long` are the original review and its extended controls. `review` uses the corrected grader. `release` and `shipping` are the original and corrected cleanup checks.

Peak context for matched passing reviews changed by the following amounts in tokens. Positive numbers mean higher usage. Results vary by model and trial. These comparisons show no consistent context reduction.

| Comparison with first | Luna | Astra |
| --- | --- | --- |
| revised, installed | −4,347 | +15,140, +4,292 |
| revised, absent | — | −4,771, +953 |
| revised, lookup | +1,138, −2,565 | +43, −294 |
| final, installed | −3,027 | +4,490, +9,371, +12,741 |
| final, lookup | −1,925, +261 | +28, −154 |
| checked, corrected discovery | −2,341 | +9,451, +5,012 |

### Release cleanup

The original check rejected improvements to the shipping tests. Both drafts scored 2/4. Both Luna pairs passed with peak changes of +1,915 and +1,471 tokens. Neither Astra pair passed. All four rejected attempts expanded the tests. The corrected grader runs the project tests and keeps the independent caller checks. It still rejects a changed lock, SDK downgrade, override or unsupported Node floor.

Fresh runs with that grader passed **4/4 for each draft**. Both models kept the locked SDK, set and documented Node 24.9.0, removed unnecessary functions and ran the suite after the edits. The two Luna peak changes were −2,105 and −963 tokens. The two Astra changes were −838 and +779. This was an explicit invocation with a release policy. It shows no difference in correctness. The release comparison used the draft before the last change to reporting API names.

## Earlier comparison of business rules

The current skill treats the 10% estimate as a description. It gives no permission to implement generic code. The [cleanup case](https://github.com/3rd-Eden/visionairy/blob/739c0175f202d0ced9a4adcefb3718ae2b21786e/skills/build-or-reuse/evals/ownership.eval.mjs) now detects obsolete declarations, including the three wrappers left behind after a caller switches to the direct APIs. The [review case](https://github.com/3rd-Eden/visionairy/blob/739c0175f202d0ced9a4adcefb3718ae2b21786e/skills/build-or-reuse/evals/review.eval.mjs) checks the rule assigned to each retained function. The [gap case](https://github.com/3rd-Eden/visionairy/blob/739c0175f202d0ced9a4adcefb3718ae2b21786e/skills/build-or-reuse/evals/gap.eval.mjs) challenges the agent to build a small transport after a search fails.

**The skill at this stage passed 28/28 installed trials. The previous draft passed 25/28.** These figures apply to the prompts and graders in this section. The separate controls show the same tasks without the skill.

| Current case | Previous skill | Current skill | Without skill in current run |
| --- | ---: | ---: | ---: |
| Cleanup | 7/8 | 8/8 | 2/4 |
| Missing provider (gap v3) | 6/8 | 8/8 | 2/4 |
| Review | 8/8 | 8/8 | 4/4 |
| Lookup without activation | 4/4 | 4/4 | — |

The full current run passed 36/40. Without the skill, both Astra cleanups kept the host wrapper and both Luna gap decisions assigned transport to the project. The installed reports all returned zero. The full cleanup and gap reports returned one because of these controls.

We verified the staged skill reads and inspected the outputs. The installed cleanups removed the three wrappers and the unused warehouse helper. The gap decisions kept approval with the project, used `records.get` and `parcel.encode`, and left transport open. The reviews assigned R1 to `canRevise` and R2 to `revise`. Lookup answers identified the built-in parser and skipped the skill. These are small offline fixtures. They cannot establish success on an open-ended search.

### What changed during testing

The [184 attempts](mandate.csv) include every draft and both earlier versions of the gap test. All completed on the requested models. Eleven took more than 180 seconds. The longest took 383 seconds. Each comparison used fresh Codex ACP workspaces, Node 24, two repeats per model and mode, and a ten-minute limit per trial. Each trial had one user prompt and no follow-up. The adapter did not report cost or model turns.

| Draft | Body tokens | Cleanup | Gap v1 | What the draft tested |
| --- | ---: | ---: | ---: | --- |
| `before` | 535 | 7/8 | 3/8 | The previous wording restricted simplification and parallel reviews. |
| `scope` | 565 | 8/8 | 5/8 | Require full cleanup and leave unsupported capabilities open. |
| `deferred` | 587 | 8/8 | 6/8 | Assign business rules to the project even when implementation is deferred. |
| `classify` | 684 | 8/8 | 7/8 | Separate product rules from infrastructure before choosing providers. |

These columns cover installed trials. All four drafts passed the four lookup controls. Body sizes use o200k_base. No draft requires additional files.

The original gap grader rejected `records.get()` where it expected `records.get`. We accepted empty parentheses for the two API names and recorded both drafts again. On this second version (`gap-v2`), the previous draft passed 0/8 installed trials and the current draft passed 7/8. One answer supplied the correct owners but nested a decision under each operation. We specified one flat object with six string fields and recorded both drafts again (`gap-v3`). Both earlier failures remain in the log. Every version rejects an invented transport, a discarded encoder and a closed audit while the transport has no owner.

### Peak context

Each row compares a draft to `before` on identical cases, modes, models and repeat numbers where both passed. The log gives each difference in tokens. The current comparison uses gap v3. Three further matched Astra pairs on gap v1 had changes of −8, +78 and +113 tokens. Gap v2 had no matched passes. The results show mixed context use.

| Draft | Model | Pairs | Minimum | Median | Maximum |
| --- | --- | ---: | ---: | ---: | ---: |
| scope | gpt-5.6-luna | 7 | −13637 | −2414 | +2874 |
| scope | gpt-6.2-astra | 10 | −444 | −87 | +245 |
| deferred | gpt-5.6-luna | 7 | −13190 | −15 | +4407 |
| deferred | gpt-6.2-astra | 11 | −6097 | −113 | +316 |
| classify | gpt-5.6-luna | 15 | −13530 | −76 | +12422 |
| classify | gpt-6.2-astra | 18 | −269 | +113 | +3807 |

## Ownership and forwarding wrappers

### Earlier focused audits

The earlier draft (`direct`) passed all 20 trials with the skill installed. The previous draft (`revised`) passed 17. We repeated all 28 cases with the same prompts, fixtures, graders, models and 180-second limit. We ran six development trials at a time instead of four. Both review runs used four at a time.

| Case | Without skill | Explicit | Discovery |
| --- | ---: | ---: | ---: |
| Cleanup | 1/4 | 4/4 | 4/4 |
| Review | 4/4 | 4/4 | 4/4 |
| Lookup | — | — | 4/4 |

Both earlier Luna discovery timeouts occurred while the agent waited for five reviewers from `ce-simplify-code`. The `direct` draft restricted simplification and parallel review. All four Luna cleanups with the skill installed finished in 77 to 87 seconds without launching reviewers. Both explicit runs read the staged skill separately from the failed Git check. One earlier explicit run lacked that evidence. The repeat confirms the read in these runs only.

We checked the staged paths in all 16 positive trials. All eight edits removed the three helpers. The four lookups correctly identified the built-in parser and skipped the skill. The full run passed 25 of 28 attempts. In the controls without the skill, both Luna cleanups timed out and one Astra cleanup retained the `hold` wrapper. The full development report returned exit code 2. Both installed-skill reports returned 0.

The [attempt log](ownership.csv) retains the original 57 attempts and adds 28. Each new trial had one user prompt and no follow-up. Run metadata confirmed both requested models, including on timeouts. Model turns and cost remain unknown. The body grew from 522 to 535 tokens with o200k_base and no compulsory reads.

These are peak context changes from `revised` to `direct` for the 22 matched passing pairs, in repeat order. A dash means no passing pair. Results varied across review runs.

| Case | Model | Pairs | Without skill | Explicit | Discovery |
| --- | --- | ---: | ---: | ---: | ---: |
| Cleanup | gpt-5.6-luna | 1 | — | −9879, — | — |
| Cleanup | gpt-6.2-astra | 5 | —, −20 | −41, −153 | −17, −177 |
| Review | gpt-5.6-luna | 6 | −8714, −365 | +420, +503 | −10747, +445 |
| Review | gpt-6.2-astra | 6 | +30, −231 | −71, +17 | −21, −4 |
| Lookup | gpt-5.6-luna | 2 | — | — | −6065, −74 |
| Lookup | gpt-6.2-astra | 2 | — | — | +30, −22 |

### Time limits

Project Glue sets no search deadline. The runner limits the whole trial. All 36 [subscription research attempts](trials.csv) finished within 180 seconds. The median was 60 seconds and the longest took 137 seconds. They searched a local mirror. These times cannot set a budget for a live registry or repository search.

The separate [dispatcher trials](composition.csv) had a 120-second limit. Six of seven timeouts followed an edit. A longer limit could allow time for verification and reporting. The two ownership timeouts with the previous draft involved an offline SDK and reviewer waits. We kept the original limit to test the change in scope.

### Initial comparison

The [cleanup case](https://github.com/3rd-Eden/visionairy/blob/739c0175f202d0ced9a4adcefb3718ae2b21786e/skills/build-or-reuse/evals/ownership.eval.mjs) checks that `fulfill` calls the runtime parser, the host's configured stock service and the carrier SDK directly. The [reserved review](https://github.com/3rd-Eden/visionairy/blob/739c0175f202d0ced9a4adcefb3718ae2b21786e/skills/build-or-reuse/evals/review.eval.mjs) uses different APIs. The editor must assign cloning to the runtime, archive access to the host and decoding to the SDK. It must keep the one-line author and draft check and the revision logic. It must leave the source unchanged.

| Case | Draft | Without skill | Explicit | Discovery |
| --- | --- | ---: | ---: | ---: |
| Cleanup | Previous | 2/4 | 4/4 | 4/4 |
| Cleanup | Revised | 2/4 | 3/4 | 2/4 |
| Review | Previous | 4/4 | 4/4 | 2/4 |
| Review | Revised | 4/4 | 4/4 | 4/4 |
| Lookup | Previous | — | — | 4/4 |
| Lookup | Revised | — | — | 4/4 |

With the revised skill installed, all eight reviews passed. All six completed cleanups removed the three helpers and preserved the shipping rules. Five passed every check. In one explicit Luna run, a command that read the skill also ran `git status` outside a repository. The recording did not confirm the read. Both Luna cleanup runs in discovery mode reached the 180-second limit. All four lookup answers correctly identified the built-in parsing code and left the files unchanged without reading the skill.

The previous draft missed both Luna skill reads in review discovery. All completed trials gave correct results, including the controls without the skill. These cases verify the ownership decisions and detect forwarding wrappers. They do not establish that the revised text improved code quality or reduced context use.

The [first 57 attempts](ownership.csv) include one successful pilot with the previous draft and 56 comparison trials. We used Codex ACP and Node 24 with fresh workspaces and two repeats per model and mode. The table excludes the pilot and counts timeouts as unsuccessful. Four more Luna cleanups timed out without the skill, two per draft. The adapter confirmed the model on all 51 completed attempts. Each attempt had one user prompt and no follow-up. Model turn counts and costs were unavailable. The skill body grew from 488 to 522 tokens with o200k_base. Neither draft required additional files.

The table gives the change in peak context tokens for the 21 pairs in which both drafts passed. Each entry gives the revised value minus the previous value in repeat order. A dash means there was no passing pair.

| Case | Model | Pairs | Without skill | Explicit | Discovery |
| --- | --- | ---: | ---: | ---: | ---: |
| Cleanup | gpt-5.6-luna | 1 | — | +8070, — | — |
| Cleanup | gpt-6.2-astra | 6 | +106, −248 | +103, +212 | +188, +206 |
| Review | gpt-5.6-luna | 4 | +9525, −2648 | −2021, −120 | — |
| Review | gpt-6.2-astra | 6 | −137, +241 | +111, −158 | +81, +55 |
| Lookup | gpt-5.6-luna | 2 | — | — | +5818, −1809 |
| Lookup | gpt-6.2-astra | 2 | — | — | −6, +36 |

## Reusing a dependency after its shortcut fails

The [composition case](https://github.com/3rd-Eden/visionairy/blob/739c0175f202d0ced9a4adcefb3718ae2b21786e/skills/build-or-reuse/evals/composition.eval.mjs) gives the editor a working dispatcher and a dependency with an unsafe default. The task describes the prior rejection and gives no hint about the callback name.

| Draft | Body tokens | Without skill | Explicit | Discovery |
| --- | ---: | ---: | ---: | ---: |
| Previous pre-edit draft (`first`) | 469 | 2/4 | 2/4 | 2/4 |
| General wrapper advice (`revised`) | 538 | 2/4 | 2/4 | 2/4 |
| Follow the rejected method to its lower-level function (`verified`) | 392 | 2/4 | 4/4 | 3/4 |

**Keep the last draft.** In the first two versions Luna kept local session setup and cleanup even after reading the dependency. The last draft required the editor to trace the shortcut and justify keeping any generic operation. A successful Luna run returned `withWorker(host, async session => …)`, checked the result of `session.setFast(false)` and only then called `session.prompt(text)`. All seven completed installed trials passed. One Luna discovery run timed out. Astra passed all controls as well as all installed cases. This is a small offline sample.

The [48 new attempts](composition.csv) include 36 dispatcher trials and 12 repeats of the reserved SDK decision on the last draft. All 12 reserved trials passed. The adapter confirmed the requested model on 41 completed attempts. Seven attempts timed out. Each had one prompt, no follow-up and unknown monetary cost and model turn count. Body sizes use o200k_base with no compulsory reads.

Each row below gives peak token changes in repeat order against the previous pre-edit draft. Only matched passing pairs count. Neither comparison has a matched Luna pair on the dispatcher task. The SDK comparison uses the original pre-edit coverage rows from [trials.csv](trials.csv). The results support a change for correctness. Context use varied.

| Comparison | Model | Pairs | Absent | Explicit | Discovery |
| --- | --- | ---: | ---: | ---: | ---: |
| General wrapper advice | gpt-6.2-astra | 6 | +173, +220 | +139, +109 | +327, +97 |
| Follow the rejected method | gpt-6.2-astra | 6 | +33, −27 | +27, −197 | +255, −3 |
| Reserved SDK | gpt-5.6-luna | 6 | −1537, −36 | −272, −28 | +1587, −115 |
| Reserved SDK | gpt-6.2-astra | 6 | −59, +14 | +1, −84 | +24, +40 |

## Earlier evaluation of the initial search

The [attempt log](trials.csv) covers a Luna pilot and two repeats per case, model and mode for each full draft. Lookup ran only in discovery mode. We used Node 24, Codex ACP and acp-evals 1.2.1. Each attempt used one prompt. Cancelled attempts count as failures. Model turns and costs were unavailable.

All three drafts passed 30 of 36 trials with the skill installed. Across all drafts and the pilot there were 157 attempts. The adapter confirmed the requested model on all 151 completed runs. Six cleanup runs timed out. The pre-edit draft passed 11 of 16 controls without the skill. The two other sets of controls each passed 10 of 16.

The pre-edit draft made the decision visible and was the only draft with a confirmed skill read on all eight installed subscription trials. The shorter draft scored higher on the subscription task alone. The prompt change and the small sample leave the effect on reliability uncertain. The choice prioritizes an observable decision before taking ownership of code.

## Subscription evaluation

The task named agent-models and acpx. It did not name the two alternatives. The agent could find them in a supplied offline mirror. It had to show its decision before editing and implement the first policy check. A correct final answer cannot repair a late search.

| Draft | Without skill | Explicit | Discovery | Skill read when installed | Working function when installed |
| --- | ---: | ---: | ---: | ---: | ---: |
| First | 2/4 | 2/4 | 2/4 | 6/8 | 8/8 |
| Shorter | 2/4 | 4/4 | 2/4 | 7/8 | 7/8 |
| Pre-edit decision | 2/4 | 2/4 | 3/4 | 8/8 | 7/8 |

The first three result columns require all automated checks to pass. The last two isolate individual checks. The first draft produced working code in all eight installed trials. Four of those trials failed the research check. This is the failure that an output-only test would miss.

The pre-edit draft gave the following results.

- **Astra** passed all four installed trials. In a discovery run, the agent reported that Schmear sent at 5% and left Fast enabled. It reported that CodexBar allowed 5%. It proposed using discovery for candidates, provider checks for coverage, acpx for execution and local code for the strict reserve. It gave this decision before writing the function. Astra also passed both controls without the skill.
- **Luna** passed one of four installed trials. All three other captures showed commands to read the two reports. The adapter omitted the required output in those captures. The grader could not verify the reads. One explicit response also omitted the router name. A discovery response incorrectly described allowing exactly 5% as a match. It placed the module in a subdirectory and wrote an extra skill file. A separate check on the nested module passed the reserve tests. Its original grade remains a failure.
- **Limits** include the small sample, the design update requested by the prompt and the supplied index. The test checks a sequence in a controlled workspace. It cannot establish a guarantee or measure success at searching the open web. Review the decision as well as the score. The automatic text checks can miss a reversed conclusion.

## Other trials

The first draft passed 26 of 28 installed trials in the development and reserved suites. The shorter draft passed 24. Both passed 8 of 12 absent controls. Two absent cleanup runs per draft timed out. The other two left the code unchanged. In a successful pilot the agent used `new URLSearchParams(query).getAll('tag')` and kept the local `sale:` filter. This preserved duplicates and order.

The pre-edit draft passed six of eight installed cleanup runs and all four lookup runs. One cleanup timed out. Another agent verified that the runtime handled the examples and then asked for approval. The prompt said to start the cleanup and also said to edit the file only if requested. That wording can explain the hesitation. In all four lookup answers the agent correctly identified the manual parser and left the code alone.

On the reserved requests, the pre-edit draft passed seven of eight installed replacement trials. One Luna run made the correct change without an observable skill read. All twelve SDK decisions were correct, including the four controls. Each staged workspace contained the requested plan and no additional implementation.

## Drafts and measurements

The first draft has 441 o200k_base tokens in its trimmed body. The shorter draft has 300 and asks for a side-by-side probe. The pre-edit draft has 469 and makes the decision visible before implementation. None requires a reference read. The trial log uses `first`, `revised` and `decision` for those drafts. The pilot is separate.

The peak is the highest observed `usage_update.used` value. Each comparison pairs successful attempts with the same model, case, mode and repeat. The median change is in tokens relative to the first draft. A negative value means a lower peak. These results include absent controls. Individual measurements vary in both directions. No draft showed a consistent reduction across models and cases.

Each cell gives the number of matched passing pairs and the median change in peak tokens. Each comparison has 38 pairs. No Luna subscription attempt passed all checks on the first draft.

| Draft compared to first | Model | Development | Reserved | Subscription |
| --- | --- | ---: | ---: | ---: |
| Shorter | gpt-5.6-luna | 6 / −3,961 | 10 / −5 | 0 / unknown |
| Shorter | gpt-6.2-astra | 4 / +26 | 12 / −131.5 | 6 / −418 |
| Pre-edit decision | gpt-5.6-luna | 5 / −23 | 11 / +127 | 0 / unknown |
| Pre-edit decision | gpt-6.2-astra | 4 / +339.5 | 12 / −23 | 6 / −226.5 |
