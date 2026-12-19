# Writing Agent Evals

## Vision

Maintainers can tell whether a fresh agent chose the right workflow, followed its constraints and delivered the result the user needed.

## Problem

A correct final answer can hide a prohibited action. A test can also pass because the agent saw the answer or because the grader ignored the deciding condition.

## Principles

- Preserve what the user asked and what the agent could see. Keep the answer and the grader outside the participant’s task.
- Report activation, bypass and task success separately. Limit each claim to the evidence the trial supplies.
- Work must serve an established responsibility and respect explicit exclusions. Do only what the current task requests. Resolve a new responsibility or a conflict with the user before proceeding.

## Scope

### In scope

- Build and run realistic cases for agent behavior, including close alternatives and unfamiliar requests.
- Check graders against valid variations, partial work and prohibited actions. Diagnose failures from records of the work.
- Compare revisions under matched conditions and report failures, missing observations and costs.

### Out of scope

- Choose or implement the skill’s responsibilities. Skill Authoring uses the evaluation to improve the skill.
- Replace a software release test or a developer usability study. Writing Tests and Synthetic Developer Testing own those results.
- Treat a failed launch or missing trace as proof that an agent skipped the skill.

## Success criteria

- A reviewer can identify the first wrong action and the evidence available at that point.
- A grader accepts an equivalent correct result and rejects a correct answer reached through a forbidden action, even if the agent undid it.
