# Run a usability session

Check locally and replay compatible recordings by default. Only an explicit user request for new live evaluations authorizes provider calls. Apply this limit to workers, nested evaluations and retries. Never record to fill a gap. Report missing or stale evidence. For an explicitly requested development recording, select one Luna trial. For requested acceptance trials, use the same cases on GPT-6 Luna and GPT-6.3 Astra. Report results separately for each model.

Use the [developer personas](personas.md) selected for the study. A participant can be a person, a model simulating a developer or a coding agent acting for itself. Record which one. Keep the study designer, participant and independent evaluator separate.

## Prepare two packets

1. **Participant.** Give the user's task, permitted resources, budget and requested deliverable. Use ordinary language. Remove coaching, model answers, study goals and comparison labels. Keep real constraints. If the task is installation, start before installation.
2. **Evaluator.** Freeze the task, reference behavior for the exact release, permitted actions, success checks and stop rule. Check the reference in a separate consumer copy. For recovery tasks, reproduce the initial failure and verify the corrected result on each build. Include other valid solutions and valid refusals. Keep this packet outside every participant workspace.

Save the baseline and a private key that maps random trial IDs to versions. Change only the material under test. Match the task, runtime, model and settings, tools, permissions and time limit. Pin one implementation for documentation tests. For API or CLI comparisons, pin each build and use equivalent starting projects and inputs. Fix the number of sessions before launch. One per version gives a pilot. For a comparison, plan equal independent repeats within budget and alternate or randomize version order. Never stop at the first favorable result. Record retries within the task.

## Check the invitation

Read only the words the participant will receive. Could someone succeed by repeating a suggested action or opinion? Preserve a real constraint such as a tool the developer already uses. Remove a predicted reaction, a named control the developer must discover or a hint about the preferred version. Keep the intended result clear. A person who succeeds easily must be able to say so.

Give the draft to a fresh reader for a consequential comparison. Ask what job they think they must do and what would count as success. Compare that interpretation with the developer's actual goal before dispatch. Keep the reader out of the study. For an incident replay, preserve the original wording and report any coaching it contained.

## Isolate and observe

- Use a fresh session with no inherited conversation or memory. A new directory alone is insufficient. Give each participant one version in a disposable project. Use neutral filenames. Omit marketing discussions, competing drafts, study files, personal instructions, previous answers and secrets. Keep the source checkout out of consumer trials. For contributor tasks, provide a disposable public checkout with the usual project instructions, tools and relevant history.
- Check what is visible through paths, installed files, tools and startup instructions. For README-only work, permit normal package execution. Prevent access to other documentation, source inspection and web search where possible. Check the action log for those reads. If access cannot be audited, mark unaided completion unverified. For discovery, permit the agreed search surface and use only public query terms.
- For each simulation, use a fresh subagent without inherited context or an independent runner when permitted. Send only the participant packet. Observe without rescue. Record the initial view, commands, results, help, retries, elapsed time, final reply and files. At each decision, capture the visible cue, action and consequence. Follow later detours even after success. Preserve timestamps for waits. A missing timestamp leaves the duration unknown. Stop at completion, explicit abandonment or the agreed limit. Preserve interruptions. If context leaks, identify what was visible and when. Repeat in a clean session and retain the excluded attempt.
- Give an independent evaluator the private packet, the material shown and a copy of the evidence with version labels and preferences removed. Preserve the originals. Check actions even if later undone. In an isolated environment, verify the final consumer result with the pinned package. Check for hard-coded output or changed dependencies. Keep correctness, source of help and compliance distinct. Reveal the version key after scoring.

If a participant or independent evaluator is unavailable, identify the missing evidence. Do not play all roles in one conversation or count a self-check as independent evidence.

## Test work with an assistant

Use separate sessions for the assistant and the person directing it. Save both sides. If one model does all the work, report which side it performed and leave the other untested.

For an AI-assisted handoff, let the assistant work from the initial request. Deliver its actual answer to the PM. After the first result, supply a realistic change such as a new input under the same filename. Can the PM check the new outcome, repeat the work and spot a stale answer without reading the implementation? Preserve follow-up questions and corrections. Do not feed the PM hidden tool output. Separate the assistant's successful generation from the PM's ability to verify it.

## Test the handoff of a successful result

When the job includes maintaining or reviewing someone else's work, test both directions. Give the author a realistic request in the team's own vocabulary. Avoid supplying the package's internal representation. Then give a fresh participant acting as a teammate only the resulting file or call and the ordinary resources a teammate would have. Keep the original brief, expected output and suspected difficulty private.

Ask the teammate what the artifact will do. Save the prediction before running it. Give one realistic change request and verify the edited result on a fresh input. Record the first edit, reference visits, repeated calculations, assistant help and any other settings the teammate had to touch. Count a correct prediction separately from a successful edit. If the original and proposed forms both work, compare what people had to reconstruct. A tie is a valid result.

## Reuse a project runner

No runner is required. In a trusted acp-evals v3 project, use one `instructions` suite per draft. Save the drafts as `a01/README.md` and `b02/README.md` beside the suite. The default `present` condition stages each file as `README.md`. This works without an `AGENTS.md`. Keep the version key, grading rules and study skill outside participant workspaces.

```js
import { agent, instructions, scenario } from 'acp-evals';
import { hasText, readFixture } from 'acp-evals/scorers';

const brief = 'How do I keep the original file when I convert a document? Give the command.';
export default ['a01', 'b02'].map(function draft(id) {
  return instructions('./' + id + '/README.md', [
    scenario(brief, { id }, agent.each(['luna', 'astra'], [readFixture('README.md'), hasText()]))
  ]);
});
```

Use the study's actual task and configured aliases. Set `suite` to the `*.acp-evals.mjs` path. Run `npx acp-evals "$suite" --plan`. Confirm the same prompt and one README per trial. Two drafts on two models need four sessions with no recordings. If the remaining allowance is two, report the gap. Never compare one draft on Luna with the other on Astra.

Remove `--plan` to replay compatible evidence. `readFixture` checks exposure. A missing read with incomplete coverage stays unverified. `hasText` only checks for a nonblank reply. Verify the proposed command independently against the pinned release in an isolated consumer project. Inspect `turns`, `calls` and `activity.workspace` for other sources of help. Match IDs to the private key after review.

The installed routing study checks which skill the agent chose. Keep that result separate from use of a README. For suite construction, trace analysis or judge validation, use writing-agent-evals.
