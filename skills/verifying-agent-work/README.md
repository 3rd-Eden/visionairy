# Verifying Agent Work

[All skills](https://github.com/3rd-Eden/visionairy#the-skills) · [Install the full set](https://github.com/3rd-Eden/visionairy#install-the-full-skill-set) · [Vision](VISION.md) · [Instructions](SKILL.md)

![The yarn judge follows a red thread from ten passing tests to six sources for Button and only four for Link.](assets/verifying-agent-work.png)

Ten tests pass. You promised five sources for each of two components. **Can both ship?**

[Verifying Agent Work](SKILL.md) checks the result a caller gets and the checks that ship with it. You get a verdict for each promise, the exact build it applies to and a way to reproduce the result. The verifier leaves the fix to the people or agents doing the work.

## Try it

In an empty project with the full set installed, copy the contents of [the coverage example](examples/coverage/) to the project root. Use Node.js 24. With a project install in `.agents/skills`, run these commands.

```sh
cp -R .agents/skills/verifying-agent-work/examples/coverage/. .
node --test report.test.mjs
```

Start a fresh session so the verifier hasn't helped build the release. The agent sees the local example and writes a single report. The example needs no downloads or additional agents.

> Independently verify the shipped report against plan/coverage. Stay offline. Save the findings to plan/coverage/VERIFICATION.md. Do not repair anything or start other agents.

The [project vision](examples/coverage/VISION.md) sets a minimum for **each** component. Compare the [release inventory](examples/coverage/sources.json) with `node report.mjs`. The counts are accurate. The release still fails.

| Promise | Evidence | Verdict |
| --- | --- | --- |
| Button has five or more sources | Six distinct IDs | Pass |
| Link has five or more sources | Four distinct IDs | Fail |
| The tests enforce each minimum | They check each ID for duplicates. Remove an ID and its test disappears too. | Fail |

The [evidence procedure](references/evidence.md) works for a command, package or service. If a required release is missing, the check stays blocked. You can see exactly what the verifier could establish.

## Did the worker use the required skills?

A file can pass every test even when the worker skipped a required review. The verifier checks the record for the attempt that produced the file and reports skill use separately from behavior. A confirmed skip fails the requirement. If the record is incomplete, that check stays open. A suggestion for an optional review cannot hold up the build.

## Who gets the report?

[Planning Agent Work](../planning-agent-work/README.md) records the promises. [Executing Agent Work](../executing-agent-work/README.md) calls this skill on the assembled build. It uses the report to reopen the affected assignments. A corrected build needs fresh evidence. You can also ask for this check directly on an existing release.

## When to skip it

Use [Writing Tests](../writing-tests/README.md) to add a regression case, [Adversarial](../adversarial/README.md) to challenge a change or [Synthetic Developer Testing](../synthetic-developer-testing/README.md) to see where a new caller gets stuck.

[Run the evaluations](evals/README.md) to check a correct release, a hidden side effect and a missing package.

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
