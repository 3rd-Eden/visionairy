# Vision and Scope

## Vision

Developers can define what a package should do and where its responsibilities end. Agents can use that definition to assess proposed changes without asking developers to repeat decisions.

## Problem

Project intent often lives in conversations and proposals. Agents can mistake an example for a requirement, treat existing code as a permanent commitment or add features because similar packages have them.

## Principles

- Work must serve an established responsibility and respect explicit exclusions. Do only what the current task requests. Resolve a new responsibility or a conflict with the user before proceeding.
- Preserve the developer's decisions. Use existing evidence before asking a question.
- Keep the vision short enough for agents to read whenever they assess a change.

## Scope

### In scope

- Establish the intended audience, problem and outcome from a conversation, a supplied document or an existing project.
- Identify package responsibilities and explicit exclusions. Ask about gaps or conflicts that change those boundaries.
- Create and maintain the package's `VISION.md` as the developer changes project intent.

### Out of scope

- Generate `AGENTS.md`, recommend skills or configure the development environment. The agent setup workflow owns these tasks.
- Choose the implementation, design the architecture or maintain a roadmap.
- Implement features described in the vision.

## Success criteria

- A developer can supply a complete RFC and get a vision without repeating information.
- An agent can explain why a proposed change fits, conflicts with an exclusion or requires a new decision.
- Other skills can read the document directly without running Vision and Scope again.
