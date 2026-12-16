# Report evidence by developer persona

Start with the study question. Which developers can complete which task, under what conditions, and what work did it take? For saved evidence, use the recorded scope. Do not assign a persona from a title alone. If behavior suggests a new grouping, label it as a hypothesis. Leave unknowns visible.

## Account for coverage

- **Developer persona.** Name the pattern of goals, behavior and constraints. Give its basis or mark it provisional. Link it to the relevant session IDs. Show planned, exercised and untested personas, including any gaps in task coverage.
- **Participant.** Identify the actor from the record. Distinguish a human, a simulated developer and a coding agent acting on its own. Link an assistant’s output to what the person directing it actually saw. Separate reviewer checks from participant actions.
- **Session.** One encounter with a participant. It can cover several tasks. The same persona can occur in many sessions. Count unique people only when the record permits it.
- **Task attempt.** One participant working on one assigned task in a session on one version. A retry or correction within that task adds effort. A new task starts a new attempt. Preserve the original study’s unit if different and explain it.

For example, a maintainer tries four commands to install a plugin, then starts a separate task to update a caller. Count one session with two task attempts. Keep the extra commands as evidence of effort.

## Score the attempts

Check the simulation before scoring the product. Did the actor keep the original goal, use only available knowledge and tools, honor the constraint and demonstrate the agreed check? Cite actions. If the simulated PM opens source or an engineer silently disables strict mode, preserve the trace and report the deviation. Do not credit an unaided pass. A broken simulation leaves that persona untested in this session. A participant who needed forbidden help to finish can still demonstrate a failure of the original task. Explain which occurred.

- Maintain a row per attempt with the persona, participant, session ID, version, task, resources, first action, detours, assistance, verified outcome and evidence path. Mark planned, blocked, interrupted, leaked and unaudited sessions explicitly. Missing records cannot prove a smooth path.
- Count each fully assessed attempt once against the original criterion. Report assisted completions within those counts. A working fix after a source read fails a README-only test. Allowed assistant use can pass a PM task. A documented inability to finish within the agreed budget can be a failure. Exclude interruptions, leaks and missing evidence from clean comparisons. Give reasons.
- For each version give passes over graded attempts, distinct tasks, repeats and exclusions. Compare matched conditions only. Show gains, losses, ties and open comparisons. Keep task completion separate from changes in effort, such as a removed retry, a shorter silent wait or one fewer workaround. Never convert these into an arbitrary DX score.

## Calibrate the claim

- **Prior knowledge.** Flag answers with no visible support. For a separate diagnostic, try the same integration question without the passage in a fresh session or use an unfamiliar equivalent fixture. Compare evidence cited. Success without the passage weakens attribution. It cannot prove training exposure. Preserve the real package in the main test.
- **Grading.** Prefer executable checks. For judgment calls have two independent reviewers score a common sample before discussion. Include successes, failures and plausible near misses. Report agreement over assessed items and disputed IDs. Resolve with evidence or leave uncertain. Check a model judge against held-out human decisions before relying on it.
- **Human behavior.** With consent, give developers the same tasks and materials. Compare the first obstacle and outcome by task. Report issues seen by both groups, only by people and only in simulation. Check more than predicted failures. Keep human counts separate. Without human evidence, mark transfer unknown.

## Propose the next usability test

Turn the main uncertainty into a retest, even when the user has ruled out more runs. Leave it unrun in a records review. Name the task, the variable to change, what to hold constant and what to observe. For example, after a successful copy of a sample, give fresh participants the same unseen input on each version. Record the first lookup outside the allowed material and verify the result independently.
