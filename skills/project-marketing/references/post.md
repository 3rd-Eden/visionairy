# Write one post with a working example

**Use the selected task and the question on the `Example seed` line.** If the command returned a selection, [test it now](#run-the-selected-problem-and-its-correction). Keep that seed through retries. A request for copy alone limits the reply. The test uses a temporary project and leaves the user's files alone. Respect explicit limits on installing and running code.

## Select the problem

Read the [example guide](examples.md), earlier posts, user reports, public guide and package manifest. Cross out the lessons readers have already seen. A change to a value can leave the lesson unchanged. Keep one exact phrase from the reports for each new problem.

**If you still need a selection, run the command below.** Keep the whole token. If you have no prompt, [get one](../SKILL.md) with `--prompts 1`. Include every equally useful problem before choosing data. Replace the seed, filename and both phrases.

```sh
node .agents/skills/project-marketing/scripts/consumer.mjs --post --seed SEED --from path/to/notes.md 'first problem' 'second problem'
```

For one task, [supply a prediction](../SKILL.md#test-the-installed-package-before-writing). Outside npm, test the [supported installation](examples.md#test-from-the-readers-side).

## Run the selected problem and its correction

Start the next shell with the returned `enter` command. A package can import itself inside its checkout. Even a correct answer there leaves the public example untested.

1. Print `import.meta.resolve` for the public import. Confirm a path under the temporary installation's `node_modules`. For a CLI, run the path in `binaries` there.
2. Run `selected` and its correction. Keep both results. Check the [release](examples.md#test-from-the-readers-side) before advertising an install. Read [voice](voice.md) for the copy.
3. Use the private question to frame the mistake. Include the public import or command, the failing case, the observed result and the reader's next step. Run just that block in a fresh process.

**Before replying, find the selection, the installed path and both results in the tool output.** Get any missing result now. Keep the test and seed private. Match the earlier channel.

**Measure the draft.** Keep one situation, one public call with its result and one action for the reader. Cut the general pitch. Leave the second call in the test. For an npm example, run the following check from the package root before removing the temporary project. Replace DIRECTORY with the `directory` from the selection. Paste the entire draft, including code. Use the same assignment if you need to revise it.

```sh
node .agents/skills/project-marketing/scripts/public-install.mjs --post DIRECTORY <<'POST'
Complete draft
POST
```

The check reads the assignment and installed manifest. It flags a missing public entry point and counts characters without the Markdown fences used in chat. Verify the decision, result and correction separately. For non-npm code, count the full text with `wc -m`. With links or other characters, check the [platform weights](campaign.md). If a standard X draft exceeds 280 weighted characters, shorten it and measure again.
