---
name: use-subscriptions
metadata:
  visionairy-folder: check-usage-and-delegate
description: Before doing an independent assignment, delegate it through Gezellig in the user's configured order. Use this for one task too, even when the user does not mention a subscription. Check remaining usage, resets and model coverage. Skip local-only work and second opinions.
when_to_use: >-
  Invoke for “Update the CLI guide while I work on the parser” or “how much Copilot usage is left?”
  Skip this skill for “do this yourself”. Use adversarial for a second opinion.
compatibility: Node.js 22.13 or later, npm and Gezellig 2.2 or later. Assignments require an enabled subscription and a supported sign-in.
---

If you are the delegated worker, do the work yourself. Never delegate it again.

For independent work, start with [Delegate an assignment](#delegate-an-assignment). A usage report is only needed when the user asks for one.

## Check usage

If the user asks only for a command, give it without running it. For a status check, run `npx gezellig usage --json` in the project directory. To limit account checks, repeat `--provider ID` for each requested account. For example, use `npx gezellig usage --provider openrouter --json`. Count Cursor and Grok Build once. Both names select the shared `grok` allowance.

Read each provider’s `windows`, `modelWindows`, `models` and `descriptions`. Report remaining percentages, request counts when present and reset times. Identify errors, disabled accounts and unknown limits. Report possible overage separately from actual charges. A failed check can leave other usable rows. For plan restrictions, consult the [provider catalog](references/providers.md) and give its review date. Only live evidence confirms current coverage. Stop without sending a prompt or changing settings.

## Delegate an assignment

Check whether the user, project and host permit delegation and data sharing. If you can supply the inputs, name the permitted writes and verify the result separately, **run `npx gezellig run --stdin --json` once before doing the task locally or selecting a native worker**. Keep restricted inputs, tightly coupled work and tasks that require shell access local. Skip dispatch for “do this yourself”. Use adversarial for second opinions.

Give the worker the task and acceptance criteria on stdin. Add `--read FILE` for each input and `--write FILE` for each allowed edit. Each existing write target also supplies its text. Use individual workspace files with existing parent directories. Leave out `--write` for a read-only task. Keep secrets out of the prompt and files.

```sh
npx gezellig run --stdin --json --read cli.js --write docs/errors.md <<'TASK'
Document the exit code in cli.js. Update only docs/errors.md.
TASK
```

Let Gezellig choose the first eligible subscription on the route. By default it uses the full included allowance. Never hold usage back based on time until reset. Only add `--provider ID`, `--optional --model provider/model` or `--reserve N` when the user requests that restriction. Keep any configured reserve.

Relay a receipt’s `warning` about possible paid overage. The warning alone does not disqualify an account. Never change the route, enable paid extras or retry with weaker limits to get a worker.

Run independent tasks in parallel only with disjoint writes and sufficient budget. Keep coordination, shell commands and acceptance local.

- Exit 0 (`completed`) gives the provider, full model ID and reply. Inspect the changes and test the result before accepting it.
- Exit 1 (`skipped`) gives the reason. No assignment was sent. Continue locally when permitted.
- Exit 2 (`failed`), a missing receipt or a launch error requires a check for partial edits before recovery. Follow the active plan’s fallback and escalation rules. If permitted, finish locally.
