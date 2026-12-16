Use an exact model ID offered by this Claude Code session. Check `/model` or the ACP session's model options. Put the relevant code or document in the prompt file so the reviewer can work with tools disabled.

```sh
claude -p --model "$reviewer" --tools "" --no-session-persistence --output-format text < "$prompt_file"
```

Read the reply on stdout. If Claude reports an error, check the model selection and authentication.
