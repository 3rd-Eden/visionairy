# Synthetic Developer Testing

## Vision

Maintainers can see where developers struggle to find, learn, use or change a project and decide which improvement to test next.

## Problem

A working example can hide the effort needed to discover a default, translate a familiar call or recover from an error. Maintainers already know the route through their own project.

## Principles

- Start with a developer’s goal and the result they would recognize. Use the project vision to identify the audience and the caller’s responsibilities.
- Separate recorded behavior, simulated sessions and predictions. A simulation cannot establish what people remember or prefer.
- Work must serve an established responsibility and respect explicit exclusions. Do only what the current task requests. Resolve a new responsibility or a conflict with the user before proceeding.

## Scope

### In scope

- Design and run developer studies, review recorded sessions and inspect a task directly within the requested limits.
- Trace discovery, first use, customization, error recovery and contributions. Identify extra work even when the task succeeds.
- Recommend a change and a matched retest that could show whether it helped.

### Out of scope

- Edit the product or rewrite its public guide during a study. Writing Code and Project Marketing handle those changes.
- Choose a name, judge brand appeal or infer adoption from a simulation.
- Evaluate general agent behavior. Writing Agent Evals handles those trials.

## Success criteria

- A maintainer can follow the cue a developer saw, the action it led to and the effect on the task.
- The retest identifies what should improve and what must keep working. The report distinguishes observations from untested proposals.
