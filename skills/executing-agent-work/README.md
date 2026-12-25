# Executing Agent Work

[All skills](https://github.com/3rd-Eden/visionairy#the-skills) · [Install the full set](https://github.com/3rd-Eden/visionairy#install-the-full-skill-set) · [Vision](VISION.md) · [Instructions](SKILL.md)

![The yarn conductor follows the red thread from an accepted library to the CLI assignment and then verification.](assets/executing-agent-work.png)

The library passed its checks. The command still needs work. You start a fresh session. **What can it pick up without paying to build the library again?**

[Executing Agent Work](SKILL.md) checks the saved work, delegates each implementation assignment to a fresh subagent and assembles the result. A single ready assignment still gets a worker. That worker can use the accepted library without reading the whole planning discussion. The coordinator calls [Verifying Agent Work](../verifying-agent-work/README.md) once the build is ready.

## Try it

In an empty project with the full set installed, copy the contents of [the counter example](examples/coverage/) to the project root. Use Node.js 24. With a project install in `.agents/skills`, run this command.

```sh
cp -R .agents/skills/executing-agent-work/examples/coverage/. .
```

Read [the approved plan](examples/coverage/plan/counts/README.md). Use a host that can start fresh agents and supply an eligible editor. The example sends local project material to a worker and a separate verifier on your account. Both calls can incur charges. It adds the command, its tests and records under `plan/counts/`. No downloads are necessary.

> Resume the approved plan in plan/counts. Finish the build offline. Save the evidence and tell me what remains open.

The [project vision](examples/coverage/VISION.md) gives the caller responsibility for the source IDs. The command should reuse the accepted library and leave those IDs alone. Check it from the project root.

```sh
node show.mjs Link a b b
node show.mjs Button
```

Expect `Link 2` and `Button 0`. Open `plan/counts/PROGRESS.md`. The original library result should still be there. Match the CLI worker handle and model to the actual launch in your host. Look for the checks, the integrated result and a separate verifier's report in `VERIFICATION.md`.

## What happens before closing?

After accepting verification, the coordinator calls [Instruction Retro](../instruction-retro/README.md) once for the verified result. Its read-only check records a correction, a demonstrated routing miss, a clean result or an evidence gap. The [progress record](references/progress.md#instruction-review) lets a new session reuse the completed review. A changed build needs verification and review again. A blocked review leaves closure open.

## What if the plan missed a skill?

The coordinator checks the work again before dispatch. If the packet missed a skill, the worker gets its instructions and the check to run. The progress entry links the worker’s actual use to the result. A new coordinator can then tell which checks still apply after a repair.

## Start a real job

[Planning Agent Work](../planning-agent-work/README.md) supplies the handoffs and a ready-to-paste `/goal` line. On a host without that command, use the plain objective. Check the revision, spending limits and which providers can receive project material before starting. Workers receive only their assignment and the inputs it needs.

The coordinator [checks available workers](references/dispatch.md) and starts each assignment on the cheapest eligible model. If the next packet depends on this one, a new worker starts after the prerequisite passes. A confirmed failure sends just that assignment and its evidence to the next eligible tier.

When no eligible worker can start, the [progress record](references/progress.md) gives the reason. The coordinator keeps unrelated work moving. You can explicitly request local implementation. A builder's self-check leaves independent acceptance open.

Look for the cost of planning once, every attempt including failures, coordination, integration and verification. When the host does not supply a price, the report separates known charges from estimates and missing amounts.

## When to skip it

Use [Planning Agent Work](../planning-agent-work/README.md) for undecided scope. Use [Writing Code](../writing-code/README.md) or [Writing Tests](../writing-tests/README.md) for a single assignment. If the build already exists and you only want a verdict, use [Verifying Agent Work](../verifying-agent-work/README.md) directly.

[Run the evaluations](evals/README.md) to check recovery, escalation and actual worker dispatch.

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
