# Verify a project marketing pass

Run the [offline checks and replay](../../../CONTRIBUTING.md#run-the-evaluations) from the repository root. Start with the score tests, preview the selected trials, then replay compatible v3 recordings.

```sh
node --test skills/project-marketing/evals/*.test.mjs
npm run eval -- skills/project-marketing/evals/ --plan
npm run eval -- skills/project-marketing/evals/ --matrix
```

The [suite](cases.acp-evals.mjs) runs each [request](cases.json) on Luna and Astra. Compare the models separately. To inspect one case, use `npm run eval -- github-topic-coverage --agent luna --verbose`. Use `--state DIR` for another private v3 state directory. A missing or stale recording leaves the case untested. V3 cannot replay v2 recordings. Add `--live` only for explicitly authorized trials within the shared budget.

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

The handoff script checks guide reads and file boundaries. Inspect the actual question, rendered page and verdict separately. These synthetic cases test the agent’s decisions. They cannot establish audience response.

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
