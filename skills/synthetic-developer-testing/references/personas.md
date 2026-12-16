# Design developer personas

Use a persona to decide whose work the study must cover and how to recognize success. Keep the design notes private.

## Find patterns of use

1. Start with the people the package intends to serve. Look for evidence of what they do in permitted field notes, support questions, issue reproductions, consumer projects and workarounds. The vision can identify an intended audience. It cannot show how that audience behaves.
2. Group examples by the outcome sought, how people work, the constraints they cannot change and the evidence they need to trust the result. Cite the examples. Look for an exception. A junior and a principal engineer who both adapt recipes and inspect previews can share a persona. Two principal engineers can need different tests.
3. Give each persona a short name that describes the work. Record its goal, starting knowledge, familiar tools or APIs, help available, constraints and way to verify the result. Mark each unsupported assumption. If the pattern rests on the brief alone, call it a **provisional persona**. Say what evidence would change it. Simulating it cannot validate the assumption.
4. Keep a distinction when it changes the task, available cues, likely decisions or success check. Otherwise merge the profiles. Vary prior API exposure independently of seniority for a [transfer test](transfer.md). Do not assign emotions, mistakes or personal details.

## Choose coverage

These are starting hypotheses for a broad pilot. Use the actual audience to select, replace or add personas. Explain the decision. A focused study may need only one.

| Developer persona | Possible context | What the study should reveal |
| --- | --- | --- |
| Developer adapting an example | A junior engineer can run the app and edit a sample using public docs and editor suggestions. | Can they get a result with their own input and tell what to change next? Capture first import, lookups and edits. |
| Maintainer protecting existing callers | A principal engineer owns two consumers and must keep strict TypeScript or piped output working. | Does adoption require an adapter, a cast or a change to another caller? A justified rejection can be correct. |
| Prototyper directing an assistant | A product manager can describe a result, run a command and inspect a preview with AI help. | Can they check the result and change it after the assistant leaves? Track what the assistant silently repaired. |

When the journey reaches source, add a **first-time contributor** who knows the language and has no private map of the project. Give them a public issue or trace and normal contributor resources. Can they identify the responsible rule, predict its effect, find a focused test and make a change that survives a rebuild? Use a fresh participant for this task. A consumer forced to patch a dependency has already exposed a separate usability question.

## Turn a persona into a usability task

Use the same core goal where possible. Give each persona a situation, a reason to act now and an observable outcome. Keep the suspected problem and preferred path out of the brief.

- **Scenario.** A teammate replaced the input for tomorrow’s demo. The preview must reflect the latest file.
- **Task.** “Produce a preview from spring.json. Show your teammate how to check which input it used.” After the first result, ask them to switch to autumn.json.
- **Conditions.** Specify the project, tools, permitted help, deliverable and realistic stop rule. For example, stop after both results, a request for outside help or ten minutes. Mark any step never reached.
- **Private check.** Verify the result with another input. For the maintainer, also check both consumers. For the prototyper, check what the PM can confirm using only the assistant’s actual reply and the preview.

Give the [participant](sessions.md#prepare-two-packets) the working context in ordinary language. Keep the persona label, success checks and rationale private. For comparisons, match conditions within each persona. Differences between tasks or tools cannot establish a seniority effect.
