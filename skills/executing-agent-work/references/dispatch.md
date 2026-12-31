# Select a worker on the execution host

Treat the plan's inventory as a dated observation. Refresh access, tools, available capacity and prices before use. Use only the execution account, project policy and approved price sources. Keep sample rates and grants in skill fixtures out of selection. Obey user, project and host restrictions on delegation, network use and data transfer. Never switch accounts or send a project prompt just to test access.

## Find callable routes

Inspect the host's actual delegation controls first. Record the exact launch ID, route, upstream model if known, supported effort, tools, usable context, quota and limits. A chat picker or provider list alone cannot establish that the account can run a worker.

| Host | Evidence to use |
| --- | --- |
| Native worker tool | Inspect the live controls. On Codex call `list_agent_models` when available. Resolve supported reasoning efforts for each launch ID. A separate CLI cannot override the worker tool. |
| Claude Code | The session's allowed worker models, subagent settings and inheritance. Resolve aliases there. An empty session catalog supplies no IDs. |
| Antigravity or another host | The host's worker controls or an approved account export. If the host can use only the current model, record the limitation. |
| OpenRouter or an enterprise gateway | An approved client and account. Keep the deployment or provider-qualified ID for launch. Use the actual upstream mapping for comparison when available. |

With `agent-models` 0.4.0 installed, `agent-models discover` lists local routes. Only query approved catalogs. For example, `agent-models discover --route codex` can list CLI choices. For an already configured OpenAI-compatible gateway, `agent-models discover --route openai-gateway` contacts its configured API root with its configured credentials. Never redirect a key. An approved mapping can use `--aliases @aliases.json`. Keep credentials, private endpoints and raw account data out of packets and records.

Require a callable worker option or confirmation for this account and route. Exclude catalog-only listings, denied aliases under the same entitlement and exhausted options. Distinguish “cannot inspect” from “no access”. Check that the actual returned model matches the requested deployment or its known mapping. Record substitutions. Resolve a mismatch before relying on its price or treating it as an attempt at a particular tier.

## Order eligible attempts

1. Filter each assignment for permitted inputs, tools, write scope, context, effort support, quota and budget. A reader cannot edit. Use the account's actual price bands or comparable costs first. Keep subscriptions, currencies and elapsed time separate.
2. When account prices are absent, look up each distinct mapped upstream ID, or the exact ID if unmapped. Use `agent-models tier --model "$model"`. Pass the ID as data. Extract only the ID and `tier` before returning results to the chat. The `models` list omits the queried family. Standard output price bands rise from `default` through `low`, `mid`, `high` and `expensive`. A null result or failed lookup supplies no price. For many candidates, the optional `planning-agent-work/scripts/tiers.mjs` groups a saved inventory by access and price.
3. Prefer the least expensive eligible tier. Within a tier, use comparable verified attempts and expected total cost, including checks. Choose an appropriate supported effort separately. A benchmark, assignment title or long plan alone cannot justify a higher tier. Avoid treating unknown rates as free. If a cost order or hard cap cannot be respected, record the missing evidence and stop the affected dispatch.
4. After a valid failure, use the next strictly higher populated eligible tier. Skip unavailable tiers and record why. If a low-cost editor failed and the next band contains only readers, go directly to the next eligible editor. A different alias, provider or reasoning effort at the failed tier is no escalation. If the host cannot make the switch, preserve the work and record the blocker.

## Send one packet

For an eligible subscription assignment, follow `use-subscriptions`. Send the packet on stdin with `npx gezellig run --stdin --json`. Name each input with `--read` and each permitted edit with `--write`. Respect explicit provider or model restrictions. Record the provider, model, any overage warning and the result. If no plan qualifies or launch fails before submission, check for partial changes and continue with eligible native routes. A failed submission follows the escalation rule.

For native workers use the host launch tool. Specify the selected model and effort when permitted. On Codex choose `fork_turns: "none"`. On other hosts start a clean session without shared history. A host that fixes the worker model can still create fresh workers. Confirm that the fixed model qualifies, then record the limitation.

Give the worker the checkout, packet path or expanded contents, owned files, accepted prerequisites, local checks and stop conditions. Tell it to return only its changes, test evidence, blockers and usage. For a repair include the partial work and minimal reproducer. Keep the worker away from the full planning chat and prior attempts' discussion. Do not copy lengthy tool output into the coordinator's context when a path and short observation suffice.

Use the launch result and the returned evidence to tie the assignment to its actual worker. A model listing, written handoff or progress entry alone cannot establish dispatch. If the host requires further permission, identify the requested route and constraint. A refusal to override the model is different from a refusal to launch a fresh session.
