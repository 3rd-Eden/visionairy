## Find the owner before you split

Work from the user requests **inside the source you just read**. Replace “update SKILL.md” or “support the team” with what the future user actually asks for.

For each request, name the project responsibility it serves. Compare the proposed outcome with the purpose, exclusions and success criteria of the relevant skills. If a vision is missing, use the owner's brief and established decisions. Check the current instructions and cases for evidence. A missing rule gives no permission to take on a new responsibility.

- If an existing skill owns the outcome, use it. If another party owns the action, keep it with that party. A skill can prepare a release report while the operator still publishes the release.
- If the project owns a second requested result and no skill covers it, consider a sibling. A local exclusion can identify the handoff. A project exclusion applies to every sibling.
- If the proposal adds a project responsibility, transfers ownership or contradicts an exclusion, name the current and proposed owners. Ask the user before changing the affected files unless they already approved that decision. Never rewrite a vision to make a split fit.

## Group the authorized requests

1. Copy each current end-user request, including requests already supported. Exclude work assigned to another handler, future consumers and examples of prohibited actions. If the team says “we read that field and reply in chat,” the team already handles that question. Unless asked to automate it, use that exact question as the bypass in `when_to_use`. Mention the action in `description` only as an explicit exclusion. Keep it out of the implementation and scope check. Do not invent a different bypass.
2. Beside each request, write the result the user can accept as a complete job. Use the output filename or the specific answer the user will receive. Record which inputs must remain unchanged.
3. Start with one skill per independent result. A new task that uses an existing output as input and must leave it untouched belongs in a sibling skill. Shared files, teams, tools and subject matter give no reason to combine the results. If two owners produce different decisions in the same file, label each decision separately.
4. Merge variations that produce the same result. Language, channel, formatting and input variants, checks and steps of one procedure stay together. Treat files that must ship together as one result. Name that result once and repeat its label exactly.

| Requests from the source | Decision |
| --- | --- |
| Draft a course syllabus. Build an exam from an approved syllabus. | Split. `syllabus` writes SYLLABUS.md. `exam` reads it and writes EXAM.md. A student can request an exam without changing the course. |
| Draft a course syllabus. Draft the syllabus in Polish. | Keep one `syllabus` skill. The language changes. The accepted result is still a syllabus. |
| The hotel asks for a lobby greeting. The hotel asks how much to refund a guest. | Split. A public greeting and a refund calculation have different acceptance criteria. |
| Draft a syllabus. A future exam tool might read it. | Only author `syllabus`. There is no current request to write exams. |

For multiple requests, **run this check before writing**. Pass one quoted `RESULT=skill-name` argument per end-user request, including the existing skill's work. Use the target filename when it identifies a unique result. For a chat answer use a specific noun such as “greeting” or “refund amount”. Use the same result key for variations. Never substitute the author's own SKILL.md, a team name or the source notes for the result.

```sh
node <skill-authoring>/scripts/check_scope.mjs 'SYLLABUS.md=syllabus' 'SYLLABUS.md=syllabus' 'EXAM.md=exam'
node <skill-authoring>/scripts/check_scope.mjs 'greeting=greet' 'greeting=greet'
```

The second command covers a greeting and its translation. Drop language and format from both labels. The check prints the skill paths. Exit 1 means the labels or assignments conflict. Check the labels first, correct the inputs and rerun. The script cannot detect an omitted request or decide which results are independent.

Keep the existing name for the original result. Reuse an existing skill if it already handles a result. For a combined request, say what to pass between skills. Use a neighboring task as the bypass. Verify the number of skill directories against the result list.

## Write the skill vision

Before writing instructions, give each skill its own `<skill>/VISION.md`. Use the skill name as the title. Keep it useful on its own. Leave procedures and commands in `SKILL.md`. If an existing skill lacks a vision, establish it from the agreed work when authoring that skill. For a review, flag the gap instead.

When the owner approves a transfer, update both affected visions, including the original skill’s boundary. Align the triggers, instructions and cases with that decision. Leave the project vision unchanged unless the user asks to revise it.

Use the sections from Vision and Scope for new files. Preserve equivalent sections and unrelated decisions on updates.

- `## Vision` and `## Problem` identify who needs the result, why it matters to the project and what prevents it.
- `## Principles` explains how to decide a close case. Include this rule or its equivalent. “Work must serve an established responsibility and respect explicit exclusions. Do only what the current task requests. Resolve a new responsibility or a conflict with the user before proceeding.”
- Under `## Scope`, use `### In scope` for the responsibility and `### Out of scope` for agreed exclusions and their owners. If no exclusions are established, say so.
- `## Success criteria` gives outcomes a fresh agent can check. Include what must stay unchanged when that matters.

Try a variation and a neighboring request against the draft. After a split, read both visions together. Can you tell who produces the input, who consumes it and who can change it? Check that no agreed responsibility disappeared or moved without approval.
