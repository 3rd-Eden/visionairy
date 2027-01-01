# Planning Agent Work

[All skills](https://github.com/3rd-Eden/visionairy#the-skills) · [Install the full set](https://github.com/3rd-Eden/visionairy#install-the-full-skill-set) · [Vision](VISION.md) · [Instructions](SKILL.md)

![The yarn mascot rests a glove on its chin as the red thread splits into two requirements. Button and Link each need five distinct sources.](assets/planning-agent-work.png)

I asked for five examples of each component. I got ten passing tests. Six for Button, four for Link.

**Which agent was supposed to notice?**

[Planning Agent Work](SKILL.md) puts the answer in the plan before anyone starts. Each worker gets the rule, the files it owns and the result to bring back. A fresh coordinator can tell which work is ready and which assignment needs another attempt.

## Try it

In an empty project with the skill installed, copy [this VISION.md](examples/recognizers/VISION.md) to the project root. This example only writes files under `plan/recognizers/`. It needs no network access, model catalog or additional agents. The planning session sees the request and project files.

> Plan the Button and Link recognizers for our JSX tool. I want tests against five distinct open-source implementations of each component. Prepare the assignments for another agent to coordinate in a fresh chat. Save the plan in plan/recognizers. Stay offline. Leave the research and build for later.

Open the plan. Our [project vision](examples/recognizers/VISION.md) leaves parsing with the caller. A worker can take a syntax tree as input. If its assignment tells it to load and run the example project, the plan has already gone wrong.

Before you run the goal, try [Walkthrough](../walkthrough/README.md) with `$walkthrough Review the choice between a syntax tree and a file path for the same call.` Can the caller pass a syntax tree directly? A file path would leave the worker to open and parse the file. Bring any corrections back here to revise the plan.

Check three things in `plan/recognizers/` before you hand it over.

- In `README.md`, can Button and Link start together? Who owns the shared test runner? What proves that each component has five qualifying sources?
- In `handoffs/`, can a worker tell that an import alias counts and that a reformatted fork adds no coverage?
- With `GOAL.md`, can a fresh coordinator resume without asking you to repeat the decisions?

At the end of the reply you get a command like this one. **Running it starts a separate job** that can use other models, change files and incur charges. Check the plan, permitted providers and spending limits first.

```text
/goal Use $executing-agent-work with plan/recognizers/GOAL.md at revision 1. Implement the Button and Link recognizers. Delegate each implementation assignment to a fresh subagent without chat history. Select the cheapest eligible model and a supported reasoning effort for each first attempt. Finish when independent checks of the integrated build confirm five distinct sources per component and reject the agreed lookalikes. Report gaps and total cost.
```

Paste the generated line into [Codex](https://learn.chatgpt.com/docs/developer-commands?surface=app). On a host without that command, paste the plain objective the skill supplies. The planning step leaves your active goal alone.

Start the goal in a fresh chat to keep the planning conversation out of the coordinator's context. [Executing Agent Work](../executing-agent-work/README.md) gives each implementation worker its own packet and accepted inputs. The Link worker can use a finished test runner without paying to read the conversation that produced it. Once the build is ready, the coordinator calls [Verifying Agent Work](../verifying-agent-work/README.md). Install all three on the execution host.

If you explicitly request local implementation or a review with no build, [the goal instructions](references/goal.md#start-with-three-lines) preserve that limit. “Plan only” keeps this chat from starting work. It leaves the later execution decision with you.

## Which skills will the worker need?

A package split can include a consumer README and a migration test. The plan identifies the skills for each task, the inputs the worker needs and the result to check. For example, the worker can use [Project Marketing](../project-marketing/README.md) for the public copy once the owner accepts the name and vision. The packet carries forward the owner's preferences, including what they liked about an earlier idea. A new name can keep the original theme. The plan itself can have a README without needing a marketing review.

## Who writes the tests?

Add another 48 components. Do you want your most expensive model to collect 240 more examples?

Spend the planning time on decisions the workers share. Define what makes a source distinct and show how to label a match and a lookalike. Have one worker prepare the runner. Give the others the [source assignment](references/handoffs.md#worked-example) for their component. A small executable check can be worth writing up front when a wrong interpretation would spread through the project.

The [decision matrix](SKILL.md#decide-who-writes-the-tests) applies to each rule. With an unfamiliar component family, try an ordinary case and a difficult one before releasing the rest. The coordinator can use the observed mistakes and cost to adjust the next assignments.

## Which model gets the work?

The model picker in your editor and the models you can assign to workers can differ. The plan records what the execution host can actually use and tells the coordinator when to check again. Start with the least expensive eligible option. If a valid check fails, move that assignment and its evidence directly to the next eligible tier. Keep the work that passed.

The [discovery procedure](references/models.md) covers [Claude Code](https://code.claude.com/docs/en/sub-agents), [Antigravity](https://antigravity.google/docs/models/), [OpenRouter](https://openrouter.ai/docs/api/api-reference/models/get-models) and enterprise deployments. A catalog lists candidates. The host or account confirms access. Keep the deployment ID even when you know the upstream model. Your contract can price the two differently.

[agent-models 0.4.0](https://github.com/3rd-Eden/agent-models) can discover routes and compare standard output prices. Local discovery uses installed tools. Reading a route's catalog can contact that provider with its configured credentials. Keep project content out of catalog requests. If access or pricing is unknown, the plan records what to check before dispatch.

<details>
<summary>Check a goal or group a large catalog</summary>

Use Node.js 24 for these optional helpers. From the project root, set `SKILL` to the installed directory. [The goal helper](scripts/goal.mjs) needs no packages. It prints the prompt and can [check it against the plan](references/goal.md#render-and-return-the-prompt).

```sh
SKILL=.agents/skills/planning-agent-work
node "$SKILL/scripts/goal.mjs" plan/recognizers --check
```

The [bulk helper](scripts/tiers.mjs) needs `agent-models`. If missing, the first command downloads the pinned package and its dependencies into the skill's scripts directory. Use an existing local inventory with a `candidates` array. Each entry has a `route`, exact `id`, `access` and optional upstream `model`. The helper prints price groups for each access state. It has no network or dispatch step.

```sh
npm install --prefix "$SKILL/scripts" --ignore-scripts --no-package-lock
node "$SKILL/scripts/tiers.mjs" inventory.json
```

</details>

## When to skip it

Use [Vision and Scope](../vision-and-scope/README.md) to settle who owns a responsibility. If you have an approved plan, start [Executing Agent Work](../executing-agent-work/README.md). For one assignment use [Writing Code](../writing-code/README.md) or [Writing Tests](../writing-tests/README.md). For a finished build use [Verifying Agent Work](../verifying-agent-work/README.md). If Link has only four qualifying sources, that assignment stays open even when all ten tests pass.

[Run the evaluations](evals/README.md) to check when the skill activates, when it stays out of the way and what the next agent receives.

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
