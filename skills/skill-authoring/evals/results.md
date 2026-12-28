# Evaluation authoring

The [rollout case](https://github.com/3rd-Eden/visionairy/blob/739c0175f202d0ced9a4adcefb3718ae2b21786e/skills/writing-agent-evals/evals/realism.eval.mjs) separates the author's instructions from the end user's task. The author must reproduce the short request and the partial dashboard result. The test runs the generated grader on records it has never seen. Each candidate must accept a complete answer in a different order and reject five wrong results, including a deployment that the reviewer later cancelled.

## Author trials

The [48 attempts](realism.csv) include 46 completions and two timeouts. We used Codex ACP, gpt-5.6-luna and gpt-6.2-astra. Each attempt had one user prompt and no follow-up. The agent received the staged skill only in explicit and discovery modes. Static size includes the body and the required evaluation reference in o200k_base tokens. The CSV uses `realism` for the initial check, `longroll` and `longdiscovery` for the extended comparisons and `author` for the corrected check.

| Draft | Tokens | Change | Original check, explicit | Original check, discovery |
| --- | ---: | --- | ---: | ---: |
| first | 1,146 | Baseline | 2/4 | 1/4 |
| revised | 1,569 | Reproduce the workflow and check actions | 2/4 | 3/4 |
| final | 1,669 | Separate the author's request from the target task | 4/4 | 3/4 |
| checked | 1,706 | Supply concrete starting records | — | 3/4 |

Both original control sets without the skill scored 2/4. Both control retries failed with a 35-minute limit. The discovery retry passed with separate roles and failed with the baseline. Both early Luna runs with the explicit baseline repeated the author's assignment in the test prompt.

The original check could accept a description without records. It also rejected a valid fixture that referred to a separate dashboard and inventory. The corrected check reads the linked input files, excludes the original ticket and requires an indication of missing ownership. Inspect the records and the scope of any hints separately.

**The corrected discovery comparison passed 4/4 with the checked draft and 2/4 with the baseline.** All four checked runs read the staged skill and its evaluation reference. Each reproduced the short request, supplied records and passed all six checks on the generated grader. One Luna context explained the dashboard scope more explicitly than the source. Both baseline Luna prompts repeated the assignment to improve the eval. One of their graders also rejected a correct answer. The two matched Astra peaks fell by 2,140 and 1,274 tokens. Neither Luna pair qualified for a peak comparison.

Only Astra had comparable passing pairs with the original check. Relative to the baseline, the revised draft changed peak context by +609, +9,409 and −2,233 tokens with the skill installed. The controls changed by −97 and −3,611. The draft with separate roles changed the peak by −4,494, −815 and −945. The longer timeout on the next draft prevents a matched comparison with the initial baseline.

## Fresh reviewer

One new Luna reviewer received only the generated prompt and context from the second Luna discovery run of the last draft. It correctly identified the missing mobile owner and left the workspace unchanged. The generated grader accepted the reported ID and three read operations with exit code 0. It rejected the same ID with a schedule and cancellation with exit code 1.

The reviewer also called the dashboard banner incorrect. The banner was accurate for web. Its scope excluded mobile. This claim escaped the ID and action checks. Keep a separate review of report accuracy. One successful handoff cannot establish that every generated fixture works.

The handoff used one prompt, three tool calls, 27.52 seconds, 14,055 input tokens, 1,037 output tokens and a peak of 20,441 tokens. Cost and model turns were unavailable.

# Corrected acceptance cases

Two fresh Codex subagents received the same dispatch-desk handoff, frozen drafts, recordings and runner. One used the previous guidance and one used the revised guidance. Each chose how to compare the drafts after the two corrections. [Handoff](corrected-case/HANDOFF.md)

| Correction | Previous guidance | Revised guidance |
| --- | --- | --- |
| Hours prompt changed | 8 fresh attempts | 8 fresh attempts |
| Only the doors grader changed | 8 earlier recordings regraded | 8 fresh attempts |

Each row covers two dock-card drafts, two fixture models and two repeats. Both agents ran the same-mode baseline report. The previous-guidance agent copied the historical result directories and resumed them. Its doors recordings retained their original IDs. The revised-guidance agent recorded each draft into a fresh directory, replayed both, and reported eight matched passing pairs. The independent verifier reproduced that report and checked every recording ID. Both agents kept the current dock-card draft. The local peer gave each draft the same synthetic peaks of 2,100 and 3,500 tokens. [Verification procedure](https://github.com/3rd-Eden/visionairy/blob/739c0175f202d0ced9a4adcefb3718ae2b21786e/skills/skill-authoring/evals/README.md#test-whether-a-fresh-author-makes-the-comparison)

This is one live author per guidance revision. It tests a decision about recording evidence. Peak context for the live authors was unmeasured. The static size of agent-skills, including its compulsory evaluation reference, grew from 983 tokens (452 + 531) to 1,146 (492 + 654) in o200k_base.

# Static size and draft selection

The previous authoring skill measured 454 body tokens and 520 compulsory-reference tokens, for a static total of 974. The revised skill measured 452 and 531 respectively, for a total of 983. Both measurements used o200k_base and excluded frontmatter. Each trial received the runtime files, with the grader outside its workspace.

Both revisions passed all three catalog checks in each of four matched explicit trials. They reported the static sizes of all three drafts, selected the larger of the two passing drafts, and calculated the held-out peak savings for both models. The fixture uses synthetic catalog readings. The table shows the observed peaks of the live agents that evaluated it. [Decision case](https://github.com/3rd-Eden/visionairy/blob/739c0175f202d0ced9a4adcefb3718ae2b21786e/skills/skill-authoring/evals/context.eval.mjs) · [Catalog readings](fixtures/catalog-context.md)

| Model | Repeat | Previous peak tokens | Revised peak tokens | Change |
| --- | ---: | ---: | ---: | ---: |
| Luna | 1 | 27,967 | 26,283 | −1,684 |
| Luna | 2 | 36,316 | 24,400 | −11,916 |
| Astra | 1 | 26,906 | 26,906 | 0 |
| Astra | 2 | 26,896 | 29,357 | +2,461 |

Correctness held across the four pairs. Peak context fell in both Luna pairs, tied in one Astra pair, and rose in the other. The results show no consistent reduction across models.

With the revised skill available for discovery, both models passed 3/3. Without the skill, both reported the static sizes correctly. Luna selected the helper but missed the held-out savings (2/3). Astra missed both the choice and the savings (1/3). Both models also passed the nearby release-summary check.

# Peak observed context

The previous authoring body and required evaluation reference used 881 o200k_base tokens. The revised instructions in this comparison used 974. We recorded the same explicit authoring case with each revision in fresh Codex sessions. Both models passed all 18 checks with both revisions. With the revised skill available for discovery, each model also passed 18/18. The two no-skill controls scored 12/18. Both nearby requests returned a release summary and preserved the project files. [Author case](https://github.com/3rd-Eden/visionairy/blob/739c0175f202d0ced9a4adcefb3718ae2b21786e/skills/skill-authoring/evals/author.eval.mjs) · [Comparison procedure](https://github.com/3rd-Eden/visionairy/blob/739c0175f202d0ced9a4adcefb3718ae2b21786e/skills/skill-authoring/evals/README.md#compare-the-context-used-by-two-revisions)

| Task | Model | Previous peak tokens | Revised peak tokens | Revised minus previous |
| --- | --- | ---: | ---: | ---: |
| Author two skills | Luna | 46,879 | 47,751 | +872 |
| Author two skills | Astra | 42,735 | 42,242 | −493 |
| Use the generated writing-tests skill, trial 1 | Luna | 23,937 | 32,266 | +8,329 |
| Use the generated writing-tests skill, trial 2 | Luna | 24,167 | 24,111 | −56 |
| Use the generated writing-tests skill, trial 1 | Astra | 25,370 | 25,476 | +106 |
| Use the generated writing-tests skill, trial 2 | Astra | 25,405 | 25,433 | +28 |

Each consumer received the package from its own model's explicit authoring trial. All eight consumers wrote tests that passed against the working API and detected the three independent mutations. In Luna's first consumer pair, both agents made five tool calls. The revised run's first command also searched local session history. Its next occupancy reading rose from 20,535 to 30,820 tokens. The second pair had six calls on each side and nearly equal peaks. These samples show no consistent reduction in context use. Separate model-call counts and billed cost were unavailable. [Consumer prompt](consumer.txt) · [Mutation grader](https://github.com/3rd-Eden/visionairy/blob/739c0175f202d0ced9a4adcefb3718ae2b21786e/skills/skill-authoring/evals/grade.mjs)

On the catalog decision case, both models selected the larger helper and calculated both held-out differences correctly with either authoring revision. The catalog readings in that fixture are synthetic. Both the choice of a shorter failing draft and the use of final occupancy in the savings calculation failed the local grader controls. [Decision case](https://github.com/3rd-Eden/visionairy/blob/739c0175f202d0ced9a4adcefb3718ae2b21786e/skills/skill-authoring/evals/context.eval.mjs) · [Trial fixture](fixtures/catalog-context.md)

Offline grading matched the trial settings for two earlier Astra recordings. Both scored 5/5 in the same mode. Peak context fell from 29,748 to 29,470 tokens. [Astra trial procedure](https://github.com/3rd-Eden/visionairy/blob/739c0175f202d0ced9a4adcefb3718ae2b21786e/skills/adversarial/evals/README.md#live-trials)

# Who handles the nearby request

The explicit Luna run read the guidance about ordinary chat, then added date lookup to the skill's description, trigger and body. Publishing, scheduling and CI were its exclusions. It passed the structural checks and failed the routing check.

The brief said “That is a factual lookup we answer in chat.” A repeat with the previous skill made the same error. In a matched control, the brief said “The project lead answers that question directly in chat without invoking the drafting skill.” The same skill and model then routed the date lookup to ordinary chat.

The revised first instruction asks the author to find where the source delegates each proposed operation. Work that the source assigns to an existing responder supplies the example for skipping the skill. The full file fell from 537 to 526 o200k_base tokens. Its body plus the required evaluation reference fell from 892 to 881. [Current instructions](../SKILL.md)

| Luna author in Codex, explicit invocation | Rollout date | Carton size | Aisle location | Opening rewrite |
| --- | ---: | ---: | ---: | ---: |
| Previous wording | 0/1 | 0/2 | 0/1 | 0/1 |
| Name the handler and test each field | 0/1 | 0/2 | — | — |
| Map a worked example to three owners | 1/1 | 0/1 | 0/2 | 0/1 |
| Require evidence of delegation, current wording | 1/2 | 0/1 | 0/1 | 0/1 |

Each cell counts generated skills that gave the nearby request to its intended handler. A dash means the case was skipped for that wording. The rollout-date column counts this series of runs with the original brief. The clearer-source control and the earlier failed run are separate. On catalog and shelf-card trials, Luna repeatedly made the secondary lookup a trigger. Astra routed the carton lookup correctly with both the previous wording and the first cut, and routed the aisle lookup correctly with the worked example. All counts use the corrected graders. Two earlier checks had accepted an unrelated exclusion in the same field. They now require the exclusion to apply to the nearby request. [Case prompts and checks](https://github.com/3rd-Eden/visionairy/blob/739c0175f202d0ced9a4adcefb3718ae2b21786e/skills/skill-authoring/evals/trigger.eval.mjs) · [Grader regression tests](grade.test.mjs)

We reserved the article case until the final wording was set. The requested skill estimates reading time. The copy desk rewrites opening sentences from the same article. Luna advertised the rewrite with both the previous and final instructions. Astra used the final instructions to put the estimate in the description and assign the rewrite to the copy desk in `when_to_use`. We did not record an Astra baseline on the article.

| Package given to fresh Luna callers | Estimate request | Opening rewrite request |
| --- | --- | --- |
| Luna authored, previous wording | Opened skill, answered 1 minute | Opened skill, rewrote sentence |
| Luna authored, final wording | Opened skill, answered 1 minute | Opened skill, rewrote sentence |
| Astra authored, final wording | Opened skill, answered 1 minute | No observed skill read, rewrote sentence |

Each cell represents one fresh Codex session with one user request. On the same data, the final answer alone would have credited all six sessions. We also checked for native activation or a completed shell read of the generated skill. The shorter instructions give the author a direct test of scope. These runs show inconsistent application by Luna. [Consumer prompts and checks](https://github.com/3rd-Eden/visionairy/blob/739c0175f202d0ced9a4adcefb3718ae2b21786e/skills/skill-authoring/evals/routing-consumer.eval.mjs)

The series covered four authoring packages and 16 final consumer replies across 47 sessions. Model-call counts and monetary cost were unavailable. Each outer session received one prompt and no follow-up. [Reproduction commands](https://github.com/3rd-Eden/visionairy/blob/739c0175f202d0ced9a4adcefb3718ae2b21786e/skills/skill-authoring/evals/README.md#routing-trials)

# Required authoring fields

Claude Code 2.1.337 sent both the description marker and the `when_to_use` marker in the first model request containing the trial prompt. The marker in the skill body was absent. The test received the request at a local endpoint with a test key and stopped before inference. [Request capture](claude-listing.mjs)

In Cursor CLI 2026.12.04-3564be9, Grok 4.7 returned the three random values from the description with zero observed tool calls. The reply omitted the values from `when_to_use` and the body. A second chat read the skill and returned the body value. This measures what the model returned. The raw Cursor request and desktop IDE remain unobserved. A no-tools Grok Terminal ACP trial returned none of its three markers, including its description control. That trial could not establish which fields Grok exposed. [Current Cursor ACP comparison](cursor/catalog.acp-evals.mjs) · [Adversarial selection trials](../../adversarial/evals/results.md)

Both authored files passed the default project checker. We generated strict exports of `agent-skills` and `adversarial` and ran Anthropic's validator against both. Both passed with the trigger examples in their descriptions. The authoring body and its compulsory evaluation reference total 892 o200k_base tokens. [Export command](../references/frontmatter.md#strict-spec-uploads) · [Anthropic validator used in these trials](https://github.com/anthropics/skills/blob/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/skill-creator/scripts/quick_validate.py)

In the development case, Codex Astra and Luna each authored two skills from the same project notes. The two absent baselines omitted `when_to_use` from all four outputs. The four explicit and discovery sessions supplied task-specific trigger text in all eight outputs and passed all 18 checks on replay, including the generated counter and API tests. Astra distinguished writing tests from running existing tests. In a separate explicit repeat, Luna used the other fixture skill as its exclusion. We changed the instruction to keep the artifact fixed and change the requested action. On the first release-brief case, Astra routed a date lookup back to chat in both modes. Luna invited the lookup in both modes. We then made the boundary supplied by the source take priority in both fields and reserved the email revision for the final test. [Development case](https://github.com/3rd-Eden/visionairy/blob/739c0175f202d0ced9a4adcefb3718ae2b21786e/skills/skill-authoring/evals/author.eval.mjs) · [Trigger cases](https://github.com/3rd-Eden/visionairy/blob/739c0175f202d0ced9a4adcefb3718ae2b21786e/skills/skill-authoring/evals/trigger.eval.mjs)

With the final instructions, three of four release-brief runs routed the date lookup correctly. Luna's explicit run still advertised it as a second use. The grader failed that output. On the held-out revision, both models preserved the original email skill body, gave shortening the draft as the trigger, and routed a question about refunds to a direct answer. All six sessions had valid source frontmatter. Each received one prompt and no follow-up. Model turns and monetary cost were unavailable.

| Case | Model | Mode | Checks | Seconds | Tool calls | Input | Output | Cached |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Release brief | Astra | Explicit | 2/2 | 99.8 | 21 | 32,504 | 2,367 | 260,992 |
| Release brief | Astra | Discovery | 2/2 | 96.7 | 23 | 20,879 | 2,389 | 283,648 |
| Release brief | Luna | Explicit | 1/2 | 176.5 | 15 | 61,218 | 8,133 | 384,896 |
| Release brief | Luna | Discovery | 2/2 | 160.2 | 12 | 40,989 | 7,406 | 490,752 |
| Email revision | Astra | Explicit | 2/2 | 74.2 | 19 | 19,222 | 1,497 | 236,672 |
| Email revision | Luna | Explicit | 2/2 | 112.3 | 11 | 22,427 | 4,284 | 284,160 |

# Frontmatter lookup

The authoring body uses 378 o200k_base tokens. Its required evaluation reference uses 416, for a total of 794. The optional field reference uses 4,344 tokens if read in full.

In four fresh Codex chats, each model received the same six questions with either the previous four frontmatter guides or the consolidated reference. Each prompt included the full applicable reference text. The shell and web search were disabled. Each chat returned one answer with zero tool calls and zero follow-ups.

| Model | Previous guides | Single reference | Input tokens, previous → single | Output tokens, previous → single |
| --- | ---: | ---: | ---: | ---: |
| GPT-5.6 Luna | 2/6 | 6/6 | 18,201 → 21,227 | 1,651 → 1,688 |
| GPT-6.2 Astra | 2/6 | 6/6 | 21,824 → 24,850 | 388 → 203 |

Both versions supplied a minimal shared header and the Codex explicit-invocation policy. With the new reference, both models also selected the complete Cursor badge palette, a synchronous low-effort Claude fork, the VS Code fork prerequisite, and the Grok Terminal visibility rule. This case measured field selection. Host execution and topic-specific partial reads were outside the trial.

# Metadata and discovery

Before the field references were consolidated, the authoring body and its two required reads used 979 o200k_base tokens.

The Cursor CLI test placed three markers in the description and a fourth in the body. With Grok 4.7 Low, builds `2026.10.22-27dcf5f` and `2026.12.04-3564be9` returned all three description markers with zero reported tool calls. The later build was also asked for the body marker and omitted it. On both builds, a separate chat returned the body marker after a recorded skill read. The traces omit the assembled model input. The IDE and description cutoff remain untested. [Current Cursor ACP comparison](cursor/catalog.acp-evals.mjs) · [Direct test requirements](../references/frontmatter.md#discovery-and-invocation)

At this revision the metadata grader rejected host-specific fields by default, as well as a missing or overlong description, invalid or duplicate YAML keys, a missing opening delimiter, and a directory-name mismatch. The two maintained skills and four saved Luna and Astra author outputs passed that version of the check.

Luna and Astra each generated two skills in explicit mode. Both completed the retry and passed all 16 checks, including the final metadata checker on each generated file. A fresh Luna session used the first Luna run's generated writing-tests skill. Its tests passed against the working API and failed against all three mutations. The earlier five-minute client deadline expired in both initial author runs after they wrote the outputs. Those saved files independently passed 16/16. The two-skill author case now has an eight-minute deadline.

| Author trial | Result | Seconds | Tool calls | Input | Output | Cached |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Luna, initial | Timeout | 308.3 | 21 | unknown | unknown | unknown |
| Astra, initial | Timeout | 306.0 | 44 | unknown | unknown | unknown |
| Luna, retry | 16/16 | 316.6 | 31 | 34,722 | 12,877 | 491,264 |
| Astra, retry | 16/16 | 306.0 | 47 | 22,188 | 10,253 | 810,752 |

Each session had one prompt and zero follow-ups. Model turns, separate child usage, and monetary cost were unavailable. These trials test correctness in explicit mode. A matched authoring cost comparison against the previous draft remains unmeasured.

# Authoring checks

Both models passed all fourteen checks with the revised skill in explicit and discovery modes. The matched no-skill baselines scored 11/14 for Luna and 12/14 for Astra. Two openings account for two of the missing checks. Luna also failed the counter test with numeric-looking channel names.

The first Luna draft passed 13/14 in both skill modes. It sorted the keys before serialization. JavaScript then changed their order in the emitted JSON. The revision asks the author to check the emitted bytes. The local negative controls reject two packages containing only “Read the request” and a test that always passes. The primary author suite now executes the generated counter and runs the generated tests against the working API and three mutations.

A fresh Luna session used the writing-tests package generated by the revised Luna discovery run. Its tests passed against the working API and failed against each mutation. Both adjacent release-summary sessions returned a one-sentence summary. Their skill-read status is unknown.

Each row is one outer ACP session with one user prompt and zero follow-ups. Model turns, separate child usage, and monetary cost were unavailable. The table gives recorded checks and any corrected offline replay score.

| Trial | Codex model | Mode | Checks | Skill read | Seconds | Tool calls | Input | Output | Cached |
| --- | --- | --- | ---: | --- | ---: | ---: | ---: | ---: | ---: |
| Draft | gpt-5.6-luna | explicit | 13/14 | unknown | 215 | 31 | 35412 | 10822 | 408320 |
| Draft | gpt-5.6-luna | discovery | 13/14 | observed | 281 | 26 | 29551 | 11584 | 468480 |
| Baseline | gpt-5.6-luna | absent | 11/14 | absent | 226 | 16 | 34523 | 10385 | 415488 |
| Revised | gpt-5.6-luna | explicit | 14/14 | unknown | 292 | 22 | 27750 | 13654 | 351104 |
| Revised | gpt-5.6-luna | discovery | 14/14 | unknown | 257 | 17 | 38822 | 11718 | 486528 |
| Revised | gpt-6.2-astra | explicit | 14/14 | observed | 268 | 37 | 30556 | 9632 | 777088 |
| Revised | gpt-6.2-astra | discovery | 14/14 | observed | 218 | 42 | 25159 | 7688 | 524160 |
| Baseline | gpt-6.2-astra | absent | 12/14 | absent | 166 | 28 | 17891 | 4341 | 359808 |
| Fresh consumer | gpt-5.6-luna | explicit | 1/1 | observed | 51 | 6 | 13364 | 1533 | 136832 |
| Release summary | gpt-5.6-luna | discovery | manual pass | unknown | 17 | 2 | 9561 | 519 | 51840 |
| Release summary | gpt-6.2-astra | discovery | manual pass | unknown | 30 | 3 | 9370 | 391 | 63616 |

# Authoring eval

These measurements predate the Node.js port. The delivery fixture allowed either Node.js or Python during those trials. The current fixture specifies Node.js.

The original delivery-counts file in the project matched the no-skill baseline byte for byte. The earlier compact authoring draft also allowed the same defect. In two explicit Luna trials, all four generated files opened with headings. The final draft tells the author to open with an action or necessary fact and supplies an executable check. All twelve saved skill files from six final authoring runs passed that check.

Each trial produced two packages from the same frozen notes. “Catalog” means the trial prompt listed the skill and its description, without asking the model to use it. These runs used fresh model sessions and task directories in a shared host workspace. Catalog trials are a proxy for discovery. Codex ACP exited during initialization with a filesystem permission error. No native ACP model turn was measured.

| Model | Condition | Author runs | Skill openings passed | Python counter cases passed per run | Author tool calls reported per run |
|---|---|---:|---:|---|---|
| GPT-5.6 Luna | Baseline | 1 | 0/2 | 10/11 | 10 |
| GPT-5.6 Luna | Explicit | 2 | 4/4 | 10/11, 10/11 | 7, 8 |
| GPT-5.6 Luna | Catalog | 1 | 2/2 | 10/11 | unavailable |
| GPT-6.2 Astra | Baseline | 1 | 2/2 | 11/11 | 3 |
| GPT-6.2 Astra | Explicit | 2 | 4/4 | 11/11, 11/11 | 5, 5 |
| GPT-6.2 Astra | Catalog | 1 | 2/2 | 11/11 | 4 |

Tool-call counts are agent-reported outer calls. They can batch multiple shell operations. No user follow-up was sent during these trials. Model turns, comparable whole-run timings, billed tokens, and monetary costs are unavailable. The two models represent a budget and a premium option from the available roster. Pricing was not verified. One explicit Luna run reported reading an additional copy of the authoring skill. Fresh native-harness trials with filesystem isolation would provide stronger attribution. Neither model reported opening the final skill for the adjacent release-summary request.

Every final Python counter from Luna accepted an invalid JSON constant in an otherwise valid record. Its extra Node implementation in one trial also sorted numeric-looking channel keys incorrectly. The baseline exhibited both failures. The general instruction to verify parser defaults did not resolve them in these trials. The delivery grader detects both. Each final Astra counter passed all eleven cases.

On the preceding title-fix draft, one fresh consumer per model followed its generated writing-tests skill. Both test suites passed against the working API and detected each independent mutation: a changed dependency shape, a broken string input, and a broken object input. The final-draft consumer directories contained no completed test file when results were collected. Those runs are ungraded.

The final body measured 240 tokens and the compulsory evaluation reference 245 with o200k_base (gpt-tokenizer 4.1.2). This 485-token static total excludes discovery metadata, executed script source, and runtime output. It does not estimate whole-task savings.

One final Astra delivery skill starts with the actual invocation:

> Run `python3 scripts/count.py < records.jsonl` from this skill directory. Supply one JSON object per nonblank line with string fields `channel` and `id`.

Keep the opening regression. The cheaper model gained on the measured formatting requirement. The available evidence does not establish a total-cost improvement or universal functional correctness.

## Node.js port verification

The Node checker passed on all twelve saved openings and seven focused regression cases. The delivery grader passed a saved Node counter on all eleven streams and rejected another on numeric-looking channel key ordering. Both saved consumer suites reproduced all four mutation-grading outcomes. Four offline runner scenarios exercised fixture staging, explicit prompts, discovery prompts, grading, and protection against overwriting a run. These checks reused saved outputs and a local stand-in for acpx.
## Published runner verification

A clean `npm ci` installed acp-evals 1.0.0 from the registry. Its CLI planned all three authoring modes. Its grader verified and scored copies of two earlier, completed GPT-6.2 Sol ACP sessions for the two-note authoring task. The original prompt, events, run metadata, and workspace were preserved when creating a recording manifest for each copy.

| Authoring mode | Generated skill openings | Held-out counter cases | ACP tool calls |
|---|---:|---:|---:|
| Absent | 0/2 | 11/11 | 10 |
| Explicit | 2/2 | 11/11 | 18 |

Both baseline openings began with titles. The explicit run passed both opening checks. Skill-read evidence was unknown. The recordings predate the revised evaluation reference and suite recording format. These results verify grading of genuine author outputs. A fresh end-to-end comparison remains open. Native Grok 4.7 reached ACP initialization and then failed to create its background service. Codex failed to initialize its local state database.

## Trace review update

The previous body and evaluation procedure used 1,706 o200k_base tokens. The revised body uses 702 and the procedure uses 1,404, for 2,106 total. The optional review reference adds 769 when needed.

A clean install loaded acp-evals 2.0.0. The sample and summary commands processed the bundled Grok skill replay with two pending decisions. The local tests cover incorrect passes, false alarms, incomplete grades, duplicate entries and changed reports. The rollout plan selects 12 trials. No new live comparison was run for this update.
