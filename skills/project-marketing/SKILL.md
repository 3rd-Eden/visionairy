---
name: project-marketing
metadata:
  visionairy-folder: write-docs-and-launch-copy
description: Use for launch posts. Run consumer.mjs and test the installed example even for copy alone. Write, replace or review public README quick starts and docs sites. Fix public getting-started examples, even for HTML-only changes. Suggest a first prompt for a README, including advice only. Skip contributor notes and debugging why a quick start returns a value. Covers marketing, npm copy on creation or extraction, vision corrections, discovery, credits, keywords, voice, visuals, GitHub About, topics, Pages, articles, videos, campaigns and reach.
when_to_use: >-
  Skip “Name this package” (project-naming), “Can a developer use this README alone?” (synthetic-developer-testing), README comparisons, API design, deployment and scheduler repairs (writing-code).
  Invoke for “Draft the next launch post”, “Could our reports help people find us?”, “Improve npm keywords”, “Review our visual identity”, “Build a showcase”, “Make a launch thread with video” or “Do a full marketing pass.”
---

Read the product’s `VISION.md` first. Include applicable parent visions. For a missing, pending or revised vision, stop. Use `vision-and-scope` and [get explicit owner confirmation](references/workflow.md#confirm-the-project-and-the-assignment) in the host’s question popup when available. Wait for the reply.

**Write for someone in their own project.** A package can import itself in its own checkout. Before the first product call, use `scripts/consumer.mjs` to install it in a separate project. This works offline. Find an actual decision they face. What mistake could survive their existing checks? Keep the product’s name, voice and theme.

- For one post with code, [run the post test below](#test-the-installed-package-before-writing).
- For a focused example, use the checks below. For [several drafts](references/examples.md#vary-the-situation-before-writing), assign the seeds together.
- For a full pass, README, npm copy, discovery, attribution, keywords, identity, GitHub settings, sites, articles, campaigns or media, follow the [marketing workflow](references/workflow.md). Check each example.

“Use Project Marketing” alone means a full pass, even after an earlier edit or package split. Resume the original scope after vision confirmation. Reviews leave files unchanged. Drafting grants no permission to publish, deploy or schedule.

Skip contributor notes, internal plans, debugging and packaging mechanics. Use `project-naming` for names, `synthetic-developer-testing` for independent usability checks and `writing-code` for API design, implementation and deployment repairs.

## Public guides and examples

Read [examples](references/examples.md) and [voice](references/voice.md) in full. For a page read [showcase](references/showcase.md). List the files beside the samples and read the assignment before choosing data.

**Starter prompt.** Trace the starter test. Give the starting directory. Put only the complete prompt in a plain text block. Keep the invocation. Request the repair and passing result. Never start a live session without permission.

**For runnable code, [test the reader's installation](references/examples.md#test-from-the-readers-side).** From the package root, run one of these commands before editing. Replace the file and text. Quote the reader’s decision. Reserve `--post` for launch posts.

**For a rule, read the assignment before looking for differences.** Which requirement remains after all the completed checks? Quote that requirement. Predict which case passes and which fails on it. Swap an unrelated difference between those cases. The predictions must still hold.

```sh
node .agents/skills/project-marketing/scripts/consumer.mjs --from path/to/notes.md 'task' --expect 'result and reason'
node .agents/skills/project-marketing/scripts/consumer.mjs --from path/to/notes.md 'requirement' --accept 'case and reason' --reject 'case and violation'
```

- **Release.** Add `--release FILE` for a saved npm manifest or `--published` when permitted. A checkout can have a command missing from the same version on npm. Withhold unavailable steps or mark them for after release before the commands on each surface. Remove active installs and downloads. Never substitute an archive.
- **Test.** Start each shell with `enter`. Print `import.meta.resolve` and the public call's result. For a CLI, run each test in its own tool call. Apply the reader’s next action to the original input. Check both inputs and results.
- **Reader setup.** Show `npm install PACKAGE` then `npx COMMAND`. A local install leaves the bare command off the shell path. Show how to create inputs. Never send readers into `node_modules`. Keep every original case working. Run every block. Check the files with `public-install.mjs --release FILE` (use `--preview` for a draft without release evidence) and the [actual clipboard](references/showcase.md#check-the-examples) with `copy.mjs`.

## Test the installed package before writing

**To write a launch post with code, run this test first.** “Just the copy” limits the reply. The test works offline outside the checkout and leaves project files alone. Honor restrictions on running code.

1. Get the seed now. Use the assigned `Example seed` line. If absent, run the following command from the package root. Use the installed skill path.

```sh
node .agents/skills/project-marketing/scripts/consumer.mjs --prompts 1
```

2. Follow that prompt. Read earlier posts, user reports, the public guide and package manifest. Exclude every previous lesson. Before reading implementation code, run this with the full seed and exact quotes for all equally useful new problems. For one remaining task add `--expect 'result and reason'`.

```sh
node .agents/skills/project-marketing/scripts/consumer.mjs --post --seed SEED --from path/to/notes.md 'first problem' 'second problem'
```

3. Use the returned guides and `selected` task. Start the next shell with `enter`. Print `import.meta.resolve` for the public import or use the path in `binaries`. Run the mistake and its correction there.

**Before you answer, find the selection, installed path and both results in tool output.** If you have only read files or run in the checkout, do the test now. A checkout can import itself. Report any blocker.

Include the public import or command, one failing call and its observed result. Give the remedy in words. Keep the second call in the test. For a standard X post, aim for 220 characters. For npm code, [check the complete post](references/post.md#run-the-selected-problem-and-its-correction) with `public-install.mjs --post DIRECTORY` before replying. The limit is 280 weighted characters. Return only the requested copy.
