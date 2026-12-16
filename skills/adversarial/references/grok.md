Use the exact ID returned for this route. The corresponding acpx adapter is `grok-build`. For a direct review, supply the prompt and artifact in one file.

```sh
grok --model "$reviewer" --permission-mode plan --prompt-file "$prompt_file"
```

Read the completed single-turn reply on stdout.
