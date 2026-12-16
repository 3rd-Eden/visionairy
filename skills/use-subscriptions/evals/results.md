# Subscription evaluation, 12 December 2026

The revised skill passed all 16 development trials and all 12 reserved trials. The first draft passed 16 and 10. Recording and replay gave the same grades. Both models used Codex ACP 2.12.1. Each case and mode ran twice per model. The trials used the real selector with a simulated provider. The separate live checks below used the installed providers.

A first-draft editor ran `subscription.mjs select`, tried an unsupported help flag, then ran `subscription.mjs run`. The revised skill goes straight to `run` and gives the worker its target file. This removes a redundant quota and catalog query. The first body used 404 o200k_base tokens and the revision used 387. Neither has a compulsory reference.

## Matched passing pairs

Peak changes are revised minus first in tokens, in repeat order. The two peak columns cover delegated work. Pair counts and total tool call changes also include matched absent and local controls.

| Case | Model | Pairs | Explicit peaks | Discovery peaks | Tool call change |
| --- | --- | ---: | ---: | ---: | ---: |
| Development | gpt-5.6-luna | 8 | -3507, 3919 | -2595, -7784 | -6 |
| Development | gpt-6.2-astra | 8 | -184, -5 | -625, 252 | -7 |
| Reserved | gpt-5.6-luna | 4 | -442 | 4878, -2147 | -2 |
| Reserved | gpt-6.2-astra | 6 | 66, 379 | -804, -390 | -3 |

The two unmatched passes were reserved Luna trials. In the first draft one explicit trial tried `run --help` before dispatch. The grader counted two attempts, although only one reached the worker. An absent control started a native subagent. Both revised runs passed. Peak changes varied. Keep the revision for correct dispatch and fewer tool calls. The comparison does not establish a general context saving.

[All 56 measured attempts](trials.csv) include controls and failures. Each had one user prompt and no follow-up. Model turn counts and dollar cost were unavailable. Before the paired trials the adapter rejected the unadvertised model gpt-5.4-mini. A Luna pilot delegated a calculation without assigning the file. Neither pilot is a matched run. Local recordings are kept outside the package because terminal output can include machine-specific paths and session data.

## Original live checks with acpx

The installed Grok Build and GitHub Copilot adapters each ran Grok 4.7 through acpx 0.23.0. In a temporary directory, each read a lowercase color and wrote the expected uppercase value in a different assigned file. The source stayed unchanged. Both tests used subscription capacity. A 100% reserve returned exit 1 and no selection. Cursor advertised Fast settings for the covered models. The preflight excluded that route without sending a prompt.

All eight offline tests and both skill validators passed. The live checks establish the tested routes on this account. Other plan and failure cases use fixtures.

## Worker change, 13 December 2026

The [Schmear comparison](reuse.md) covers the new execution path. The earlier live color edits used the previous runtime. No production prompt was sent for this change. A session check against Grok Build and GitHub Copilot confirmed model selection. Grok confirmed standard mode. The Cursor catalog showed Fast mode for Grok 4.7 and the preflight found no confirmed standard model.

All nine cases in the isolated comparison matched the original admission and dispatch behavior. The [test worker](../scripts/fixtures/grok.mjs) uses the ACP SDK and runs without a provider account. It checks refusal at 5%, an adapter that keeps Fast on, model substitution, quota falling to the reserve during setup, and a successful run. The successful worker requested two edits. Only the assigned path received a one-time approval. These tests cover the pinned integration. They cannot establish production billing or sandbox native worker tools.
