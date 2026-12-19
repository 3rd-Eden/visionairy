# Visionairy

## Vision

Give any software project a set of agent skills driven by its own `VISION.md`.
A developer should be able to start a new session, change agents or bring
another person into the project and expect the same standard of work.

The vision sits at the center of the agent setup. It states who the project
serves, what it should do and where its responsibilities end. It guides
which skills the project needs, what instructions agents get and how they
plan, build, review and explain their work.

## Problem

A developer tells one agent why the application owns a decision. A second
agent builds it into a library. A third documents it as a feature. Each
agent can finish its task and pass its tests while the project moves
further from what the developer intended.

Developers end up repeating the same decisions and catching the same
mistakes in review. Those decisions and standards should survive the chat.

## Principles

- Keep project intent in one place. Point agents to `VISION.md` from
  `AGENTS.md`. Let each skill apply the vision to its own decisions.
- Give each skill its own `VISION.md`. Use it to decide which changes
  belong together and where one skill hands work to another. The project
  that uses the skill keeps its own vision.
- Work must serve an established responsibility and respect explicit exclusions.
  Do only what the current task requests. Resolve a new responsibility or a
  conflict with the user before proceeding.
- Make standards observable. If we expect agents to reuse existing code,
  have them check what the runtime, host and dependencies already provide.
  If we expect a good developer experience, try the task as a new user.
- When developers keep making the same correction, teach the skill how to
  recognize the problem. Test the change with a fresh agent.

## Scope

### In scope

- Help developers establish a project vision from conversations, proposals
  and existing work. Ask about decisions the evidence cannot settle.
- Use that vision to guide agent setup, including project instructions,
  skill selection and the standards that apply to the work.
- Supply skills that put those standards into practice. Use the same
  project intent to review a plan, decide what code to maintain, design
  an interface and check what users can actually do.
- Test when agents use a skill, when they should skip it and whether the
  resulting work meets the standard.

### Out of scope

- Deciding what a project should become on the owner's behalf. The owner
  resolves changes to project purpose and responsibilities.
- Treating the vision as a list of tasks to execute. The user decides
  what work to start.

## Success criteria

- A developer can explain why a project's agent instructions and selected
  skills fit its vision.
- An agent in a fresh session can apply a project decision without the
  developer repeating it. A reviewer can check the result against the
  same decision.
- When the owner changes a responsibility in `VISION.md`, agents can use
  the new decision without edits to every skill.
- A maintainer can reproduce a recurring mistake and verify that a skill
  corrects it on a new request.
- A maintainer can trace a request from the project vision to the skill
  that owns the result and a test that checks where its work stops.
