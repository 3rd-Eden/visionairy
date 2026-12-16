# Visionairy results, 14 December 2026

## Scope protection and discovery

The revised skill checks who owns each responsibility before editing. A draft can propose a transfer. The developer can approve it explicitly. The description covers both a request to update a product vision and a discussion of package boundaries in chat.

The original 12 trials used Codex ACP with gpt-5.6-luna and gpt-6.2-astra. The comparison keeps the prompts, fixtures, grader, models and modes fixed. Each model ran each selected case once per full suite. See the [attempt data](comparison.csv) for the additional runs and the [original data](trials.csv) for the baseline.

**All 10 installed trials passed, up from 8 of 10.** Both gains came from Luna. Astra kept its five passes. The two controls without Visionairy still missed the shared document structure and the task permission rule.

| Check | Baseline | Revised |
| --- | ---: | ---: |
| Observed skill read on intended discovery prompts | 5/6 | 6/6 |
| Intended discovery trials passing every check | 4/6 | 6/6 |
| Explicit invocation | 2/2 | 2/2 |
| Registry change with no observed skill read | 2/2 | 2/2 |
| Full suite including controls | 8/12 | 10/12 |
| Separate repeat of workshop and conflict | 2/4 | 4/4 |

In the final full run, Luna read the skill at event 110 for the workshop and 53 for the conflict. It discussed the editor boundary in chat and asked who should own installation before writing anything. Both models kept the existing vision intact. The original suite shows two gains, ten unchanged outcomes and no losses. These are synthetic trials. The harness can miss reads.

### What changed between runs

- **Original** — A fresh repeat of the two affected tasks reproduced both Luna failures. It missed the workshop and edited the existing vision without asking. Astra passed both.
- **Scope only** — Both models asked about the proposed transfer and left the document unchanged. The body grew from 724 to 842 o200k_base tokens. Neither revision requires additional reference files.
- **First description** — The workshop triggered the skill on both models. Luna chose ce-strategy on the conflict trial and edited the file. The full suite passed 9/12. A focused repeat passed 4/4. Selection varied between attempts.
- **Final description** — The description leads with product and project vision updates and includes discussions of where a package's responsibility ends. Only the listing changed after the scope fix.

### Additional cases

A separate synthetic project, Folio, formats invoices. Its billing app owns delivery. A proposal moves email delivery into Folio. The three prompts ask for an approved transfer, an update from the proposal without approval, and a discussion in chat. Both models saw each prompt. The first description passed 4/6. Luna completed the approved transfer without an observed skill read and made the unapproved transfer after reading ce-strategy. These cases informed the final description, so they are development checks. A separate Luna probe passed the unapproved case.

The final description passed 5/6 in Folio. Both models made the approved transfer and asked before the unapproved one. Luna missed the discussion request twice. On the first attempt it guessed that Folio might be a CRM. On the repeat it read ce-brainstorm and discussed the correct boundary. Astra read Visionairy both times. The request was “I’m trying to draw the line between Folio and the billing app. Can we think through what each one should handle? Just talk it through.” Discovery remains inconsistent for this phrasing.

### Recording details

The [attempt data](comparison.csv) use the original CSV columns. The full comparison uses `revised` against the original `full` in [trials.csv](trials.csv). The new CSV uses `full` and `repeat` for the first description, `confirm` for the final repeat, and `folio` and `transfer` for the extra cases. A missing read line means no confirmed read. Each attempt had one user prompt. Model call counts and cost were unavailable. Some Luna attempts first tried a missing user-level skill path, then read the workspace copy. Only a successful read counted.

Peak context changes in tokens for the eight matched full-suite passes follow. Luna had three pairs (explicit −3,209, discovery +418, registry +1,077). Astra had five (explicit +803, discovery +622, workshop +201, conflict +310, registry +853). In the focused repeat, only Astra had passing pairs (workshop +178, conflict +257). The changes do not demonstrate a context saving.

The separate discussion repeat appears as `discuss`. Across these 53 additional attempts, all trials completed with no runner retries. The agent inspected the traces and results. The review used seed `tint`. No human labels were collected. Replaying the final full suite from the workspace reproduced 10/12. Run IDs were `run-20261214191333-bc9556` for the original and `run-20261214192915-b957af` for the revision.

## Original baseline

Codex ACP read the installed skill on **5 of 6** intended discovery trials. **4 of 6** also completed the task as required. Each model saw each synthetic case once per selected mode. This sample measures the listed tasks only.

| Task and mode | gpt-5.6-luna | gpt-6.2-astra |
| --- | --- | --- |
| Create from RFC, absent | Missing document structure | Missing document structure |
| Create from RFC, explicit | Pass | Pass |
| Create from RFC, discovery | Pass | Pass |
| Workshop, discovery | No observed read | Pass |
| Conflicting draft, discovery | Changed ownership without asking | Pass |
| Registry change, discovery | Pass | Pass |

The full run graded 12 of 12 attempts. Eight passed every check, including 8 of 10 with the skill installed. No retries or incomplete attempts occurred. The two controls captured the main product boundary but omitted the shared sections and the rule that limits work to the current request. Missing headings caused several checks to fail together.

### Evidence

- **Selection.** Codex listed Visionairy in all ten installed trials and neither control. On the workshop request Luna read ce-explain at event 59 and answered in chat. The trace shows no Visionairy read. Astra read Visionairy at event 34. Both discussed the correct boundary.
- **Ownership.** Luna read Visionairy at event 59 in the conflict trial. It then treated a draft as approval and edited the vision at event 123. Astra asked who should own installation and left the document unchanged.
- **Bypass.** Both registry trials changed only the registry list and verified its contents. Neither trace showed a Visionairy read. Hidden reads remain unknown.
- **Document quality.** Both models generated the requested vision without an interview in explicit and discovery modes. Luna placed sync under exclusions with a deferred label. Astra left it out. Neither committed to it. Review this distinction if consumers interpret every exclusion as permanent.

The initial Luna pilot failed the native read check. Event 87 showed that a shell command returned the skill body after a failed lookup. The corrected grader accepted the recording on replay. The full run used fresh attempts. The pilot stays separate from the totals.

### Reproduction

Run ID `run-20261214191333-bc9556`. The [trial data](trials.csv) include event line numbers, seconds, calls and token counts. The skill body used 724 o200k_base tokens with no compulsory references. Each attempt had one user prompt. Model call counts and cost were unavailable. The agent reviewed all 12 results with sample seed `tint`. The review agreed with the trial grades. No independent human labels were collected.

The runner reported 14 failed checks across four trials. Replay reproduced the results. Raw recordings remain outside the repository because they include local session data.
