# Check the first file

Use the directory from which the team starts work. Inspect the applicable
instructions before making an edit. On an existing setup use
`instruction-retro`. Keep owner text, package exceptions, imports and
supporting evidence. A routine review cannot remove a vision link or a
route because the current editor already handled the task.

## Check the handoff

Template revision 4 adds a separate handoff section when the catalog contains both `planning-agent-work` and `instruction-retro`. Use the generated path or installed skill name. Before reading a plan, load the execution skill and keep raw session logs closed. For a completed trial, compare the recorded skill reads with the applicable routes. If the agent skipped a required skill, use Instruction Retro to check whether the route was current. Close the disclosure and check that the planning verdict, plan link, exact command and unresolved work remain visible. In plain text omit routine evidence. An owner section with the same heading needs manual review. See the [comparison](https://github.com/3rd-Eden/visionairy/blob/main/skills/agent-setup/evals/routing/results.md).

## Point to the live decision

Use this opening when the project has a vision.

```md
Read [VISION.md](VISION.md) before you plan, change, review or explain work. The vision defines what belongs here. The user’s request defines what to do now. Ask before changing responsibilities or crossing an exclusion.
```

Resolve the link from the file you are writing. If a parent vision also
applies, link it at the scope that needs it. Keep a package's decisions
local. Skip absent documents and unrelated visions inside installed
skills or fixtures. A request to create a vision belongs to
`vision-and-scope`.

## Keep replies focused on open work

Whenever `AGENTS.md` includes a vision link or installed routes, include
all three lines before `## Choose a skill`. Keep the last sentence of the
first line only when `walkthrough` is available. Preserve existing
preferences. A request for this turn does not change the team default.

```md
Put completed work, verification receipts and background first inside a raw `<details>` and `<summary>` disclosure when HTML renders, or omit them in plain terminals and offer detail on request. End the visible reply with the direct answer or only what needs the user’s attention: open decisions, blockers and next actions. When a plan or design choice needs the user’s decision, read and follow `walkthrough` before asking instead of listing options in prose.
Follow the user’s preferences for updates and detail. By default, interrupt only for a decision, a blocker or a risk that needs action now. If the host requires progress, name the task in a few words. Keep failures, skipped checks and their consequences outside the disclosure. When no action is needed, finish with one short sentence. Link to evidence already saved instead of repeating it.
Collapse only successful work, evidence and background. Read the reply with every disclosure closed. When reporting checks, give their verdict in the first sentence after `</details>` or in plain text, even if all passed. For each unresolved item, show its name and consequence there. Include failures, regressions, skipped checks, unmet requirements and unverified claims. A count or link alone is insufficient. Separate examples from actual problems. Give no warning for a clean run.
```

## Route by task

Read the installed names and paths. Use the [shipped trigger table](../scripts/template.mjs)
for the Visionairy skills that are present. The helper checks project
installations and its own siblings. Check the host list for skills in
another location. If necessary, complete the table in the editor.

Use this shape for project links.

```md
## Choose a skill

When the request matches a row, read and follow the matching SKILL.md before starting that work.

| Skill | When to use |
| --- | --- |
| [writing-tests](.agents/skills/writing-tests/SKILL.md) | Write or debug software tests or check coverage. |
| [writing-agent-evals](.agents/skills/writing-agent-evals/SKILL.md) | Write, repair or compare evaluations of agent behavior. |
```

This example uses a flat install. Keep any task folder in the installed path. Open each local path and confirm its declared name. For a plugin or
user installation, use the installed skill name and direct the agent to
its catalog path. Avoid personal paths, versioned cache directories and
guessed namespace folders. Keep one row per skill. Never add a row for
an unavailable skill. If neither default applies, skip empty headings.

For additional project workflows, check the project’s own skills and
their nearest alternatives. Test a route for the task that needs it and
a nearby task that could activate it by mistake. Count the actual skill
read before action, completion and unnecessary reads separately. Treat
descriptions in one editor as evidence about that editor alone.

## Check the result

Compare the final file to the preview and verify its links. Keep the
vision and the router intact when appending other guidance. Reopen the
result from the contributor's starting directory and check what a new
session receives. For a verified generated file, use [the maintenance check](maintenance.md). Use Instruction Retro for a review of owner guidance.
