Use the full OpenCode launch ID from the selected route.

```sh
OPENCODE_DB=:memory: opencode run --model "$reviewer" --agent plan "$(cat "$prompt_file")"
```

Read the completed reply. Use `opencode run --help` to check the installed version's options.
