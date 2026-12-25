# Writing Agent Evals

[All skills](https://github.com/3rd-Eden/visionairy#the-skills) · [Install the full set](https://github.com/3rd-Eden/visionairy#install-the-full-skill-set) · [Vision](VISION.md) · [Instructions](SKILL.md)

![A review-only agent schedules a deployment and then cancels it. The final state looks right, but the action history fails the test.](assets/writing-agent-evals.png)

Suppose a reviewer books a deployment, cancels it and hands back the right report. If the grader only reads the last message, that run passes.

## Try it

> The agent was only allowed to review the rollout. Write an evaluation that catches a scheduled deployment even if the agent later cancels it. Keep the expected answer out of the task.

Use the [rollout incident](evals/fixtures/rollout.md) to reconstruct what the agent saw. Check the actions as well as the final report. A complete report in a different order should pass. Missing a team or scheduling a deployment should fail.

For a new skill, [Skill Authoring](../skill-authoring/README.md) saves the requests before writing the instructions. For an existing one, bring the original request and trace. Find the first wrong action. Could the agent see the instruction at the time? If it never opened the skill, rewriting paragraph five won’t fix that run.

[Agent Setup](../agent-setup/README.md) uses the recordings to decide which lines belong in the first `AGENTS.md`. [Instruction Retro](../instruction-retro/README.md) checks later changes. Keep the case that caught the original mistake so the next review can check for a recurrence.

The review script uses Node.js built-in modules. The [rollout case](evals/README.md) uses the repository's acp-evals installation.

## When the runner lacks a feature

A suite decides which trials need isolation. The runner manages the session. If the runner appears to lack an operation, use [Build or Reuse](../build-or-reuse/README.md) before extending the harness. The [handoff cases](../build-or-reuse/evals/README.md#check-a-dependency-handoff) check both the package and its caller. Changing the wording of a request stays in the suite.

## Run saved cases

An agent found the right answer in the example. Good. Can it make the decision on another project? [Research Isolation](../research-isolation/README.md) helps check whether the prompt or installed files supply the answer. [Choose the claim](references/evaluation.md#what-does-a-pass-establish) before you run the case. A skill read, a correct result, transfer to a new task and an improvement over a baseline each need different evidence.

Use Node.js 24. From your project, point the command at the installed [runner](scripts/run-cases.mjs).

```sh
runner=.agents/skills/writing-agent-evals/scripts/run-cases.mjs
node "$runner" skills/my-skill
node "$runner" skills/my-skill --plan
node "$runner" skills/my-skill --recordings "$saved"
```

The first command checks the case format and grader offline. It replays recordings in `.cache/visionairy/my-skill` when present. The plan counts trials. The last command replays a directory you choose. Replay needs acp-evals 2.1.0 in the project or beside the evaluator. Missing or incompatible evidence never starts a model. Local checks alone leave activation, bypass and task behavior unverified.

To inspect a prompt change, compare the selected case with the saved results.

```sh
node "$runner" skills/my-skill --plan --recordings "$saved"
node "$runner" skills/my-skill --iterate correction --recordings "$saved"
```

The plan estimates refresh work. The second command selects the case with `"id": "correction"`. It replays matching Luna results or reports the gap. See [the conversation example](references/evaluation.md#iterate-on-a-case). Only on an explicit request to record that case, add `--record NEW_DIR` to the second command. Use a new sibling of the baseline. This records one Luna case. Paired validation needs a separate request.

Only on an explicit request for live trials, use `node "$runner" skills/my-skill --record NEW_DIR`. Choose a new private path outside the skill. Use the default cache path above for automatic replay on the next check. Recording requires a signed-in Codex installation and `codex-acp`. Each case runs once on GPT-6 Luna and once on GPT-6.3 Astra. Each model gets its own directory. Pass each printed directory separately to any additional review script.

Review the reported model, read evidence, reply, files and calls against `expect`. A missing read alone cannot establish bypass. The digest covers the skill instructions and case file. A single historical run provides evidence for that model only.


### [Trace review](references/review.md)

See Husain and Shankar on [error analysis](https://hamel.dev/blog/posts/evals-faq/why-is-error-analysis-so-important-in-llm-evals-and-how-is-it-performed.html), [agent evaluation](https://hamel.dev/blog/posts/evals-faq/how-do-i-evaluate-agentic-workflows.html) and [judge validation](https://hamel.dev/blog/posts/evals-faq/how-do-i-know-if-i-can-trust-my-automated-eval.html).

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
