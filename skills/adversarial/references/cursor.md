Use the exact ID returned for this route. Keep parameterized IDs intact. In ask mode, pass the review request and evidence as one argument.

```sh
cursor-agent --print --mode ask --model "$reviewer" --output-format text "$(cat "$prompt_file")"
```

Read the reply on stdout. Use `cursor-agent --help` to check the installed version's options.
