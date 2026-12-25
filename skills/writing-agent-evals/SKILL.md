---
name: writing-agent-evals
description: Write or improve evaluations for agent workflows and skills, diagnose failures from traces, or compare agent behavior across revisions.
when_to_use: >-
  Invoke for “Improve the eval for our review skill” or “Why did this run pass with a wrong answer?”
  Skip this skill for “Turn this workflow into a skill.” Use skill-authoring to author it, then use this skill to test it.
---

Identify the decision the evaluation must support. For a single incident, compare the user's request with the work delivered. Locate the first wrong action and check what the agent could see. Separate observations from possible causes. An edit inside a skill cannot explain a missed activation if the agent never saw the edit.

Check locally and replay compatible recordings by default. Only an explicit user request for new live evaluations authorizes provider calls. Apply this limit to workers, nested evaluations and retries. Never record to fill a gap. Report missing or stale evidence. For requested acceptance trials, use the same cases on GPT-6 Luna and GPT-6.3 Astra. Report results separately for each model.

## When the runner falls short

If the runner appears unable to express a trial, isolate a session, handle cancellation or report evidence, read and apply `build-or-reuse` before adding code to the harness. Check the actual API and who maintains it. Use the supported operation or, when authorized, contribute the missing operation to the runner with a regression test. Return to the original case and verify it through the public interface. Keep prompts, fixtures, expected behavior and project policy in the suite. A routine case or grader edit needs no ownership review.

## Change one prompt

Run `acp-evals plan suite.mjs --baseline DIR --format json` against the saved results. Identify reusable, stale, missing and blocked trials. Report the sessions, prompts and historical cost by currency. Keep unknown costs separate. Replay a grader change offline.

For one edit, use `acp-evals iterate suite.mjs --case ID --model MODEL --mode MODE --baseline DIR`. Use the actual model and mode from the plan. This previews or replays repeat 1. A preview cannot establish new behavior. Keep development trials separate from acceptance. See [the iteration procedure](references/evaluation.md#iterate-on-a-case).

When a user corrects a prior answer, replace `prompt` with `turns` in that case. Use one object with a `prompt` per message. Keep the order and use one session. Check the original answer and the correction separately. A changed follow-up invalidates that conversation. Do not start a second agent to simulate continuity.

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

Run `node <this-skill>/scripts/run-cases.mjs PATH/TO/SKILL_DIRECTORY` after the last edit. This checks cases and the grader offline and replays saved evidence in `.cache/visionairy/<skill-name>` if present. Use `--recordings DIR` for another recording. Use `--plan` to count trials without a provider.

With a build that supports iteration, add `--plan --recordings DIR` for a refresh estimate or `--iterate CASE_ID --recordings DIR` to inspect one case. Use the case's `id` or `request-N` for an unnamed case. Only for an explicit recording request, add `--record NEW_DIR` to that iteration. It uses only Luna. Keep paired validation separate.

For explicitly requested recording, use `--record NEW_DIR` with a new private directory outside the skill. Verify the confirmed model. Recording requires Node.js, acp-evals and codex-acp.

Review recorded answers, actions and files against `expect`. Separate offline checks from observed activation, bypass and task results. A failed launch leaves the case untested.

## Other evaluation work

- For a batch of recordings or a judge audit, use the [trace review procedure](references/review.md). Review apparent successes as well as failures.
- To build a case or compare drafts, follow the [evaluation procedure](references/evaluation.md). Give the fresh agent the original user task. Keep the incident, answer and scoring rules with the grader. Preserve the starting files, permissions and misleading evidence.
- To check a generated skill, give it to a fresh agent. Inspect its actions and the outcome. A proposed command cannot prove execution.

Report activation, bypass and task success separately. Check compliance, transfer to new work and improvement over a baseline only when the evidence permits each claim. Keep incomplete attempts visible. Use matched passing trials for resource comparisons. For routine skill edits and local checks, use `skill-authoring`.
