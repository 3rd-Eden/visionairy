Use the exact ID from the Copilot session's `/model` picker. Supply the complete artifact in the prompt and limit the reviewer to reads.

```sh
copilot --model "$reviewer" --available-tools=read --allow-tool=read --silent -p "$(cat "$prompt_file")"
```

Read the reply on stdout. Check available tool names with `copilot help permissions`.
