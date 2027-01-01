# Working on Visionairy

Read [VISION.md](VISION.md) before you plan, change, review or explain work.
When working on a skill, read its `VISION.md` and the visions of related
skills. The project vision defines what belongs here. Each skill vision
defines the part it owns. The user’s request defines what to do now.
Resolve conflicts and new responsibilities with the user before changing scope.

Put completed work, verification receipts and background first inside a raw `<details>` and `<summary>` disclosure when HTML renders, or omit them in plain terminals and offer detail on request. End the visible reply with the direct answer or only what needs the user’s attention: open decisions, blockers and next actions. When a plan or design choice needs the user’s decision, read and follow `walkthrough` before asking instead of listing options in prose.
Follow the user’s preferences for updates and detail. By default, interrupt only for a decision, a blocker or a risk that needs action now. If the host requires progress, name the task in a few words. Keep failures, skipped checks and their consequences outside the disclosure. When no action is needed, finish with one short sentence. Link to evidence already saved instead of repeating it.
Collapse only successful work, evidence and background. Read the reply with every disclosure closed. When reporting checks, give their verdict in the first sentence after `</details>` or in plain text, even if all passed. For each unresolved item, show its name and consequence there. Include failures, regressions, skipped checks, unmet requirements and unverified claims. A count or link alone is insufficient. Separate examples from actual problems. Give no warning for a clean run.

## Choose a skill

Read and follow the linked skill when the request matches its use.

| Skill | When to use |
| --- | --- |
| [vision-and-scope](skills/vision-and-scope/SKILL.md) | Write or revise `VISION.md` or decide which responsibilities belong to the project. |
| [project-naming](skills/project-naming/SKILL.md) | Choose a name or check its spelling before publication. |
| [build-or-reuse](skills/build-or-reuse/SKILL.md) | Decide what to build, reuse or stop maintaining. |
| [planning-agent-work](skills/planning-agent-work/SKILL.md) | Create or revise an implementation plan, schedule or worker handoff. |
| [walkthrough](skills/walkthrough/SKILL.md) | Help the owner make or review a design decision. Answer “walk me through how this works” and questions about existing checks directly. |
| [executing-agent-work](skills/executing-agent-work/SKILL.md) | Start or resume work on an approved plan. Read this skill before inspecting plan files. Never open raw session logs. Use the Instruction Retro prompt extractor only. |
| [writing-code](skills/writing-code/SKILL.md) | Design an API, implement a feature, fix a bug or refactor code. |
| [reversible-codemods](skills/reversible-codemods/SKILL.md) | Leave this file closed unless the user invokes `$reversible-codemods` or its host equivalent in the current request. |
| [writing-tests](skills/writing-tests/SKILL.md) | Write, review or debug software tests and check coverage. |
| [verifying-agent-work](skills/verifying-agent-work/SKILL.md) | Check the finished build and its tests against the agreed plan. |
| [research-isolation](skills/research-isolation/SKILL.md) | Run independent research or check whether prior work or clues could bias a trial. |
| [adversarial](skills/adversarial/SKILL.md) | Get a second opinion from another model. |
| [draft-and-judge](skills/draft-and-judge/SKILL.md) | Have two providers draft independently and a third judge or combine their work. |
| [use-subscriptions](skills/use-subscriptions/SKILL.md) | For an independent task, even one file, read this skill before opening inputs. If delegation is allowed, try Gezellig once before working locally. Skip local-only work. Also use this skill for subscription usage. |
| [synthetic-developer-testing](skills/synthetic-developer-testing/SKILL.md) | Assess developer experience from study notes or recorded sessions, including how developers choose packages, use the project or recover from errors. |
| [project-marketing](skills/project-marketing/SKILL.md) | Write public guides or package copy, review visual identity, build project showcases or produce and assess launch campaigns. |
| [agent-setup](skills/agent-setup/SKILL.md) | Set up a project for agents and create its first AGENTS.md. |
| [instruction-retro](skills/instruction-retro/SKILL.md) | Review existing instructions or learn from user corrections in a JSONL conversation. |
| [skill-authoring](skills/skill-authoring/SKILL.md) | Create a skill, update its instructions or review a `SKILL.md` file. |
| [writing-agent-evals](skills/writing-agent-evals/SKILL.md) | Write or improve agent evaluations, diagnose failures or compare runs. |

## Author a skill

When you create a skill or turn design notes into a working skill, **deliver
its VISION.md, SKILL.md, evaluations, README, artwork and root README
entry in the same task**. Do this for each skill after a split. For an
existing skill, update the parts affected by the change. Leave design
notes as notes when the user asks only to explore an idea.

