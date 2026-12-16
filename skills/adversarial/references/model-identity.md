Use the author's recorded model ID. Use the handoff for a known author. If it names only the author's provider and the user specifies an exact reviewer, check the reviewer's access and use that ID. Report the tier match as unknown. A required tier match needs the author's model ID. For unattributed work, pair from the active editor model and state that assumption.

For the active Codex turn, use its model metadata when available. Otherwise look up the exact thread ID once. An ephemeral turn has no saved rollout. If the lookup is empty, stop the history search. For a saved match, set `rollout` to that path and read its last model ID. For an earlier turn, stop at that turn's record.

```sh
rg --files --hidden "${CODEX_HOME:-$HOME/.codex}/sessions" -g "rollout-*-${CODEX_THREAD_ID:?}.jsonl"
jq -r '.payload.state.model.model // .payload.thread_settings.model // (select(.type == "turn_context") | .payload.model) | strings | select(length > 0)' "$rollout" | tail -1
```

In Claude Code, use the current turn's status line input `model.id` or the latest real assistant message's `message.model` in the current `transcript_path`. Skip synthetic messages. If only configuration is available, check the session's model selection, the launch flag, then `ANTHROPIC_MODEL`. Resolve aliases through the session's model picker or transcript.

In another editor, check the active turn's response metadata or model picker. Use self-identification only as a last resort and label it as self-reported. A harness name, role, or `auto` cannot establish the model. If the author’s ID remains unknown and the user specified the exact reviewer, check that reviewer's route and access, then dispatch it and report the tier match as unknown. If the user requires a tier match or leaves the reviewer to you, report the missing author ID.
