# Contributing to Visionairy

![The yellow yarn mascot points out a knot in the red thread. The red mascot takes a closer look with a magnifying glass.](docs/images/contributing.jpg)

**“Hang on. Who asked you to do that?”**

If you’ve ever had to stop your agent halfway through a task, I’d love
to know what you asked it to do and where you had to step in.

You don’t need to know how to fix it. Give me an example I can try with
a fresh agent. If I can get it to make the same mistake, we’ve got a
test case for the skill.

Want to adapt these skills to your workflow or start your own collection? [Make them your own](skills/README.md#make-them-your-own).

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

Add a `SKILL.md` with a unique `name`, a `description`, a `when_to_use` example and the instructions. Choose a [task folder](skills/skill-authoring/references/frontmatter.md#choose-the-installed-name) in `metadata.visionairy-folder`. Include the files the example needs. Copy the root [MIT license](LICENSE) into the skill directory so each installation includes the license notice.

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

Use Node.js 24. Run `npm ci` at the repository root to install the locked
version of acp-evals from npm. Check it with `npm run eval -- --version`.

Run `npm test` to check the graders, local ACP fixtures and discovery
inputs offline. These checks need no sign-in. They cannot establish
which skill an agent will open.

The offline suite also runs the installed maintenance command in temporary
projects. It checks drift, conflicts, repair and read-only checks without
requiring this repository's hand-maintained instructions to be generated.
See the [consumer CI example](README.md#check-generated-instructions-in-ci).
Live behavioral evaluations remain separate.

Check locally and replay compatible recordings first. The [evaluation policy](AGENTS.md#evaluation-limits) requests live trials when you create a skill or change its behavior here. Honor an offline request. For other tasks, stay offline unless the user requests live evaluations. Report missing or stale evidence.

For router changes, `npm run test:discovery` checks the [installed cases](skills/agent-setup/evals/README.md#check-developer-study-routing).
For developer studies, `npm run test:dx` checks the [code examples](skills/synthetic-developer-testing/README.md#check-the-examples-in-a-report).
Both commands run offline Node tests. To inspect a skill’s requests and
scores, [preview the suite](skills/writing-agent-evals/README.md#run-saved-cases).

Run the authoring checks from the repository root.

```sh
node skills/skill-authoring/scripts/check_vision.mjs skills/*/SKILL.md
node skills/skill-authoring/scripts/check_frontmatter.mjs skills/*/SKILL.md
node skills/skill-authoring/scripts/check_opening.mjs skills/*/SKILL.md
```

The vision check finds missing files, missing sections and repeated text across skills. Read the visions together to check ownership. Can you tell which skill handles the request and which one should stay out?

### Preview and replay

`npm run eval` runs the acp-evals CLI directly. Only use trusted checkouts.
Even a plan imports [project settings](acp-evals.config.mjs) and suite code.
Preview the full project, the suites affected by your edits or a single
conversation. The last command replays that conversation offline.

```sh
npm run eval -- --plan
npm run eval -- --changed --plan
trial='writing-agent-evals/evals/cases.acp-evals.mjs#correction:'
npm run eval -- "$trial" --agent luna --plan --format json
npm run eval -- "$trial" --agent luna --verbose
```

The [correction](skills/writing-agent-evals/evals/cases.acp-evals.mjs) takes two
prompts in one session. Omit `--agent luna` to select the same case on
both models. A filter matches part of a path, prompt, scenario or trial
ID. Check the selection before drawing conclusions. A successful plan
can list missing recordings. Replay exits 1 for failed checks and 2 for
incomplete work or errors. Report activation, bypass and task success
separately. A missing read alone cannot establish bypass.

The runner reuses matching v3 recordings in the private `.acp-evals/`
directory. Use `--state DIR` for another store or `--from FILE` for a
reviewed bundle. A grader change can reuse evidence. A changed prompt
needs a new recording.

For new cases, follow the [suite example](skills/writing-agent-evals/evals/cases.acp-evals.mjs).
Use built-in checks or register named scores and verifiers in the project
settings. Test scores offline with `evaluate` from `acp-evals/testing`.
Run generated programs only through reviewed verifiers. For a skill build,
use `--verify` with the local Docker daemon and the runner’s pinned image.
This flag starts no agents. If the sandbox is unavailable, report which
results remain unverified. Keep submissions off the host.

### Record a skill build

Check the plan, permissions and account access first. Live runs use
`codex-acp` with the current sign-in in a temporary profile. The adapter
can still access host resources. The `luna` and `astra` aliases use high
reasoning and a three-minute default timeout. Only cases that need child
agents use `luna-dispatch` or `astra-dispatch` with a five-minute default.
Check the plan for suite overrides and allow for any nested calls.

Use two sessions per task unless the user sets another limit. Select the
most important missing or stale case for the changed skill. Reuse matching
recordings. If other cases remain, report them without an approval prompt.
One command can use the task allowance directly. For multiple commands
or workers, the host must issue one
grant with `npm run --silent eval -- grant --max-sessions 2` and pass the
printed ID as `ACP_EVALS_TASK` with the same private state directory to
every invocation. The grant limits runner sessions. It cannot cap calls
made inside a session. Count those separately.

For acceptance, preview a matched GPT-6 Luna and GPT-6.3 Astra pair.
Run the selected case with `--live --max-sessions 2` within the remaining
allowance. Add `--verify` for reviewed program checks. Report each model
separately. For a development recording, select one Luna trial and use
`--live --max-sessions 1`. These commands can spend money. Use `--fresh`
only when the user requests a new attempt over an existing recording.

See the [Skill Authoring trials](skills/skill-authoring/evals/README.md)
for generated skills and the [rollout case](skills/writing-agent-evals/evals/README.md)
for testing the grader an agent wrote.

Keep raw recordings, workspace snapshots and package archives in your local
test directory. Share synthetic fixtures, grader code and summary results.
Remove account data, local paths and session identifiers from shared results.

## Check installation manifests

Both npm commands read the skills from `main` on GitHub. Add a new skill
to the [Agent Setup table](skills/agent-setup/scripts/routes.json).
Check that the [installer](skills/source.mjs) selects the scripts,
examples and other files the skill reads. Keep trial fixtures out of the
installation. They can contain copies of `SKILL.md`.

When you change the text of an existing task, append one object to
`previous` in the Agent Setup table. Include the old text for each task
you changed. Setup uses those entries to verify an older `AGENTS.md`
before it updates the links and task descriptions.

Run `npm run test:install` to pack the installer and
[`@visionairy/onboard`](packages/onboard/package.json), install the
archives in a temporary project and check the commands offline. The
test uses dependencies from this checkout and a local Git repository.
It changes the skills after packing and checks both commands against the
new commit. `npm test` includes it.
To inspect both archives without publishing, run the following command.

```sh
npm pack --dry-run \
  --workspace @visionairy/skills \
  --workspace @visionairy/onboard
```

### Release the npm packages

A skill change ships when it reaches `main`. Skip the Changeset for skill
instructions, examples, references, scripts and new skills. Users get
these changes the next time they install or update the skill.

Run `npm run changeset` when you change an npm command. Select
`@visionairy/skills` for changes to the installer or its public API.
This includes changes to the setup and frontmatter code that the
[installer package](skills/package.json) runs. Select `@visionairy/onboard`
for changes to the guided setup. Commit the generated Markdown file
with the change. Use `npm run changeset -- status` to preview the
versions. Changesets updates the exact installer dependency in Onboard
when the installer changes.

When you prepare an installer release, update [`SkillName`](skills/index.d.mts)
for editor completion. Until then, TypeScript callers can use the names
from `list()`. If you add a directory to an npm command, check its paths
against [`changedFilePatterns`](.changeset/config.json). Changesets checks
paths relative to each package. The patterns keep skill edits out of
the release prompts.

After checks pass on `main`, [the release workflow](.github/workflows/release.yml)
opens or updates **Release Visionairy packages**. Review the versions and
changelogs. Merge that pull request to publish the new versions to npm.
To retry after a failure, run **Release packages** on `main` in Actions.

For a new package, publish its first version locally from a clean checkout
of the release pull request. Run `npm ci --ignore-scripts` and
`npm run test:install`, then sign in with `npm login`. Publish the installer
before Onboard if both packages are new.

```sh
npm publish --workspace @visionairy/skills --access public
npm publish --workspace @visionairy/onboard --access public
```

Before you merge, configure [npm trusted publishing](https://docs.npmjs.com/trusted-publishers/)
for each new package. Select GitHub Actions, owner `3rd-Eden`, repository
`visionairy` and workflow `release.yml`. Leave the environment blank.
Allow publishing. Subsequent releases use GitHub’s OIDC identity.

Run `npm test` after changing the plugin manifests. The marketplace tests
check the shared skill paths and keep the plugin and APM versions aligned
with `package.json`.

Grok’s marketplace requires a non-root local source. It points to `skills/`,
where `skills/.grok-plugin/plugin.json` tells Grok to discover skills in that
directory. Codex and Claude use the repository root as the plugin source.
Keep the skill files in `skills/` for all three hosts and the skills installer.
