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

## Run saved cases

An agent found the right answer in the example. Good. Can it make the decision on another project? [Research Isolation](../research-isolation/README.md) helps check whether the prompt or installed files supply the answer. [Choose the claim](references/evaluation.md#what-does-a-pass-establish) before you run the case. A skill read, a correct result, transfer to a new task and an improvement over a baseline each need different evidence.

Use Node.js 24 and an authenticated Codex installation with `codex-acp` on the path. Install the project dependencies with `npm ci` in this repository. For other projects, the [runner](scripts/run-cases.mjs) looks for `acp-evals` in the working directory or next to the evaluator. The tested version is 2.0.0.

Create `evals/cases.json` in the skill directory. Follow the [example and field descriptions](SKILL.md#test-a-new-skill). Run the following command from the project root. Adjust the evaluator path for a different installation.

```sh
node .agents/skills/writing-agent-evals/scripts/run-cases.mjs skills/my-skill
```

Each case starts a separate model session. The runner prints the recording directory and one JSON record per case. It checks read evidence, nonempty output and any required substrings. The digest covers `SKILL.md` and the raw case file. Review the answer, file changes and tool calls against `expect` before accepting the result. A missing read alone cannot establish a correct bypass. If the project reserves live runs for CI, `--ci-only` checks the case format and the grader against synthetic observations. It leaves live results unverified.

### [Trace review](references/review.md)

See Husain and Shankar on [error analysis](https://hamel.dev/blog/posts/evals-faq/why-is-error-analysis-so-important-in-llm-evals-and-how-is-it-performed.html), [agent evaluation](https://hamel.dev/blog/posts/evals-faq/how-do-i-evaluate-agentic-workflows.html) and [judge validation](https://hamel.dev/blog/posts/evals-faq/how-do-i-know-if-i-can-trust-my-automated-eval.html).

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
