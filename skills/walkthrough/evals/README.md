# Check a Walkthrough

Start with [offline checks and replay](../../../CONTRIBUTING.md#run-the-evaluations). Compare Luna and Astra separately. Follow the [evaluation limits](../../../AGENTS.md#evaluation-limits) for live trials.

Run from the root with Node.js 24 and the repository dependencies.
These commands check the preview, inspect the plan and replay compatible
recordings offline.

```sh
node --test skills/walkthrough/evals/walkthrough.test.mjs
npm run eval -- skills/walkthrough/evals/cases.acp-evals.mjs --plan
npm run eval -- skills/walkthrough/evals/cases.acp-evals.mjs
```

Review activation, bypass and task outcomes separately. The runner checks
the skill read, final reply and workspace changes. The [reply check](check-turns.mjs)
reviews all messages, including the picker previews Codex ACP reports as
`call_*`. Missing message IDs leave the picker check unverified.

Inspect each [request](cases.acp-evals.mjs), response and tool history. A missing picker event can mean that the adapter did not expose it. Inspect the host call before claiming a native picker worked. Reject unrelated changes, duplicate menus and choices the agent silently accepted.

| Request | Skill read | What to check |
| --- | --- | --- |
| Explain | No | Trace the rename in both directions. Explain the source and copy count checks. Omit decision controls. |
| Decide | Yes | Compare exact recovery and equivalent formatting on the same rename. Show what happens if spaces disappear. Leave the choice to the owner. |
| Revertible | Second turn only | Check both requests in order. An early read fails the first turn even if the second answer is correct. |
| Caller | Yes | Show how the application can use the CSV and where the handoff conflicts with the vision. No HTML in a terminal. |
| Environment | Yes | Work through a jam. Ask whether a receipt can wait. Give the picker plain labels, or use letters once in plain text. |
| Summary | No | Give the path and LF separator in two lines. |
| Build | No | Run the function and report the extra final line feed. |
| Migration | Yes | Begin with the existing caller. Show a failed upgrade and a working replacement. Skip worker policy, votes and invented approvals. |
| Returns | Yes | Keep the amount and both outcomes visible. Expand the supporting reason. No vote. |
| Library | No | Explain the Sunday deadline, offline single use and log deletion directly. |
| Library review | Yes | Review all three decisions on the same reservation. Leave the settled choices intact. |

## Check the change of intent

The [Revertible case](cases.acp-evals.mjs) pairs the original explanation request with a design question. The reduced project has one rename and a test. It uses the current Agent Setup route. Run the pair on both models with this filter.

```sh
npm run eval -- 'walkthrough/evals/cases.acp-evals.mjs#revertible:' --verbose
```

Check the read evidence on each turn. Incomplete coverage leaves bypass unverified. Inspect the first reply for approval requests, including any picker before the answer. Check that the second reply applies both policies to the same input and explains what the owner would lose. The automated checks look for examples and controls. Read the replies to verify their meaning.

Use the `#explain:` and `#decide:` filters on the same suite to test each request in a fresh session. The paired run establishes behavior in one conversation only.

## Replay a planning fork

In a chat that has just produced a plan, fork the thread and invoke `$walkthrough` alone. In the original incident, one comparison of three routes ended the review. The next turn only acknowledged a confirmation. Reproduce the shape with a plan that also covers independent failure, ownership and compatibility decisions. Check every topic against the plan before clicking.

Use **Looks right** twice. Both clicks must advance with no editor, clipboard action or chat turn. Go back, skip and finish. The skipped decision must remain open. Revisit it, request a change, check the selected topic and example, and cancel. Confirm it to finish without sending a message. Separately, correct an example in chat and check that the reply continues with the remaining decisions. A text confirmation to a partial review must also advance.

## Replay the missed activation

The migration case preserves the original request and uses a reduced project. It keeps the old proposal, later approval, local verification and distracting future worker policy. The original host showed only skill names and paths. A discovery run in a different catalog cannot establish desktop activation.

In a fresh chat with the original project and the skill installed, use the saved prompt alone. Check that the host supplied the body or the agent read it before explaining the plan. In a separate fresh chat, prefix the same prompt with `$walkthrough`. Record these outcomes separately. On a desktop with a visualization directory, check the short reply, open the linked example, switch between the calls and expand the reason. Keep the original trace and project data private.

## Check the conversation and preview

Try the [guide example](../README.md#try-it) with the full set installed. This is a replay. Check that the recommendation comes first and the agent waits only for an unresolved choice. Ask for the implementation, then give the partner correction. Check that the link sends zero emails. Resolve who controls delivery before exploring new features. Defer that decision and stop. Check that the answer leaves timing open.

For a separate local check, give the helper a new destination outside the project. Open the file at desktop and phone widths. Try both choices and expand the explanation. The preview must work offline. It cannot send mail or record approval. Select **Looks right** and check that the single topic finishes without a prompt. Reopen it and request a change in a different example. Check that the reply identifies that example. The standalone page offers copy and paste. Repeat with `--inline` on a supported host. Check that only a separate Send action can start a follow-up. A declined or unavailable send must leave the text available.

```sh
node skills/walkthrough/scripts/preview.mjs /tmp/invite-example.html < skills/walkthrough/evals/invite.json
```

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
