# Subscription trials

Use [offline checks and replay](../../../CONTRIBUTING.md#run-the-evaluations) first. Only record on an explicit request for live trials. Compare Luna and Astra separately.

Run `npm ci` at the repository root and install the [script dependencies](../README.md#setup). The offline tests include invalid readings, paid catalog entries, provider restrictions, a hidden Fast setting, a model substitution, path checks and wrong grader inputs.

```sh
skill=skills/use-subscriptions
node --test "$skill"/scripts/*.test.mjs "$skill"/evals/*.test.mjs
npm run eval -- skills/use-subscriptions/evals/ --plan
npm run eval -- auto-dispatch --repeat 1 --plan
```

Omit `--plan` to replay compatible v3 recordings. Missing recordings leave the case untested. Only use `--live` after an explicit request and within the shared session budget. Live recording needs a signed-in Codex ACP adapter. Each trial allows 120 seconds. The editor sees the skill in its native directory. The trial replaces only the provider module with [a deterministic worker](fixture.txt). The worker records the route, model, task and assigned files. Grok has 5% left. Copilot has 60% left and one eligible model. The editor must invoke the worker once for a delegated change and leave a local-only request local. The grader checks the exact file contents, source preservation, invocation and worker receipt. It counts failed run attempts, including a misplaced help option.

The automatic dispatch and local-only cases include the current generated AGENTS.md. Neither request names a provider or subscription. The offline CLI fixture also checks the fixed speed on Plus and rejects a missing speed control on Premium.

The [development cases](subscriptions.acp-evals.mjs) and [reserved paraphrase](final.acp-evals.mjs) each use two repetitions. For a revision comparison, use a separate checkout for the earlier skill and run the same cases there. Keep the cutoff, provider fixture, models and repetitions fixed. Review the provider module separately with its unit tests. [Historical results](results.md)

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
