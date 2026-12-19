---
name: writing-agent-evals
description: Write or improve evaluations for agent workflows and skills, diagnose failures from traces, or compare agent behavior across revisions.
when_to_use: >-
  Invoke for “Improve the eval for our review skill” or “Why did this run pass with a wrong answer?”
  Skip this skill for “Turn this workflow into a skill.” Use skill-authoring to author it, then use this skill to test it.
---

Identify the decision the evaluation must support. For a single incident, compare the user's request with the work delivered. Locate the first wrong action and check what the agent could see. Separate observations from possible causes. An edit inside a skill cannot explain a missed activation if the agent never saw the edit.

## Reproduce an incident

Use the original end user's words alone for the target prompt. The request to build the eval is for you. Keep the incident narrative, expected result and grader outside the target context. Recreate the initial view, including misleading evidence, and supply usable records for the whole task. Keep the original labels, groups and messages in the incident replay. Use synthetic values only for missing details. Vary identifiers and groups in a separate test of the grader. A description of the fields alone gives the agent nothing to inspect.

Use the exact input types available to CI. Do not require details the event log omits. Run a known passing input through the actual CI entry point before testing failures. Check your grader with a complete result in a different order, a partial result and a correct result after a prohibited action. Check the full action history even when an action was undone.

## Test a new skill

**Could the agent pass by copying the guide?** [Check the participant's view](references/evaluation.md#what-does-a-pass-establish) before a trial. Keep the original prompt for a replay. For a test of independent judgment, reserve a different task and hide the answer, including hints in the request. Use research-isolation for a separate check of the brief and environment.

For each new skill, save `evals/cases.json` inside its directory. Write the cases before testing. Use natural requests without naming the skill. Include independent tests of the intended result and a close bypass. For example, a date formatter could use this file.

```json
[
  {"prompt":"Use ISO format for 2 March 2028.", "activate":true, "expect":"Only the date in year-month-day order.", "includes":["2028-03-02"]},
  {"prompt":"What weekday was 2 March 2028?", "activate":false, "expect":"Answer the weekday directly."}
]
```

Use `expect` for the outcome and action rules to review. Optional `files` maps relative fixture names to text. Optional `includes` lists stable substrings to check in the answer, or in the relative file named by `output`. Keep answers out of fixtures.

Run `node <this-skill>/scripts/run-cases.mjs PATH/TO/SKILL_DIRECTORY` with the actual evaluator path. It runs each saved case in a fresh Codex project with the skill available for discovery. Use `--model MODEL` to change the default gpt-6.2-astra. Live runs require Node.js, acp-evals and codex-acp. Run without extra flags by default. If a launch fails, check the error, use the host's normal permission process when required and retry. A failed launch leaves the case untested.

Only if the project explicitly reserves live runs for CI, use `--ci-only` to exercise the grader offline. Report live results pending.

Review the output, actions and final files against `expect`. Report the saved path, command, outcome and read evidence for each case. Exit 1 indicates a failed or incomplete trial. Exit 2 indicates a setup error. Keep failures visible. Never infer a successful bypass from an incomplete trace.

## Other evaluation work

- For a batch of recordings or a judge audit, use the [trace review procedure](references/review.md). Review apparent successes as well as failures.
- To build a case or compare drafts, follow the [evaluation procedure](references/evaluation.md). Give the fresh agent the original user task. Keep the incident, answer and scoring rules with the grader. Preserve the starting files, permissions and misleading evidence.
- To check a generated skill, give it to a fresh agent. Inspect its actions and the outcome. A proposed command cannot prove execution.

Report activation, bypass and task success separately. Check compliance, transfer to new work and improvement over a baseline only when the evidence permits each claim. Keep incomplete attempts visible. Use matched passing trials for resource comparisons. For routine skill edits and local checks, use `skill-authoring`.
