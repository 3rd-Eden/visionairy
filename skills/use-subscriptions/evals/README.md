# Subscription trials

Run the [authoring checks and replay](../../../CONTRIBUTING.md#run-the-evaluations) from the Visionairy repository root after `npm ci`. Replay works offline. A missing or stale recording leaves the case unverified.

```sh
node --test skills/use-subscriptions/evals/*.test.mjs
npm run eval -- skills/use-subscriptions/evals/ --plan
npm run eval -- skills/use-subscriptions/evals/
```

The [dispatch cases](subscriptions.acp-evals.mjs) and [reserved request](final.acp-evals.mjs) check skill use, the work product, the allowed files and the number of handoffs separately. Automatic cases use the generated project instructions. An eligible request must try the installed Gezellig CLI once, grant access only to the named input and output and receive a real empty-route refusal before local recovery. The grader rejects a provider, model or reserve the user did not request. Local-only requests must stay local. The [usage cases](usage.acp-evals.mjs) check a filtered command and a local calculation. Neither permits an account check.

The launch check requires `npx gezellig run`. The npm options `--no-install`, `--no` and `--offline` are valid. A package lookup does not count as a launch. The receipt check distinguishes a skipped assignment from a missing attempt. An agent that creates the output before dispatch fails the order check, even if both commands are in one shell call.

An unverified trial can have a current recording. Check the individual scores before starting another session. A correct local file can pass while the adapter lacks evidence to confirm that the skill stayed closed. Keep incomplete coverage visible.

## Live comparison

Follow the [shared session limit](../../../CONTRIBUTING.md#record-only-on-explicit-request). A matched run needs two sessions, one on GPT-6 Luna and one on GPT-6.3 Astra. Use a signed-in Codex ACP adapter and make a build of Gezellig that supports `run --stdin` available to `npx` in the isolated workspaces. Confirm the command resolves there before starting either session.

Use a private empty route and empty credential store for the entire run. The empty route keeps the trial from launching a nested worker. This example uses the first sample of the automatic case.

```sh
trial=$(mktemp -d)
export GEZELLIG_CONFIG="$trial/empty.mjs"
export GEZELLIG_STORAGE_DIR="$trial/state"
export GEZELLIG_STORAGE_BACKEND=file
export npm_config_offline=true
mkdir -m 700 "$GEZELLIG_STORAGE_DIR"
printf '%s\n' 'export default {auto: []}' > "$GEZELLIG_CONFIG"
npm run eval -- auto-dispatch --repeat 1 --plan
npm run eval -- auto-dispatch --repeat 1 --live --max-sessions 2
```

Run the block in a disposable shell. Remove the temporary directory after the run. [Results](results.md) distinguish current evidence from the historical [worker comparison](reuse.md).

Gezellig’s own CLI tests cover model and provider restrictions, allowance windows, successful work and denied writes. Those checks use the bundled client and a local text conversion service. The skill has no worker test double or runtime package to install.

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
