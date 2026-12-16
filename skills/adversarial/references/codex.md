Run from the target repository. Use the selected Codex model ID. Supply the full review request on stdin.

```sh
codex exec --model "$reviewer" --sandbox read-only --ephemeral - < "$prompt_file"
```

For a supplied artifact outside a Git repository, add `--skip-git-repo-check`. If the standalone CLI rejects a model offered in Codex Desktop, use the executable at `"$CODEX_APP_RUNTIME_CLI_PATH"` when set. Read the final answer on stdout after the process succeeds.
