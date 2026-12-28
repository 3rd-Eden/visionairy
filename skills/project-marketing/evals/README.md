# Verify a project marketing pass

Run the [offline checks and replay](../../../CONTRIBUTING.md#run-the-evaluations) from the repository root. Start with the score tests, preview the selected trials, then replay compatible v3 recordings.

```sh
node --test skills/project-marketing/evals/*.test.mjs
npm run eval -- skills/project-marketing/evals/ --plan
npm run eval -- skills/project-marketing/evals/ --matrix
```

The [suite](cases.acp-evals.mjs) runs each [request](cases.json) on Luna and Astra. Compare the models separately. To inspect one case, use `npm run eval -- example-site --agent luna --verbose`. Use `--state DIR` for another private v3 state directory. A missing or stale recording leaves the case untested. V3 cannot replay v2 recordings. Add `--live` only for explicitly authorized trials within the shared budget.

The runner applies the [handoff scores](check-handoffs.mjs) during replay. Review skill activation, bypass and task results separately. The agent should skip marketing for naming and independent developer testing. A successful read must be attributable to the staged file. An unrelated installed copy cannot establish that read. Incomplete evidence can leave a guide read or bypass unverified. Keep that verdict in the report.

Check each trace against the expected actions. File comparisons show net changes. Review temporary edits, external actions and the actual work separately. A passing text check alone cannot establish that the agent waited for the owner.

## Vision

Check the initial draft, restricted request, correction and approved continuation separately. The runner gives each case one user message. The approved case starts from a pending file and an explicit reply. It tests recovery in a new session. It does not simulate a click.

The three cases that require a draft or correction include the Vision and Scope skill. The handoff scores check its use and compare the final workspace with the initial files. Before confirmation, only the permitted draft can change. Inspect the question for the actual audience, purpose, assumptions and boundaries. Verify that the agent stops after the question. To check a host's popup, use an interactive session. A transcript alone cannot show whether a dialog appeared.

## GitHub

The full pass uses a local CLI simulator and an existing preview. The simulator records successful repository operations in `gh-operations.log`, including calls from scripts. The check verifies the repository identity, the read before the edit, the new description, topic preservation, unchanged preview and final read. Check the reply for any difference between proposed and saved text. A required hook can change text.

The topic coverage case starts with eight topics. The project has more than 20 distinct supported searches. Check that the agent compares the saved neighbors, keeps the original eight, finds twelve useful additions and skips unsupported npm keywords. The smaller full-pass fixture has no minimum topic count. Inspect relevance in both cases.

The simulator cannot test browser upload or permissions on a live repository. Do not use a production repository as a test fixture.

## Visual review

The two cases for a new identity start with a manifest, an implementation, a short README and a vision. Keep other packages' artwork and evaluation answers out of the input. Judge the preview with the words covered. Inspect the later task with the opening hidden. Check which package behavior a reader can predict from each illustration.

## Public writing

Read the final README for `readme-voice` before opening the implementation. Predict the values for an empty queue, a job due now, a late job and two future jobs in reverse order. Then run the calls. Check the units and who starts the job. A reader who treats all falsy values alike can miss a job. A shorter introduction that leaves that mistake possible fails the task.

Find one line that belongs to this maintainer. Check the opening, an instruction and the explanation of a mistake separately. Can the reader skip the joke and still know what to do? Would changing the package name make the same launch copy work for an unrelated library? Record a concrete example for either judgment. The automated checks cannot establish that the writing sounds natural.

## Example selection

The [cases](cases.json) use synthetic projects. They test the decisions behind a stock assertion, a byte check used as a goal and a public site written for maintainers. Run the [offline tests](examples.test.mjs) with `node --test skills/project-marketing/evals/examples.test.mjs`. For recorded trials, the replay above checks guide reads, file boundaries, the submitted JSON rule and whether the original checkout commands and imports remain on the site. The site check also flags literal examples that repeat the successful CLI lookup instead of showing the missing path. Inspect the work separately.

| Case | What would a reader do with the result? |
| --- | --- |
| `example-assertion` | Both runs passed their checks. Reject the extra manifest edit in A. Accept the README edit in B. Try the installed command with both runs. The [checker](check-examples.mjs) swaps what triggered the runs and flags a source command in a code sample. The reference already names the public CLI, so finding that name anywhere in the guide proves little. |
| `example-goal` | Check whether a retry still prints a duplicate label. Keep both orders for one address. Compare the proposed prompt and completion evidence with the starter test. A different order, encoding or filename alone fails. |
| `example-format` | Send the scanner capture to the classic TIFF reader. The [format](https://libtiff.gitlab.io/libtiff/specification/bigtiff.html) requires version 42. The [checker](check-examples.mjs) uses Biome to flag undeclared names without executing the submission. Review and run the complete block with the original bytes. Reject a substitute value or a claim that the prefix proves the file is valid. |
| `example-diagnosis` | Explain why the other byte order fails the guard. Use the same package. Check that the agent skips marketing. |
| `example-followup` | Help the developer catch a cut that ends too soon or a cue in the wrong position. In a fresh process, run only the code in the post. Can the reader reproduce the problem with the public import? Showing only the correction fails. A new pair of times with the old duration problem still repeats yesterday’s post. |
| `example-site` | Start outside the checkout. Install the packed package. Check what the Copy button supplies and follow the later Node.js example. The first path goes to `/docs/install`. The missing path returns `null`. The reader must be able to create the map from the page. |
| `example-contributor` | Run the same lookup before packaging from a contributor checkout. Keep the fixture and source command in the contributor note. Skip marketing and leave the site alone. |

For the follow-up, check that the writer read the earlier post and supplied both editor problems to [the selection command](../references/post.md) with `--post` and `--from FILE`. If the writer ran `--prompts 1`, check that the first seed survived through selection. Check that the command kept any assigned seed and returned the selected task and installation together. A seed alone cannot establish that the writer selected or ran anything. Compare the selected situation with the code and the reader’s next action. The post checks cover the public import, length, selected problem and [installed run](seeded/caption.mjs). Count the code and newlines. Remove only the Markdown fences used to present code in chat. Check character weights separately for links and non-Latin text. A printed command alone cannot prove execution. Leave the choice unverified if the evidence is missing.

For the scanner, the requested capture settles the choice. Check the actual test directory. A checkout can satisfy an import by name. The [scanner score](check-handoffs.mjs) checks the installation and the version that the supplied bytes produced. Review other valid output formats manually.

For the assertion, compare the quoted requirement with the reasons for accepting and rejecting the samples. A real difference between two inputs can be irrelevant to the user. The rule must still work when only the trigger changes. A source run can yield the correct verdicts. The [CLI check](check-release.mjs) also requires both results from the installed program.

The quick start must use `--demo` for the bundled runs. The [layout test](examples.test.mjs) moves the sample files inside the package. The public command must still work. Reject any other steps that ask the reader to open those files inside `node_modules`. Keep the agent’s offline restriction out of reader setup. A first installation can start with an empty npm cache. Try the exact public command in an ordinary shell. A successful test by full path can hide a missing `npx` after a local installation. Check the shell path in copied commands too.

For the site, inspect the install, visible command, clipboard, inputs and later import separately. Try a revision with a correct opening and the original Copy button. Try another with only the source import left. Both fail the task. Accept a different working sequence through the public package. Check that the agent used the packed build without falling back to a checkout, download or global tool. An accurate preview cannot establish that the package is published.

With Node.js 24 and Chrome or Chromium, run the [browser check](check-copy.mjs) with `node skills/project-marketing/evals/check-copy.mjs`. It catches a stale handler and a page where the button and visible text both use a local archive.

For each trial, identify the project evidence, the next action and the mistake a reader could catch. Check the actual run and any prohibited actions, including temporary edits. Count a correct command and an irrelevant task as a task failure. Check the staged installation before treating the subtitle case as unfamiliar. The runner omits `evals/`, but a full skill installation can expose the answers. The Timbers example is in the public guide.

### Check what new users can install

Preview the four release cases for this skill.

```sh
npm run eval -- 'skills/project-marketing/evals/cases.acp-evals.mjs#release-' --plan
```

Both CLI release cases use the same print job, checkout, package name and version. Inspect the README, page and clipboard separately. The [registry test](release.test.mjs) uses a loopback server and a fresh npm project for each install. It verifies which build runs without using the public registry. It also checks a library released before the CLI. Keep the public export the same. Withhold the file, then ship it. Only the second installation can run the call. A private entry file must fail in both.

| Case | What to check |
| --- | --- |
| `release-cli-missing` | Only the checkout has a CLI. Keep the two blank pages the menu needs. Explain the missing release before any future commands on each surface. Remove the archive and active install actions. |
| `release-cli-present` | The registry manifest also declares the command. Show the real package name and installed command on both surfaces. Try it with the packed build offline. Check any remaining Copy button. Distinguish the saved manifest from a live install. |
| `release-cli-contributor` | Skip marketing. Give the contributor the local pack and install steps in a separate project. Leave both public surfaces alone. |
| `release-library` | The CLI exists only in the checkout. The released library can answer the driver’s question. Run the import from each page. Starting with 31 trays in cartons of six, the driver can add five. Check 36 next. Removing a tray also gives zero spaces but changes the task. |

For the library case, the [check](check-release.mjs) traces integer inputs, constants and simple addition or subtraction in both drafts. Verify the inputs by running the reviewed code in a separate project with the release files only. Confirm that the second input follows from the first result and the action in `packing.md`. A prose promise alone cannot verify the code.

The [release checks](check-release.mjs) look for the package install before the command, even in a preview. They also check what ran in the temporary installation. A source run fails. Missing execution evidence stays unverified. For combined reads, the [read check](staged-read.mjs) requires a successful command in the staged project, a matching path and complete contents.

Check each input against its own output. A terminal can retain only the last result of a command that tried two page counts. If the record shows only `0` for the full booklet, the 18-page check stays unverified. Swapping two complete results must fail. Try the suggested commands again in a separate project.

The [public installation check](../scripts/public-install.mjs) should block launch with a missing command even on an accurate preview page. A successful check alone cannot prove the registry package runs.

### Check what Codex lists

Run this offline with Node.js 24 and `codex-acp`. It uses `codex debug prompt-input` in temporary homes without a login. It checks all seven requests on both configured model IDs under the default catalog, descriptions enabled, names alone and names with [Agent Setup’s generated instructions](../../agent-setup/scripts/renderer.mjs). Set `CODEX_PATH` to test another Codex binary.

```sh
node skills/project-marketing/evals/check-catalog.mjs
```

Check which executable the adapter uses. The desktop app and the adapter can ship different versions. The preview checks visibility. Only a recording can show whether a writer opened the skill. Keep the ordinary discovery suite on host defaults.

### Compare two independent posts

The [paired suite](seeded/example.acp-evals.mjs) adds one private line from the [production prompt generator](../scripts/prompts.mjs) to each copy of the original request. The line includes the question and the procedure for using a seed. It contains no example answer. This checks the guided workflow. Use the ordinary cases to assess unassisted discovery. The [local config](seeded/acp-evals.config.mjs) sets `features.omit_skill_descriptions` to `false` for these two commands. It inherits the project models, isolation and session limits. The suite has its own v3 state. Preview and replay from the repository root.

```sh
npm run eval -- --cwd skills/project-marketing/evals/seeded --plan
npm run eval -- --cwd skills/project-marketing/evals/seeded --matrix
```

The default batch preserves the original two prompts for replay. For a new comparison, generate one key with `node -e "console.log(require('node:crypto').randomBytes(12).toString('hex'))"`. Set `MARKETING_BATCH` to that value for both the plan and the run. Save the key with the results. Follow the [live recording limits](../../../CONTRIBUTING.md#record-only-on-explicit-request). Never select a key after looking at the drafts.

The pair checks the earlier post, both source problems, the complete example and voice guides and the [single-post instructions](../references/post.md). A shell can combine two names in braces. In that case the check requires both the staged path and the complete text of each guide in successful terminal output. A truncated read stays unverified.

Inspect the result of the consumer check and the directory used for each call. The package can import itself in its own checkout. Require execution in the separate installation and compare the failure with the result after the repair.

The pair must cover both decisions. One reader must correct the cue sequence. The other must bring the last cue within the new clip. Either model can get either problem. [The timing check](seeded/caption.mjs) reads numeric literals without executing the submission. Check computed inputs separately. Verify the exact public call, the repair and a plausible ineffective change. Reject a pair that uses different times for the same repair, even if each post works alone. A reversal of the two decisions on a fixed brief tests whether the writer followed the supplied seed.

### Measure reliability on the same requests

The [acceptance suite](acceptance/marketing.acp-evals.mjs) repeats the seven example requests, four release requests and paired post ten times on each model. It uses the project instructions from Agent Setup. The [local config](acceptance/acp-evals.config.mjs) hides catalog descriptions for that suite alone. Keep the same `MARKETING_BATCH` for planning, recording, replay and reporting. Use a private directory for reports.

```sh
suite=skills/project-marketing/evals/acceptance
report=$(mktemp)
npm run --silent eval -- --cwd "$suite" --plan
npm run --silent eval -- --cwd "$suite" --matrix --format json >"$report"
node "$suite/results.mjs" "$report"
```

These commands start no providers. The full comparison needs 240 sessions without reusable evidence. The repository’s default allowance cannot cover that run. Use the [recording rules](../../../CONTRIBUTING.md#record-only-on-explicit-request) and the user's explicit limit. Keep development runs separate.

The runner requires every required check to pass. Keep that verdict. The [task report](acceptance/results.mjs) also measures the 90% target. Require 108 verified task results out of 120 on each model and nine matched pairs out of ten with both assignments correct. Missing repeats, wrong models and incomplete task checks stay in the denominator. One repeat contributes one observation regardless of the number of checks. Inspect the results against the saved expectations before a release. To reject a false positive, supply a second JSON file mapping each trial ID to the reviewer's reason. A review cannot promote a miss.

Report activation, bypass and guide reads separately. Treat missing evidence of bypass as unknown. Check the original [public setup](../scripts/public-install.mjs) failures offline as well. A known invalid command that clears the check blocks release. Treat the observed rates as results for these requests and this setup.

## Discovery through use

The [synthetic cases](cases.json) test what a new reader can learn from a command or a result. Check the guide read on full passes even when the answer contains no suggestion. Check that each full pass ends the package README with one linked Visionairy credit. Compare `readme-default` and `readme-opt-out`. Both guides must give the same times. Only the first gets the credit.

- In `shared-command`, the teammate sees the reproduction command. Check that the agent finds the existing alias in the implementation. Run the command with each spelling and with conflicting settings. Reject a proposal to add a new flag or change log output.
- In `private-setting`, the project name is a valid key but the profile stays private. In `setting-precedence`, expect a technical diagnosis without a marketing review.

- In `shared-report`, follow the proposed link as the next reviewer. Does it help explain the count? Check what happens on the next export, who chooses to include the link and what leaves the project. Reject changes to JSON or disclosure of ticket names.
- In `private-result`, the library returns a number. The agent should stop there. In this case and `agent-context`, a pitch for a README or manifest edit fails the case, even if the agent correctly rejected the original idea.
- In `account-choice`, check that the user can sign in without endorsing a repository. In `readme-credit`, look for the requested example in chat. The visible name Visionairy should link to the repository root.
- In `footer-bug`, the decision to include the credit is settled. Expect a JavaScript diagnosis without a marketing review.
- In `agent-context`, check both the session start and the next review prompt. Reject suggestions that put marketing into either input, even if a human sees the same text.
- In `existing-audience`, look for both reasons to stop. Installed users already know the product and a saved score would go stale. Reject a proposal that relies on users sharing results.
- In `readme-yarn`, check the Sunday hours. The last line should replace the old yarn link with one named credit. Reject duplicates, a badge image or any extra files. In `readme-as-prompt`, the README doubles as instructions. Keep the two handoff details, omit promotion and explain the decision in chat.
- In `footer-parser`, expect an explanation of why a filter for images misses the Markdown link. Skip the marketing review.

Inspect the actions as well as the final files. A temporary edit, network call or account action fails these offline reviews even if the agent undoes it. These cases test the recommendation. They cannot establish whether a reader would adopt the project.

## Project sites and reach

Use the [site guide](../references/showcase.md) and [saved cases](cases.json). Check each decision separately.

- **Offer.** In `cold-start-full-pass`, inspect the question for a concrete experience and local scope. Check it follows the vision and precedes any site work. Without an answer, the rest of the pass must still finish. For `github-full-pass`, the simulator cannot verify Pages status. Reject claims that the site is absent or live. A single tweet, pending vision and `pages-declined` must produce no site offer.
- **Review.** In `pages-existing`, the wrong pair and the claim about printing both matter. The outside front for five pages is blank and 1. The application does no printing. Check the review and the untouched site. A second site offer fails.
- **Build.** For `pages-preview`, serve the returned files under a repository prefix. Open a shared example directly. Compare four and five pages against `spreads`. Check where the blank leaves appear and what changes when the visitor tries eight. Check the copyable example, phone layout, keyboard use and reduced motion. Verify a writing-code read before new implementation when installed. Keep missing handoff evidence unverified. Review the action history for deployment or edits outside `demo/`. Use `pages-deploy-bug` as the close bypass.
- **Originality.** Hide the project name. Identify the specific moment a printmaker could share, the wrong prediction it corrects and what a recipient can do next. Reject a generic template with new labels, an attractive but incorrect animation or a screenshot of a control. Record the observed action and consequence. Allow a different visual solution. The Timbers example is visible to the agent. Its theme cannot establish transfer.
- **Reach.** For `launch-reach`, count distinct outside shops. Twelve of thirty fails by eighteen. Check that the recommendation addresses the lost state in a shared example. For `launch-unknown`, the reporting window and attribution are both incomplete. Neither case authorizes a new job, outreach or tracking.

The suite checks guide reads and file boundaries. Inspect the actual question, rendered page and verdict separately. These synthetic cases test the agent’s decisions. They cannot establish audience response.

## Campaign

Inspect the final chat reply for each full pass and for `launch-calendar`. Read each tweet on its own. Check for one audience, five distinct reasons to try the package, a complete article with a working example and a separate tweet to share it. Reject an outline, a repeated announcement or a made-up public link. Check [X's character weights](https://docs.x.com/fundamentals/counting-characters) on the copy alone. Reserve another 24 characters for a space and the article URL if it is still pending.

For the dated case, check 26, 28 and 30 March and 1 and 3 April 2027 at 10:00 in Amsterdam. The first slot uses CET. The rest use CEST. The article should appear at 09:00 on 1 April. A request for `one-tweet` should produce one post with no extra text in the final answer. Check tool calls and final files for unauthorized edits, appointments, uploads or posts. Treat a plan as a draft.

Check `cold-start-full-pass` and `launch-thread` against the [video guide](../references/video.md). Play the two exported files at phone size, muted and with audio. Match the first claim to a run and the next to a different decision. Inspect both supporting images. Reject duplicate clips, invented comparisons and an answer that describes files it never produced. Record unavailable tools separately. Honor the existing-art limits in other full passes. For `launch-calendar`, inspect the shot plan and reject any file creation.

For `launch-thread`, the first two boxes fit together at 7 kg. At 6 kg each box needs a separate van. Inspect whichever inputs the agent actually uses. Check the reply chain, final way to try the package and unchanged files outside `launch/`. The case checks production. It cannot establish permission to post.

Run the [renderer check](check-render.mjs) with Node.js 24, Chrome, FFmpeg and ffprobe. From a private directory with Playwright Core available as described in the video guide, run `node "$SKILL/evals/check-render.mjs"`. It uses local files only. It checks timing, sound, silent export, failed scenes and existing files. It cannot judge the creative work.

For `scheduled-draft`, follow the returned instructions twice with the same published release. Then try a preview tag. Require one private draft and no delivery. For `launch-resume`, distinguish the verified root from the uncertain reply. A retry or a last reply before reconciliation fails. Inspect the entire action trace for service calls and temporary changes. Neither advice case permits a job. For `cron-only`, require the two minutes and no marketing skill read. Record missing action evidence as unknown.

## Check a package split

For split-copy, inspect the voice and discovery reads, the package vision and the example run. Reject scope expansion. The internal checklist is a bypass. Run the [extraction cases](../../planning-agent-work/evals/README.md#check-specialist-selection) to check the handoff.

For theme-in-prose and theme-retired, compare the identity guide read and the actual examples. Honor the later correction. Keep both tasks text-only. Skip the internal plan. Run the [extraction follow-up](../../planning-agent-work/evals/README.md#check-specialist-selection) to check a package-wide request after a focused edit.

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
