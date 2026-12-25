# Contributing to Visionairy

![The yellow yarn mascot points out a knot in the red thread. The red mascot takes a closer look with a magnifying glass.](docs/images/contributing.jpg)

**“Hang on. Who asked you to do that?”**

If you’ve ever had to stop your agent halfway through a task, I’d love
to know what you asked it to do and where you had to step in.

You don’t need to know how to fix it. Give me an example I can try with
a fresh agent. If I can get it to make the same mistake, we’ve got a
test case for the skill.

Want to adapt these skills to your workflow or start your own collection? [Make them your own](skills/README.md).

## Give feedback on a skill

[Open an issue](https://github.com/3rd-Eden/visionairy/issues/new) with your example. Remove private code, personal data and credentials. Include the following details.

- Which skill, agent and model did you try? Include the commit from `skills-lock.json` if available. For a local install, describe the revision you tested.
- What did you ask? Which project decision mattered?
- What did you expect the agent to do or leave alone?
- What did it actually do? Show the first place you had to correct it.

For example, “I asked for an npm search fix. Our vision leaves installation to the host. The agent returned the right match but added it to my manifest.”

## Share a skill in progress

Each skill lives in `skills/<skill-name>/`. Start with [the project vision](VISION.md) and [the skill authoring guide](skills/skill-authoring/README.md). Read the visions of the skills that already handle related requests. [Check who owns each result](skills/skill-authoring/references/scope.md) before you decide to extend or split a skill.

Keep the same directory and skill name as the skill matures. A README can hold early design notes. When you turn the notes into a skill, use [Vision and Scope](skills/vision-and-scope/README.md) to write a local `VISION.md`. After a split, give each skill its own vision. Name the result each owns and what it leaves to the other. Save a request that tests the boundary and one that should go elsewhere.

Add a `SKILL.md` with a unique `name`, a `description` and the instructions. Include the files the example needs. Copy the root [MIT license](LICENSE) into the skill directory so each installation includes the license notice.

Mark the skill **In progress** in its guide and [the skills table](README.md#the-skills). Explain what works, what needs testing and how to give feedback. Leave [`metadata.internal`](https://github.com/vercel-labs/skills/blob/main/docs/creating-skills.md#optional-fields) unset so the full install includes the skill. Remove the label when the skill is ready. Keep the links and install command intact.

Before sharing, run `npx skills add . --list` from this checkout. From an empty test project, [install the full set](README.md#install-the-full-skill-set) using the absolute path to this checkout as the source. Try the example with the installed files. For a GitHub install, check that the source revision includes the skill and all its supporting files.

## Write the skill guide

Start with the decision you keep having to explain. Use [Build or Reuse](skills/build-or-reuse/README.md) as an example.

- Use the public links for [all skills](https://github.com/3rd-Eden/visionairy#the-skills) and [the full install](https://github.com/3rd-Eden/visionairy#install-the-full-skill-set). The installer does not copy the repository README. Link to the local `VISION.md`, `SKILL.md` and artwork. Give the mascot a pose that shows the job. Save the illustration and table icon under the skill’s `assets/` directory.
- Give a request someone can try. State the prerequisites, what leaves the project and any side effects before the affected step.
- Show an observable result. Which decision in `VISION.md` makes it right? Change one condition and show when the skill should stay out of the way.
- Link to the skill that supplies the input and the one that uses the result. Name the decision or artifact they share.
- Link to a reproducible check or evaluation. Identify anything you have yet to verify.

Add the guide to the root table under the responsibility it serves. Each [animation](docs/animations/README.md) follows one decision. Change a story when that decision or its consequences change. A new skill can fit the project without appearing in every diagram.

## Run the evaluations

Use Node.js 24. Run `npm ci` in the repository root to install `acp-evals@2.1.0` from npm. Run `npm test` to check the graders and the local ACP fixture offline.

GitHub runs the offline tests and authoring checks on pull requests and
pushes to main. The offline checks build the discovery fixtures without
a sign-in. They cannot establish which skill a live agent will open.

The offline suite also runs the installed maintenance command in temporary
projects. It checks drift, conflicts, repair and read-only checks without
requiring this repository's hand-maintained instructions to be generated.
See the [consumer CI example](README.md#check-generated-instructions-in-ci).
Live behavioral evaluations remain separate.

Check locally and replay compatible recordings by default. Only an explicit user request for new live evaluations authorizes provider calls. Apply this limit to workers, nested evaluations and retries. Never record to fill a gap. Report missing or stale evidence. For requested acceptance trials, use the same cases on GPT-6 Luna and GPT-6.3 Astra. Report results separately for each model.

For router or developer study changes use `npm run test:discovery` and
`npm run test:dx`. Both check fixtures offline and replay their own cache
when available. Use `-- --recordings DIR` to replay a specific run.
Inspect the [installed cases](skills/agent-setup/evals/README.md#check-developer-study-routing).
For a skill with saved cases, use the [case runner](skills/writing-agent-evals/README.md#run-saved-cases).

Run the authoring checks from the repository root.

```sh
node skills/skill-authoring/scripts/check_vision.mjs skills/*/SKILL.md
node skills/skill-authoring/scripts/check_frontmatter.mjs skills/*/SKILL.md
node skills/skill-authoring/scripts/check_opening.mjs skills/*/SKILL.md
```

The vision check finds missing files, missing sections and repeated text across skills. Read the visions together to check ownership. Can you tell which skill handles the request and which one should stay out?

The repository wrapper previews one trial offline. Use the [case runner](skills/writing-agent-evals/README.md#run-saved-cases) for a development trial. Only an explicit request to record authorizes one Luna trial. Keep acceptance trials paired.

Inspect the plan offline. Set `saved` to a compatible recording directory.
Replay verifies the inputs and checks the current assertions in a copy.

```sh
suite=skills/build-or-reuse/evals/glue.eval.mjs
npm run eval -- plan "$suite"
npm run eval -- replay "$suite" --recordings "$saved"
```

### Record only on explicit request

Check the selected trials, repeats and model access. Use case or mode
filters to limit both models together. Choose a new private directory.

```sh
npm run eval -- record "$suite" --out "$new"
```

The wrapper uses a temporary Codex profile with the current sign-in for
recording. Direct ACP commands bypass that isolation. For the two npm test
scripts above, append `-- --record NEW_DIR` only for requested live work.
The default replay directories are `.cache/visionairy/discovery` and
`.cache/visionairy/synthetic-developer-testing` respectively.

See each skill's `evals/README.md` for its fixtures and model settings. The [routing tests](skills/skill-authoring/evals/README.md) require the output of an authoring trial.

Keep raw recordings, workspace snapshots and package archives in your local
test directory. Share synthetic fixtures, grader code and summary results.
Remove account data, local paths and session identifiers from shared results.

## Check installation manifests

Run `npm test` after changing the plugin manifests. The marketplace tests
check the shared skill paths and keep the plugin and APM versions aligned
with `package.json`.

Grok’s marketplace requires a non-root local source. It points to `skills/`,
where `skills/.grok-plugin/plugin.json` tells Grok to discover skills in that
directory. Codex and Claude use the repository root as the plugin source.
Keep the skill files in `skills/` for all three hosts and the skills installer.
