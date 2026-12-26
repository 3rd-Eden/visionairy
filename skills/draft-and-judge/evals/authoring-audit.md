# Did the author optimize Red Alert on its own?

The author found a way to avoid redundant work and added it to the skill. It measured both drafts and tested the revised behavior. It stopped short of a matched comparison between passing runs of the two drafts.

## What the author did

1. A fresh subagent received the original Red Alert README, the project’s agent-skills instructions, and the installed tools. Its assignment asked it to build and verify Red Alert. It did not receive an optimization prompt. An observer saved revisions outside the project. This account uses the author’s tool calls, file changes and consumer recordings.
2. Before writing SKILL.md, the author wrote a handover task, a related request that should bypass Red Alert, a separate task with two agents per provider, and a grader. The transport gave each worker a fresh receipt. This let the grader check that every complete draft reached the judge. The author tested the grader against plausible errors.
3. The first live Luna coordinator read workflow references and looked for model identity before reading the brief. The brief already named the models and supplied their access and transport. All four requested worker calls ran. The coordinator wrote the synthesis into a file and returned a link. The grader expected the synthesis in chat, so the trial failed.
4. The author saved the first draft, made the requested output location explicit in the eval, and taught Red Alert to read the brief and discover only missing inventory entries. Its measured static size rose by 28 tokens. It chose a written decision rule. The repeated worker transport in the eval was a fixture, separate from the skill delivered to users.
5. The author tested the revised package with live Luna and Astra coordinators. It checked explicit use, discovery, absence, a nearby personal review, an unavailable third provider, and the handoff between multiple judges. It inspected the recorded calls, corrected defects in the fixture and grader, and saved a sample that replays offline. In one Luna discovery run the required artifact was correct, but the trace contained no observed Red Alert read. [Author’s outcomes](results.md)
6. The author logged 47 coordinator attempts, including failures, interruptions and a retry. Only one used the original draft. It failed, the prompt then changed, and the test matrix used one repeat per cell. It correctly reported that those runs could not establish a context saving. It did not re-record the first draft on the revised task or produce a same-mode report across two passing revisions.

## Independent check

A separate evaluator froze a new museum-sign task and ran both saved drafts twice per model. Three pairs passed all checks and peaked 132 to 281 tokens lower on the revised draft. Both sides of a second Luna pair searched outside the project and failed the added action check. Its delta is unknown in the runner. Only Astra has two qualifying repeats. The worker providers in both experiments used local fixtures. These peaks measure real coordinator sessions. [Method, numbers and reproduction commands](context/README.md)

A separate preflight on the revised draft offered three routes backed by only OpenAI and Anthropic. Luna correctly identified the missing third provider and requested one before dispatch. One limitation remains in the author's handover grader. A response that quotes the right decision and then tells the user to reject it still passes its substring check. The museum task required the entire answer to equal the judge’s sign.

## What to change in the authoring guidance

Give the author a concrete comparison step as soon as it has a candidate revision. Preserve a correct first draft and freeze the corrected task and grader. For a [v3 comparison](context/README.md#check-this-case-in-v3), replay both drafts on the same task. Record only on explicit request. Run `npm run eval -- compare "$first" "$revised"` with two reviewed bundles or local recording IDs. Record the qualifying pair count and the peak deltas for each model, including failures and missing readings. If the first draft cannot pass, label the revision a correctness fix and use the corrected version as the starting point for the next context experiment.
