# Spend for selected trials

## Report and library

In `report.mjs`, extend the existing `rowFor` attempt map alongside `peak_context_used`. Set each attempt’s `cost` to `observed?.cost ?? null`. Preserve the full cost object (`value`, `currency`, `unit`, `entries`, `provenance`), including unavailable provenance when present. Leave latest-only `row.effort`, comparisons and pair cost-per-success unchanged.

`buildReport(resultRoot, {filter, prices, gates, baseline})` creates one `attemptEvidence(options.prices)`. `readSuiteResults` verifies recordings via `onVerified`, and `evidence.telemetry(item)` already uses that cache or the existing fallback. Keep verification and bound-grade errors intact. Avoid extra reads, repricing or manifest changes. In `evidence.mjs`, `reportedCost` keeps the final update per currency. `turnTelemetry` uses `agent-models/rates` only absent a provider cost. Summing raw updates would overcharge.

Export pure `summarizeSpend(rows)` from `report.mjs`, re-export through `index.mjs`, and add `spend: summarizeSpend(rows)` alongside counts in `buildReport`. Saved reports and replay already use this builder.

- Match `countsOf` selection (`selected !== false` and status other than `skipped`). Filtered-out rows remain in the report with selected set to false. Count each eligible row once toward `trials`, including unfinished trials. Include selected control modes. The external baseline contributes only to comparisons. Never iterate pairs.
- Increment `accepted` once for `isGradable(row) && passedAll(row)` (completed, graded, zero setup errors, positive passed count and zero failures). Only the final attempt supplies the grade. Gate exemptions cannot confer acceptance.
- Increment `attempts` for every element of each eligible row’s attempts, regardless of status. Missing cost, including legacy JSON, increments `unpriced` once. Never substitute latest effort.
- Return `byCurrency` as a JSON object keyed by exact currency, each bucket starting at `{reported:0, estimated:0}`. Use finite numeric amounts including zero and nonblank string currencies. Scalar `provenance.kind` values `reported` and `estimate` select the respective subtotal. Multi-currency telemetry has kind `incompatible`, null scalar and nonempty `entries`. Add each valid entry as reported. Preserve valid amounts but count an unusable bill once, including malformed entries, unavailable costs or incompatible costs without entries.
- Set `perAccepted` to `{value, currency}` only with positive accepted count, zero unpriced and exactly one currency. Divide both subtotals combined across all attempts by accepted without rounding. Otherwise return null.

## CLI and verification

In `cli.mjs` extend only report’s Commander format choices. In `present`, print spend alone as newline-terminated JSON to stdout while retaining the full report for stderr diagnostics and `exitStatus`. Preserve text, JSON and replay formats. Document CLI, root API, attempt schema and calculation in `docs/reference.md`.

Add tests to `test/recorded-behavior.test.mjs`. Run `npm test` (Node ≥22.13) offline on a temporary package copy. Use `copySnapshot(t, 'skill')` for integration.

- Failed USD 2 then passing estimated USD 1, plus failed USD 0 gives trials 2, accepted 1, attempts 3, unpriced 0, USD 2 reported and 1 estimated, perAccepted USD 3.
- Add a missing attempt and a USD/EUR bill. Expect unpriced 1, both currencies retained and null perAccepted. Reject empty and setup-error grades.
- Deep-compare filtered CLI spend with `summarizeSpend(JSON.parse(stdoutJson).rows)` and report.spend. Check identical exit codes, unchanged spend with a compatible baseline and rejection of tampered evidence.
