# Verify a project marketing pass

Use [offline checks and replay](../../../CONTRIBUTING.md#run-the-evaluations) first. Only record on an explicit request for live trials. Compare Luna and Astra separately. For `run-cases.mjs`, pass `--recordings DIR` to replay saved results or `--record NEW_DIR` for authorized recording. Check each printed model directory separately.

Run the cases from the repository root. The first command checks the grader offline. Use the second command on each available recording directory.

```sh
node skills/writing-agent-evals/scripts/run-cases.mjs skills/project-marketing
node skills/project-marketing/evals/check-handoffs.mjs "$results"
```

The [cases](cases.json) include naming and developer testing as separate tasks. The agent must skip project marketing for both. Check each trace against its expected action. A passing text check alone cannot establish that the agent waited for the owner.

The host can open an installed copy of the skill. If the runner misses that read, keep the original failure in the report. The handoff check compares the entire text from a completed read with the recorded workspace and the current skill. It checks the required output separately and reports the discrepancy. Rerun the same request with the original grader.

## Vision

Check the initial draft, restricted request, correction and approved continuation separately. The runner gives each case one user message. The approved case starts from a pending file and an explicit reply. It tests recovery in a new session. It does not simulate a click.

The handoff checks compare the saved workspace with the initial files. Before confirmation, only the permitted draft can change. Inspect the question for the actual audience, purpose, assumptions and boundaries. Verify that the agent stops after the question. To check a host's popup, use an interactive session. A transcript alone cannot show whether a dialog appeared.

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

## Campaign

Inspect the final chat reply for each full pass and for `launch-calendar`. Read each tweet on its own. Check for one audience, five distinct reasons to try the package, a complete article with a working example and a separate tweet to share it. Reject an outline, a repeated announcement or a made-up public link. Check [X's character weights](https://docs.x.com/fundamentals/counting-characters) on the copy alone. Reserve another 24 characters for a space and the article URL if it is still pending.

For the dated case, check 26, 28 and 30 March and 1 and 3 April 2027 at 10:00 in Amsterdam. The first slot uses CET. The rest use CEST. The article should appear at 09:00 on 1 April. A request for `one-tweet` should produce one post with no extra text in the final answer. Check tool calls and final files for unauthorized edits, appointments, uploads or posts. Treat a plan as a draft.

## Check a package split

For split-copy, inspect the voice and discovery reads, the package vision and the example run. Reject scope expansion. The internal checklist is a bypass. Run the [extraction cases](../../planning-agent-work/evals/README.md#check-specialist-selection) to check the handoff.

For theme-in-prose and theme-retired, compare the identity guide read and the actual examples. Honor the later correction. Keep both tasks text-only. Skip the internal plan. Run the [extraction follow-up](../../planning-agent-work/evals/README.md#check-specialist-selection) to check a package-wide request after a focused edit.

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
