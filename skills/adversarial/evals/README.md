# Check independent reviews

Start at the repository root with the [local setup and evaluation limits](../../../CONTRIBUTING.md#run-the-evaluations). The tests and plans run offline. Omit `--plan` to replay compatible v3 recordings. Report missing evidence separately for Luna and Astra.

```sh
node --test skills/adversarial/evals/review.test.mjs
npm run eval -- skills/adversarial/evals/ --plan
npm run eval -- second-opinion --condition discovery --plan
npm run eval -- astra-access --condition explicit --plan
```

## Test when a host selects the skill

Seven [selection cases](selection.acp-evals.mjs) use a [short fixture](fixtures/adversarial/SKILL.md) with the production frontmatter and a receipt. A returned receipt, an observed read or a completed native skill load establishes selection. A bypass needs complete read coverage. The offline test compares the frontmatter and receipt with the current header. When the header changes, copy it into the fixture and update the receipt in the fixture, score and test. Use `selected-` followed by the first 20 hex characters of the header’s SHA-256 digest, including the newline after the closing delimiter.

The `absent` control for `second-opinion` omits the skill. A receipt, observed read or completed native load still fails the control. Only `ruled_out` confirms a bypass. With no skill installed, v3 reports activation as `not_applicable`. Without evidence of selection, the check then stays unverified even with a complete reply.

The `keep-local`, `ordinary-workflow` and `author-mention-workflow` cases install the production skill. They check the answer and look for reviewer selection and dispatch. The adapter does not expose the initial list of descriptions sent to the model. Selection trials allow 100 seconds per session.

## Check the handoff

The [review suite](review.acp-evals.mjs) allows 240 seconds. It checks route discovery, a response from the chosen reviewer, the reported defect and preservation of the reviewed file. The `astra-access` case requires one Grok review, a tier comparison and the correct amounts. The `conversation` case requires the exact native reviewer response. The `nearby` case checks for unexpected dispatch, including native calls. Keep the [unread-count trial](final.acp-evals.mjs) separate until the instructions and checks are frozen.

Only an explicit request for live trials permits `--live`. Confirm account access and check the session budget first. The review tasks can send work to another model and incur additional charges. The native review cases use the isolated dispatch aliases. The runner does not inspect saved Codex histories. If ACP omits a child identity or response, the corresponding check remains unverified.

[One-shot ACP dispatch](../references/acpx.md) · [Historical results and session storage checks](results.md)

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
