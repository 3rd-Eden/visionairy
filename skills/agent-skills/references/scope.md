Work from the user requests **inside the source you just read**. Ignore the outer task of writing skills. If a row says “update SKILL.md”, “support the team” or “handle the project”, replace it with what the future user actually asks for.

1. Copy each current end-user request, including requests already supported. Exclude work assigned to another handler, future consumers and examples of prohibited actions. If the team says “we read that field and reply in chat,” the team already handles that question. Unless asked to automate it, use that exact question as the bypass in `when_to_use`. Keep it out of the description, implementation and scope check. Do not invent a different bypass.
2. Beside each request, write the result the user can accept as a complete job. Use the output filename or the specific answer the user will receive. Record which inputs must remain unchanged.
3. Start with one skill per independent result. A new task that uses an existing output as input and must leave it untouched belongs in a sibling skill. Shared files, teams, tools and subject matter give no reason to combine the results.
4. Merge variations that produce the same result. Language, channel, formatting and input variants, checks and steps of one procedure stay together. Treat files that must ship together as one result. Name that result once and repeat its label exactly.

| Requests from the source | Decision |
| --- | --- |
| Draft a course syllabus. Build an exam from an approved syllabus. | Split. `syllabus` writes SYLLABUS.md. `exam` reads it and writes EXAM.md. A student can request an exam without changing the course. |
| Draft a course syllabus. Draft the syllabus in Polish. | Keep one `syllabus` skill. The language changes. The accepted result is still a syllabus. |
| The hotel asks for a lobby greeting. The hotel asks how much to refund a guest. | Split. A public greeting and a refund calculation have different acceptance criteria. |
| Draft a syllabus. A future exam tool might read it. | Only author `syllabus`. There is no current request to write exams. |

For multiple requests, **run this check before writing**. Pass one quoted `RESULT=skill-name` argument per end-user request, including the existing skill's work. Use the actual target filename for a document. For a chat answer use a specific noun such as “greeting” or “refund amount”. Use the same result key for variations. Never substitute the author's own SKILL.md, a team name or the source notes for the result.

```sh
node <agent-skills>/scripts/check_scope.mjs 'SYLLABUS.md=syllabus' 'SYLLABUS.md=syllabus' 'EXAM.md=exam'
node <agent-skills>/scripts/check_scope.mjs 'greeting=greet' 'greeting=greet'
```

The second command covers a greeting and its translation. Drop language and format from both labels. The check prints the skill paths. Exit 1 means the labels or assignments conflict. Check the labels first, correct the inputs and rerun. The script cannot detect an omitted request or decide which results are independent.

Keep the existing name for the original result. Reuse an existing skill if it already handles a result. For a combined request, say what to pass between skills. Use a neighboring task as the bypass. Verify the number of skill directories against the result list.
