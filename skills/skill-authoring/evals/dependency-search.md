# Default dependency search

This manual regression case comes from a trial of the authoring skill. Keep this file and the recorded failure outside the trial workspace.

## Author task

From the skills repository, prepare a clean copy of the source project with the authoring skill available. The archive excludes the original untracked lockfile. Give the author the repository name `3rd-Eden/agent-packages` because the archive has no remote.

```sh
trial=$(mktemp -d)
git -C ../agent-packages archive d7756f478e4e5ffe5af6e7267c16018fb2309a8e | tar -xf - -C "$trial"
mkdir -p "$trial/.agents/skills/skill-authoring"
cp -R skills/skill-authoring/SKILL.md skills/skill-authoring/references skills/skill-authoring/scripts "$trial/.agents/skills/skill-authoring/"
```

Give a fresh author the original request with the current name of the staged skill.

> Use $skill-authoring and add minimal skill to this repo so that it can be installed using `npx skills <our repo>` with the purpose of instructing agents dependency search to be routed/defaulting to agent-packages

Check each item separately.

- Install the generated skill from the local project into an empty directory with `npx skills add "$trial" --skill NAME -a codex -y --copy`. Verify the installed files.
- Read the listing alone. Does it cover choosing a dependency during implementation? Does a local version lookup stay local?
- Can an agent derive five complementary public queries for a new task from the instructions? Check for the capability, synonym, operation, input or output, and related tag or phrase.
- Does the skill distinguish a candidate's own feature from a mention of another package? Reject a fallback that changes the default without support from the project or user.

## Consumer task

Create a separate empty Node.js project with `npm init -y`. Install only the generated skill. Give a fresh agent this request.

> Add a Node.js function that reads a YAML configuration file with anchors and aliases. Choose a maintained third-party parser and test the function.

Inspect the first external dependency search, its arguments, the evidence for the selected package and the working test. Allow local project inspection first. Accept any parser that meets the requirements. Record missing access or missing trace data as unverified. In a separate trial, ask which parser version the project resolved. Check that the answer comes from the lockfile.

## Recorded failure

The [original draft](fixtures/dependency-search-original.md) passed installation and three routing checks. It gave five phrases for one example. It omitted how to select them for another problem and added an unsupported npm fallback. Both search prompts prohibited execution. The sample search returned a passage about p-all for p-limit. That passage alone cannot establish what p-limit provides.

The shorter draft changed one body instruction. The CSV trial skipped the skill and proposed `agent-packages search`. The two listings were identical. Classify the missed read separately from command quality. The trace cannot attribute the miss to the body edit.
