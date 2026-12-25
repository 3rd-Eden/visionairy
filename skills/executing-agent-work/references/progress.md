# Leave a job another coordinator can resume

Use the project's existing record or `PROGRESS.md` beside the plan README. The coordinator owns it. Leave the agreed plan, packets and previous receipts intact. If writes are prohibited, return the same information in the reply.

## Recover and update

Keep a compact index of the current revision, accepted outputs, active workers, next eligible work, blocked IDs and checks still owed. Link to evidence. Keep one dated receipt per assignment attempt. For long jobs, group older receipts by batch and read only the entries needed for the current decision.

- Before launch, check for an existing attempt. Record the assignment, attempt ID, expected result, owned files, accepted inputs and checkout. Record the cheapest eligible choice, reasons for skipping cheaper options and the requested effort. Mark the work ready until the host confirms the launch.
- On launch, record the returned handle, fresh context setting and route. Distinguish the requested model from the model confirmed by the host. Mark missing measurements unknown. For an explicit local run, cite the user's instruction. For a blocked launch, record the concrete reason.
- After each return or interruption, inspect the files and record the actual route, deployment, effort, cost, changed paths, command, expected and observed result, status, blocker and next action. Identify setup faults separately from failed submissions. Preserve a partial patch. Do not start a duplicate while an earlier attempt could still write.
- For each applicable skill, link the host load, instruction delivery or successful read to this worker, assignment, revision and attempt. Record when it occurred, the decision it affected and the observed check. A coordinator read cannot establish worker use. If the record is incomplete, mark the gap. If a required step was skipped, have the responsible worker apply it and recheck the affected result. Preserve the original finding.
- On resume, match the revision and evidence to the current tree. Check accepted prerequisites before using them. Reconcile active workers and missing receipts. A changed requirement needs a new plan decision. Recheck affected work and keep unrelated results.
- Track planning once, coordination, every worker attempt including failures and repairs, integration and verification. Use unique receipts. Do not add a parent total to child charges it includes. Report actual charges by currency, estimates with their basis, subscription usage and unknowns separately. If anything is unpriced, give the known subtotal and say the total is unknown. A missing meter is no evidence of zero cost.

A compact entry can be enough.

> Revision 1 · CLI · attempt 1 · fresh worker `cli-1` · native editor · lowest eligible tier · medium effort
>
> Requested and confirmed `editor-a`. The cheaper reader cannot write. Added `show.mjs`. `node show.mjs Link a b b` printed `Link 2` as required. Combined checks passed. Usage unreported. Next, verify this build. Keep library acceptance and the original planning charge.

## Instruction review

After accepting verification and integrating any repairs, call the installed `instruction-retro` skill. Keep one completed review per plan revision and verified artifact identity. Use the same reproducible manifest as verification, including relevant uncommitted inputs and outputs. Exclude progress records, verification reports and other changing receipts from the identity. Record the start before calling the skill and the observed read and result after it returns. A mention, script call or summary cannot establish a skill read. Use a short fenced `instruction-retro-receipt` JSON record in the progress file.

~~~instruction-retro-receipt
{"revision":2,"artifact":"sha256:example","attempt":"retro-1","state":"complete","skillRead":"trace:read-1","outcome":"clean","evidence":"PROGRESS.md#task-check","remaining":"none"}
~~~

Use `state` of `started`, `complete` or `blocked`. For a start, record the revision, artifact and unique attempt. For a completion, link the actual skill load or successful read and the inspected task evidence. Use `clean`, `correction` or `routing-miss` for the outcome. Describe the remaining action or record `none`. For a block, record the reason and next action. A missing skill, denied required evidence or failed review leaves closure open. Keep private prompts out of the record.

On resume, match the receipt to the current revision and identity. Reuse a completed receipt without another review. Reconcile a started attempt against its actual read and result before retrying. Preserve the interrupted receipt and record whether it completed or why a new attempt is safe. A changed build needs fresh verification and review. Never recurse into another execution.

## Verification handoff

At the first ready build, **call the installed `verifying-agent-work` skill**. Use the host's supported skill reference. For a fresh agent use a clean context, the same integrated files, read access to the verifier and an authorized route. Check that the session sees the correct checkout including uncommitted outputs. Keep the builder's conclusions and private deliberations out. Do not send project material to another provider without permission.

Record a reproducible build identity before handing off. Use the release digest or a sorted manifest of project-relative paths and content hashes. Include relevant untracked sources, dependencies, configuration, tests and outputs. Exclude changing logs and reports. Supply how to reproduce the identity. Include the applicable skill requirements, assignment and attempt IDs, and accessible evidence of loads and checks for this build. Share only the necessary action records. Omit private conversations, credentials and unrelated history.

Adapt this instruction with the actual plan, build, constraints and tools. Use the plain skill name on hosts without `$` mentions.

```text
Use $verifying-agent-work to check plan/counts/README.md at revision 1 in the current project. Check the delivered library and command against every requirement. Compare the attached SHA-256 manifest with the current files. Run the public examples and independent cases. Inspect and run the promised tests. Check required skill use against the supplied attempt records and report gaps separately. Work offline. Leave all files unchanged. Return the build identity, your involvement, commands, expected and observed results, coverage, verdict per requirement, unresolved issues and available usage. Do not fix or delegate.
```

If a fresh worker cannot load the skill by name, supply its installed instructions and evidence procedure. If no independent session is available, follow the local self-check rule in `SKILL.md`. Do not present a self-check as independent work.

Save the returned report at the plan's path or `VERIFICATION.md` beside the plan. Preserve earlier evidence by build. Recheck the manifest, scope, independence, commands and every verdict before closing. On resume, reuse a complete independent report only for the identical build and plan. If a valid failure names several possible owners, isolate the smallest failing boundary before transferring work. A blocked probe needs its missing prerequisite. It does not justify escalation.
