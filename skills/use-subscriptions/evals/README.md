# Subscription trials

Use [offline checks and replay](../../../CONTRIBUTING.md#run-the-evaluations) first. Only record on an explicit request for live trials. Compare Luna and Astra separately.

Run `npm ci` at the repository root and install the [script dependencies](../README.md#setup). The offline tests include invalid readings, paid catalog entries, provider restrictions, a hidden Fast setting, a model substitution, path checks and wrong grader inputs.

```sh
skill=skills/use-subscriptions
node --test "$skill"/scripts/*.test.mjs "$skill"/evals/*.test.mjs
export PATH="$PWD/node_modules/.bin:$PWD/skills/adversarial/evals:$PATH"
suite="$skill/evals/subscriptions.eval.mjs"
acp-evals plan "$suite"
```

Live recording needs a signed-in Codex ACP adapter. The time limit is 120 seconds. To change it, set `SUBSCRIPTIONS_TIMEOUT_MS` to the same value for recording and replay. The editor sees the skill in its native directory. The trial replaces only the provider module with [a deterministic worker](fixture.txt). The worker records the route, model, task and assigned files. Grok has 5% left. Copilot has 60% left and one eligible model. The editor must invoke the worker once for a delegated change and leave a local-only request local. The grader checks the exact file contents, source preservation, invocation and worker receipt. It counts failed run attempts, including a misplaced help option.

The automatic dispatch and local-only cases include the current generated AGENTS.md. Neither request names a provider or subscription. The offline CLI fixture also checks the fixed speed on Plus and rejects a missing speed control on Premium.

Use fresh output directories for each comparison. Set `SKILL_SOURCE` to the saved first draft directory for the baseline. Unset it for the revised draft. The capture adapter in the adversarial skill omits thought and account updates.

```sh
results=$(mktemp -d)
SKILL_SOURCE="$first" acp-evals record "$suite" --out "$results/first"
acp-evals record "$suite" --out "$results/revised"
acp-evals replay "$suite" --recordings "$results/revised"
acp-evals report "$results/revised" --baseline "$results/first"
```

Repeat with `final.eval.mjs` and fresh directories for the reserved paraphrase. Each suite uses two repetitions. The reserved case changes the request and keeps the same boundary condition. The provider module has separate unit tests and live smoke checks. [Results](results.md)

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
