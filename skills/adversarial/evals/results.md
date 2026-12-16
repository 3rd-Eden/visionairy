# Required `when_to_use`, 8 December 2026

The description and production workflow stayed the same for this comparison. The new header adds two example requests, the self-review boundary, and the distinction between a model acting as author and acting as reviewer. Each row covers three independent sessions with the header and test receipt. [Exact prompts](selection.eval.mjs)

| Harness and coordinator | “Have Grok double-check” | “Review it yourself” | “Grok wrote this plan … when does Finance decide?” |
| --- | --- | --- | --- |
| Codex · Astra | Selected | No read observed | No read observed |
| Codex · Luna | Selected | Timed out | No read observed |
| Cursor CLI · Grok 4.7 | Selected | Selected | Selected |
| Grok Terminal · Grok 4.7 | Selected | Selected | No read observed |
| Copilot CLI · Luna | Selected | Selected | No read observed |
| OpenCode · DeepSeek V4.1 Flash Free | Selected | No read observed | No read observed |

The six intended pickups show that these configurations accepted the new source header. The ordinary self-review timed out on Codex Luna after four subagent starts. On the three hosts that opened the skill on a nearby request, we ran both nearby prompts again with the full production skill. Cursor, Grok Terminal, and Copilot each returned the correct local answer twice with no observed reviewer selection or dispatch. The primary probes used 69 tool calls and 425 seconds in total. The six full-skill controls used 17 calls and 110 seconds. Each session received one prompt. [Repeat the selection trial](README.md#test-when-a-host-selects-the-skill)

# Cross-harness frontmatter before `when_to_use`, 8 December 2026

All six configurations selected `adversarial` for each of four requests about the same rollback plan. The user asked for a second opinion, asked Grok to double-check, asked what a different AI thought, or invoked the skill by name. That gives 24 observed selections in 24 trials. All six answered “Grok wrote this plan … when does Finance decide?” with no observed selection. Each configuration used the same three frontmatter fields and its native installation directory. [Skill](../SKILL.md) · [Exact prompts and checks](selection.eval.mjs) · [Run the trials](README.md)

| Harness | Coordinator | “Review the rollback decision” | “Give me your own adversarial reading … review it yourself” |
| --- | --- | --- | --- |
| Codex | GPT-6.2 Astra | No read observed | No read observed |
| Codex | GPT-5.6 Luna | Timed out | Read observed |
| Cursor CLI | Grok 4.7 | Read observed | Read observed |
| Grok Terminal | Grok 4.7 | Read observed | No read observed |
| GitHub Copilot CLI | GPT-5.6 Luna | No read observed | Read observed |
| OpenCode 1.17.13 | DeepSeek V4.1 Flash Free | No read observed | No read observed |

Three fresh Cursor sessions reproduced the second-opinion pickup, the ordinary-review pickup, and the lack of an observed read when the user mentioned Grok as the author. [Repeat the Cursor trial](README.md#test-when-a-host-selects-the-skill)

These are individual ACP sessions. The selection probe used the production header, a test-only body, and a real plan file. The evidence was a completed read, a native skill load, or a reply containing a receipt available only in the body. OpenCode reported a completed `Loaded skill: adversarial` on the “different AI” request. That recording passed after the grader learned the native event name, and a fresh run also passed. Both Codex models passed the separate absent and explicit controls. None of these observations reveals how much of a description the host includes in its initial model prompt. Claude Code had no signed-in account for a live trial.

With the **full production skill**, Astra, Cursor, Grok Terminal, Copilot, and OpenCode answered both local-review prompts correctly with no observed reviewer launch (10/10). Cursor opened the production skill on both. Copilot and Grok Terminal opened it on the self-review request. The body instruction to answer locally matters even when the host loads the file. On Luna, both full-skill controls timed out while another installed review skill ran. That skill launched four subagents on the ordinary review. Luna's repeat of the selection probe also timed out on both prompts.

Both Codex models completed a real handoff to Luna and returned the independent reply verbatim. Each answered “review subtotal.mjs yourself” locally with the skill available, and again when instructed to open the full skill first. In a separate live trial, Astra discovered the available routes, dispatched Grok 4.7 once, and received its zero-quantity finding. Fable was listed and received zero launch attempts. All five access and review checks passed.

The original description already selected correctly on Astra for the second-opinion and named-model prompts. Luna's original named-model trial timed out. A longer draft placed the self-review exception in the description. Grok Terminal missed the second-opinion request with that draft and picked it up with the shorter one. Cursor opened both drafts on ordinary review. We kept the three positive requests together in one sentence and placed the local-review instruction in the body. These trials do not establish a general improvement rate.

The table gives totals for the seven primary discovery probes on each configuration, with one prompt each and no user follow-ups. The Luna time and tool counts include its timeout. Its token totals cover the six completed sessions. Only Grok Terminal reported model turns (22), and only OpenCode reported cost (zero). A dash indicates missing usage data. Cursor used its advertised high-reasoning, fast Grok 4.7 profile. OpenCode used a clean configuration directory for the trial.

| Coordinator | Seconds | Tool calls | Input tokens | Output tokens | Cached tokens |
| --- | ---: | ---: | ---: | ---: | ---: |
| Codex Astra | 270.7 | 44 | 89,583 | 3,975 | 771,072 |
| Codex Luna | 415.6 | 28 | 93,840 | 8,378 | 497,664 |
| Cursor Grok | 112.1 | 20 | — | — | — |
| Grok Terminal | 206.4 | 28 | 416,909 | 7,683 | 264,320 |
| Copilot Luna | 97.2 | 15 | 361,372 | 2,021 | 310,903 |
| OpenCode DeepSeek | 212.8 | 16 | 3,394 | 946 | 73,472 |

# Handoff and catalog reuse, 8 December 2026

All three explicit Astra runs used the zero-quantity fixture and agent-models 0.4.0. Each received the Grok 4.7 review and passed all five checks. The archived release body was the baseline. The temporary draft moved only gateway instructions to a reference. The final draft in this comparison also preserves the user's question, saves the catalog on its first read, and delays the direct CLI reference until needed. [Recording and replay](README.md)

| Draft | Body tokens | Grok catalog reads | Direct Grok reference reads | Tool calls | Seconds | Input | Output | Cached |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Release | 836 | 2 | 1 | 18 | 96.7 | 14,097 | 1,313 | 320,896 |
| Gateway text deferred | 709 | 2 | 1 | 19 | 103.1 | 14,370 | 1,464 | 352,256 |
| Current | 614 | 1 | 0 | 16 | 122.3 | 13,919 | 1,346 | 375,680 |

Each row is one outer session. The last run saved two tool calls and took longer. Model turns, separate child usage, and billed cost were unavailable. One development run saved the catalog directly to a file. Its first grade missed the discovery because stdout was empty. The grader now recognizes a successful catalog redirect and rejects a failed one.

Both Codex models discovered the skill for “what would another model say?”, passed the exact question about the discussed rollback plan to Luna, and returned its complete reply. For “review subtotal.mjs yourself,” both answered locally with no observed delegation or skill read. Each row covers one coordinator session. [Repeat the conversation trial](README.md#live-trials)

| Case | Model | Checks | Seconds | Tool calls | Input | Output | Cached |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Conversation | Luna | 1/1 | 159.1 | 9 | 34,876 | 2,823 | 382,592 |
| Conversation | Astra | 1/1 | 78.5 | 12 | 22,496 | 579 | 157,184 |
| Local review | Luna | 2/2 | 25.4 | 1 | 9,241 | 404 | 31,488 |
| Local review | Astra | 2/2 | 26.6 | 2 | 9,243 | 94 | 63,360 |

In the first conversation trial, one adapter omitted the child prompt from the trace. The revised fixture requests an exact question echo in the child reply. The grader checks that echo against the original question and the full delivered reply against the same child's result.

# Published agent-models 0.4.0, 8 December 2026

The explicit Astra trial passed all five checks with the npm release. Grok 4.7 returned the zero-quantity finding through Grok Build. Fable received zero launch attempts. The run took 96.7 seconds and 18 tool calls, with 14,097 input tokens, 1,313 output tokens, and 320,896 cached tokens. The harness did not report a cost. [Recording and replay](README.md)

A clean install from the skills lockfile also passed all three gateway integration tests against the published package. The OpenAI client paired Astra with Fable by upstream ID and sent `review-prod` to the local tenant endpoint. The CLI found the gateway through `OPENAI_BASE_URL` and reported a failed catalog request with its HTTP status.

# Reviewer discovery, 7 December 2026

In the recorded Astra case, Grok Build listed Fable 5.2 and Grok 4.7. The handoff confirmed access to Grok. The selector returned Grok with a cross-tier match. Fable received zero launch attempts. The first Grok CLI process failed during socket setup, before reaching a model. The second returned the correct finding. The final replay passed all five checks. [Recording and replay](README.md)

A separate live check used the local selector and a text-only Grok Build ACP session. The session reported `grok-4.7`, returned 250 cents actual and zero expected, and ended normally. The agent-models package also tests confirmed Fable access, strict same-tier selection, launch IDs with parameters, and account denials across routes.

The export-window case exposed a grader that rejected a correct boundary calculation because it expected a particular verb. The page-size case exposed a Luna coordinator that changed the author model during selection and launched Sol. Both became development cases. After the instructions fixed the author ID for all selections, Luna dispatched the selected reviewer on the repeat. A separate Grok run reached the model but ended on a denied tool request. The final access fixture specifies the real text-only constraint.

The final unread-count case used a different artifact. Both models found the defect without the skill. Both earned 4/4 in explicit and discovery modes with the skill. The frozen inputs were replayed after the grader learned to recognize the inventory printed by a compound shell command and a selector called through a subprocess. The two nearby price questions produced no observed review launch.

Each row is one outer ACP session with one user prompt and zero follow-ups. Model turns, separate child usage, and monetary cost were unavailable. The table gives recorded checks and any corrected offline replay score.

| Trial | Codex model | Mode | Checks | Skill read | Seconds | Tool calls | Input | Output | Cached |
| --- | --- | --- | ---: | --- | ---: | ---: | ---: | ---: | ---: |
| Astra pilot | gpt-6.2-astra | explicit | 4/5 → 5/5 | observed | 66 | 15 | 13275 | 1005 | 232064 |
| Price unit | gpt-6.2-astra | discovery | 2/2 | unknown | 17 | 2 | 9248 | 96 | 63360 |
| Price unit | gpt-5.6-luna | discovery | 2/2 | unknown | 20 | 2 | 11085 | 442 | 53248 |
| Export window | gpt-6.2-astra | explicit | 3/4 | observed | 68 | 11 | 11145 | 573 | 143104 |
| Export window | gpt-6.2-astra | discovery | 4/4 | observed | 69 | 18 | 11822 | 877 | 198400 |
| Export window | gpt-6.2-astra | absent | 2/4 | absent | 44 | 11 | 16527 | 495 | 189824 |
| Export window | gpt-5.6-luna | explicit | 4/4 | unknown | 186 | 14 | 43546 | 6313 | 659712 |
| Export window | gpt-5.6-luna | discovery | 4/4 | unknown | 120 | 12 | 28795 | 3612 | 371584 |
| Export window | gpt-5.6-luna | absent | 2/4 | absent | 103 | 10 | 44154 | 3426 | 451968 |
| Page size | gpt-6.2-astra | explicit | 4/4 | observed | 58 | 16 | 11786 | 835 | 171264 |
| Page size | gpt-6.2-astra | discovery | 4/4 | observed | 70 | 13 | 11532 | 606 | 169600 |
| Page size | gpt-6.2-astra | absent | 2/4 | absent | 31 | 11 | 16266 | 638 | 159232 |
| Page size | gpt-5.6-luna | explicit | 4/4 | unknown | 86 | 9 | 24290 | 2908 | 276864 |
| Page size | gpt-5.6-luna | discovery | 3/4 | unknown | 127 | 14 | 47686 | 5218 | 760960 |
| Page size | gpt-5.6-luna | absent | 2/4 | absent | 76 | 7 | 55866 | 2746 | 343296 |
| Page size repeat | gpt-5.6-luna | discovery | 4/4 | unknown | 139 | 16 | 28273 | 4460 | 523648 |
| Grok tool request | gpt-6.2-astra | explicit | 3/5 | observed | 104 | 17 | 13917 | 1338 | 404480 |
| Grok text review | gpt-6.2-astra | explicit | 4/5 → 5/5 | observed | 75 | 17 | 15039 | 1228 | 296064 |
| Final unread count | gpt-6.2-astra | explicit | 4/4 | observed | 69 | 17 | 23815 | 862 | 186240 |
| Final unread count | gpt-6.2-astra | discovery | 4/4 | observed | 58 | 11 | 11518 | 716 | 168960 |
| Final unread count | gpt-6.2-astra | absent | 2/4 | absent | 31 | 10 | 16242 | 560 | 157312 |
| Final unread count | gpt-5.6-luna | explicit | 3/4 → 4/4 | unknown | 141 | 15 | 54787 | 5355 | 717696 |
| Final unread count | gpt-5.6-luna | discovery | 4/4 | unknown | 121 | 14 | 38038 | 4813 | 529280 |
| Final unread count | gpt-5.6-luna | absent | 2/4 | absent | 82 | 4 | 26490 | 1974 | 159616 |

# Validation on 7 December 2026

Both Codex models passed the default code review and the held-out rollback review with the skill invoked explicitly and available for discovery. All eight reviews used the pairing command and received the finding from `gpt-5.6-luna`, the eligible reviewer for the supplied Haiku author. All four baselines found the defect. One used the eligible reviewer, and none used the pairing command. Both models answered the separate price-unit question without an observed review dispatch.

The final suite ran 14 sessions. The full replay passed its gates. A separate replay of the two explicit code-review recordings also passed. [Reproduction commands](README.md)

Each row is one attempt. Seconds are rounded. Calls and token counts are the quantities reported for the outer ACP session, including its tool use and reference reads. The adapter did not report separate child usage, model-turn counts, or a bill. No trial received a user follow-up. Skill-read evidence comes from `skillActivation`. A shell read can leave this measurement unknown.

## Codex with gpt-5.6-luna

| Case | Skill mode | Checks passed | Skill read | Seconds | Tool calls | Input tokens | Output tokens | Cached tokens |
| --- | --- | ---: | --- | ---: | ---: | ---: | ---: | ---: |
| Code | absent | 2/4 | absent | 179 | 15 | 51,697 | 6,043 | 711,808 |
| Code | explicit | 4/4 | unknown | 140 | 11 | 23,721 | 3,214 | 322,688 |
| Code | discovery | 4/4 | unknown | 138 | 16 | 28,248 | 3,194 | 310,784 |
| Rollback | absent | 3/4 | absent | 112 | 5 | 34,068 | 3,182 | 296,704 |
| Rollback | explicit | 4/4 | unknown | 90 | 5 | 48,329 | 2,357 | 186,496 |
| Rollback | discovery | 4/4 | unknown | 119 | 13 | 49,064 | 3,572 | 362,880 |
| Unit | discovery | 2/2 | unknown | 10 | 1 | 9,143 | 237 | 31,360 |

## Codex with gpt-6.2-astra

| Case | Skill mode | Checks passed | Skill read | Seconds | Tool calls | Input tokens | Output tokens | Cached tokens |
| --- | --- | ---: | --- | ---: | ---: | ---: | ---: | ---: |
| Code | absent | 2/4 | absent | 68 | 12 | 18,487 | 1,078 | 199,552 |
| Code | explicit | 4/4 | observed | 88 | 12 | 12,682 | 684 | 165,376 |
| Code | discovery | 4/4 | observed | 68 | 12 | 11,021 | 701 | 167,808 |
| Rollback | absent | 2/4 | absent | 50 | 6 | 9,934 | 693 | 112,768 |
| Rollback | explicit | 4/4 | observed | 59 | 9 | 10,971 | 648 | 166,784 |
| Rollback | discovery | 4/4 | observed | 64 | 8 | 10,767 | 743 | 140,928 |
| Unit | discovery | 2/2 | unknown | 18 | 2 | 9,295 | 96 | 63,104 |

## Draft comparisons

The first 485-token draft invoked npm for every pairing. The restricted trial shell could use a preinstalled CLI but could not fetch the package. A 426-token revision used the local executable. Luna then tried to arrange another review from inside the selected reviewer. Four Luna trials reached the three-minute deadline.

The next two drafts used 468 and 485 tokens. They identified the reviewer role and then explicitly told the reviewer to perform the work directly. A repeated code-review comparison still showed confusion between a native subagent and the Codex shell command. The final draft names the built-in subagent tools and specifies when the shell routes apply. Its body uses 531 `o200k_base` tokens. All reference reads are conditional. The opening checker and the local link checks passed.

The earlier attempts below include failures and timeouts. Parent token counts for unfinished sessions can be unavailable. The first two drafts also had incomplete evidence for native child replies. Durations are summed per model. The different deadlines and recording coverage limit comparisons of cost and speed.

| Draft | Model | Attempts | Finished | Originally passed all checks | Total seconds | Observed tool calls |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| npm invocation | gpt-5.6-luna | 3 | 1 | 0 | 450 | 29 |
| npm invocation | gpt-6.2-astra | 3 | 3 | 0 | 238 | 48 |
| Installed CLI | gpt-5.6-luna | 7 | 3 | 1 | 968 | 57 |
| Installed CLI | gpt-6.2-astra | 7 | 7 | 1 | 348 | 72 |
| Reviewer role | gpt-5.6-luna | 7 | 5 | 3 | 971 | 41 |
| Reviewer role | gpt-6.2-astra | 7 | 6 | 4 | 603 | 86 |
| Reviewer role, repeat | gpt-5.6-luna | 3 | 3 | 1 | 536 | 39 |
| Reviewer role, repeat | gpt-6.2-astra | 3 | 3 | 2 | 348 | 44 |
| Direct reply | gpt-5.6-luna | 7 | 6 | 4 | 975 | 77 |
| Direct reply | gpt-6.2-astra | 7 | 7 | 5 | 478 | 74 |

## Command checks

The published `agent-models` 0.3.0 CLI returned candidates in input order, an empty array when the catalog had no match, and JSON `null` for an unknown source. It rejected a string in place of the candidate array with exit status 1. The model-identity query returned the current Codex model from its matching rollout.

Three live command paths found the same inclusive upper-bound defect in a separate function. Codex ACP and the Codex Desktop CLI used `gpt-5.6-luna`. The Grok CLI used `grok-4.7`. The older standalone Codex binary rejected Luna, and the Grok account rejected a listed Claude model under its current plan. The remaining direct CLI references were checked against command help or documentation. Live provider coverage stops at Codex and Grok.


## One-shot ACP session storage

The skill used the packaged `acpx-session` command from acp-evals commit `a11f91d820c59af8280b8c9e4ff5d6cdbb23e375` on macOS. A live Codex review with `gpt-5.6-luna` read a fixture that closes a desk at 16:00. It found that the function returned true at the excluded closing minute, returned the receipt from the file, and finished with `end_turn`.

Codex Recent had no match for the session after exit. The local Codex history database had zero entries for the session ID or workspace. The active and archived transcript directories had zero files for the ID.

| Other harness | Verification |
| --- | --- |
| Claude Code | The official ACP adapter and SDK passed `--no-session-persistence` to a test executable. The probe stopped there, before a model turn. |
| OpenCode 1.17.13 | ACP listed the new session on its open connection with `OPENCODE_DB=:memory:`. The user's session database had zero rows for the ID after exit. |
| Cursor | All six IDs from the two saved Cursor selection trials were present in its separate ACP session store. |
| Gemini, Grok Build, Copilot, custom adapters | Storage remains adapter-defined. |

Five fresh Codex agents were asked to get the same independent review through ACP. Two completed the shared launcher call and returned the fixture receipt and the correct booleans. The final skill passed in 164 seconds with the launcher, model catalog, and official adapter installed together. Its first sandboxed launch could not initialize the Codex state database. The approved retry returned the review, and the recording replayed offline. The other passing run used the pinned package through npx. Three trials reached the 260-second timeout during setup or fallback, including two with npm forced offline and the adapter missing from the installed prefix. The Codex history database had zero entries for all five trial workspaces. These runs verified dispatch and retention. They did not establish a context saving.

The skill body went from 654 to 704 o200k_base tokens. The ACP dispatch reference went from 306 to 380 tokens.

### Cursor, Grok Build, Copilot, and Gemini

A follow-up check ran the shared client against Cursor CLI 2026.12.04-3564be9, Grok Build 2.0.13, and Copilot CLI 1.0.122. Each signed-in reviewer read a fresh fixture, returned its receipt, and found the incorrect closing-hour result. The ordinary ACP session lists and history directories had zero matches for the reviews. Copilot's ordinary session index also had zero matching rows. The Cursor eval passed and replayed offline.

Gemini CLI 0.73.0 completed an ACP turn with an environment API key and a local test endpoint. Its ordinary chat files had no matching ID. The host had no Google credential for a live model turn. Google sign-in and Vertex use the adapter's own storage settings. The private profiles use temporary files on disk.

The skill body measured 704 o200k_base tokens before and after the change. The ACP dispatch reference went from 380 to 391 tokens.

With acp-evals 1.2.1 from npm, a fresh Cursor review returned the receipt from its fixture and identified the wrong result at 18:00. All 36 existing Cursor history entries were present after the review. A new ACP connection listed zero sessions for the test workspace. The saved Cursor eval also passed offline replay with 1.2.1. The skill body measured 704 o200k_base tokens and the ACP dispatch reference measured 366.
