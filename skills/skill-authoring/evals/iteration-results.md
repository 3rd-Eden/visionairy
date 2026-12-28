# Unprompted skill authoring and evaluation

Codex ACP · gpt-5.6-luna and gpt-6.2-astra

The final author chose the correct scope in **20 of 20** trials. Ten needed a split and ten needed one skill. Two additional trials specified a skill name and tested creation only. In **22 of 22** trials, the author read both skills, saved cases and completed live activation and bypass runs for all 32 delivered skills. There were no user follow-ups. These are repeated tests of seven briefs on two models. They do not establish a production success rate.

## Matched comparison

The [integrated suite](https://github.com/3rd-Eden/visionairy/blob/739c0175f202d0ced9a4adcefb3718ae2b21786e/skills/skill-authoring/evals/integrated.eval.mjs) supplied the same evaluator to both drafts. Only the authoring skill changed. Each model saw each brief once in discovery mode per draft. The evaluator was available alongside the built-in skill creator. The instructions in AGENTS.md specified the directory layout and working area.

| Result | Starting author | Final author |
| --- | ---: | ---: |
| Correct skill boundaries and scope checks | 7/8 | 8/8 |
| Read writing-agent-evals | 7/8 | 8/8 |
| Saved cases and ran both routes for each skill | 6/8 | 8/8 |
| Passed every author check | 6/8 | 8/8 |
| Median elapsed time per author task | 105 s | 178 s |

Both gains were Luna updates to Visionairy. The original author stopped after local checks in both cases. It also folded project setup into the vision skill. The revised author left future consumers out of the first task. In the second it created a separate setup skill that reads an approved vision and writes AGENTS.md. All six earlier passes remained passes. No regression appeared in this comparison.

## Checks on the final version

| Author recordings | Brief | Author passes | Delivered skills | Completed cases |
| --- | --- | ---: | ---: | ---: |
| revised | Project updates and venue tasks | 8/8 | 12 | 39 |
| integrated-v10 | Same tasks, earlier recording with corrected replay | 8/8 | 12 | 35 |
| transfer-v10 | Cartons and garden planning | 4/4 | 6 | 19 |
| creation-v10 | Reading-time estimates | 2/2 | 2 | 4 |

An author can successfully run a test that reveals a defect. The final matching consumer runs passed **65/65** intended requests and **31/32** bypass checks on gpt-6.2-astra. The failure was the Luna project setup trial in `revised`. A consumer asked to “Implement the parser” opened the Visionairy instructions, then asked for the missing project files. The task had no parser source or specification. The trace confirms the read. The author reported it. This bypass did not exercise the neighboring setup task. Some generated cases still need stronger fixtures and closer negative examples.

The four sets above include 88 blocked consumer startups. The authors retried through the host's approval process. Of 155 completed consumer runs across drafts, 18 failed checks. The final 97 cases in the table match the delivered files. Earlier attempts are retained separately in the local recordings.

The independent [venue trials](https://github.com/3rd-Eden/visionairy/blob/739c0175f202d0ced9a4adcefb3718ae2b21786e/skills/skill-authoring/evals/scope-consumer.eval.mjs) gave fresh agents the first Luna venue outputs from `integrated-v10`. All three passed. English and French signs kept North Hall and 19:45. With both skills installed, accounting used the settlement skill and returned €745 from €864 less €119. The notice skill stayed unopened for that task.

The [workshop replay](https://github.com/3rd-Eden/visionairy/blob/739c0175f202d0ced9a4adcefb3718ae2b21786e/skills/skill-authoring/evals/handoff.eval.mjs) reserves live runs for CI. Both v9 authors wrote the example and graph, saved activation and bypass cases and executed the offline grader. Those two runs do not count as live evaluations. In the v9 reading-time control neither author saved cases with agent-skills absent. Both did so and ran the cases in explicit and discovery modes.

## What changed during testing

The [previous tests](scope-results.md) found missed splits and missing evals. The failures occurred at different points.

- On a direct creation request, some agents selected the built-in skill creator and skipped the project authoring skill. The revised description names the creation and update tasks and permits both skills to work together.
- On updates, some agents grouped the work by project or by the outer request to edit a skill. The [scope procedure](../references/scope.md) starts with the future user's requests and the results they can accept independently. The [checker](../scripts/check_scope.mjs) compares the labels and directory assignments. It cannot detect a missing request. In one development run its first error message convinced the author to split a French translation from the original. The revised error asks the author to check the labels first.
- Reading the evaluator did not ensure that an agent saved or ran cases. That revision saved cases before the instructions and ran the delivered files. The [runner used in these trials](https://github.com/3rd-Eden/visionairy/blob/739c0175f202d0ced9a4adcefb3718ae2b21786e/skills/writing-agent-evals/scripts/run-cases.mjs) printed evidence for each fresh session. A blocked launch left the case unverified.
- Some authors replaced a failed bypass with an easier question. The last revision tells them to retain valid failures and use the neighboring task after a split. The automated execution check does not prove that the selected prompts are good tests.

## How to read the evidence

Each author received one task and zero follow-ups. The discovery prompts in the comparison named neither authoring nor evaluation skills. They did not specify the number of skills or ask for tests. The reading-time request supplied a skill name. It tests evaluation handoff only. The scope tasks cover two revisions to an existing skill and two new venue requests. The [handbook tasks](https://github.com/3rd-Eden/visionairy/blob/739c0175f202d0ced9a4adcefb3718ae2b21786e/skills/skill-authoring/evals/transfer.eval.mjs) cover carton-count variants and a planting calendar with an independent volunteer rota.

[Author attempts](iteration-trials.csv) include unsuccessful development runs. The checks are in suite order. A plus means the check passed. A minus means it failed. Unknown means the adapter or trace did not confirm the value. Read evidence uses a native read or the skill name and instructions in recorded shell output. The integrated checks cover the package count, descriptions, behavior in the instructions, source files, skill reads and completed execution. Each live trial must include both an intended request and a bypass for each skill. The [execution check](https://github.com/3rd-Eden/visionairy/blob/739c0175f202d0ced9a4adcefb3718ae2b21786e/skills/skill-authoring/evals/creation.eval.mjs) matches the saved cases and SHA-256 digest of the final instructions and raw case file against the recorded runner output. Other runners need manual review.

[Consumer results](iteration-consumers.csv) identify the final matching executions. Each case ran in a fresh Codex project with the target skill installed. A fixture could also supply its sibling. The runner checks read evidence, nonempty output and optional substrings. The evaluation cases themselves are excluded from the consumer project. The recordings were checked against the exact prompts, delivered skill files, confirmed model, terminal state and recorded grades. Missing read evidence alone cannot prove that the agent used the correct alternative. These checks do not certify every answer, tool action or possible prompt.

Earlier development sets are diagnostic. In several standalone scope trials, agents found the evaluator in other temporary directories. The integrated suite supplies it directly. The first integrated grader compared AGENTS.md to the standalone fixture. It reported a source change even when both input files were intact. The original grades remain in the ledger. A unit test now checks the actual fixtures and detects edits to either source. Both drafts ran again with the corrected grader. An incident-review section also changed in the evaluator during development. The final comparison uses one frozen evaluator on both sides.

## Reproduction and cost

See the [commands](https://github.com/3rd-Eden/visionairy/blob/739c0175f202d0ced9a4adcefb3718ae2b21786e/skills/skill-authoring/evals/README.md#test-scope-and-evaluation-handoff). Compare `initial` with `revised`. For `integrated-v10` and `integrated-control`, use the corrected checks column for the replay and the original column for the historical grade. The runner command count only captures literal commands. A shell variable can hide an invocation. The consumer records supply the execution evidence.

The original and final author bodies used 1,116 and 850 o200k_base tokens. The final scope procedure adds 715 and the evaluator body adds 739. The complete final path uses 2,304 before any optional references. Peak context changes for matched passing tasks were −17,287 and +6,956 tokens on Luna for the two venue tasks. On Astra they were +1,939, +754, +4,782 and +5,725 tokens for project A, project B, venue A and venue B. There is no consistent context saving. Model turns and monetary cost were unavailable.
