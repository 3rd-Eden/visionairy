Use an exact ID available to this account through `/model` or the Gemini ACP session. Use a headless prompt and pass the artifact on stdin.

```sh
gemini --model "$reviewer" --approval-mode plan --prompt 'Review the supplied material.' --output-format text < "$prompt_file"
```

Read the reply on stdout after a successful exit.
