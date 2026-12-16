# Can Schmear or CodexBar replace the subscription scripts?

Reviewed on 13 December 2026 with Node 24.9 on macOS arm64.

**Use Schmear for worker execution.** Its standard delegate sends the prompt before the caller can check the final session settings. The lower-level [withAcp function](https://github.com/kevin1chun/schmear/blob/v0.9.1/src/acp.ts) accepts a callback. We use that callback to apply the checks in the live session.

## What moved

| Responsibility | Owner after the change |
| --- | --- |
| Executable lookup, worker environment, process launch, initialization, timeout cleanup and shutdown | [Schmear 0.9.1](../scripts/worker.mjs). Its Grok and Cursor adapters provide launch settings. The Copilot command uses the same process runner. |
| Session lifetime, prompt and reply text | [ACP SDK 2.12.1](https://github.com/agentclientprotocol/typescript-sdk) through `withSession`, `prompt` and `readText`. This replaces the temporary acpx store, shutdown block and stream loop. |
| Plan coverage, identity and quota | [Provider checks](../scripts/provider.mjs) use agent-models, the native CLI and the Copilot SDK. The worker must confirm the selected model and standard speed. A second reading must still pass before the prompt. |
| Reserve and ordering | [Local policy](../scripts/policy.mjs). The required strict cutoff and reset comparison differ from the router defaults. |
| File permissions | The skill checks the reported paths and returns a one-time permission decision. The worker can have native tools that never ask for permission. |

The old provider had 262 lines. It now has 220 plus 25 for the worker integration. The 39 command lines and 48 policy lines are unchanged. **Runtime code went from 349 to 332 lines.** These counts include blank lines, comments and adjacent cleanup. The worker regression test and fixture add 42 net test lines. The change removes acpx from this skill and adds two direct dependencies. The installation here added 96 packages and removed 18. The benefit is fewer worker operations to maintain. There is no measured saving in total repository lines or long-term cost.

**Upgrade cost.** Schmear ships internal modules under `dist/`. Those paths have no public compatibility guarantee. The imports are isolated in [worker.mjs](../scripts/worker.mjs) and pinned in [package.json](../scripts/package.json). The npm package requires macOS or Linux and Node 22.18 or later. Run the [worker contract test](../scripts/subscription.test.mjs) before changing either pin. Prefer a public session callback when available.

## Controlled comparison

The [Schmear 0.9.1](https://github.com/kevin1chun/schmear/releases/tag/v0.9.1) npm package and the [CodexBar 0.86.0 CLI](https://github.com/steipete/CodexBar/releases/tag/v0.86.0) ran in temporary directories. The test used the real CLIs, Schmear MCP server and local script. A simulated Grok executable supplied all billing responses, model configuration and worker replies. No production prompt or real payment was required.

The original acpx script and the new Schmear integration gave the same decisions on all nine simulated cases. The script column below applies to both. The delegate column tests the unmodified high-level method.

The default case supplied a weekly Premium plan, 40% left, reset in 48 hours and Grok 4.7 with Fast on. The test recorded the actual session settings when the worker received the prompt. Schmear used a non-Grok driver and a pinned model. CodexBar used the Grok CLI source and `guard --min-remaining 5`. Its guard only decides whether a threshold passes.

| Change from the default case | Current script | Schmear delegate | CodexBar guard |
| --- | --- | --- | --- |
| None | Sent with Fast off | Sent with Fast on | Allowed |
| Exactly 5% left | Skipped | Sent | Allowed |
| 4% left | Skipped | Sent | Blocked |
| 2% or 0% left, tested separately | Skipped | No quota | Blocked |
| Reset was one hour ago | Skipped | Sent | Allowed |
| Paid additional usage enabled | Sent | No quota | Allowed |
| Adapter returned Grok 4.6 after selection of 4.7 | Stopped before prompt | Sent to 4.6 | No model check |
| ACP billing method unavailable, no fallback credentials, native usage available | Sent with Fast off | No quota | Unknown |

Two billing formats represent the paid case. The native CLI reported `payAsYouGo.mode=unlimited`. ACP reported a positive `onDemandCap`. This tests the decision to start work. It does not show that a provider charged for work. **Our script reports overage settings but does not block on them.** Use provider spending controls when a hard cap is required. A second quota read cannot prevent a concurrent job from depleting the same pool.

## Schmear

- **Reserve and pace.** The [router](https://github.com/kevin1chun/schmear/blob/v0.9.1/src/router.ts) applies a 2% floor and a separate driver reserve. With 4% left and 48 hours to reset, `schmear usage --json --driver grok` held the job. With one hour left, it offered the route again. The local reserve applies to every pool until reset.
- **Configuring a higher reserve.** With `reserve.grok` set to `0.20` and 10% remaining, the Grok driver withheld the route at 48 hours. The Codex driver offered the same Grok route. Both offered it one hour before reset. A configuration change alone cannot enforce the editor's reserve across drivers.
- **Different ranking.** A direct test of the two routing functions used two weekly pools. One had 80% left with 84 hours to go. The other had 20% left with 12 hours to go. The local rule chose the first by surplus. Schmear chose the second by the ratio of remaining capacity to time. Both choices follow their respective policies. Calling the router after a reserve filter would still change that ordering.
- **Freshness.** After a successful reading of 40%, the fixture changed to zero. An immediate MCP call sent the job without another billing read. The [cache](https://github.com/kevin1chun/schmear/blob/v0.9.1/src/state.ts) permits five minutes for routing. The local command queried usage again after configuring the session.
- **Coverage.** A Copilot entry failed configuration validation. A personal Cursor fixture with no team balance produced a selectable unmetered pool. The [adapter list](https://github.com/kevin1chun/schmear/blob/v0.9.1/src/agents/index.ts) and [Cursor adapter](https://github.com/kevin1chun/schmear/blob/v0.9.1/src/agents/cursor.ts) explain both outcomes.
- **Execution.** The [ACP runner](https://github.com/kevin1chun/schmear/blob/v0.9.1/src/acp.ts) can request a model. The observed prompt used the substituted model even though the result named the requested one. A wrapper that checks the final reply would detect errors too late. [Worker permissions](https://github.com/kevin1chun/schmear/blob/v0.9.1/docs/safety.md) depend on the host and adapter.
- **Operational cost.** The MIT package targets macOS and Linux on Node 22.18 or later. Its public interfaces are the CLI and MCP server. Importing its internal router for the comparison does not make that file a supported library API. The package also adds task and concurrency limits. It can manage multiple accounts and coordinate active jobs, which our script does not do.

## CodexBar

- **Use structured usage for new integrations.** `codexbar config providers --json` returned 116 provider entries. This measures the catalog. It says nothing about which accounts can run a worker. For a known provider, inspect `codexbar usage --provider ID --json` and select the intended account and source. Reject missing windows, ambiguous accounts, stale data and unknown resets.
- **Guard semantics.** The [guard](https://github.com/steipete/CodexBar/blob/v0.86.0/Sources/CodexBarCLI/CLIGuardCommand.swift) accepts equality. Its default checks the primary window. The weekly Grok quota occupied that slot. Using `--window weekly` selected the absent secondary slot and returned exit 69. The guard has no third-window selector.
- **Changing the threshold.** A minimum of 6 blocked both 5% and 5.01%. The next representable number above 5, `5.000000000000001`, blocked 5% and allowed 5.01%. Both settings still admitted a stale 40% reading. A configurable reserve would need a conversion and a separate freshness check. Reading the JSON and comparing directly is simpler.
- **Prototype.** A temporary adapter read [Grok usage](https://github.com/steipete/CodexBar/blob/v0.86.0/docs/grok.md) from JSON and applied the local policy. It rejected stale and low readings but needed extra parsing and lost the paid-cap signal. The native CLI already supplies the plan and quota in one call.
- **Account identity.** [Copilot](https://github.com/steipete/CodexBar/blob/v0.86.0/docs/copilot.md) uses a separate token and usage API. We still need the [Copilot SDK](https://docs.github.com/en/copilot/how-tos/copilot-sdk/features/usage-and-billing) for the worker account and catalog. [Cursor](https://github.com/steipete/CodexBar/blob/v0.86.0/docs/cursor.md) can read a desktop or browser session. Its identity must match the CLI before using the reading. The comparison used no personal tokens, cookies or new sign-ins.
- **Best next use.** [OpenCode Go](https://github.com/steipete/CodexBar/blob/v0.86.0/docs/opencodego.md) can report three quota windows. [Kiro](https://github.com/steipete/CodexBar/blob/v0.86.0/docs/kiro.md) separates plan and bonus usage. [Synthetic](https://synthetic.new/rate-limits) replenishes credits incrementally. Verify those mappings with signed-in fixtures before adding routes. Keep execution and model coverage separate from the quota reader.

## Recheck on upgrades

Repeat the cases above with isolated provider settings and empty login directories. Test the actual worker settings immediately before `session/prompt`. Include a good control, record quota reads, then change the balance between selection and dispatch. Check account identity and permitted edit targets before accepting a new adapter.

Prefer the [ACP quota capability](https://github.com/agentclientprotocol/agent-client-protocol/blob/main/docs/rfds/quotas-and-limits.mdx) when a worker advertises it and supplies the required meters. The tested Grok Build, Cursor and Copilot adapters did not advertise it. The installed Grok adapter also returned method-not-found for `_x.ai/billing`. Other versions can differ.
