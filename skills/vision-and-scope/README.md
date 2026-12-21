# Vision and Scope

[All skills](https://github.com/3rd-Eden/visionairy#the-skills) · [Install the full set](https://github.com/3rd-Eden/visionairy#install-the-full-skill-set) · [Vision](VISION.md) · [Instructions](SKILL.md) · `vision-and-scope`

![A search fix belongs in this task. A new registry can wait. The host still owns installation.](assets/vision-and-scope.png)

I want to close the chat where we decided what to build and still recognize that decision in the code a month later.

[Vision and Scope](SKILL.md) records who the project serves, what they need and where the work stops. Bring a conversation, a repository or an RFC. When the evidence leaves a decision open, the agent asks you. You can work through it in chat or ask for a project `VISION.md`.

## Try it

> We help developers find dependencies across npm and GitHub. The host installs them. Use `vision-and-scope` to write VISION.md. Ask me about anything that would change what we own.

Read the result. It should leave installation with the host. Open a fresh session and ask for a fix to npm search. The agent should be able to explain why it can fix search without touching the manifest.

[Read this skill’s vision](VISION.md) for a complete example. It leaves agent instructions to [Agent Setup](../agent-setup/VISION.md). [Skill Authoring](../skill-authoring/README.md#choose-the-scope) uses those boundaries when you ask it to extend or split a skill.

## How agents use the vision

```mermaid
flowchart TD
    C[Conversation] --> V[Vision and Scope]
    R[RFCs] --> V
    E[Existing repository] --> V
    V --> D[VISION.md]
    D -->|Host owns installation| A[Agent Setup]
    A --> F[Link the vision and route requests in AGENTS.md]
    F -->|Check the decision| N[New session]
    N -->|Fix npm search| G[Build or Reuse]
    G -->|Keep installation with the host| W[Writing Code]
    W -->|Return matches| T[Verify the public API]
    D -->|What must stay unchanged?| T
    T -->|Manifest changed| W
    T -->|Matches returned and files unchanged| S[Search fix verified]
```

[Vision and Scope](SKILL.md) writes `VISION.md`. [Agent Setup](../agent-setup/README.md) creates `AGENTS.md` with a direction to read that file first and a table of installed skills. It tests additional guidance on real project tasks. If ownership changes, update the decision and ask [Instruction Retro](../instruction-retro/README.md) to check the existing guidance again.

When several agents will share a change, [Planning Agent Work](../planning-agent-work/README.md) carries that decision into each assignment. A worker fixing search can see which files must stay unchanged.

[Build or Reuse](../build-or-reuse/README.md) checks which behavior belongs in the project. [Writing Code](../writing-code/README.md) uses that decision to design the call. Both can read the vision directly. You only need to use Vision and Scope again when you want to revisit the decision.

![The host installs dependencies. The API returns search results, the docs show how to search and the test checks that files stay put.](assets/one-decision.png)

## Other starting points

- “Use `vision-and-scope` to workshop the scope of a package that discovers dependencies.” Discuss the boundaries in chat.
- “Use `vision-and-scope` to create VISION.md from docs/rfc-001.md.” Extract the decisions and leave open proposals out.
- “Use `vision-and-scope` to establish the vision for packages/catalog from this repository.” Write the document at the package root.
- “We've decided the host owns authentication. Use `vision-and-scope` to update VISION.md.” Revise the affected decisions and preserve the rest.

## Does this change belong?

Suppose a package discovers dependencies across npm and GitHub. Its vision leaves installation to the host. A developer asks for a fix to npm search.

| Proposed work | Decision |
| --- | --- |
| Fix npm search | The task requests it and the package owns discovery. |
| Add another registry | Discovery covers it. Leave it out of this fix. |
| Install a search result | The vision explicitly assigns installation to the host. |
| Publish packages | Publishing needs a new ownership decision even if the vision never mentions it. |

When [Project Marketing](../project-marketing/README.md) requests a vision, the owner confirms the draft before marketing begins. Correcting a pending draft returns it for confirmation.

Once the vision is ready, ask [Agent Setup](../agent-setup/README.md) to connect it to future sessions.

> Set up AGENTS.md for this repo.

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
