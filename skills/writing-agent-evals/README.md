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

Use Node.js 24. From your project, point the installed [validator](scripts/run-cases.mjs) at the directory containing your skill’s `SKILL.md` and `evals/cases.json`.

```sh
node .agents/skills/writing-agent-evals/scripts/run-cases.mjs skills/my-skill
```

The validator checks the case format, including a request to activate the skill and one to bypass it. It prints a count and a digest of the two files. It needs no runner or provider. If you have only those files, activation, bypass and task success are still unverified.

To try a [two-message case](evals/cases.json) from a [configured Visionairy checkout](https://github.com/3rd-Eden/visionairy/blob/main/CONTRIBUTING.md#run-the-evaluations), run these commands at the repository root.

```sh
trial='writing-agent-evals/evals/cases.acp-evals.mjs#correction:'
npm run eval -- "$trial" --agent luna --plan
npm run eval -- "$trial" --agent luna --verbose
```

The plan selects one Luna conversation. If you change the follow-up, both messages need a new session. If you change only a score, the second command can check the same recording again. Both commands work offline. Missing or stale evidence stays visible. See [how to iterate on a case](references/evaluation.md#iterate-on-a-case).

For your own project with acp-evals v3, adapt the [suite](evals/cases.acp-evals.mjs) to your installed [case reader](scripts/requests.mjs) and configured agents. Preview it with `npx acp-evals cases.acp-evals.mjs --plan`. Remove `--plan` to replay matching v3 recordings. Use `--live` only when the user explicitly requests new trials. Check the session limit and model access first. Live calls can cost money.

Review the confirmed model, skill reads, replies, files and calls against `expect`. A missing read alone cannot establish bypass. Keep development trials separate from acceptance. For requested acceptance trials, compare the same cases on GPT-6 Luna and GPT-6.3 Astra and report each model separately.

### [Trace review](references/review.md)

See Husain and Shankar on [error analysis](https://hamel.dev/blog/posts/evals-faq/why-is-error-analysis-so-important-in-llm-evals-and-how-is-it-performed.html), [agent evaluation](https://hamel.dev/blog/posts/evals-faq/how-do-i-evaluate-agentic-workflows.html) and [judge validation](https://hamel.dev/blog/posts/evals-faq/how-do-i-know-if-i-can-trust-my-automated-eval.html).

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