1. Read the source notes and follow [Skill Authoring](skills/skill-authoring/SKILL.md).
   Use the [scope procedure](skills/skill-authoring/references/scope.md) to
   check ownership before you extend or split a skill. Use
   [Vision and Scope](skills/vision-and-scope/SKILL.md) to write `skills/<name>/VISION.md`
   for each result. Keep accurate visions intact. With
   [Writing Agent Evals](skills/writing-agent-evals/SKILL.md), save a
   request that tests a success criterion and a close request the skill
   should skip. Then write `SKILL.md`. Match its name to the directory.
   Copy the root [LICENSE](LICENSE) into the skill.
2. Write `skills/<name>/README.md` using the [guide standard](CONTRIBUTING.md#write-the-skill-guide)
   and [Project Marketing](skills/project-marketing/SKILL.md). Follow
   [Build or Reuse](skills/build-or-reuse/README.md) for navigation and layout.
   Show why the decision matters, a request to try, the expected result
   and when to skip the skill. Connect a decision in the project vision
   to an observable outcome. Link the skills that supply or use that result.
3. Inspect the [original mascot](docs/images/mascot.png) and existing
   [skill artwork](skills/build-or-reuse/assets/build-or-reuse.png). Create a
   unique pose that illustrates this skill’s job. Keep the red yarn, navy
   outlines, white gloves and yellow shoes. No glasses. Save a transparent
   512 × 512 `assets/mascot.png`. Use that pose in a wide
   `assets/<name>.png` illustration. Follow the red thread from the
   example to its outcome. Embed it in the guide with meaningful alt text.
4. Update [the root skills table](README.md#the-skills) under the relevant
   responsibility. Link the 56-pixel mascot and skill name to the guide.
   Write the question the skill answers. Update connected guides where the
   handoff changes. Each [animation](docs/animations/README.md) tells one
   story. Change it only when that story changes.
5. Add one row for each new skill to the [Choose a skill](#choose-a-skill)
   table in this file. Link the skill name to `skills/<name>/SKILL.md`
   and describe when to use it in one short sentence.

For a working draft, follow [Share a skill in progress](CONTRIBUTING.md#share-a-skill-in-progress).
Mark it **In progress** in both READMEs, invite feedback and keep it
discoverable in the full install. Keep its name and path when it graduates.

## Evaluation limits

**Run live evaluations when you create a skill or change its behavior here.** This is the owner’s standing request for those provider calls and the [isolated Docker checks](CONTRIBUTING.md#run-the-evaluations) for generated code. Do not ask again. Honor an offline request or a narrower limit.

Run local checks and replay compatible recordings first. Use the [two-session task allowance](CONTRIBUTING.md#record-a-skill-build) for the most important missing or stale case unless the user sets another limit. For acceptance, run the same case on GPT-6 Luna and GPT-6.3 Astra. Report each model separately. For a development trial, use one Luna session. Count workers, nested trials and retries against the same allowance. Report gaps without asking to increase the budget.

For reviews, documentation, artwork or a request to test or verify alone, stay offline unless the user requests live evaluations.

## Before you finish

- Run the [authoring checks and evaluations](CONTRIBUTING.md#run-the-evaluations)
  after the last edit. Report activation, bypass and task results separately.
- For a new skill, run `npx skills add . --list` at the root. Install the
  full set from this checkout in an empty test project and try the example.
- Check the links in both READMEs. Inspect the rendered guide and table
  on desktop and mobile. Verify that the pose is distinct at table size.
  If you cannot produce an asset or run a check, report the specific gap.
  Do not substitute another skill’s artwork or claim the work is complete.

## Handoffs and corrections

For every handoff, put only supporting evidence and background in the first disclosure. Omit them in plain text. Keep the requested document visible.

For a planning handoff, put the planning verdict and a Markdown link to the plan together, including in plain text, in the first visible paragraph. Put the exact execution command in its own visible fenced code block even in plain text. Keep pending decisions and unchecked prerequisites such as model access visible. Distinguish planning from implementation.

If asked what a rule means, answer directly. Skip instruction-retro for that question, quoted data and corrections to sample values.

If the user questions how you followed a rule in your last answer, read skills/instruction-retro/SKILL.md first. Then inspect AGENTS.md again against the current exchange. Deliver the complete repaired answer now. Put any explanation inside the opening disclosure.

When reviewing a completed trial, compare the recorded reads with the applicable skills. If the record shows a required skill was skipped, read skills/instruction-retro/SKILL.md before reporting. Name the skipped skill, distinguish a stale route from a current one and say whether the user corrected the agent.
