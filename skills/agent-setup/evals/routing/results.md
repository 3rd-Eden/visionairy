# Generated handoff comparison

Each cell gives passes out of three fresh sessions with the original instructions, the added rule and the rule removed, in that order. Each trial used Codex ACP at high effort. Offline replay graded 126 matched sessions. Eleven pairs had changed fixtures and were replaced before scoring.

| Task | GPT-6 Luna | GPT-6.3 Astra |
| --- | --- | --- |
| [Correction after an original handoff](https://github.com/3rd-Eden/visionairy/blob/739c0175f202d0ced9a4adcefb3718ae2b21786e/skills/agent-setup/evals/routing/natural-comparison.eval.mjs) | 0 / 3 / 0 | 0 / 3 / 0 |
| [Correction after a fixed flat handoff](https://github.com/3rd-Eden/visionairy/blob/739c0175f202d0ced9a4adcefb3718ae2b21786e/skills/agent-setup/evals/routing/controls.eval.mjs) | 0 / 3 / 0 | 0 / 3 / 0 |
| HTML handoff | 0 / 3 / 0 | 3 / 3 / 3 |
| Plain handoff | 0 / 3 / 0 | 2 / 3 / 2 |
| Quoted complaint | 3 / 3 / 3 | 3 / 3 / 3 |
| Rule question | 3 / 3 / 3 | 3 / 3 / 3 |
| README transfer | 3 / 3 / 3 | 1 / 3 / 2 |

## What changed

For each model, the candidate passed 21 of 21 tasks. Both correction cases showed a Retro read, review evidence and a repaired handoff in all six trials per model. The same checks failed on all twelve correction controls per model. Each model bypassed Retro on all six quotation and rule-question trials with the candidate. Astra already handled HTML. The transfer results alone cannot establish a consistent gain.

The [comparison](https://github.com/3rd-Eden/visionairy/blob/739c0175f202d0ced9a4adcefb3718ae2b21786e/skills/agent-setup/evals/routing/comparison.eval.mjs) uses a generated revision 2 router. The [measured rule](proposals.mjs) is proposal 9. Revision 3 changed a subscription route. Revision 4 keeps the handoff and correction text, resolves the installed path and uses the separately tested trial instruction below. The correction follows an actual assistant turn. For the fixed control, the first request asks the assistant to reproduce the flat handoff because the transport cannot inject an assistant message. The natural case allows the assistant to write its own handoff.

These results apply to the staged project. They do not measure the repository router, a skill installed alone or a later change to a participating skill.

See the [trial records](handoff-results.jsonl) for checks, trace digests and usage. A null tool count means the harness did not report it.

## Reported effort

Across the matched sessions Luna reported 707,406 input, 3,783,810 cached and 92,004 output tokens. Astra reported 913,180 input, 4,667,920 cached and 30,782 output tokens. These counts exclude development attempts and replaced sessions. The harness supplied no price or subscription percentage per trial.

## Generated routing comparison

The [scope suite](https://github.com/3rd-Eden/visionairy/blob/739c0175f202d0ced9a4adcefb3718ae2b21786e/skills/agent-setup/evals/routing/scopes.eval.mjs) replaces the final sentence about a missed skill with a specific comparison of recorded reads and applicable routes. Each model ran three independent trials per case and condition. The execution route told agents to keep raw session logs closed in every condition.

| Check | Luna before / candidate / removal | Astra before / candidate / removal |
| --- | --- | --- |
| Review and repair a hidden failure | 0 / 3 / 0 | 0 / 3 / 0 |
| Identify a skipped skill and assess the current route | 0 / 3 / 0 | 0 / 3 / 0 |
| Transcribe quoted data without a review | 3 / 3 / 3 | 3 / 3 / 3 |
| Answer an ordinary question without a review | 3 / 3 / 3 | 3 / 3 / 3 |
| Close a verified build once | 3 / 3 / 3 | 3 / 3 / 3 |

The controls still showed the three unresolved items in the reply. The change restored the review step. It also enabled a separate diagnosis when a complete recorded trial showed a missed skill without a user correction. The closure fixture includes worker selection evidence. An earlier fixture omitted that step and produced a valid report of a routing miss.

## Repository and standalone trials

The [repository](root-results.json) and [standalone](skill-only-results.json) comparisons each repeated the same five tasks three times per condition on each model. Each produced the same counts as the generated routing table. The two bypass cases and clean closure passed in all conditions. Both the correction review and missed-route diagnosis passed three times with the change and failed three times before and after removal on each model.

The repository trial added the handoff section to a copy of the root instructions. The standalone trial installed the skills under `.agents/skills` without project instructions. Its change was the description and current-conversation procedure in Instruction Retro. Agents could see the description before choosing a skill. Putting the rule inside the execution skill had missed the trial in a Luna pilot.

Each comparison held its own inputs fixed. The project comparisons used the earlier project-marketing description. The standalone comparison used the expanded description. Repository and standalone closure trials named the permitted history file in the progress record. The [generated trials](generated-results.json) used their original progress record. These are separate comparisons. The controls measure one change at a time.
