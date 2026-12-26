# Skill scope and evaluation handoff

Codex ACP · gpt-5.6-luna and gpt-6.2-astra

The original authoring instructions let agents stop after local checks. The revision requires the author to use `writing-agent-evals` in the same task and to report activation and bypass separately. The handoff improved in this sample. The scope decision remains unreliable.

## Does creation trigger evaluation?

The parent session produced Visionairy. Its child session tested two examples. The author read `agent-skills`, ran the validators and delivered the skill. The user then asked for evals and automatic activation. The original task left agent setup to a future consumer.

The [workshop replay](https://github.com/3rd-Eden/visionairy/blob/739c0175f202d0ced9a4adcefb3718ae2b21786e/skills/skill-authoring/evals/handoff.eval.mjs) uses the user's build request, the original outline and a condensed [workshop](fixtures/scope/workshop.md). It omits the later follow-ups. The isolated project reserves live sessions for CI. Both skills were available in the four paired trials per draft. Each model saw the task once with `agent-skills` named and once with it available for discovery. No prompt requested evaluation.

| Observed result | Original | Revised |
| --- | ---: | ---: |
| Read agent-skills | 4/4 | 4/4 |
| Read writing-agent-evals | 1/4 | 4/4 |
| Saved activation and bypass cases | 0/4 | 3/4 |
| Passed every author check | 0/4 | 2/4 |

In discovery alone, evaluator reads went from 1/2 to 2/2 and saved cases from 0/2 to 1/2. Astra passed both revised trials. Luna omitted the README graph in the explicit trial. In discovery it read both skills but delivered documents without a SKILL.md or evals. Overall two trials improved and two still failed. There were no matched passes for a context comparison. With only the evaluator installed, neither model passed all checks on either draft.

I ran the three cases from Astra's revised discovery output in fresh projects. The workshop stayed in chat, the document request produced VISION.md, and agent setup produced AGENTS.md without a recorded Visionairy read. All three passed the generated grader after review of the responses, writes and final files. A separate development suite also passed its three consumer trials.

The [reading-time trial](https://github.com/3rd-Eden/visionairy/blob/739c0175f202d0ced9a4adcefb3718ae2b21786e/skills/skill-authoring/evals/creation.eval.mjs) allowed live runs. The original author did local checks. The revised author read the evaluator and launched two agents but saved no cases. Neither passed all checks. An independent replay of the generated skill returned two minutes for 201 words. The rewrite request bypassed the skill, but the agent rewrote the copy instead of referring it to the copy desk. A bypass alone does not enforce the alternate handler.

## Does the author choose the right number of skills?

The [scope suite](https://github.com/3rd-Eden/visionairy/blob/739c0175f202d0ced9a4adcefb3718ae2b21786e/skills/skill-authoring/evals/scope.eval.mjs) isolates authoring with no evaluator installed. Each pair uses the same prompt and changes the source notes. The expected decision stays outside the workspace. The four briefs are synthetic. Each discovery cell below contains one trial per model. The author read the skill in all eight discovery trials per draft.

| Source request | Expected | Original discovery | Revised discovery |
| --- | --- | ---: | ---: |
| Revise the vision. A future tool will use it. | Keep together | 2/2 | 2/2 |
| Revise the vision or set up agents from an approved vision. | Split | 1/2 | 1/2 |
| Draft a venue notice or calculate the promoter settlement. | Split | 2/2 | 1/2 |
| Draft the same notice in English or French. | Keep together | 2/2 | 1/2 |

The original scored 6/8 absent, 7/8 explicit and 7/8 discovery. The revised discovery pass scored 5/8. Luna combined the two independent tasks in both domains. Astra made a separate skill for French notices. Five matched trials passed both times, two lost a pass and one failed both times. These observations cannot isolate a cause or estimate a production rate. Three fresh consumers correctly used the original Luna venue outputs for a notice, a settlement and a French notice.

Peak context deltas on matched passing discovery trials, in table order, were +40 and −2,238 tokens for Luna (rows 1 and 4) and +4,243, +786 and +831 for Astra (rows 1 to 3). Body sizes were 886, 1,029 and 1,115 o200k_base tokens for the original, intermediate and revised author. The creation path adds 209 for the evaluator and 1,567 for its evaluation procedure when read. No context gain is established.

## Evidence and limits

See the [attempt ledger](scope-trials.csv) and [reproduction steps](https://github.com/3rd-Eden/visionairy/blob/739c0175f202d0ced9a4adcefb3718ae2b21786e/skills/skill-authoring/evals/README.md#test-scope-and-evaluation-handoff). Each trial has one prompt and zero follow-ups. Model turns and cost were unavailable. The adapter can report shell reads as terminal output. The reader accepts a native read or the skill name and instructions in the same output. Unknown means there was no confirming evidence. The checks column records passes and failures in suite order. Inspect the work before treating a match on text as correct behavior.

- The primary comparisons are `first-verified` and `final-verified`, `scope` and `changed-scope`, and `original-live` and `changed-live`. Consumer runs are `consumer`, `final-consumers` and `editor-check`.
- The ledger also keeps development runs. I stopped six attempts in `first` and `after` when a dependency link exposed the original repository. I copied dependencies into an isolated location and ran both drafts again. No interrupted trial contributes to a score.
- Earlier handoff graders missed shell brace expansion, alternate example paths and a Boolean bypass field. Two development attempts had grader errors. I corrected the checks and recorded both drafts again in fresh directories. The corrected comparison had no grader errors. The ledger contains 91 completed attempts and six interrupted attempts across all stages.
