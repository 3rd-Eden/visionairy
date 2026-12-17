---
name: agent-skills
description: Use when asked to create a skill, add a skill under skills/, or update or review a SKILL.md. Covers project skill layout, deciding which tasks to split, and writing and running the required evals. Use alongside skill-creator when it provides scaffolding.
when_to_use: >-
  Invoke for “Turn this workflow into a skill,” “Let's build the skill we discussed” or “Add this workflow to our existing skill.”
  Skip this skill for “Improve the eval for our review skill.” Use writing-agent-evals.
  Run an existing workflow with its own skill.
---

Identify the decision the user wants to change. **Read the source notes and existing skill bodies before proposing a directory, count or edit.** The author's instruction to “update the skill” does not determine the scope.

Then read the [scope procedure](references/scope.md). For multiple end-user requests, run its scope check before editing. Use identical result labels for variations. Give independent jobs distinct descriptions and directories. For creation and behavior changes, read the installed `writing-agent-evals` in the same task. If it is absent from the skill list, use the fallback below. Stay within the project and listed skill paths. Deliver saved and executed cases with each skill. Track requested examples, diagrams and other files as well.

## Build and verify each skill

**Separate the incident, the lesson and the test of transfer.** Keep the original request for replay. Before writing examples, reserve a different task that needs the same judgment. Choose it from another workflow when possible. Keep that task and its solution out of the teaching material and the participant's installation until the trial. A new name on the same example is still a replay. Use research-isolation to check a handoff for clues.

1. Save the user requests as evaluation cases **before** drafting the instructions. Extend the existing suite for this skill. For a new skill, write `<skill>/evals/cases.json` using the format in `writing-agent-evals`. Include a natural request, the expected result and a close bypass. After a split, use the other skill's real request as the bypass. Keep the answer and grading criteria out of the prompt.
2. Write `SKILL.md` with YAML between `---` lines. Match `name` to the directory. In `description`, identify the task before the agent chooses a tool. In `when_to_use`, give real requests for “Invoke for …” and “Skip this skill for …” with the bypass handler. Repeat the assignments in the body. Give manual skills the command. For invocation controls or strict exports, see the [frontmatter reference](references/frontmatter.md).
3. Open with the necessary fact or action. Omit the title. Give the decisions an agent needs to adapt examples and check plausible mistakes. Verify commands, inputs, outputs, errors and access. Use only supported fallbacks. Reuse project code for deterministic work. Keep branch details in bundled `references/` with relative links and reading conditions. Keep external citations in the README.
4. Deliver agreed examples and diagrams with the skill. Put the diagram in the README and link the worked example. From this authoring skill run `node scripts/check_frontmatter.mjs PATH/TO/SKILL.md` and `node scripts/check_opening.mjs PATH/TO/SKILL.md`. Both exit nonzero on errors. For missing YAML support run `npm install --prefix scripts --ignore-scripts --no-package-lock`.
5. **Run the saved cases after the last edit.** For cases.json use the installed evaluator's path in this command for every skill.

   ```sh
   node <writing-agent-evals>/scripts/run-cases.mjs <skill-directory>
   ```

   Run the evaluator as its own command. If the host blocks consumer startup with a permission error, request approval for that exact command through the host when permitted, then retry it. Do not retry a denied request.

   Use an existing suite's runner where applicable. If the evaluator is unavailable, save each prompt, expected action and outcome, then run them with fresh agents when permitted. Only a project rule that reserves live sessions for CI permits the offline procedure in `writing-agent-evals`. For a behavior-preserving text edit, use the local checks.

## Before you finish

For each new or changed behavior, verify that the saved cases exist and the run returned a **completed** result for both activation and bypass. A failed launch, local checks and a plan leave this work unfinished. Resolve setup errors and retry within the user's permissions.

Keep a valid failing request as a regression case. Fix the skill and rerun the same request. Never replace a close bypass with an easier question to get a pass. If a fixture or check is wrong, explain the error and preserve the original decision. Report remaining failures and unverified outcomes.

Report each case path, the command, and separate activation, bypass and task outcomes. Identify any example the participant could copy. Report transfer only for unfamiliar work. Verify every other requested artifact, including examples and diagrams.

Use `writing-agent-evals` for standalone evaluation, trace analysis and comparisons. Save the original first for comparisons. Use the target skill for requests to run an existing workflow.
