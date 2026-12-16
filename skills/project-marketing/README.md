# Project Marketing

[All skills](../../README.md#the-skills) · [Install the full set](../../README.md#install-the-full-skill-set) · [Skill instructions](SKILL.md)

![Timbers expands c to cwd and keeps both keys in the result.](assets/project-marketing.png)

We went looking for a plugin system. The package we needed called it middleware.

[Project Marketing](SKILL.md) helps developers find your project, try it and explain why it helped. It keeps the name, the artwork and the jokes that make it yours.

Start with [the vision](../visionairy/README.md) and the name you chose with [Project Naming](../project-naming/README.md). I want the first example to prove the same promise we made before we wrote the code. Sometimes the best way to shorten the README is to go back and [fix the API](../writing-code/README.md).

A full pass can change GitHub settings. Ask for a local pass to keep the work in this checkout.

## Try it

> Give this project a local marketing pass. Keep the pirate theme. Show what I can do with the package on its own.

For [Timbers](https://github.com/3rd-Eden/timbers), the first example can show how to give a short CLI flag a long name. The reader can try it before they choose a parser.

```sh
npm install timbers@1.0.0
```

```js
const timbers = require('timbers');
console.log(timbers(['-c, --cwd'], { c: 'src' }));
// { c: 'src', cwd: 'src' }
```

Look at the short key. It’s still there. A reader who expects a rename would miss that from the description alone.

The [worked example](RESEARCH.md#direct-check-3-the-first-example-in-timbers) explains why the published quick start failed and how we tested this one.

## What you get

```mermaid
flowchart LR
    V{Project VISION.md?} -->|Established| R[Read the vision]
    V -->|No| S[Run Visionairy first]
    V -->|Pending| Q{Owner confirms?}
    S --> Q
    Q -->|Revise| S
    Q -->|Yes| R
    R --> A[Audience, outcome and scope]
    A --> C[One verified use case]
    B[Public API and examples] --> C
    C --> D[Description and keywords]
    C --> E[README and visuals]
    H[Theme and voice] --> E
    E --> F[Contributor instructions in CONTRIBUTING.md]
    D --> P[Verify the project promise]
    E --> P
    P --> J[Apply permitted GitHub settings]
    J --> G[Five tweets and an article in chat]
    H --> G
```

**Confirm a new vision before marketing starts.** If the project has no `VISION.md`, Visionairy drafts it at the project root. The agent shows the proposed audience, purpose, scope and assumptions in a confirmation popup. In a text-only host, it asks in chat. It waits for your answer and asks again after revisions. An existing approved vision needs no new confirmation. Reviews and file restrictions keep new drafts in chat when the agent cannot edit `VISION.md`.

In a workspace, the parent vision sets shared boundaries. The package vision supplies the specific promise. If a library offers several independent utilities, the opening explains their common purpose. A concrete example then shows how to use one of them.

**The writing should still sound like you.** The [voice and tone guide](references/voice.md) keeps the lines you would say to a colleague. It asks a practical question about the rest. Can a reader tell what happens if they change one input? See [five README examples and the research behind the guide](RESEARCH.md#write-like-the-person-who-built-it).

**A full pass updates GitHub.** The [GitHub guide](references/github.md) covers the [CLI description and topic options](https://cli.github.com/manual/gh_repo_edit), [topic limits](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/classifying-your-repository-with-topics) and the [social preview upload](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/customizing-your-repositorys-social-media-preview). Ask for a local-only pass to keep GitHub unchanged. The agent leaves commits, releases and npm publication to you.

[Topic discovery](references/github.md#discover-and-rank-topics) starts with the same research as npm keywords. The agent checks neighboring repositories and uses all 20 GitHub topics when they cover distinct, supported searches. Existing topics count toward the limit. The agent reports unused capacity and preserves current topics unless you request replacements.

**You get a [launch campaign](references/campaign.md) in chat.** Keep the opening tweet. Two days later, give people something to try. On day four, show what changes when they make a different choice. On day six, publish the full article and share it an hour later. On day eight, ask about a specific part of their experience. You get the text of all five posts and the article. You decide what to publish. The agent puts nothing in a queue.

> We ship on 26 March at 10:00 Amsterdam time. Draft the launch campaign for X. Keep the opening tweet we already wrote.

Give a date and time zone for a calendar. Otherwise the plan starts on day zero. Change the interval or ask for just one tweet when that fits. The [research notes](RESEARCH.md#give-people-something-worth-sharing) explain what to check between posts.

For a smaller job, ask for a README review, a metadata update or a [visual demonstration](references/presentation.md#visuals). A review leaves files and settings unchanged.

The [visual identity guide](references/visual-identity.md) explains how to [develop an original direction](references/visual-identity.md#develop-an-original-direction), [identify what readers may misunderstand](references/visual-identity.md#decide-what-needs-a-picture) and [carry the story beyond the quick start](references/visual-identity.md#plan-the-scroll). The project supplies the ideas. The skill supplies questions to test them.

The [keyword discovery guide](references/keywords.md) covers alternate names such as `deps` and `dependencies`, compatible tools and the problem a user wants to solve. [npm's manifest documentation](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#keywords) gives no maximum keyword count. For example, [skills 1.11.0](https://registry.npmjs.org/skills/1.11.0) lists 83 keywords. Choose terms by relevance and search coverage.

The [research notes](RESEARCH.md#research-findings) cover discovery, package status, presentation and how to test the result. They include [a comparison of seven npm packages](RESEARCH.md#direct-check-1-search-by-name-and-by-task) and [what agent-packages extracts from Markdown](RESEARCH.md#direct-check-2-what-a-package-search-agent-can-read).

## Where this fits

[Visionairy](../visionairy/README.md) defines the purpose. [Project Naming](../project-naming/README.md) chooses the name. [Synthetic developer testing](../synthetic-developer-testing/README.md) checks whether developers can complete a technical task. Project Marketing keeps the public API intact. It can flag adoption problems for [Writing Code](../writing-code/README.md).
