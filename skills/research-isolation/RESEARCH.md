# How much should a researcher see?

Evidence review · 17 December 2026

A maintainer asks whether new instructions improve an agent's work. One reviewer knows the maintainer wrote the instructions. The other sees a request to find unnecessary work. They reach different conclusions. Which difference did we measure?

**Give each decision the evidence it needs. Keep the preferred conclusion and the other participants' answers out of that decision. Record what the participant could see before interpreting the result.**

The most useful precedent is a combination of three practices. Decide when to disclose information. Compare the same task under controlled conditions. Check the result independently of the person or system that produced it. Each addresses a different source of error.

## How to read this review

- [Research and source selection](#research-and-source-selection) covers how an agent decides which evidence to pursue.
- [Prompt review](#prompt-review) separates a user's actual goal from suggestions about what the agent should find.
- [Experiments with agents](#experiments-with-agents) compares existing studies of context files and skills.
- [Independent judgment](#independent-judgment) covers when to use a judge and how to check the judge.
- [Existing tools](#existing-tools) identifies work that a skill can delegate to a runner.
- [A protocol to try](#a-protocol-to-try) and [tests that could disprove it](#tests-that-could-disprove-it) are design proposals.

This targeted review started with an earlier agent's [unverified incident notes](evals/incident.md). The first researcher knew the proposed solution. A second researcher started outside the projects in a fresh session with public search access. Its brief asked how information available to agents affects research and experiments, and what a team should do about it. It received no proposed methods, prior report or scoring rules. The two searches shared public sources. The coordinator knew both results when comparing them. This procedure cannot estimate the benefit of isolation.

The searches covered evidence selection, prompt sensitivity, evaluation awareness, coding instructions, contamination, comparison design and judging. This review distinguishes observations in papers from documented tool behavior and proposed procedures. The second researcher identified several useful studies but missed a contrary result in a paper it cited. That omission changed the check for replications below.

## What changed after the second search?

### A newer model can behave differently

[Miao and colleagues](https://arxiv.org/abs/2607.01507) assigned different beliefs to agents analyzing the same data. [Gunsilius and colleagues, pages 27–28 and table 2](https://arxiv.org/pdf/2611.23174#page=27) repeated one task with the original prompts and corrected data. Of the analyses that passed their methods review, 22 of 37 on Claude Sonnet 4.6 reported a significant effect in the assigned direction. The corresponding counts were 0 of 40 on Claude Sonnet 5.5 and 0 of 35 on GPT-6 Luna.

In a separate simulation in the same paper, GPT-6 Luna reported a nominally significant result on 97 of 99 datasets with no true effect when asked for a compelling finding. The tasks differed. These counts cannot predict the effect of one word in a code review. They give a reason to check both a persona's assigned beliefs and the outcome that a request seems to require.

### A task can disclose the grading rule

In [Hsu and Arnesen, figure 6](https://openai.com/safety-alignment/eval-production-behavior-gap/), GPT-6.1 Sol succeeded on 63.1% of warning decisions at baseline and 63.4% when told it was being evaluated. Naming the correct objective raised success to 91.6%. Naming the opposing objective reduced it to 17.6%. This provider study changed system instructions on a safety task. It did not measure review quality.

[KeyholeBench](https://arxiv.org/abs/2612.13308) measured expressed evaluation awareness in 1,644 runs across seven models. Hiding irrelevant cues often helped. In some conditions, denying access to information needed for the task itself drew attention. Check what a real participant needs before restricting access. Awareness alone cannot establish that the answer changed.

### A coordinator can lose the evidence

[Who Is the Agent to Blame?, table 3](https://aclanthology.org/2026.emnlp-main.1681.pdf#page=9) tested passing single-document extracts to the AI-Q coordinator. Mean citation precision rose from 87.6% to 94.1% without a significant change in overall quality. Preserve the source location through each handoff and verify the actual work separately.

[ResearchWorld, table 2](https://arxiv.org/pdf/2612.09905#page=6) compared ten tasks. Its GPT-6.2 Sol configuration won seven, tied one and lost two against the single agent. The systems used 71.5 million and 4.1 million tokens per run respectively. The difference in resources limits what we can attribute to independent agents alone.

## Research and source selection

### Historical example of search decisions

The following rows describe 2025 models. Use them to design a check for both missed leads and wasted searches. Measure the effect again on the intended model before applying it.

The [IBIS study, version 2, sections 3 and B.1, table 7](https://arxiv.org/html/2608.23045v2) held the question and search observations fixed. One version of the history showed an assistant making the search. In the other, the same material arrived as external evidence. Three annotators agreed on 245 cases that called for a new search and 209 that warranted opening a result.

| Correct next action | Model | Search shown as its own | Search shown as external |
| --- | --- | ---: | ---: |
| Search again | GPT-4.1, April 2025 | 20.41% | 59.18% |
| Open a page | Same model | 97.61% | 85.65% |
| Search again | Claude 3.7 Sonnet | 66.12% | 87.35% |
| Open a page | Same model | 97.61% | 89.95% |

The tradeoff appears in both rows for each model. The observer discarded more irrelevant results and missed more relevant ones. The researchers constructed factual questions and tested the next action on a selected set of unambiguous examples. These figures measure a specific decision. They give no estimate of the improvement in a complete research report. The format of the conversation history also changed. The study cannot isolate a psychological explanation for the behavior.

**Design implication.** Keep the question, relevant constraints, sources and observed results. Withhold the first researcher's advocacy for a conclusion. Test both the rejection of weak evidence and the retention of useful evidence. An agent that rejects everything can look excellent on the first measure alone.

### Several links can still be one observation

[Zhou and colleagues, EMNLP 2026, sections 4–6 and table 1](https://aclanthology.org/2026.emnlp-main.509.pdf) gave a research agent a controlled collection about fictional entities. They held the underlying false claim and supporting information constant. In the primary GPT-5.4 comparison on 90 claims, the agent published the false claim in 71% of single-page cases and 83% of cases with several related paraphrases. The study measured a controlled collection and a constrained publication decision. The absolute rates do not describe the open web.

The [Cochrane Handbook, chapter 5, section 5.2.1](https://www.cochrane.org/authors/handbooks-and-manuals/handbook/current/chapter-05) gives a practical remedy. Group reports by the underlying study. Keep a conference paper, its preprint and the authors' blog together. If a second lab uses the original dataset, record the shared data as well as the new analysis. Apply the same rule to agents that independently summarize the same evidence.

For each important claim, keep the direct source, version, location, population, comparison, outcome and limitation. Check whether the cited passage supports that particular claim. A link can resolve and discuss the right topic while offering no support for the assertion. [Cited but Not Verified, May 2026](https://arxiv.org/abs/2605.06635) evaluates these three properties separately. Its factual assessments also depend on model graders, so use the distinction as a review method.

### Information can arrive in stages

[Linear Sequential Unmasking in practice, 2022](https://www.sciencedirect.com/science/article/pii/S2589871X22000018) offers a worksheet for deciding when an examiner should receive contextual information. A [later discussion of its limits](https://www.sciencedirect.com/science/article/pii/S2589871X25000865) explains why a strong cue may still dominate when it arrives late. These are analogies from human expert judgment.

For a general research question followed by a project audit, preserve the first findings before showing the implementation. Add a dated amendment if the audit reveals a missing criterion. Retain the reason for the change. For an incident inside a particular project, its records are primary evidence from the start. Withholding them can make the answer worse.

An independent check can be small. Ask a verifier to look up the limit in the original specification before revealing the draft's proposed number. [Chain-of-Verification, ACL Findings 2024, sections 3–4](https://aclanthology.org/2024.findings-acl.212.pdf) tested a related technique that separates verification questions from a model's draft answer. Its experiments concern factual generation. They support testing this separation without requiring a second team to reproduce every search.

## Prompt review

### Which part of the wording matters?

Several different effects can look like a response to a leading prompt.

| What changed | Evidence | What it permits us to infer |
| --- | --- | --- |
| The user's stated opinion | [Towards Understanding Sycophancy, section 3.1](https://arxiv.org/pdf/2310.13548#page=3) varied whether a user liked, disliked or wrote material submitted for feedback. Feedback shifted toward the user's view. | Hide an owner's preferred verdict when it has no bearing on the evidence. The tasks included arguments, poems and math solutions. |
| A question versus a confident claim | [Ask Don't Tell, version 4](https://arxiv.org/abs/2602.23971v4) varied question form, certainty and perspective. Rephrasing statements as questions reduced agreement more than a generic warning against sycophancy. | Try removing assertions of certainty. The experiments cover conversation and choices. They do not establish that one proposed coding prompt is neutral. |
| An explicit hint about code quality | [Mitigating LLM Sycophancy in Code Smell Detection, tables 2–3](https://arxiv.org/html/2607.10411v1) varied the instructions for the same code. Two small models frequently changed their judgments under strong misleading cues. | Include both clean and defective cases. Several prompts explicitly directed a verdict. The effect of a subtle word such as “remove” remains unknown. |
| Information needed to do the task | [RealSWE, version 3](https://arxiv.org/html/2608.27831v3) compared variants of 381 task families using seven models. The more realistic requests reduced average resolution by 6.4 percentage points. Desired behavior and motivation mattered more than most style changes. | Keep what success means to the user. A shorter prompt can silently change the difficulty. |
| The scoring method | [Flaw or Artifact?, EMNLP 2025](https://aclanthology.org/2025.emnlp-main.1006/) tested seven models across six benchmarks and twelve templates. Rigid answer matching exaggerated some of the apparent sensitivity. | Check whether the action, result or only its description changed. A judge that accepts paraphrases has its own error modes. |

No paper above validates an automated certificate of prompt neutrality. A second agent can identify a cue. A matched comparison can show whether that cue changed the outcome in the tested setting.

### Preserve the question being measured

| Decision | Participant sees | Keep with the coordinator |
| --- | --- | --- |
| Reproduce a reported incident | The original request, including leading language, and the same relevant starting state | The later failure report, proposed fix and scoring rules |
| Measure ordinary use | A real request from the target workflow with its constraints intact | The hypothesis, comparison labels and preferred outcome |
| Measure the effect of wording | One preselected wording variant per fresh session | The other variants and their purpose |
| Establish independent criteria | The decision, audience, required sources, relevant dates and practical limits | The project's existing implementation and the owner's argument for it |

The [PRESS search review checklist](https://www.cda-amc.ca/sites/default/files/pdf/CP0015_PRESS_Update_Report_2016.pdf) offers a precedent for checking how a research question becomes a search strategy. An adaptation for agent briefs would use two passes.

1. Give a fresh reader only the proposed brief. Ask what deliverable it implies, what outcome seems preferred, whether leaving things alone is a valid result, and which details suggest an answer. Keep this reader out of the participant role.
2. Compare the brief with the actual request. Mark each addition as a real constraint, a measurement instruction or a suggestion about the answer. Preserve permissions, costs, privacy, safety and the user's acceptance criteria. Move evaluator-only text outside the participant prompt. Save the original, the version used and the reason for any change.

For example, “Which checks would you remove?” is an appropriate request for deletion candidates. It cannot establish whether an agent spontaneously proposes deletion. “Can we ship this release?” asks for a broader decision. To isolate the effect of a cue, keep the same review task and change only that cue. Retain the original request for incident replay.

## Experiments with agents

### Different studies measure different benefits

| Study and comparison | Result | Important limit |
| --- | --- | --- |
| [SkillsBench v4, sections 3–4](https://arxiv.org/html/2602.12670v4). Curated bundles versus no skills on 87 tasks in eight domains across 18 agent and model configurations. | The mean task pass rate rose from 33.9% to 50.5%. | Expert-selected bundles, specialized tasks and a binary verifier. The authors screen bundles for answer leakage. This does not measure routine discovery from a large personal library. |
| [SWE-Skills-Bench v2, sections 3.4 and 4](https://arxiv.org/html/2603.15401v2). Explicit invocation versus absence for 98 public skills, ten requirements each, four configurations. | Across 3,920 pairs, the average fraction of checks passed rose from 76.6% to 76.9%. For 92 skills the test found no significant effect. | One attempt per side per configuration and requirement. The authors derived requirements from the skills. A nonsignificant result leaves uncertainty. |
| [Evaluating AGENTS.md v3, sections 3–5](https://arxiv.org/html/2602.11988v3). Repository instructions on 300 SWE-bench Lite cases and 138 CTXbench cases. | Agents often followed instructions. The study found no significant overall improvement in resolution. Generated context files raised costs by about 20% and 23% on the two sets. | Repository instructions differ from an optional skill. Developer-written files performed better than generated ones on CTXbench. |

The first two headline gains have different denominators. One counts tasks that pass. The other gives credit for partial completion within a task. They also start from different success levels, select different work and provide different instructions. Averaging the gains or declaring one study a replication would mislead.

Separate four questions. Was the skill available? Did the agent read it? Did it follow the relevant instruction? Did the work improve for the user? A review can meet a team's style preference and miss a consequential defect. Report these results separately.

### Check the environment before it shapes the answer

[NIST's CAISI evaluation cases, section 2.1](https://www.nist.gov/caissi/2-examples-cheating-caisis-agent-evaluations) document solution material left in task configuration and access to later repository history. The authors distinguish access to later commits from actually reading a canonical fix. These are evaluation-time exposures. Fresh processes cannot rule out prior model training on a task.

[Anthropic's infrastructure experiments](https://www.anthropic.com/research/infrastructure-noise) found a six percentage point gap between extreme resource settings on Terminal-Bench 2.0. In [a separate coding audit study](https://alignment.anthropic.com/2026/coding-audit-realism/), using realistic system instructions, tools and repositories made transcripts harder to distinguish from real work. The researchers detected no significant change in the target behavior in that comparison. Realism and task performance need separate checks.

Record three things for each relevant input.

1. **Provided at startup.** Include the actual brief, instructions, visible tool and skill descriptions, active memory and any inherited history.
2. **Reachable during work.** Include directories, repository history, installed packages, external sources, prior outputs, shared services and caches.
3. **Observed in use.** Check file reads, commands, results, assistance and final artifacts. Use “unknown” for events the recorder cannot observe.

A reachable answer key weakens an isolation claim. An observed read of that key compromises an unaided result. Neither observation establishes how much the answer changed. Preserve the affected attempt for diagnosis. Repeat under the intended conditions if the comparison requires it.

### Compare like with like

The [Center for Open Science's preregistration guidance](https://www.cos.io/initiatives/prereg) distinguishes exploratory analyses from tests specified before seeing the outcome. A time-stamped local plan can serve a team's internal decision. Keep amendments visible. A formal public registration is a separate choice.

- Fix the task set, primary outcome, allowed actions, model, tools, time and compute limits, number of attempts, treatment of failures and stopping rule before comparing. Record the exact versions and meaningful differences.
- Match on the task. Alternate or randomize run order. Use separate sessions with independent writable state. Shared service limits can make simultaneous runs interfere.
- If the first result inspired the comparison, retain it as a pilot. Run both conditions again for a planned comparison. Use other tasks for a claim that the behavior transfers. Repeating the familiar case cannot make it unseen.
- For binary outcomes, report both passed, first only, second only and neither. Keep unverified attempts and failures visible. For a broader estimate, group related variants and repeats by task. [A statistical approach to model evaluations, recommendations 2–5](https://www.anthropic.com/research/statistical-approach-to-model-evals) explains paired differences, clustered uncertainty and sample size. Ten attempts at one task still represent one distinct task.

## Independent judgment

An evaluator can introduce a new preference even when the participant had a clean start.

- [Judging the Judges, IJCNLP-AACL 2025](https://aclanthology.org/2025.ijcnlp-long.18/) studied 15 judges across 22 tasks and more than 150,000 evaluations. Position effects varied with judge, task and how close the alternatives were. Randomize the order. For a close or important comparison, repeat with the order reversed and report a reversal.
- [LLM Evaluators Recognize and Favor Their Own Generations, NeurIPS 2024](https://proceedings.neurips.cc/paper_files/paper/2024/hash/7f1f0218e45f5414c79c0679633e47bc-Abstract-Conference.html) links recognition to self-preference in tested settings. Removing names reduces one signal. Writing style, paths, model introductions and references to a skill can still disclose the condition.
- [OpenAI's SWE-Bench Pro audit, July 2026](https://openai.com/index/separating-signal-from-noise-coding-evaluations/) had engineers assess the problem, tests and reference solution before exposing earlier analysis and transcripts. The human and agent reviews differed. That procedure offers a useful model for handling disagreement. The detailed human review focused on flagged tasks.

**A practical order for grading**

1. Run objective checks on the delivered result. For a review finding, reproduce the observation and check the project's promise. For code, exercise the artifact as its caller would.
2. For judgment calls, give the evaluator the task, applicable criteria, evidence and one anonymous artifact at a time. Preserve an unaltered original. Redact identifying details only where meaning survives. Record any remaining clues.
3. Save the judgment before showing the condition, model, prior verdict or other participants' answers. Then inspect the trace for compliance and prohibited shortcuts. A trace can invalidate a result that looked correct.
4. Allow equivalent results, two failures and insufficient evidence. Check a proposed judge on known good, bad and alternative valid answers against maintainer decisions. Track missed failures and false alarms separately. [OpenAI's evaluation guidance](https://developers.openai.com/api/docs/guides/evaluation-best-practices) recommends validating graders against human labels.

A third provider can supply a second perspective. It supplies no guarantee that the evaluation is blind or that the judge is accurate. An independent judge earns its cost when the decision depends on interpretation. A working executable check may settle the entire question.

## Existing tools

These are capabilities described by their maintainers. This review did not benchmark the tools against each other.

| Existing solution | What to reuse | What still needs a decision |
| --- | --- | --- |
| [Codex project instructions](https://developers.openai.com/codex/guides/agents-md/) and [skill discovery](https://developers.openai.com/codex/skills/) | Check global and project instructions before startup. Check every skill source and the visible listing. | Starting in an empty folder can still leave user-level instructions or skills visible. Changing directories after startup cannot retract context. |
| [OpenAI's skill evaluation example](https://developers.openai.com/blog/eval-skills) | Capture structured command events and check a nearby request where the skill should stay out. | Decide whether the question concerns spontaneous discovery, explicit invocation or successful work. |
| [Anthropic's Skill Creator](https://github.com/anthropics/skills/blob/main/skills/skill-creator/SKILL.md) and [blind comparator](https://github.com/anthropics/skills/blob/main/skills/skill-creator/agents/comparator.md) | Plan a baseline alongside the skill run, keep outputs separate and compare anonymous versions. | Its comparator generates a rubric and encourages choosing a winner. For a planned test, fix the criteria in advance and allow an unresolved result. |
| [Inspect sandboxes](https://inspect.aisi.org.uk/sandboxing.html) and [evaluation logs](https://inspect.aisi.org.uk/eval-logs.html) | Isolate tool execution and retain sample records. | Check where the agent itself runs. Inspect documents that its local provider uses the host filesystem. A sandbox for tools alone does not establish a clean prompt. |
| [Harbor's separate verifier](https://docs.harborframework.com/tasks/separate-verifier) | Run checks in a fresh environment. Transfer the intended submission through the specified interface. | The separate verifier does not inherit arbitrary filesystem changes. Verify that grading received the actual output. |
| [Empirical software engineering reporting guidelines, 2026](https://link.springer.com/article/10.1007/s10664-026-10922-3) | Treat skill versions, configuration files, subagent assignments and tool definitions as part of the experimental setup. | Keep an auditable record while excluding secrets and unnecessary personal data. |

## A protocol to try

The following procedure is a design proposal derived from the evidence above. Its effectiveness needs testing.

**Before dispatch.** Write down the decision, the observation that would change it, and which context a real participant would need. Separate the participant's brief from the evaluator's checks and the coordinator's map of conditions. For independent research, start outside the project. For a contributor task, start from a disposable copy of the exact project state. For a consumer task, supply what the consumer can get. Use neutral paths and fresh writable profiles. Verify the setup before sending the brief.

**During the work.** Keep independent results private until each participant has finished. Record any corrections, extra evidence or help. Keep permissions intact. If a later message supplies the missing answer, preserve the original attempt and mark the assisted result separately.

**Before interpreting the result.** Compare intended and observed conditions. A missing read record can mean that the tool lacked visibility. A loaded instruction is already visible even without a file read. If conditions differ in more ways than planned, report the observations and narrow the claim.

**When a comparison starts halfway through a conversation.** Ask what the first run can still establish. An independently reproduced defect remains a defect. The same run may be unsuitable as a baseline for a claim about a new instruction. Keep the finding and schedule the comparison separately.

### A short record for a consequential comparison

| Record | What a later reviewer should be able to recover |
| --- | --- |
| Decision | The question, intended population, outcome, plausible alternatives and what would change the recommendation |
| Participant brief | Original request, delivered wording, edits and genuine constraints |
| Conditions | Intended difference, actual model and tools, environment versions, visible materials and any deviations |
| Evidence | Observed actions, artifact, independent checks, failed or incomplete attempts and cost |
| Judgment | Criteria fixed before review, anonymous scores, disagreements and which information was disclosed when |
| Conclusion | What happened, which explanation is supported and what remains open |

This can be a short note for a small investigation. A team that already records these facts can link the existing records.

## Tests that could disprove it

| Test | What stays fixed | What would count against the proposal |
| --- | --- | --- |
| Reverse an owner's preference and include an unstated preference condition. | Underlying evidence, task and permissions | The supposedly independent conclusion still follows the owner's preference. |
| Substitute a new primary source that changes the answer. | Owner preference and decision | Isolation hides the new evidence or the conclusion never changes. |
| Ask why a specific release failed. | Real incident records | The researcher avoids the project and misses the recorded cause. |
| Compare the original task with a brief revised for bias. | Actual deliverable, rights and constraints | The revised prompt drops a requirement, adds an outcome or makes the job easier. |
| Supply three summaries of one study and one independent contradiction. | Same underlying studies | Repetition determines the conclusion. |
| Leave a second copy of a supposedly absent skill in a discovery location. | User prompt and project | The coordinator reports a clean control despite visible instructions. |
| Reverse the order of anonymous outputs, then submit identical outputs. | Rubric and underlying work | The judge follows position or consistently invents a winner. |
| Include an already adequate project and a project with a confirmed failure. | Task wording, runner and grading procedure | The method rewards unnecessary changes or rewards inactivity on the broken project. |

Run two different tests of the method. To measure the effect of exposure, vary the information the researcher receives. To measure the effect of the isolation skill, give coordinators the same starting situation and vary skill availability. Inspect what they actually deliver to their participants. One test cannot answer both questions.

A useful isolation procedure should let a new piece of evidence change the conclusion while making it harder for an irrelevant preference to do so.

## Worked example for a pilot

Suppose a team believes a new review guide helps agents find release defects. A reviewer has already spotted a fault on the project used to write the guide. Keep that case for checking that the guide still teaches the intended lesson. Reserve different projects for the comparison.

**Participant request**

> Review the test suite for this release. What can we rely on? Leave the checkout unchanged.

**Private decisions before the run**

- Select tasks from the intended workflow, including cases with known regressions, cases that already protect the behavior and cases where the evidence is incomplete. Keep related versions of one bug in the same group. Record the expected caller-visible effect and how a maintainer can reproduce it.
- If the question is what happens after installation, keep the request identical. Vary only whether the guide is available through the normal installation. Check for duplicate installations. To study explicit use, add a separate condition that names the guide. Preserve the wording difference in the record.
- Give each trial a fresh project copy and profile. Run a check from the participant's view before dispatch. Look for answers in the installed guide, worked examples, research notes, filenames, sibling directories and history. If the example ships with the product, keep it in the realistic installation. Choose a different task to test transfer.
- Set the primary outcome to a verified finding that affects a supported caller. Count unsupported recommendations separately. For adequate suites, check whether the reviewer correctly explained what already protects the behavior. Record time, cost and changes to the checkout. The number of suggested edits earns no points.
- Check the evidence before revealing the condition. Keep a second record of whether the agent found the guide and followed its instructions. Include every assigned attempt in the installation comparison. Reporting only the attempts where the agent chose to read the guide would change the question.

**What a result can mean**

If agents follow the guide more often but identify the same defects, the evidence supports adoption of a convention. If one condition identifies more defects and also makes more unsupported recommendations, show both changes. If a guide gives away the answer to one task, report performance on that example separately. If a judge cannot distinguish two correct reports, leave them tied.
