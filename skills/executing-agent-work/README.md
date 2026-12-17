# Executing Agent Work

[All skills](https://github.com/3rd-Eden/visionairy#the-skills) · [Install the full set](https://github.com/3rd-Eden/visionairy#install-the-full-skill-set) · [Skill instructions](SKILL.md)

![The yarn conductor follows the red thread from an accepted library to the CLI assignment and then verification.](assets/executing-agent-work.png)

The library passed its checks. The command still needs work. You start a fresh session. **What can it pick up without paying to build the library again?**

[Executing Agent Work](SKILL.md) checks the saved work, starts the ready assignments and assembles the result. It calls [Verifying Agent Work](../verifying-agent-work/README.md) once the build is ready. The next session can see what passed, what it cost and what still needs evidence.

## Try it

In an empty project with the full set installed, copy the contents of [the counter example](examples/coverage/) to the project root. Use Node.js 24. With a project install in `.agents/skills`, run this command.

```sh
cp -R .agents/skills/executing-agent-work/examples/coverage/. .
```

Read [the approved plan](examples/coverage/plan/counts/README.md). The example adds the command and its tests and updates the records under `plan/counts/`. The current agent sees the project. A fresh verifier on the same host may see the example and use additional model capacity. No external tools or downloads are necessary.

> Resume the approved plan in plan/counts. Finish the build yourself offline. You may use a fresh agent on this host for independent verification only. Save the evidence and tell me what remains open.

The [project vision](examples/coverage/VISION.md) gives the caller responsibility for the source IDs. The command should reuse the accepted library and leave those IDs alone. Check it from the project root.

```sh
node show.mjs Link a b b
node show.mjs Button
```

Expect `Link 2` and `Button 0`. Open `plan/counts/PROGRESS.md`. The original library result should still be there. Look for the new checks, the integrated result and a reference to `VERIFICATION.md`. Without a fresh verifier the builder can check its own work, but independent acceptance stays open.

## Start a real job

[Planning Agent Work](../planning-agent-work/README.md) supplies the handoffs and a ready-to-paste `/goal` line. On a host without that command, use the plain objective. Check the revision, spending limits and which providers can receive project material before starting. Workers receive only their assignment and the inputs it needs.

The coordinator [checks available workers](references/dispatch.md) and starts with the cheapest eligible choice. A confirmed failure sends just that assignment and its evidence to the next eligible tier. If no such worker is available, the [progress record](references/progress.md) keeps the partial work and the reason it stopped. A missing tool calls for a setup fix.

Look for the cost of planning once, every attempt including failures, coordination, integration and verification. When the host does not supply a price, the report separates known charges from estimates and missing amounts.

## When to skip it

Use [Planning Agent Work](../planning-agent-work/README.md) for undecided scope. Use [Writing Code](../writing-code/README.md) or [Writing Tests](../writing-tests/README.md) for a single assignment. If the build already exists and you only want a verdict, use [Verifying Agent Work](../verifying-agent-work/README.md) directly.

[Run the evaluations](evals/README.md) to check a resumed job and a failed assignment with no remaining worker capacity.
