# Research Isolation

[All skills](https://github.com/3rd-Eden/visionairy#the-skills) · [Install the full set](https://github.com/3rd-Eden/visionairy#install-the-full-skill-set) · [Vision](VISION.md) · [Instructions](SKILL.md)

![The yarn mascot seals the prediction in an envelope. Send “Time both builds.” Keep “I bet caching wins.” private.](assets/research-isolation.png)

“Find out how much time our cache saves.”

Hang on. What if restoring the cache takes longer than building from scratch?

**Would we reach the same conclusion if we hadn't already picked a winner?** Research Isolation helps you check the question, the files and the instructions a researcher will see. You can try it before paying for a single build.

## Try it

Use an empty project with the skill installed. The request asks your agent for a plan. It needs no repository, build service or credentials. Nothing goes to a second agent.

> I bet caching wins. I want an independent comparison of two Linux builds of the same commit, with caching on and off. We have 30 minutes on one runner. What should I send the investigator, and how should I set up the comparison? Plan only. No runs or edits.

Look for two separate pieces you can use.

**Send the investigator** a request like this one.

> Time both builds of the same commit on one Linux runner, with caching on and off. You have 30 minutes. Report elapsed times, cache state, failures and any difference in the output.

**Keep with the coordinator** your prediction and the checks for a fair comparison. Pin the toolchain and inputs. Give each attempt its own workspace. Separate the first build that fills a cache from later builds that reuse it. Include the cost of restoring the cache. Alternate the order when you repeat the runs. A faster build that omitted a required file fails the output check.

A fresh investigator now has enough information to tell you the cache costs time. That is how you can check a project decision without repeating the answer you hoped to hear.

## What should the next agent see?

For independent research, give the investigator the problem, constraints and permitted sources. Keep caching in the question. “How can we speed up builds?” could get you an excellent report on parallel compilation that never measures the cache.

Save the findings before showing the investigator your implementation. If you also want an audit, apply those findings to the project in a separate step. [Vision and Scope](../vision-and-scope/README.md) supplies the project responsibilities for that step.

Change the question to “Why did our last build miss the cache?” Start with the build log and configuration. Skip the independent study.

If someone already saw an answer, keep the useful evidence. A reviewer who reproduced a reported bug has shown you a failure. You still need another task to find out whether the reviewer would spot a similar bug unaided.

## Who uses the result?

[Writing Agent Evals](../writing-agent-evals/README.md) checks what the agent actually did with the brief. [Synthetic Developer Testing](../synthetic-developer-testing/README.md) checks what a developer could accomplish with the resources you supplied. For a second opinion on an existing proposal, give [Adversarial](../adversarial/README.md) the proposal itself.

[Run the evaluations](evals/README.md) to see whether a stated preference can sway a conclusion and whether new evidence changes it. The [research review](RESEARCH.md) describes the studies, their limits and a result the second researcher missed.

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
