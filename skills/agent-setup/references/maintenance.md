# Check and repair generated instructions

Run from the chosen project root with the selected local release of Agent
Setup. Node is the only dependency. The check never contacts a service or
looks at the runner's home. Keep `.visionairy/agents.json` in the project
alongside `AGENTS.md`. The evaluation sidecar remains separate.

```sh
node <agent-setup-dir>/scripts/maintain.mjs --check
node <agent-setup-dir>/scripts/maintain.mjs --repair
node <agent-setup-dir>/scripts/maintain.mjs --repair --apply
```

The check and preview print the same JSON report. Status and exit code 0
mean current or retained local choices. Code 1 means safe drift that can
be applied. Code 2 means a conflict, missing ownership or invalid input.
Invalid UTF-8 blocks both preview and repair. Keep the original bytes and confirm the encoding with the owner.
Resolve the reported path and ID with the owner before retrying. Apply
prints the reviewed changes and verifies the result. Run the check again
to confirm code 0. No write occurs without `--repair --apply`.

## Inputs

Setup reads project skill directories in `.agents/skills`,
`.claude/skills`, `.codex/skills` and `skills`. It accepts a skill directly
under each root or one task folder down. For example, both
`writing-tests/SKILL.md` and `regression-tests/writing-tests/SKILL.md`
declare `name: writing-tests`. Keep only one copy. Setup skips directories
inside a skill so it cannot mistake an example for an installed skill.
Ambiguous sources require review.
A setup invoked from an installed host catalog can also record its known
sibling names. Those names are pinned in the baseline. For reproducible
CI, declare host-only names in a project-relative JSON file, such as
`.visionairy/host-skills.json` containing `["writing-tests"]`, and pass
`--host-skills .visionairy/host-skills.json` to setup. The file is read
locally on subsequent checks. Do not list a skill that is also local.
To adopt or change the declared file on a generated project, pass the
same option to check or repair.

New declared skills are added once. A missing previously selected skill
could mean an incomplete installation. Restore it or explicitly confirm
its removal with `--remove name`. For an intentional rename or source
move, use `--rename old:new` with the destination installed. A source
move can use the same name on both sides. Use the same options for the
preview and apply. Missing vision files and conflicting overrides require
owner review. Only the chosen root is checked.

## Ownership and recovery

The versioned record contains the target, generator revision, selected
catalog with stable row identities and relative sources, vision and host
inputs, exact generated text and its sections. The reader reproduces
known templates before accepting it. Unknown or modified records cannot
authorize edits. A marker and `AGENTS.md.evals.json` cannot establish
ownership. Existing handwritten and legacy files remain under owner
control. Use Instruction Retro to review their content.

A repair compares the saved, local and new text per section and row.
Unchanged generated text can be updated. Local edits and deletions
survive when the generated text stays the same. Overlapping changes,
duplicate rows and protected measured lines stop the entire repair.
Already updated text can be reconciled in the baseline. Missing or stale
evaluation evidence is reported separately and never grants permission
to edit a line.

The command stages replacements and records a local transaction before
writing. If interrupted between replacements, retry
`--repair --apply` after the original process exits. Recovery checks
both files and the evidence and refuses to overwrite subsequent edits.
If recovery reports a conflict or an ambiguous process, keep the
transaction and have the owner reconcile the files. Do not delete the
transaction to force an update.
