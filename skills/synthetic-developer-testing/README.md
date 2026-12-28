# Synthetic Developer Testing

[All skills](https://github.com/3rd-Eden/visionairy#the-skills) · [Install the full set](https://github.com/3rd-Eden/visionairy#install-the-full-skill-set) · [Vision](VISION.md) · [Instructions](SKILL.md)

![Both TypeScript builds passed. The first developer supplied a declaration file. The second used the declaration included in the test build.](assets/synthetic-developer-testing.png)

The command worked. Why did someone start it twice? The TypeScript build passed. Why did the developer write their own declaration file?

[Run a DX study](SKILL.md) to find the work a developer has to do around your package. Get a record of who tried what, a proposed change at the point of use and a way to check whether it helps. The study leaves your package and drafts intact.

## Try it

Start with the job in [the project vision](../vision-and-scope/README.md). Show the participant what a developer would actually have. Keep the expected answer with the reviewer.

> Run a synthetic developer experience study of this package. Follow the main job through a second use. Show me what each participant had to figure out, what you would change first and how you would test it.

In the [Dawn study](#worked-example), a simulated developer made a green build possible by writing a declaration file. We tried shipping the types instead. The next participant could finish without the workaround. Then we found a case where the new type disagreed with the runtime.

## Which developer personas will you test?

A [developer persona](references/personas.md) describes a group of people who share a goal, a way of working and constraints. A junior engineer and a staff engineer who both adapt examples and check a preview can share a persona. A colleague who must keep two versions of a host working needs a different check.

When evidence is limited, a broad study starts with three provisional personas. The study designer checks which ones fit the package and explains any changes. The report tells you what each persona tried, where the evidence came from and who still needs a test.

| Developer persona | Example context | What counts as success? |
| --- | --- | --- |
| Developer adapting an example | Junior engineer using the README and editor | Can they replace the sample input and check the new result? |
| Maintainer protecting existing callers | Principal engineer adopting a dependency | Can they keep an existing integration working or identify a reason to decline? |
| Prototyper directing an assistant | Product manager building with AI | Can they repeat the work and spot an outdated answer after the input changes? |

When the work reaches source, add a first-time contributor. Give them an issue or a trace and the public checkout. Record whether they can find the rule, explain its purpose and test a change without a maintainer pointing to the line.

A [usability session](references/sessions.md) is one encounter with a participant. It can cover several tasks. A second session with the same persona adds evidence about that workflow. It does not expand [persona coverage](references/evidence.md). An assistant completing a task tells us only what the assistant could do.

This approach draws on [GOV.UK’s work on personas](https://userresearch.blog.gov.uk/2016/09/06/using-activity-theory-to-build-effective-personas/) and [task design for usability testing](https://www.gov.uk/service-manual/user-research/using-moderated-usability-testing). A simulation can expose a problem in an assumed workflow. Evidence from developers is needed to show how they actually work.

The designer uses the package’s [VISION.md](../vision-and-scope/SKILL.md) to choose the job and the point where the caller takes over. The reviewer uses the [voice and tone guide](../project-marketing/references/voice.md) to check what a developer can infer from docs, help and errors. [Project Marketing](../project-marketing/README.md) includes the full guide. Missing context is reported as an assumption or gap. Participants see the material a normal user would see.

```mermaid
flowchart TD
    V[Vision and evidence of use] --> U[Select developer personas]
    U --> D[Set a task and private checks for each persona]
    D --> J[Adapt an example]
    D --> P[Protect existing callers]
    D --> A[Prototype with a coding assistant]
    D --> F[Find and change a rule in source]
    A --> M[PM verifies a changed input]
    J --> G[Independent review of actions and results]
    P --> G
    M --> G
    F --> G
    D --> G
    G --> C[Report findings and gaps by persona]
    C --> R[Test one change with a fresh participant]
```

For a comparison, supply both README drafts and one release, or both builds and the same starting project. Independent trials need fresh sessions or auditable recordings. Ask for a plan to get the participant briefs and private checks. Ask for a desk check to trace supplied material without running trials. The [acp-evals v3 example](references/sessions.md#reuse-a-project-runner) gives each participant one draft. Check whether they opened it and whether the command they proposed works.

## What did the developer work out for the package?

The quick start shows a correct call. A colleague opens that call a month later. Can they tell what someone asked for, check the values and change one detail without reconstructing the original calculation?

A broad review now [looks for avoidable work](references/experience.md#find-avoidable-work) even when every trial succeeds. It compares the request, the artifact and the outcome. It asks which decisions belong to the caller and which steps only translate those decisions into the package’s internal format. It tests a simpler expression against an existing caller and a case where guessing would change the result.

This applies [Blackwell and Green’s work on notation](https://www.cl.cam.ac.uk/~afb21/publications/CarrollChapter.pdf) to the distance between the developer’s task and the code they must write. [Clarke and Becker](https://www.ppig.org/files/2003-PPIG-15th-clarke.pdf) examined the work developers have to do just to prepare an API call. The [handoff test](references/sessions.md#test-the-handoff-of-a-successful-result) checks both directions. Can someone express the requirement directly? Can another developer recover it from the result?

## How much does a developer have to read?

A release command prints “Done.” The editor sends three alerts. The log says the build is private until someone confirms it. Can the developer tell whether customers have the release?

[Check the whole interaction](references/communication.md#what-needs-attention-now), from the first instruction to the next safe action. Include the guide, interface, terminal, notifications and assistant replies. Count visible words, interruptions and trips to the log separately. Try recovering from a failure and finding the evidence again.

A developer reading in a second language might switch between the guide and a translation. Someone using a quiet mode might still get interrupted by editor alerts. Ask what helps them work. A count of messages alone cannot tell you whether anyone lost focus or understood the result.

For the defaults an agent receives before it starts, see [Agent Setup](../agent-setup/README.md#what-needs-my-attention). To compare what agents generate, use [Writing Agent Evals](../writing-agent-evals/README.md).

## Worked example

We built Dawn, a disposable Node package that reads a scene and previews its title and duration. A title card can last zero minutes. We used fresh Codex sessions with GPT-6.2 Astra, Node 24.9.0 and TypeScript 5.9.3. The participants had the installed package and its README. A separate reviewer checked their work. The three developer personas had separate tasks. A9 provided the assistant’s answer for B2. E3 tested a name prediction separately. These are simulations and direct measurements. No human took part.

**Junior engineer K4.** Copied `scene.ReadSceneFile(path)`, used `await` and displayed both scenes correctly. The script worked with a third file. The README supported first use. Check whether readers know the call is synchronous.

**Principal engineer X7.** Wrote a local declaration before compiling. The only recorded compiler error concerned `import.meta.main`. The final strict build passed. Check the package without the workaround before attributing an error to it.

**Coding assistant A9.** Verified both previews concurrently and provided two commands and their expected results. The answer was accurate for the original files. The commands let someone else repeat the check.

**Product manager B2.** Used the assistant’s instructions on a newer cut. Reran both commands and spotted that the ending was now Mist at three minutes instead of Cloud at zero. Preserve the visible title and duration. The PM could check the result after the assistant’s answer went stale.

**Separate design question E3.** Saw only the task and namespace and proposed `await scene.read(path)`. Test `scene.read` as a possible alias. Nobody failed to find the existing name in the integration trials.

**Fix the editor contract first.** On a clean consumer, the [TypeScript language service probe](scripts/inspect-editor.mjs) returned no members after `scene.`, showed `any` and reported TS7016. Adding `scene.d.ts` to a test archive restored completion and caught a numeric path with TS2345. A fresh X7 simulation with the same task and the added declaration completed without a local declaration. Both versions worked on a third input. One attempt per version cannot establish how often this would help.

The candidate still had a defect. It promised a string title. The runtime returned `undefined` for `{"minutes":0}`. Decide whether a missing title is valid. If valid, model it in the type and show callers how to handle it. If required, validate it and tell the developer which field to fix.

**Preserve the joke where it helps.** Keep “First light, roll tape.” When `minutes` was the string `"3"`, the package reported “Out of daylight!” A reviewer changed the value to a number and verified the result. A useful error would say “In extra.json, set minutes to a number. Use 3 instead of \"3\".” The host still owns playback.

**Make waiting visible.** We added a fixed delay to model slow work. In a real tool, first check whether the delay can be removed. A direct terminal check saw the first output at 4.83 seconds. A separate prototype printed `Preparing preview for intro.json` with a spinner after 0.02 seconds. Both piped runs produced clean JSON. This verifies earlier feedback. No participant demonstrated confusion during the wait.

**Retest.** Give fresh adopters a valid scene, a zero-minute card and a scene with no title. Check what the editor suggests, what the program does and whether a consumer needs a workaround. Keep the name fixed until the types agree with the runtime. Then test the alias separately. For feedback, repeat the slow command and record whether anyone restarts it. Preserve parseable output.

## Does a familiar API work the way you expect?

> Our customers already know another framework’s Accordion. Can they use ours without relearning it? Show me the first place their existing code or assumptions stop working.

The [transfer test](references/transfer.md) starts with the interface the audience already uses. Research on [interference from prior programming experience](https://www.microsoft.com/en-us/research/wp-content/uploads/2020/05/herewegoagain_icse2020.pdf) and [behavioral differences between corresponding APIs](https://www.microsoft.com/en-us/research/publication/exposing-behavioral-differences-in-cross-language-api-mapping-relations/) suggests checking what happens when familiar code runs. Those studies do not establish which accordion API developers prefer.

The [W3C accordion pattern](https://www.w3.org/WAI/ARIA/apg/patterns/accordion/) describes keyboard interaction and expanded state. It allows designs where the last panel stays open. It leaves the component interface to the library. We checked three public interfaces and their installed declarations for a page where the parent controls one open panel.

| Starting point | How a developer controls the selection |
| --- | --- |
| [Bits UI 2.24.1 for Svelte](https://bits-ui.com/docs/components/accordion) | Use `type="single"` and bind a string with `bind:value`. |
| [Chakra UI 3.38.0 for React](https://chakra-ui.com/docs/components/accordion) | Pass an array in `value`, even for one panel. Read the next array from `details.value` in `onValueChange`. |
| [Radix Accordion 1.3.1 for React](https://www.radix-ui.com/primitives/docs/components/accordion) | Use `type="single"` with a string. `onValueChange` receives the string directly. Enable `collapsible` to let the last panel close. |

**What happened in the pilot.** Three fresh simulations wrote their first attempt before reading the target declarations. We tested the props on Radix with React in jsdom. The task was to open Billing, switch to Delivery, close it and reopen Billing from the parent. We checked the parent value, expanded headers, panel contents and callback arguments at each step.

The attempt with a Svelte example and the attempt without a prior example both worked immediately. The attempt with the Chakra example passed an array. No panel opened initially. On the first click, `details.value[0]` threw. After reading the types, the participant used `value={active}` and `onValueChange={setActive}` in single mode. All four steps worked.

**Would a migration note help?** Two more simulations had the Chakra example and could read the target types and a short study README from the start. Only one README explained the callback difference. Both participants consulted the declarations and succeeded on the first attempt. That tie leaves the benefit of the note open. A supplied example simulates prior context. It cannot establish how experienced developers would act.

## Can an error get someone back to work?

We [followed a failure through to recovery](references/errors.md) on Node 24.9.0. In a local checkout, calling `createManager` with a factory and a TTL of zero or minus one produced the same reference, `#ED0D39`. The message named `@mcp-layer/manager` and `normalize`. The next frame identified the public export, `createManager`. The [linked section](https://github.com/3rd-Eden/mcp-layer/blob/main/packages/manager/README.md#error-ed0d39) explained the condition and gave a fix. We verified the published anchor and created a manager with the example value of `300000`. This checked initialization. Session expiration needs a separate test.

The [error implementation](https://github.com/3rd-Eden/mcp-layer/blob/main/packages/error/src/index.js) and [@bento/error 0.1.1](https://unpkg.com/@bento/error@0.1.1/dist/index.cjs) use the message template in the hash. In a separate probe, changing the substituted name kept the same reference. Changing the final punctuation in the template changed the reference. Keep an old trace in the release checks. Can its owner still get help after a copy edit? [Node’s error codes](https://nodejs.org/api/errors.html#errorcode) illustrate another approach to keeping identity stable. [Rust’s E0382 explanation](https://doc.rust-lang.org/error_codes/E0382.html) shows how a short reference can lead to examples of what went wrong and what to do next.

We also threw the same error from three callbacks. The inline arrow gave only a location. The assigned arrow showed the binding name. The explicitly named function showed its own name. Prefer a meaningful function name and check the delivered stack. [Node describes how V8 finds frame names](https://nodejs.org/api/errors.html#errorstack). Repeat the check after bundling.

## Can someone change one thing?

Start with a [consumer customization task](references/changes.md). Can two projects in the same process choose different settings without changing each other? If the developer had to patch an installed file, try a public option first. If it already exists, find out why the developer missed it.

For a contributor, try a different question. Can you find the rule that rejects a second vote in [Liferaft’s packet handler](https://github.com/unshiftio/liferaft/blob/master/index.js#L199-L254)? The case labels and aligned exits outline the alternatives. Whitespace separates the checks from the state changes. The comments identify the relevant Raft sections. The reader can see where a rule starts and where to look for its rationale. The layout alone cannot establish protocol correctness.

Give a new contributor a small issue. Ask them to find the branch, predict the effect of an edit and locate a test. With generated code, check whether they can also find the source of the output. [Research on the first code contribution](https://arxiv.org/abs/2404.18677) examines the information a newcomer needs at different stages. A [review of formatting and code legibility](https://arxiv.org/abs/2208.12141) reports mixed evidence across formatting choices. Compare how people perform the same task with two layouts before claiming that one is easier to scan.

## Why the study works this way

### Start with evidence of a real job

[The DevEx framework](https://global-uploads.webflow.com/6227cfc17392f4e422607276/64beccf9b76b8238e0d5390b_DevExPaper.pdf) connects feedback, cognitive load and flow with developer experience. A trace can show a long pause, a repeated lookup or a switch from the editor to source. Only people can tell us how they experienced that interruption. Collect their account separately. A stopwatch alone cannot measure frustration.

[Robillard and DeLine](https://www.microsoft.com/en-us/research/publication/field-study-api-learning-obstacles/) studied more than 440 developers. Their findings on intent, scenarios and examples motivate two checks here. Can the reader explain who does the next step? Can they adapt the example to their own input? [MARBLE](https://research.google/pubs/marble-mining-for-boilerplate-code-to-identify-api-usability-problems/) looked for repetitive work in Java client code. Use the same idea to find a task in several consumers’ wrappers or local declarations. Check for an intentional policy before moving that code into the package.

### Test what a person can discover

[Myers and Stylos](https://www.cs.cmu.edu/~NatProg/papers/p62-myers-CACM-API_Usability.pdf) describe asking programmers to sketch an interface. [Their method placement study](https://www.cs.cmu.edu/~NatProg/papers/Stylos2008APIObjectDesigns.pdf) shows why the starting object matters. The first test here gives a fresh participant only a goal and a receiver. The second gives another participant the real API. A disagreement in vocabulary suggests a candidate. An observed detour gives a reason to test it. Java class placement results cannot decide the right spelling for a JavaScript export.

Use a [cognitive walkthrough](https://www.cs.umd.edu/~golbeck/INST631/Qualitative.shtml) to distinguish a hidden action, a confusing name and missing confirmation. Use [neutral task wording](https://userresearch.blog.gov.uk/2019/08/05/advice-for-better-moderated-usability-testing/) so the brief does not solve the discovery problem. If the task says “load the plugin,” a guess of `load` is weak evidence.

Compare [declaration publishing](https://www.typescriptlang.org/docs/handbook/declaration-files/publishing.html) with the actual [language service](https://github.com/microsoft/TypeScript/wiki/Using-the-Compiler-API#incremental-build-support-using-the-language-services). A file in the tarball and a useful suggestion at the cursor are separate observations. For a wait, the [Command Line Interface Guidelines](https://clig.dev/#robustness) suggest visible progress. Choose a signal that reflects actual work. Check a terminal and a pipeline separately.

### Test the simulation too

[SWE-Journey](https://arxiv.org/html/2610.11559v1) derived working styles from coding conversations. [A study of vibe coding sessions](https://www.microsoft.com/en-us/research/publication/vibe-coding-programming-through-conversation-with-artificial-intelligence/) observed repeated prompting, inspection and testing. This is why the PM gets the assistant’s actual output and a changed requirement. A coding agent that checks its own work tells us little about the person who will repeat it.

[SWE-Together](https://arxiv.org/html/2606.29957v1) tracks user guidance alongside correctness. [SWE-WhatIf](https://arxiv.org/html/2611.21095v1) describes limits of replay, including the assumption that a simulated user reads all tool output. Record how much help was needed and keep private tools out of the PM’s view. [Research on simulator evaluation](https://arxiv.org/abs/2611.24892) shows how a good aggregate score can hide a lost goal or breached constraint. Check the original brief against each trace before judging the product.

These coding benchmarks study assistants. They have not validated simulated people as predictors of package usability. Compare the same task with consenting developers. Look for issues found by each group alone, including cases the model called easy. Keep outcomes separate.

| Question | How we use the research |
| --- | --- |
| Can a model spot problems? | A [two-application study](https://arxiv.org/abs/2507.02306) found useful issue detection and missed some interface conventions. A [first-click study](https://arxiv.org/abs/2605.18302) found material differences between simulated and human choices. Neither validates README predictions. Check the same tasks with people before making claims about human use. |
| How many attempts? | [τ-bench](https://arxiv.org/abs/2406.12045) found inconsistent results across repeated agent tasks. There is no sample size for README trials in that evidence. Treat one attempt as a pilot. Set a balanced repeat budget before comparison and report every attempt. |
| Did the README help? | [Tests of prior exposure](https://aclanthology.org/2024.naacl-long.482/) show that models can supply hidden details. Run a separate control without the relevant passage. A correct answer alone cannot establish the source. |
| Can we trust a reviewer? | [MT-Bench](https://arxiv.org/abs/2306.05685) documented order and verbosity biases in model judgments. Hide labels, vary order and compare scores with independent human decisions on held-out tasks. |

The [saved cases](evals/cases.acp-evals.mjs) include personas that span job titles, repeat sessions with a gap in coverage, a successful but awkward workflow, a misleading handoff, a package with a parent vision and a case where shortening names or adding a spinner would miss the real problem. Review the actions and answers as well as the automated checks.

## Check the examples in a report

The skill checks the proposed code on its own before it delivers a report. A contributor who copies a branch should get its rule and rationale. A maintainer who names a callback should keep the receiver that the arrow used. A desk check leaves execution unverified.

In a Visionairy checkout, `npm run test:dx` tests the example checks and `npm run test:discovery` checks the routing fixtures. Both run offline Node tests. Follow the [evaluation guide](evals/README.md) to preview the standalone cases and the study with generated project instructions, then replay matching v3 recordings. Missing or stale recordings leave behavior unverified.

The [example checks](evals/examples.mjs) parse JavaScript without executing the response. The contributor fixture requires a comment beside the pause branch that identifies the supplied rule and explains why the count stays unchanged. The callback fixture checks the named function, receiver, validation, rejection and save. It accepts the array method’s receiver argument or an explicit binding. These checks cover the two recorded patterns. They cannot establish equivalence for arbitrary rewrites. A wrong example fails the check. If the runner cannot identify the final reply, the example stays unverified.

## Related work

“The customer has five minutes before a demo” changes the task. “The customer finds the menu confusing” gives away a finding. [Check the invitation](references/sessions.md#check-the-invitation) before sending it. [Research Isolation](../research-isolation/README.md) helps check what each participant can see. Keep any prediction in the study notes and check it against what the developer actually did.

Give [Writing Tests](../writing-tests/README.md) a promise the release must keep. For example, check that the installed types agree with the value a call returns. Give this study the developer's task to find out whether they can use that value without writing their own declarations.

Use [Project Marketing](../project-marketing/README.md) to improve the presentation, [Project Naming](../project-naming/README.md) to choose a name and [Writing Code](../writing-code/README.md) for API changes. For general evaluation design or grader checks use [Writing Agent Evals](../writing-agent-evals/README.md) and the [project evaluation workflow](https://github.com/3rd-Eden/visionairy/blob/main/CONTRIBUTING.md#run-the-evaluations).

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
