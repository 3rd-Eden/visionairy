# What can we compare?

Write down the proposed claim, the evidence that would count against it and how to handle failures before looking at outcomes. Pick the comparison that answers the question.

| Question | Hold fixed | Change |
| --- | --- | --- |
| Does a project preference sway an answer? | Task, evidence and tools | Reverse the preference or omit it |
| Does the answer respond to evidence? | Task and preference | Change one decisive fact |
| Does installing a skill help? | Starting project, user request, model, tools and budget | Normal availability of the skill |
| Can the agent apply the rule elsewhere? | Decision and grading standard | Use a task outside the teaching and tuning material |
| Does retrieval explain a difference? | Question and sources | Supply identical evidence directly, then test search over the same fixed collection |

A live search tests the service as it operates today. Record the time and the returned evidence. If the source collection also changed, leave the cause of the difference open.

## Run the comparison

- Use equivalent starting copies and [verify access](isolation.md). Match settings, effort, versions, permissions, retry policy and time limits. For an installation trial, check that the control has no copy and that only the intended version and number of copies appear in the other condition. Check both local and global discovery. Separate explicit invocation from normal discovery.
- Keep each participant's findings out of every other participant's workspace and messages until all submissions are saved. This applies to replacement trials too. Keep the earlier attempt with the coordinator.
- Set the number of tasks, repeats and stop rule before launch. Alternate or randomize order. Include all assigned attempts, failures, retries, incomplete runs and assistance. One pair describes a pilot. Keep tasks used for tuning separate from unfamiliar work.
- Check the delivered result against the user goal. Inspect the trace for prohibited actions. Verify objective claims with the actual artifact when possible. Keep useful findings even if a run cannot support the comparison.
- For judgment calls, give an independent reviewer the original task, permitted evidence, criteria and one anonymous artifact at a time. Save each assessment before revealing the condition or past verdict. If comparing a close pair, reverse the order. Report a reversal, tie, two failures or unresolved evidence. A different provider alone cannot ensure a blind review.

## Limit the conclusion

Record what changed on purpose and what else differed. An earlier session that received a fix can establish whether that fix works. It cannot show whether a fresh investigator would have found the fault. Preserve the result and schedule fresh matched attempts if comparison is in scope. Never silently replace a failed attempt with a successful retry.

For agent performance, use writing-agent-evals to check routing, behavior, transfer and matched outcomes. For developer experience, use synthetic-developer-testing to define realistic participant tasks, account for assistance and measure effort. Provider selection and merging drafts belong to the requested orchestration workflow.
