# Select a worker on the execution host

Treat the plan's inventory as a dated observation. Refresh access, tools, available capacity and prices before use. Obey offline, local-only and data transfer restrictions. Never switch accounts or send a project prompt just to test access.

## Find callable routes

Inspect the host's actual delegation controls first. Record the exact launch ID, route, upstream model if known, supported effort, tools, usable context, quota and limits. A chat picker or provider list alone cannot establish that the account can run a worker.

| Host | Evidence to use |
| --- | --- |
| Native worker tool | Its current worker options, supported settings and restrictions. A separate CLI cannot override them. |
| Claude Code | The session's allowed worker models, subagent settings and inheritance. Resolve aliases there. An empty session catalog supplies no IDs. |
| Antigravity or another host | The host's worker controls or an approved account export. If the host can use only the current model, record the limitation. |
| OpenRouter or an enterprise gateway | An approved client and account. Keep the deployment or provider-qualified ID for launch. Use the actual upstream mapping for comparison when available. |

With `agent-models` 0.4.0 installed, `agent-models discover` lists local routes. Only query approved catalogs. For example, `agent-models discover --route codex` can list CLI choices. For an already configured OpenAI-compatible gateway, `agent-models discover --route openai-gateway` contacts its configured API root with its configured credentials. Never redirect a key. An approved mapping can use `--aliases @aliases.json`. Keep credentials, private endpoints and raw account data out of packets and records.

Require a callable worker option or confirmation for this account and route. Exclude catalog-only listings, denied aliases under the same entitlement and exhausted options. Distinguish “cannot inspect” from “no access”. Check that the actual returned model matches the requested deployment or its known mapping. Record substitutions. Resolve a mismatch before relying on its price or treating it as an attempt at a particular tier.

## Order eligible attempts

1. Filter each assignment for permitted inputs, tools, write scope, context, effort support, quota and budget. A reader cannot edit. Use the account's actual price bands or comparable costs first. Keep subscriptions, currencies and elapsed time separate.
2. When account prices are absent, look up each distinct mapped upstream ID, or the exact ID if unmapped. Use `agent-models tier --model "$model"`. Pass the ID as data. Read `tier` for the queried model. The `models` list omits the queried family. Standard output price bands rise from `default` through `low`, `mid`, `high` and `expensive`. A null result or failed lookup supplies no price. For many candidates, the optional `planning-agent-work/scripts/tiers.mjs` groups a saved inventory by access and price.
3. Prefer the least expensive eligible tier. Within a tier, use comparable verified attempts and expected total cost, including checks. Choose an appropriate supported effort separately. A benchmark, assignment title or long plan alone cannot justify a higher tier. Avoid treating unknown rates as free. If a cost order or hard cap cannot be respected, record the missing evidence and stop the affected dispatch.
4. After a valid failure, use the next strictly higher populated eligible tier. Skip unavailable tiers and record why. If a low-cost editor failed and the next band contains only readers, go directly to the next eligible editor. A different alias, provider or reasoning effort at the failed tier is no escalation. If the host cannot make the switch, preserve the work and record the blocker.
