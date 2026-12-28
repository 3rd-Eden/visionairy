---
name: skill-authoring
metadata:
  visionairy-folder: create-or-edit-skill-md
description: Create, name, review, update or split agent skills. Edit SKILL.md. Skip work on evals alone. Use writing-agent-evals for that.
when_to_use: >-
  Invoke for “Turn this workflow into a skill”, “What should we call this skill?” or “Add this workflow to our existing skill.”
  Skip this skill for “Improve the eval for our review skill.” Use writing-agent-evals.
  Run an existing workflow with its own skill.
---

Identify the decision the user wants to change. **Before proposing a directory, count or edit**, read the target project's `VISION.md` if present, the source notes and the `VISION.md` and `SKILL.md` of each relevant skill. Check neighboring owners too. For a review or workshop, give the findings in chat and leave files unchanged.

Follow the [scope procedure](references/scope.md) to decide who owns each result. A split cannot override an exclusion. For multiple end-user requests, run the scope check before editing. For creation and behavior changes, read the installed `writing-agent-evals` in the same task. If it is absent from the skill list, use the fallback below. Use `skill-creator` alongside this skill when it provides scaffolding. Stay within the project and listed skill paths.

## Choose a name the agent can use alone

Before you propose a name or review one, compare the intended request with the closest request this skill should skip. **Read the name beside its neighbors without the descriptions or the project's `AGENTS.md` table.** Codex can show only `name (file: r1/name/SKILL.md)`. The `npx skills add` installer drops parent folders.

Choose the shortest familiar action or result that distinguishes the two requests. Keep a word the user can type after `$`. Drop synonyms and internal nicknames that need an explanation. If both requests still fit, change the word that separates the jobs. For example, `release-check` and `release-notes` tell a reviewer which skill checks readiness and which writes the announcement.

Check the [name limits](references/frontmatter.md#choose-the-installed-name) before you suggest a path. Give the name, matching directory and reason for the choice. **If the user supplied candidates, explain each conflict in the reply.** Show which words disappear on installation or how many characters the full plugin name uses against the limit. Keep existing names and paths unless the user approves a rename. Report likely confusion separately from activation observed in a trial.

## Decisions during a task

When a workflow can encounter a decision another skill owns, put the handoff in `SKILL.md` before the affected action. State the observable trigger, the skill to read and apply, the evidence or decision it returns, and where the original task resumes. Keep the procedure with its owner. A handoff confers no extra permission.

Save a case that starts as an ordinary task and exposes the decision during the work. Leave the supporting skill unnamed in the request. Check that the agent reads it before acting, uses the result and finishes the original task. Pair it with a close case that needs only the first skill. Record a missing trace as unverified.

## Build and verify each skill

**Separate the incident, the lesson and the test of transfer.** Keep the original request for replay. Before writing examples, reserve a different task that needs the same judgment. Choose it from another workflow when possible. Keep that task and its solution out of the teaching material and the participant's installation until the trial. A new name on the same example is still a replay. Use research-isolation to check a handoff for clues.

Use the installed `vision-and-scope` skill for each new vision or approved scope change. Target the skill directory. Follow the [local vision guidance](references/scope.md#write-the-skill-vision) even when that skill is unavailable. **Every new skill, including each part of a split, needs its own `VISION.md` beside `SKILL.md`.** Preserve accurate visions. A skill vision guides its maintainers. When the skill runs, the user's project vision still governs that project.

1. Save evaluation cases **before** drafting the instructions. Use `writing-agent-evals` to extend the project's suite or create `<skill>/evals/cases.acp-evals.mjs`. Reuse the project's agent aliases. For each new skill, test an observable success criterion and a close bypass. After a split, use the other skill's real request as the bypass.

   If the evaluator skill is unavailable, follow a neighboring suite or the project's acp-evals API. Use `skill('../SKILL.md', scenarios)` and one `scenario` per request with a stable ID. Pair `skillUsed(true)` or `skillUsed(false)` from `acp-evals/scorers` with a separate check of the result on each route. If a project setting is missing, report which check needs it.

   **Can a fresh agent answer the bypass without reading this skill?** Keep the request intact. Put starting files and any needed ownership decision in the scenario's `fixtures`. Use `{ text }` for literal contents. Keep the grading rules private. A handoff that depends on a fact found only inside the skipped skill cannot be tested that way.

2. Write `SKILL.md` with YAML between `---` lines. Match `name` to the directory. Some hosts show only `description`. Others shorten or omit it. Put the main task first. For a close bypass, add “Skip this skill for …” to **`description` itself**. Name the excluded action and its owner. Naming the owner alone can still attract the request. In `when_to_use`, give real requests for “Invoke for …” and “Skip this skill for …” with the bypass handler. Repeat the assignments in the body. Give manual skills the command. For invocation controls or strict exports, see the [frontmatter reference](references/frontmatter.md).
3. Open with the necessary fact or action. Omit the title. Give the decisions an agent needs to adapt examples and check plausible mistakes. Verify commands, inputs, outputs, errors and access. Use only supported fallbacks. Reuse project code for deterministic work. Keep branch details in bundled `references/` with relative links and reading conditions. Keep external citations in the README.
4. Deliver agreed examples and diagrams with the skill. Put the diagram in the README and link the worked example. From this authoring skill run `node scripts/check_frontmatter.mjs PATH/TO/SKILL.md` and `node scripts/check_opening.mjs PATH/TO/SKILL.md`. For an OpenAI plugin submission, add `--plugin NAME` to the frontmatter check. Check new visions together with `node scripts/check_vision.mjs PATH/TO/SKILL.md ...`. Each command exits nonzero on errors. For missing YAML support run `npm install --prefix scripts --ignore-scripts --no-package-lock`.
5. **Check the saved cases after the last edit.** Review the config and suites before loading them. In a trusted project with the CLI installed, set `suite` to the project-relative entry path and run `npx acp-evals "$suite" --plan --format json`. Confirm both routes, fixtures, conditions, targets and task checks. Remove `--plan` to replay compatible recordings. If the CLI or recordings are absent, report the gap. Respect offline limits.

   Only an explicit user request for new live evaluations authorizes provider calls. Apply this limit to workers, nested evaluations and retries. Never record to fill a gap. Report missing or stale evidence. Follow the evaluator's session limits. For a requested development recording, select one Luna trial. For requested acceptance trials, use the same cases on GPT-6 Luna and GPT-6.3 Astra. Report results separately for each model.

## Before you finish

Trace one request and one bypass from each vision through the description, instructions, guide and saved cases. Check that the right skill owns the result and leaves the other owner's work intact.

Check each saved request and bypass against the final files. Report offline validation separately. Only compatible completed recordings can establish agent behavior.

Keep a valid failing request as a regression case. Fix the skill and check the same request offline. Never replace a close bypass with an easier question to get a pass. If a fixture or check is wrong, explain the error and preserve the original decision. Report remaining failures and unverified outcomes.

Report each case path, the command, and separate activation, bypass and task outcomes. Identify any example the participant could copy. Report transfer only for unfamiliar work. Verify every other requested artifact, including examples and diagrams.

Use `writing-agent-evals` for standalone evaluation, trace analysis and comparisons. Save the original first for comparisons. Use the target skill for requests to run an existing workflow.
