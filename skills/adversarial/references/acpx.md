Run from the target workspace. Set `adapter` to the exact discovery route. For Grok Build use `grok-build`. The executable name `grok` is for the direct CLI only. Put the full review request and evidence in a temporary file at `prompt_file`.

Check `command -v acpx-session` first. In a trusted checkout with acp-evals v3 installed, the local client is `./node_modules/.bin/acpx-session`. Use that path if it is absent from `PATH`. This one-shot review can incur charges outside the evaluation session budget. With the installed client, use the following command.

```sh
acpx-session "$adapter" --model "$reviewer" --approve-reads --non-interactive-permissions deny --format quiet -- -f "$prompt_file"
```

Only when the client is missing, use the v3 package below. This can download the package. Codex, Claude Code, OpenCode, Cursor, Grok Build and Copilot use temporary session settings. Gemini uses a private profile with an environment API key. Other Gemini sign-ins and unrecognized adapters can retain reviews. Local settings cannot guarantee deletion by a hosted service.

```sh
npx --yes --package=acp-evals@3.0.0 -- acpx-session "$adapter" --model "$reviewer" --approve-reads --non-interactive-permissions deny --format quiet -- -f "$prompt_file"
```

A package lookup failure or a socket error before startup means the model never received the request. If the budget allows one call and a turn may have started, stop and report the uncertainty. Do not retry a completed review.

For a custom adapter, add `--agent "$adapter_command"` before the final `--`. The client returns the review on stdout and the acpx exit status. Treat a rejected ID, authentication error, timeout, empty reply, or tool-only response as a failed route.

If the user requires ACP, report a transport failure. Otherwise open the direct reference for the selected route. If the user requires temporary history, use a fallback that provides it. Use [Codex](codex.md), [Claude Code](claude.md), [Gemini](gemini.md), [Grok Build](grok.md), [Cursor](cursor.md), [Copilot](copilot.md), or [OpenCode](opencode.md). An entitlement rejection goes back to selection with updated access evidence.
