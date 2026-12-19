# Skill Authoring

## Vision

Maintainers can teach an agent a decision once. In a fresh session the agent should recognize the request, apply the decision and leave nearby work with its owner.

## Problem

An instruction to update a skill can hide two independent jobs. A split can also separate a translation from the original task. In both cases the next agent has to guess which skill to use.

## Principles

- Start with the result the user can accept. Use the project vision and the relevant skill visions to identify who owns it.
- Keep one responsibility visible from the skill’s vision through its trigger, instructions and evaluation cases.
- Work must serve an established responsibility and respect explicit exclusions. Do only what the current task requests. Resolve a new responsibility or a conflict with the user before proceeding.

## Scope

### In scope

- Create, revise and review skills. Keep variations together and give each independent result a clear owner.
- Use Vision and Scope to define each skill’s scope. Describe the handoff when one skill uses another’s result.
- Save a realistic request and a close bypass for each skill. Use Writing Agent Evals to check both routes and the work delivered.

### Out of scope

- Change project intent or transfer a responsibility without the owner’s decision.
- Run the workflow being described for an end user. The corresponding skill handles that request.
- Investigate a grader or compare runs as a separate task. Writing Agent Evals owns that work.

## Success criteria

- A maintainer can explain why a proposed change fits an existing skill, needs a separate skill or belongs elsewhere.
- After a split each skill has its own vision. A fresh agent can choose the right skill for either request without changing the other skill’s result.
