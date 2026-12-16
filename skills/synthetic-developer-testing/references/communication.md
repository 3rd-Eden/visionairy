# Check communication and recovery

For README, docs, help, progress and errors, read `../project-marketing/references/voice.md` relative to the skill directory or locate `references/voice.md` in the installed project-marketing skill. If unavailable, use the checks below and state the gap. Keep the guide, private context and proposed changes out of participant materials.

## Waiting, interruption and recovery

Run a realistic slow operation in a terminal when possible. Use disposable inputs. Record time to first useful feedback, longest unexplained silence, visible stages and final state. Measure the command itself. A tool that buffers output until completion can hide progress. A fast run leaves the slow path open.

- Check whether the wait itself is avoidable before recommending progress UI. Can the user tell if work started, what is happening, whether to wait and where the result will appear? For an unknown wait, try a short stage message with a spinner. For known work, show counts or progress. For fast operations avoid a flash. Keep useful existing feedback.
- Compare a real terminal with redirected output and automation. Keep data on stdout when consumers parse it. Send status to stderr as appropriate. Gate animation on the status stream's terminal and respect quiet and noninteractive modes. Check for stray control characters and noisy logs. Actually parse the piped result.
- Where safe, interrupt a disposable run. Check whether the indicator stops, what remains, whether retry duplicates work and how to resume. Trigger one realistic error. Capture the literal message and the next step it enables. Verify the proposed recovery and a subsequent clean run. If a process status matters to the caller, show what the caller did with it.

## Words at the point of use

When the evidence permits, start with one line the author would keep and a decision the intended reader faces. Check meaning first, then tone.

1. Read the opening, first example, a later decision and the relevant help or error in their actual format. With extra detail closed, can the reader predict the result, who acts next and what will change with a different input? Compare that prediction with the release. Look for a missing condition, misleading promise or term that changes between the README, editor, CLI and output.
2. Keep the author's vocabulary and humor where the task still works without the joke. At setup, put the prerequisite or side effect before the action. At a choice, put the consequence beside the option. During a failure, quote the original message and suggest a calm next action. Say what remains safe only when verified.
3. Show the smallest useful revision in context. Keep exact identifiers, units, defaults and uncertainty. Check it against a different input and a failure. Ask fresh participants to perform the task or explain the handoff using only the allowed material. A tone preference alone cannot establish a usability issue.
