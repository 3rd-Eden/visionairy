---
name: use-subscriptions
description: Use spare plan capacity for independent file changes when a workspace subscription helper is requested. Offload independent coding, test, documentation and research tasks to spare Grok Build, Cursor or GitHub Copilot subscription capacity when you would use a subagent. Check included models and remaining usage on request.
when_to_use: >-
  Invoke for “offload the shipping calculation to a subscription” or “how much Copilot usage is left?”
  Skip this skill for “do this yourself” and work locally. Send requests for a second opinion to the adversarial skill.
compatibility: macOS or Linux, Node.js 22.18 or later, npm and a signed-in Grok or GitHub Copilot CLI. Cursor also needs a matching Grok account.
---

If you are the delegated worker, do the assigned work yourself. Never delegate it again.

Use spare subscription capacity for independent work you would give a subagent when the host and user permit delegation. Keep coordination and acceptance local. Work locally for “do this yourself”. Use adversarial for second opinions.

Run commands from the project directory. Replace SKILL with this skill's directory. If dependencies are missing, run `npm install --prefix SKILL/scripts --omit=optional --ignore-scripts --no-package-lock` once.

For usage or model questions run `node SKILL/scripts/subscription.mjs status` or `node SKILL/scripts/subscription.mjs models`. Report remaining percentages, resets and any unknowns. Stop without launching a worker.

For questions about plan restrictions, read the relevant entry in the [provider catalog](references/providers.md). Give its review date. Only the live checks can confirm account coverage and remaining usage.

Run one command per independent assignment. It checks usage and selects the plan with the most spare capacity relative to its reset. It prefers the newest covered Grok. Give the worker the file change itself and the acceptance checks. Use one `--write FILE` per target. Omit it for read-only work.

```sh
node SKILL/scripts/subscription.mjs run --write docs/errors.md <<'TASK'
Document the exit codes in cli.js. Update only docs/errors.md and cite each branch.
TASK
```

Use `--optional` for extra work that can stay local when every plan is behind pace. Pass `--reserve N` to override the 5% reserve at the user's request. Respect explicit `--route grok-build|cursor|copilot` and `--model ID` restrictions. Never use Fast, Auto or paid extras.

Run independent assignments in parallel with disjoint writes. Keep secrets out of assignments. Exit 0 returns JSON. Exit 1 means no eligible subscription. Exit 2 means an input or execution error. On failure check for partial edits and finish locally. Check returned claims and diffs and run relevant tests before accepting work.
