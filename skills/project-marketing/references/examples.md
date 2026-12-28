# Choose a task the reader would do anyway

Before choosing inputs, remove the product name, theme and sample values. Would anyone still need to do this work? An easy way to prove a result can make a poor goal.

**Take the task from the notes to the [consumer check](#test-from-the-readers-side).** Identify the release the reader can get. For npm, run `scripts/consumer.mjs` before any product call. Take the next command to its temporary project. A source run cannot stand in for this step.

## Find the task in the project

Read the confirmed vision and the documents beside the samples. Inspect a real caller, task description, starter guide or reported problem. A fixture proves behavior. Find evidence outside the demo for why it matters. For a replacement, set the current example aside until you know what the reader needs to detect.

- **Prompt.** What could the agent leave half done? Keep the product's invocation, prefix and working directory in the pasteable example. When safe, run the starter's check. Trace how the test builds each input. What stays the same and what changes? Compare the result of a partial fix with the expected output. If the test would reject it, that behavior already has a check. Ask for the repair and its passing result. Keep the inspection method separate from the goal. Never start a live agent without permission.
- **Assertion.** What could still be wrong after every existing check passes? Read the assignment. Separate completed checks from the remaining obligation. Before choosing a field, supply `--from path/to/assignment.md 'exact requirement' --accept 'case and reason' --reject 'case and violation'`. Test the pair. Then change an unrelated fact that also differs between the cases. The decision must hold. Explain each verdict with the fact that caused it. If the supplied inputs all comply, test a nearby violation separately. Keep the supplied results accurate.
- **Exact value or format.** Who depends on that value? Keep required constants, units, supplied inputs and recorded results exact. Run the supplied input through the installed product. Show how the result changes the reader's next step.

If evidence is thin, use the simplest ordinary application of the stated purpose that the interface supports. Keep private details out. Never claim to have observed a use you inferred.

## Vary the situation before writing

**Use the seed before choosing data or drafting.** Read the question on the `Example seed` line. For a [post with code](post.md), run `--prompts 1` first if you have no assignment. Keep that seed. Add `--post` before `--seed`. For other tasks without an assignment, omit `--seed SEED`. The consumer check generates a seed and question when it selects the task. Use the question and the notes to find the event that caused someone to act, the mistake they could miss and the decision they face. If the question suggests something the product cannot do, keep looking in the project. Leave the seed, its words and the selection process out of the copy.

**For several drafts, allocate the seeds together.** Run this once before preparing the prompts. Set the count to the number of examples. Give each writer one complete output line, the same source notes and the same earlier examples. Keep the line on retries. The question directs the search. The command applies the seed to the evidence. A question alone cannot reserve a problem.

```sh
node .agents/skills/project-marketing/scripts/consumer.mjs --prompts 2
```

**Compare decisions before choosing data.** Read the previous drafts, published examples and user reports. A new number, name or format can leave the lesson unchanged. Exclude that whole lesson. Group the remaining problems by what the reader must do differently. Keep ordinary tasks a new user can perform. A companion demo can continue the same task.

Honor a requested task or the single best fit. Use the question to test a plausible mistake in that task. Preserve every required input and outcome. When several unused situations fit equally well, pass **all** of them to the [consumer check](../scripts/consumer.mjs). Replace SEED with the prompt token, including its position. Check the number of choices and follow `selected`.

```sh
node .agents/skills/project-marketing/scripts/consumer.mjs --seed SEED --from path/to/notes.md 'first problem' 'second problem'
```

Use short, exact phrases in source order. Repeat `--from` for several files, in filename order. The check verifies the phrases and uses the seed to choose a different position for each prompt in the batch. Keep personal data and secrets out of the command. Adjust the path to the installed skill.

For a fixed task other than a rule, supply `--expect 'predicted outcome and reason for each input'`. Include predictions for any choices supported only by the vision. The script checks the source file, verifies any quoted choices and records the prediction. Check that the requirement justifies the prediction. Compare it with the actual results.

When a choice depends on the vision alone, the check can list other project notes. Read those notes. Use the specific task you find there. If none contains a relevant task, add `--no-task-note` and use the supported purpose in the vision. The check lists a limited number of nearby documents. Look for user evidence in the rest of the project too.

Outside npm, use the same command with the project notes. In a project without an npm manifest it returns the selected problem alone. Verify the example through the supported installation. If Node is unavailable, shuffle the eligible problems once with a local random source and assign each to one prompt. Without a local random source, assign them in source order and report that limit separately.

**Check the whole set before delivery.** Hide names, data and brand details. Can the reader fix two problems the same way for the same reason? Keep one. Replace the other from the unused evidence and verify it again. If the material supports fewer distinct examples than requested, report the shortfall. Never start the list over to fill a slot.

## Test from the reader’s side

**Can a stranger get this command or import?** Read the full release manifest supplied with the task. When permitted, use `npm view PACKAGE@latest --json` for the default public release. For a specific tag or version, check that exact release. Verify the name in `bin`, public exports and required files. Compare the result with the checkout. An identical version number can hide two different builds.

Run [the consumer check](../scripts/consumer.mjs) from the package root with Node.js 24 and npm. Choose the source before the first product call. Each invocation starts a new project with lifecycle scripts disabled.

- **Current release.** When permitted, add `--published` to the task command. It installs by package name and checks the registry origin and installed commands. If the release lacks a CLI but offers a supported library, use `--published --import PACKAGE` or `--published --import PACKAGE/SUBPATH`. Check the documented import. The command resolves it and verifies that the file exists. Run it before using it. For a pinned release, install the exact specifier yourself in an empty project. Never test the public install on top of a local installation. npm can reuse a saved `file:` dependency.
- **Offline or upcoming build.** Omit `--published` to pack the checkout and install it offline. Add `--release FILE` for a supplied registry manifest. Read any `release.blocker` and still test the installed preview. If needed, set `npm_config_cache` to a writable cache that already contains the dependencies. Keep the archive private. `afterRelease` gives a candidate command. Report the build tested and the limits of the release evidence.
- **Missing entry point.** Withhold the unavailable steps or mark them for after release on each page before any commands. Keep the useful example and explain the result. Remove download links and active install buttons. Never supply an archive, clone, link, global tool or checkout path as a substitute. Keep contributor tests separate. Leave publication to the owner.

**Rule or assertion.** Read the assignment beside the reports. Cross out facts true of every sample. Which obligation remains? Predict both verdicts on that requirement before choosing a field. Give the passing case for `--accept` and the failing case for `--reject`. A case can pass one check and fail another.

```sh
node .agents/skills/project-marketing/scripts/consumer.mjs --from path/to/assignment.md 'exact requirement' --accept 'case and why it complies' --reject 'case and what it violates'
```

**One task or a supplied input.** Quote the sentence that tells you what the reader needs to decide. A description of the starting data alone can miss the task. Predict what the public call returns and why.

**If the example continues, carry the result forward.** State what the reader will change and what must stay fixed. Derive the next input by applying that change to the original case. Show the resulting call and explain what the reader can do now. Could someone get the same answer by doing the opposite? Check the inputs as well as the outputs.

```sh
node .agents/skills/project-marketing/scripts/consumer.mjs --from path/to/brief.md 'reader requirement' --expect 'each predicted result and its cause'
```

**Start every test shell with the returned `enter` command.** Check `source` and `directory`. Create inputs there. A new shell can start in the checkout after an edit.

**Trace each input.** Would the example still work if the maintainer moved the samples within the package? Use the documented command to load them. A file can ship without a public path. Keep paths into `node_modules` and checkout fixtures out of public instructions. If readers supply a file, give them its contents and show where to save it before the first command.

- **CLI.** Run the full path in `binaries` there. Use a separate tool call for each CLI test. A shell that runs two commands can return only the last output. For a rule, check each verdict. Swap an unrelated difference. If the verdicts change or contradict your prediction, replace the rule. Tell the reader why each case passes or fails.
- **Library.** Print `import.meta.resolve` for the public import. Confirm it points into this installation’s `node_modules`. Run the full block including its output statement in a fresh process. Explain any application code the reader must supply.

1. For offline `npx`, use the returned cache. The command can differ from the package name. A file in the archive can still be private.
2. Try a plausible mistake and an unrelated change. Check the actual outcome against the task. Run the entire final block in a fresh process. Correct output followed by an exception fails. Explain any application code the reader must supply in prose. Recheck every variation and the real Copy button after editing. Remove the temporary project when done.
3. Give readers the public install and supported entry points. Show `npm install PACKAGE` followed by `npx COMMAND`. The names can differ. A local installation gives the reader neither a global command nor the package’s npm scripts. A successful test by absolute path can hide a missing `npx`. Test the reader's launcher too. Keep offline test flags out of a public quick start. A new reader can have an empty cache. A path to a file the reader created is fine. Use a checkout only when the supported product workflow requires one or the user requests contributor instructions.

For public npm setup, run [the installation check](../scripts/public-install.mjs) on every guide and page in scope. Use `--release` with the full registry manifest to check for missing CLI names and private import paths. It checks text and metadata only. Test the actual advertised command and import. A package can import itself inside the checkout even when the shipped files are missing. If the release lacks a CLI, check whether a supported library call can still meet the reader’s need.

**Check the public install on every surface.** Run this from the package root. If the registry manifest is unavailable, replace `--release path/to/manifest.json` with `--preview`. Without either option, the command exits with status 2 when no other error takes priority. A preview checks the draft alone. A missing command blocks those instructions even when the preview works. The check lists missing commands even if the guide uses only a supported import.

```sh
node .agents/skills/project-marketing/scripts/public-install.mjs --release path/to/manifest.json README.md site/index.html
```

**Check the evidence before delivery.** Find the command that ran in the temporary installation and its output. If you have only a checkout run, install the product and try again. For a CLI, compare the command in the draft with the installed command you ran. For a follow-up, match the draft to its assigned problem and check earlier lessons. For a page, compare the text the button sent to the clipboard with the instructions you ran. Fix any difference.
