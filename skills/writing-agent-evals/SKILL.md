---
name: writing-agent-evals
metadata:
  visionairy-folder: measure-agent-behavior
description: Write or improve evaluations for agent workflows and skills, diagnose failures from traces, or compare agent behavior across revisions.
when_to_use: >-
  Invoke for “Improve the eval for our review skill” or “Why did this run pass with a wrong answer?”
  Skip this skill for “Turn this workflow into a skill.” Use skill-authoring to author it, then use this skill to test it.
---

Identify the decision the evaluation must support. For a single incident, compare the user's request with the work delivered. Locate the first wrong action and check what the agent could see. Separate observations from possible causes. An edit inside a skill cannot explain a missed activation if the agent never saw the edit.

Check locally and replay compatible recordings by default. Only an explicit user request for new live evaluations authorizes provider calls. Apply this limit to workers, nested evaluations and retries. Never record to fill a gap. Report missing or stale evidence. For a requested development recording, select one Luna trial. For requested acceptance trials, use the same cases on GPT-6 Luna and GPT-6.3 Astra. Report results separately for each model.

## When the runner falls short

If the runner appears unable to express a trial, isolate a session, handle cancellation or report evidence, read and apply `build-or-reuse` before adding code to the harness. Check the actual API and who maintains it. Use the supported operation or, when authorized, contribute the missing operation to the runner with a regression test. Return to the original case and verify it through the public interface. Keep prompts, fixtures, expected behavior and project policy in the suite. A routine case or grader edit needs no ownership review.

## Write the evaluation

Use [acp-evals](references/acp-evals.md) to turn the request into a scenario. Extend the project's suite or create a `*.acp-evals.mjs` entry. Reuse its agent aliases and limits. Use `skill` to test discovery and `instructions` to test an instruction file. Score the agent's choice separately from the work it delivers.

For a correction, pass the ordered prompts as an array to one `scenario`. Give `turns[0].reply` and the corrected `reply` separate checks. A changed follow-up requires new evidence for that conversation.

Review the project before running it. Even a plan imports project code. For local Git edits, use `npx acp-evals --changed --plan --format json`. [Check the selection](references/evaluation.md#iterate-on-a-case) and replay compatible evidence after a grader change.

## Reproduce an incident

Use the original end user's words alone for the target prompt. The request to build the eval is for you. Keep the incident narrative, expected result and grader outside the target context. Recreate the initial view, including misleading evidence, and supply usable records for the whole task. Keep the original labels, groups and messages in the incident replay. Use synthetic values only for missing details. Vary identifiers and groups in a separate test of the grader. A description of the fields alone gives the agent nothing to inspect.

Use the exact input types available to CI. Do not require details the event log omits. Run a known passing input through the actual CI entry point before testing failures. Check your grader with a complete result in a different order, a partial result and a correct result after a prohibited action. Check the full action history even when an action was undone.

## Test a new skill

Start with two natural requests. One needs the skill to meet a success criterion in its vision. The other needs a nearby action outside its scope. Keep the skill available in both trials. Give the agent enough information to answer the second request without reading the skill.

**Could the agent pass by copying the guide?** [Check the participant's view](references/evaluation.md#what-does-a-pass-establish) before a trial. Keep the original prompt for a replay. To test independent judgment, reserve an unfamiliar task and keep the answer out of the installation. Use research-isolation for a separate check of the brief and environment.

Write each request as a [scenario in a skill suite](references/acp-evals.md#connect-the-cases). Use stable IDs. Put the starting files in `fixtures`. Keep the expected answers in the scores. Use `skillUsed(true)` for the required read and `skillUsed(false)` for the bypass. Test the outcome on **both** routes. A wrong answer must fail even when the agent chose the correct skill.

Start with [the built-in scorers](references/acp-evals.md#choose-evidence-for-each-score). Add a named `defineScore` only for a requirement they leave open. Use `evaluate` from `acp-evals/testing` to check the actual rules with a valid variation, a plausible mistake and missing evidence. Use a verifier when the answer is a program that must run.

After the last edit, use the installed CLI in a trusted project. Set `suite` to the project-relative entry path. Run `npx acp-evals "$suite" --plan --format json`. Check the prompts, staged files, agents, conditions and scores. Remove `--plan` to replay compatible evidence. Review recorded actions and results against the request. Incomplete read coverage can leave bypass unverified. A failed launch leaves the case untested.

## Other evaluation work

- For a batch of recordings or a judge audit, use the [trace review procedure](references/review.md). Review apparent successes as well as failures.
- To build a case or compare drafts, follow the [evaluation procedure](references/evaluation.md). Give the fresh agent the original user task. Keep the incident, answer and scoring rules with the grader. Preserve the starting files, permissions and misleading evidence.
- To check a generated skill, give it to a fresh agent. Inspect its actions and the outcome. A proposed command cannot prove execution.

Report activation, bypass and task success separately. Check compliance, transfer to new work and improvement over a baseline only when the evidence permits each claim. Keep incomplete attempts visible. Use matched passing trials for resource comparisons. For routine skill edits and local checks, use `skill-authoring`.
