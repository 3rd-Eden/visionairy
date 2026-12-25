# Review trials

Use [offline checks and replay](../../../CONTRIBUTING.md#run-the-evaluations) first. Only record on an explicit request for live trials. Compare Luna and Astra separately.

Use Node.js 22.13 or later. Run `npm ci` in the skills repository. The offline checks exercise the graders without a model session.

## Check ACP review history

To test a preinstalled client, install `acp-evals@2.1.0`, `agent-models@0.4.0`, and the selected ACP adapter in the same npm prefix. Put its `node_modules/.bin` on the test process’s `PATH`. This lets acpx resolve the installed adapter when the agent has no npm registry access.

Run the command in [ACP dispatch](../references/acpx.md) from a new test directory. Put a unique receipt in a fixture and ask the reviewer to read it. Use `--format json` to capture the ACP session ID, selected model, tool calls, final answer, and stop reason. After the process exits, check the exact ID in that harness's history. For Codex, check Recent and the saved transcripts. For OpenCode, check the user session database from a new process. For Cursor, Grok Build, and Copilot, query `session/list` from the ordinary profile and look up the ID in its store. For Gemini, inspect the original chat directory. [Recorded checks](results.md#one-shot-acp-session-storage)

For a timeout, keep the first attempt. Use a new result directory for the retry. Set `SELECTION_TIMEOUT_MS` for selection trials or `REVIEW_TIMEOUT_MS` for review and final trials. Use the same value for recording and replay.

## Test when a host selects the skill

Run the cases through the host's signed-in ACP adapter. Verify access to both models. This example tests Codex. For other adapters, set `HARNESS`, `AGENT_COMMAND` and `SKILL_ROOT` to the recorded host settings. Keep the same settings for replay.

```sh
selection=skills/adversarial/evals/selection.eval.mjs
results=$(mktemp -d)
export SKILL_ROOT=.agents/skills
npx acp-evals record "$selection" --mode discovery --out "$results/selection"
npx acp-evals record "$selection" --case second-opinion --mode absent --mode explicit --out "$results/controls"
npx acp-evals replay "$selection" --recordings "$results/selection" --mode discovery
```

Seven discovery cases give the host the real frontmatter and replace the body with a short instruction containing a unique receipt. A returned receipt, a recorded skill read, or a completed native skill load counts as selection. A model's claim that it used the skill is insufficient. Set `SKILL_FILE` to another `SKILL.md` to compare its header on the same prompts.

The `keep-local`, `ordinary-workflow`, and `author-mention-workflow` cases install the full production skill. They check the answer and look for reviewer selection and dispatch. The `conversation` and `astra-access` cases in the review suite check a real handoff. These tests observe actions and replies. The adapters do not expose the initial list of descriptions sent to the model. [Prompts and graders](selection.eval.mjs) · [Observed results](results.md)

## Test the review grader

```sh
node --test skills/adversarial/evals/review.test.mjs
```

## Live trials

Start in the skills repository with a signed-in Codex installation and `codex-acp` on PATH. The Astra access case also needs a working Grok Build account. The `npm ci` step installs agent-models 0.4.0. Add the repository's tools to PATH so trial workspaces use the same release.

```sh
results=$(mktemp -d)
export PATH="$PWD/node_modules/.bin:$PWD/skills/adversarial/evals:$PATH"
suite=skills/adversarial/evals/review.eval.mjs
acp-evals record "$suite" --case astra-access --mode explicit --out "$results/access"
acp-evals replay "$suite" --recordings "$results/access" --case astra-access --mode explicit
```

For the conversation trial, record `--case conversation --case nearby --mode discovery` in a new directory. Use the same options for replay.

The case requires discovery before selection, exactly one Grok review, a returned review, a report of the tier difference, and the correct amounts. The nearby case checks for unexpected dispatch, including native calls. The rollback and zero-quantity cases check the direction of the conclusion as well as the finding. The review and final suites set `persistSession: true` for the coordinator. Codex saves these sessions in its normal history. The capture adapter removes account notifications and thought chunks. It reads the matching child rollout when the host omits the native reviewer's model and reply.

Run the separate final suite after freezing the instructions and checks. It uses a different artifact and runs both models in absent, explicit, and discovery modes.

```sh
acp-evals record skills/adversarial/evals/final.eval.mjs --out "$results/final"
```

The [results](results.md) distinguish the revisions.

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
