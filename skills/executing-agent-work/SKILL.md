---
name: executing-agent-work
description: Start or resume an approved implementation plan. Coordinate assignments, integrate the build, recover failed work, track spend and invoke verifying-agent-work for acceptance. Use for a saved plan, its GOAL.md or a request to carry out a schedule. Skip plan creation, a single worker packet, unrelated edits and verification alone.
when_to_use: >-
  Invoke for “Implement the approved plan”, “Resume these assignments from the progress log” or “Finish the build from plan/reports/GOAL.md”.
  Skip this skill for “Plan the feature” (use planning-agent-work), “Write this function” (use writing-code) or “Check the finished release against the plan” (use verifying-agent-work).
compatibility: Uses the host's available workers and project tools. Optional price lookup uses agent-models 0.4.0.
---

Read the user's request, applicable project instructions, `VISION.md` if present and the named plan. **Take responsibility for the integrated result.** If you received only a worker packet, do that assignment and return its evidence. Never start another coordinator or set another goal.

## Recover the job

1. Locate the checkout, `GOAL.md` if supplied, plan README, revision, handoffs, limits and completion conditions. Follow the user's current scope. An existing approved plan can work without a goal file. A draft, research task or request to prepare a goal gives no permission to build.
2. Read [the progress record procedure](references/progress.md). Compare the requested revision with the plan, goal, packets, progress and current files. Resolve a mismatch before acting on affected work. Preserve user edits. Check for running workers and partial changes before starting replacements. Do not silently adopt new requirements.
3. Reconstruct accepted, active, ready and blocked assignments. Recheck the evidence that releases each dependency against the current files. Preserve valid work. Reopen stale results and invalidate dependent evidence. Keep independent work moving. Stop for the owner on a conflict with project intent or an unresolved choice that changes the outcome.

## Run the ready work

- Follow [worker selection](references/dispatch.md) before dispatch, on resume and before escalation. Use the cheapest eligible first attempt for each assignment. Respect the user's choice of provider, permissions, capacity and budget. If the user requests local implementation or delegation is unavailable, work sequentially yourself where authorized. Record the actual route.
- Start only assignments whose prerequisites hold. Run independent work concurrently where allowed. Isolate or sequence writes to shared files, generated outputs and other contested resources. Give integration one owner. Reserve budget and capacity for required checks.
- Expand a shared packet with its specific row, decision IDs and accepted inputs. Give each fresh worker just the relevant instructions, paths, constraints, interface, expected behavior, local checks and return format. Keep the planning conversation and independent probes out. Prohibit delegation. For repeated work, check the pilot results before expanding the next batch.
- Inspect every submission and its changes. Reproduce the relevant check. Record the actual result, costs and next eligible work before releasing dependents. A worker's statement alone cannot release work. Save progress after each attempt and before a pause.

## Handle failures

First check the target, inputs, assertion and environment. Correct a setup fault or collision within scope. Treat access refusals and unavailable tools as route issues. Record any spend. Resolve an ambiguous or invalid requirement with its owner.

For a **confirmed failed submission**, move **only that assignment straight to the next eligible tier**. Send its original packet, partial changes, expected and actual result, reproducer and passing evidence. No retry on the same tier, effort change as a substitute or silent coordinator repair. If no eligible higher tier remains, block that assignment and its dependents. Preserve the patch and the reason. Continue unrelated work.

## Integrate and invoke verification

1. Assemble accepted outputs in the intended checkout. Check shared interfaces, run the combined checks and identify the actual delivery artifact, including local changes. Route confirmed failures as above. Respect an explicit stop before verification. Do not send an unfinished or research-only result for acceptance.
2. **When the build is ready, invoke `verifying-agent-work` now.** Use [the verification handoff](references/progress.md#verification-handoff) in a fresh authorized session without builder history. Wait for the report. If separate delegation is unavailable, load the installed verifier's `SKILL.md` and apply it locally. Label a builder's result a self-check. If the skill is missing or independence is required but unavailable, record the exact blocker. Leave the gate open.
3. Match the report to this revision and build. Check every requirement, including promised tests. Preserve the report. Reject stale or incomplete evidence. Resolve blocked checks at their source. Route confirmed defects to the owning assignment under the same escalation rule. Integrate repairs, rerun affected checks and invoke verification on the new build.
4. Close only when all required outcomes have current evidence. Otherwise stop when no authorized step remains. Report the result, changed paths, verification status, unresolved IDs, next action, progress location and total cost with any gaps.
