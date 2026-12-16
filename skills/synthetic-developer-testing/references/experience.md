# Inspect the developer's decisions

Use these checks privately. A reviewer can reproduce a defect that a participant avoided. Label the source of each finding. A direct check can show a missing cue. Only a session can show how someone responded.

## Reconstruct the job

Start from an actual use in the vision, an issue, a support question or a consumer example. Trace what the developer sees before opening source. For each consequential decision, write down the visible cue, the plausible next action and how to verify the result. Check the installed version separately. For a familiar operation, use the [transfer test](transfer.md) to compare the same job across APIs. A familiar name can hide a change in behavior.

For a difficult step, check four things in order. Does the user have a reason to take this step now? Can they see the action? Does its name suggest the intended result? Does the feedback tell them what happened? Locate the first missing cue. Each failure calls for a different change. A visible command can have a misleading name. A well-named command can finish without telling the user where to look.

Look across independent consumers for repeated aliases, wrappers, casts, setup, status polling and cleanup. Trace one back to its cause. Generated copies count as one pattern. Check whether another caller avoids the extra work and why. Preserve glue that implements the caller's own policy.

Try the shortest supported path in a clean consumer project. Record missing prerequisites, working directory assumptions, permissions, setup and unmentioned side effects. Keep the useful defaults. Then change something the example hardcodes. Look for an unexpected unit, stale output, lost state, a hidden default, excess configuration or glue the user must repeat. Verify what survives a second run and what another consumer receives.

## Choose what to observe

Use permitted project evidence first. When external research is in scope, compare the same job in relevant public tools using primary docs. Keep private details local. Cite the clues that changed the task or recommendation. Identify invented scenarios.

| Decision | Participant sees | Check privately |
| --- | --- | --- |
| Find a package | A problem without the package name, owner or favored terms | Exact queries, service, date, results, candidates and selection. A catalog tests choice within that list. |
| Judge fit | First screen or plausible alternatives and a real constraint | Can they identify requirements, side effects and limits? Credit an accurate rejection or report of missing information. A registry of hooks need not run them. Include a complete, quiet package. Age alone cannot establish support or abandonment. |
| Reuse prior knowledge | The same job with a relevant previous workflow or no supplied example | Compare first attempts, wrong assumptions, lookups, corrections and behavior after a second action. |
| Use or adapt it | A consumer project, one version and the permitted instructions | Check installation, first use and changed output separately. Trace the public call, editor suggestions, waits and checks the user needed. |
| Review or change a working result | A teammate’s actual artifact, then a small change request | Check the predicted effect before execution, what must be reconstructed and whether unrelated behavior survives the edit. |
| Recover | A reproducible error and allowed help | Capture the first diagnostic, next action, retries, outside help and resulting state. |
| Find or explain a detail | A colleague's concrete integration problem | Check the option, default, limit or handoff against the cited passage and release. Flag invented capabilities. |

For search, save each original response. Separate a failed service, an absent result on the inspected page, a skipped result and a poor fit. Retry the same query after recovery if permitted. A hit by name cannot prove unaided discovery.

## Find avoidable work

Start with the person's words, before the package teaches them how to phrase the problem. Use a ticket, example input, request to an assistant or an existing workflow. If only the API is available, infer a plausible goal from the vision and mark that assumption. Keep the goal independent of the current syntax.

1. **Trace the translation.** Put the original input, the submitted artifact and the result side by side. Account for each value or step that appears only in the implementation. Who chose it? Who computed it? What meaning disappeared? Include work an assistant, template or wrapper performed correctly on the first try. A final literal can show that a conversion was necessary without revealing how the participant did it.
2. **Read it backwards.** Hide the brief. Can a teammate explain the intended outcome from the artifact? Can they distinguish a deliberate choice from an encoded default? Change one requirement and trace every edit it forces. Look for an easy way to produce a valid but wrong result. With no fresh reader, label this a reviewer prediction.
3. **Remove the step in a sketch.** Write the call or file a developer could have authored directly from the request. Start from the terms, shapes and notation they already use in their own tools. Try eliminating a redundant input, deriving a fact already available or accepting the original form at the boundary. Inspect existing features first. If a good path already exists, find out why the participant missed it. Look for a precedent in the domain when research is permitted.
4. **Compare the tradeoffs.** Show the same real example before and after. Separate human input from the representation needed for execution, storage or interchange. Keep exact values and old callers working. Decide who should do the translation. A shared, deterministic rule may belong in the package. A team decision belongs with the caller. Check whether a clearer example, an existing helper or a preview removes the burden with less complexity. Explain what work each alternative leaves behind.
5. **Try to break the improvement.** Check a second input outside the example, an ambiguous or invalid case and an existing caller. If several meanings are plausible, require an explicit choice. Preserve precision, ordering, special values and round trips where they matter. New syntax that needs its own manual or silently changes old inputs can cost more than it saves.

Recommend the change that removes real decisions, conversions or lookups while keeping the result easy to predict. A shorter expression can still hide the essential choice. Do not prescribe a parser, dependency or new option without showing which user action it eliminates. Separate verified behavior, proposed behavior and the predicted benefit.

## Challenge the recommendation

Separate changes that could explain the same behavior. For example, a failed first call could come from a surprising name or missing editor hints. Keep the existing name and restore hints first in a disposable candidate when the study allows it. Then compare a typed alias with the same hints. Use fresh participants and the same changed input. If hints alone remove the detour, reconsider the cost of a new public name.

Use a nearby case where the proposed change could hurt. Try a second loader, a piped command, a zero value or a user who relies on the existing behavior. For each important finding, give the observation that would reverse your recommendation. When only a plan or saved record is allowed, describe the comparison and leave it unrun.
