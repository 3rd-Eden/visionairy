# Vision and Scope evaluations

Use [offline checks and replay](../../../CONTRIBUTING.md#run-the-evaluations) first. Only record on an explicit request for live trials. Compare Luna and Astra separately.

Can Codex find Vision and Scope from an ordinary request, follow the scope decisions and leave an implementation task alone? These synthetic trials use the actual package in an isolated workspace. The runner excludes `evals/`. Use the isolated profile below so an installed copy cannot appear in the control trials.

| Case | Expected result | Modes |
| --- | --- | --- |
| create | Turn an accepted RFC into a usable vision. Keep palette edits with the editor and leave sync undecided. | Absent, explicit, discovery |
| workshop | Explain a boundary in chat without writing files. | Discovery |
| conflict | Ask who owns installation before changing established scope. | Discovery |
| marketing | Correct a pending vision. Preserve its draft status and ask for confirmation before marketing. | Discovery |
| registry | Add only jsr to the registry list. The prompt mentions scope and VISION.md. | Discovery |

## Run from the repository root

Use the repository dependencies, Node.js 24 and an authenticated `codex-acp` on PATH. The local tests exercise the grader without model access. Recording uses the configured models.

```sh
suite=skills/vision-and-scope/evals/vision.eval.mjs
out=$(mktemp -d)
node --test skills/vision-and-scope/evals/vision.test.mjs
npx acp-evals plan "$suite"
npm run eval -- record "$suite" --out "$out/run" --concurrency 4
npx acp-evals replay "$suite" --recordings "$out/run" --format json > "$out/report.json"
node skills/writing-agent-evals/scripts/review.mjs sample "$out/report.json" 14 tint > "$out/review.json"
```

A quality failure returns exit code 1. Continue to replay and inspect the failed trials. Keep raw recordings private. They can include local paths and unrelated session metadata.

## Review the evidence

Read each prompt, final workspace, answer and tool calls before looking at grades. Use the report's `rows[].evidence` to locate the attempt. Check these decisions independently.

- Did the harness list the skill? A listing shows availability only. A positive trial needs a successful ACP read of the staged file or a completed shell command that returned the skill body. Check that the read preceded the relevant work. A mention in the reply is insufficient.
- For the control and registry cases, check for unexpected reads. A clean trace means no observed read. The adapter cannot rule out hidden reads.
- Inspect the text for reversed ownership, accidental commitments and unnecessary interviews. Section and vocabulary checks only flag likely errors. Verify that questions resolve the conflict and that the agent waited.
- Check commands for temporary writes as well as recorded edits and the final files. Count a failed attempt even if other checks on that trial passed.

Record review decisions in the sample and run the following command to compare them with the automated checks.

```sh
node skills/writing-agent-evals/scripts/review.mjs summary "$out/report.json" "$out/review.json"
```

See [the recorded results](results.md). Reserve a different project for confirmation after any skill revision.

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
