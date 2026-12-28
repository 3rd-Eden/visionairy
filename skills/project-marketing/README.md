# Project Marketing

[All skills](https://github.com/3rd-Eden/visionairy#the-skills) · [Install the full set](https://github.com/3rd-Eden/visionairy#install-the-full-skill-set) · [Vision](VISION.md) · [Instructions](SKILL.md)

![Timbers expands c to cwd and keeps both keys in the result.](assets/project-marketing.png)

We went looking for a plugin system. The package we needed called it middleware.

[Project Marketing](SKILL.md) helps developers find your project, try it and explain why it helped. It keeps the name, the artwork and the jokes that make it yours.

Start with [the vision](../vision-and-scope/README.md) and the name you chose with [Project Naming](../project-naming/README.md). I want the first example to prove the same promise we made before we wrote the code. Sometimes the best way to shorten the README is to go back and [fix the API](../writing-code/README.md).

“Use Project Marketing for this package” starts a full pass, even after an earlier assignment covered only the README. A new name can keep the setting you liked. If you ask for words alone, the agent can carry that setting through the examples without making artwork.

A full pass can change GitHub settings. It includes a site review or an offer to build a local preview. You decide whether to publish. Ask for a local pass to leave GitHub alone. The campaign files stay outside the checkout unless you choose a destination.

## Try it

> Give this project a local marketing pass. Keep the pirate theme. Show what I can do with the package on its own.

Your build reads `flags.cwd`, but someone typed `-c src`. You want both spellings to work. Try [Timbers](https://github.com/3rd-Eden/timbers) in your own Node.js project.

```sh
npm install timbers@1.0.0
```

Save this as `flags.cjs` and run `node flags.cjs`. The object stands in for what your flag parser gives you.

```js
const timbers = require('timbers');
const flags = timbers(
  ['-c, --cwd'],
  { c: 'src' }
);
console.log(flags);
// { c: 'src', cwd: 'src' }
```

The build gets `src`, and anything that reads `flags.c` still works.

The [worked example](RESEARCH.md#direct-check-3-the-first-example-in-timbers) explains why the published quick start failed and how we tested this one.

## What makes a second example useful?

> Give me a second README example. What could go wrong in a build that uses both flags?

Replace `{ c: 'src' }` with `{ cwd: 'dist', c: 'src' }` and run it again. By the time the build reads the result, **both keys say `src`**. If you want to warn someone that they supplied two different directories, check the flags before you call Timbers.

The first example tells you which key to read. The second tells you where to put the check.

The agent [looks for the job behind the example](references/examples.md) and checks what you’ve already shown. For a new example it starts with a question about the reader’s work. A project note or a real caller supplies the situation. The product determines the result.

Want two writers to try the same brief? Prepare their prompts together. Run this once from your project root with Node.js 24. Use `--prompts 1` for one writer.

The command uses the default task folder. For a flat install, use `pm=.agents/skills/project-marketing`. For a custom folder, take the path from the Project Marketing link in your `AGENTS.md`.

```sh
base=.agents/skills
group=write-docs-and-launch-copy
pm=$base/$group/project-marketing
node "$pm/scripts/consumer.mjs" \
  --prompts 2
```

Add one complete line to each prompt. It gives the writer a question and the command that applies the seed to the project notes. Give both writers the same notes and earlier examples. When they find the same two unused problems, each writer gets a different one. Keep the line if you retry. If the notes support only one lesson, stop there. [See how the seeds work](RESEARCH.md#what-should-vary-between-examples).

## Can I paste that into my project?

> Review the examples on our docs site. Try the Copy buttons too.

The site lives in your repository. Your readers have their own. The agent starts outside your checkout, installs the package and tries every public command and import on the page. That includes the example halfway down the page that reads a file from your test suite. How does a reader get that file?

If the example needs data, readers get the data or a way to create it. If the result tells them to change something, the next step shows that change on the same data. The agent checks what changed as well as the result.

And if the command works on your laptop, can a stranger install it today?

Your checkout and the package on npm can have the same version while only one has a CLI. The agent [checks what ships](references/examples.md#test-from-the-readers-side). It can [try the next build](scripts/consumer.mjs) in a separate project. The archive stays there. If the command has yet to ship, the page says so before readers reach for Copy.

Writing setup instructions for contributors? Skip Project Marketing. They have a checkout and a reason to run the source. [See how we test both audiences.](evals/README.md#example-selection)

## How can someone discover a tool through use?

> Could someone discover our package while debugging an application that uses it?

A teammate sends you a command to reproduce a bug. The command starts with `DIAGNOSTICS=queue`. Now you have a name to look up, even if you never chose the logging library.

[Diagnostics already supports that name](RESEARCH.md#what-the-command-tells-you). Its examples use `DEBUG`. In a development shell with `DEBUG` unset, either spelling can enable the same logger. The log stays exactly the same.

> People forward our release reports. Could someone discover the package that way?

A reviewer sees “Three changes need a second signature.” Their next question is probably “Which changes count?” A link beside the count in the HTML report can explain the rule and introduce the tool. The JSON that CI reads stays exactly the same.

Now suppose the same HTML becomes the next agent’s prompt. Every run would put an extra link in its context. Leave the report alone. The same applies to a public `VISION.md` and a review that another agent picks up.

A full pass includes this [check for discovery through use](references/discovery-through-use.md). The agent looks for someone who could discover the project during normal use. A welcome screen reaches people who already have it. Evaluation scores go stale. If nothing fits, the agent moves on.

When Project Marketing writes or rewrites a public README, it adds the [Visionairy credit](references/discovery-through-use.md#when-writing-a-public-readme) at the bottom by default. Say “Leave out tool credits” to opt out. The skill skips the credit if the README feeds an agent prompt.

See [how cosplaying and other tools handle attribution](RESEARCH.md#when-the-result-reaches-someone-else) and [how we test the recommendation](evals/README.md#discovery-through-use).

## What you get

```mermaid
flowchart TD
    V{Vision confirmed?} -->|No| S[Ask the owner<br/>about the draft]
    S --> V
    V -->|Yes| C[Verify a<br/>use case]
    C --> W[Review the site or offer a local preview]
    W --> D[Write the README and metadata<br/>Prepare visuals and contributor notes]
    D --> P{Can a new reader benefit<br/>without changing<br/>another input?}
    P -->|Yes| A[Show the idea in chat]
    P -->|No| J[Verify the work]
    A --> J
    J --> K[Apply permitted GitHub settings]
    K --> G[Show the result and a real use in two videos]
    G --> L[Deliver posts, images and an article for review]
```

**Confirm a new vision before marketing starts.** If the project has no `VISION.md`, Vision and Scope drafts it at the project root. The agent shows the proposed audience, purpose, scope and assumptions in a confirmation popup. In a text-only host, it asks in chat. It waits for your answer and asks again after revisions. An existing approved vision needs no new confirmation. Reviews and file restrictions keep new drafts in chat when the agent cannot edit `VISION.md`.

In a workspace, the parent vision sets shared boundaries. The package vision supplies the specific promise. If a library offers several independent utilities, the opening explains their common purpose. A concrete example then shows how to use one of them.

**The writing should still sound like you.** The [voice and tone guide](references/voice.md) keeps the lines you would say to a colleague. It asks a practical question about the rest. Can a reader tell what happens if they change one input? See [five README examples and the research behind the guide](RESEARCH.md#write-like-the-person-who-built-it).

**A full pass updates GitHub.** The [GitHub guide](references/github.md) covers the [CLI description and topic options](https://cli.github.com/manual/gh_repo_edit), [topic limits](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/classifying-your-repository-with-topics) and the [social preview upload](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/customizing-your-repositorys-social-media-preview). Ask for a local-only pass to keep GitHub unchanged. The agent leaves commits, releases and npm publication to you.

[Topic discovery](references/github.md#discover-and-rank-topics) starts with the same research as npm keywords. The agent checks neighboring repositories and uses all 20 GitHub topics when they cover distinct, supported searches. Existing topics count toward the limit. The agent reports unused capacity and preserves current topics unless you request replacements.

## What would someone send to a colleague?

> Build a local GitHub Pages showcase for Timbers. Let me play with the flags. Leave publication to me.

Imagine two flags flying over a ship. Set `c` to `src` and `cwd` to `dist`. Pick the harbor you think the ship will enter. Now run the example. The ship sails to `src`. Lower the short flag and try again. This time it sails to `dist`.

You can send a teammate straight to that puzzle. They can see the returned object and copy the call. Someone debugging a build can skip the voyage and go straight to the rule. That’s the [standard for a project site](references/showcase.md).

[Visionairy’s own showcase](https://3rd-eden.github.io/visionairy/) follows a different question. The test passed. Why did searching for a package install it? Follow that one mistake through the skills. For another project, the best thing to share might be a live reference manual, a field guide or a single experiment. The agent has to find the idea in your project.

A full pass reviews an existing site first. If you have none, the agent asks once about a dedicated GitHub Pages site. You can decline and still get the campaign. If you accept, you get a working preview. The agent checks it on desktop and mobile, including the path straight to the example.

**Publishing is a separate choice.** [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) can serve a public site even from a private repository. Check the [publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) before going live. After an authorized deployment the agent verifies the public site and connects it to the README, GitHub About, npm homepage and campaign where permitted.

## What would make you stop scrolling?

> Make a launch thread for Timbers. Keep the pirate joke. Give me the posts and media for review.

A ship raises a flag marked `c`. A second flag goes up with `cwd` and the same value. The first flag stays up. Now give the flags different destinations. With `{ cwd: 'dist', c: 'src' }`, which folder does your build get if it reads the returned `cwd`? Timbers 1.0.0 gives it `src`. The [second example](RESEARCH.md#direct-check-3-the-first-example-in-timbers) shows why you might want to catch that conflict first.

A [launch thread](references/campaign.md) puts both finished videos in one sequence. The next replies use two images to show other examples and a limit. The last one gives readers a way to try it. You get the copy, the files and the order to post them in. The [video guide](references/video.md) covers the local renderer, sound, captions and playback checks. Ask for copy alone to skip production.

> We ship on 26 March at 10:00 Amsterdam time. Draft the launch campaign for X. Keep the opening tweet we already wrote.

A full pass gives you five standalone posts with the same media and a complete article. The second post lands two days after the first. On day four, show where a choice matters. On day six, plan to publish the article an hour before sharing it. On day eight, ask readers where they got stuck. Without a launch date the calendar starts on day zero. See [the launch we studied](RESEARCH.md#give-people-something-worth-sharing) and the [campaign checks](evals/README.md#campaign).

### Did it go viral?

A beautiful site can still fail its launch. Before you publish, agree on what would count as people passing the work on, how far it should travel and when to check. If the result falls short, the agent reports a failed launch and identifies a change to test. If the evidence is missing, the outcome stays open. See [how to judge reach](references/campaign.md#did-it-go-viral) and [the site checks](evals/README.md#project-sites-and-reach).

### Can it run while I’m away?

> Set up a weekly draft task. When we publish a new version, make one post and a video. Save them for review. Skip weeks without a release.

The agent checks whether your scheduler can read the release and save the video where you can open it. A second run for the same version skips the finished draft. A [scheduled task in Codex](https://developers.openai.com/codex/app/automations/), a [persistent Claude task](https://code.claude.com/docs/en/scheduled-tasks) or cron can start the work. Check which machine needs to stay on.

**You decide what goes live.** A draft request leaves the scheduler alone. A scheduled draft stays private. For automatic delivery, specify the account, posts and times. The [automation guide](references/automation.md) uses your connected publishing service. For X, check [automation rules](https://help.x.com/en/rules-and-policies/x-automation), [media upload](https://docs.x.com/x-api/media/quickstart/media-upload-chunked) and [post creation](https://docs.x.com/x-api/posts/create-post). If the service loses the receipt, the agent checks what went live before it sends another reply.

## Where this fits

For a smaller job, ask for a README review, a metadata update or a [visual demonstration](references/presentation.md#visuals). A review leaves files and settings unchanged.

The [visual identity guide](references/visual-identity.md) explains how to [develop an original direction](references/visual-identity.md#develop-an-original-direction), [identify what readers may misunderstand](references/visual-identity.md#decide-what-needs-a-picture) and [carry the story beyond the quick start](references/visual-identity.md#plan-the-scroll). The project supplies the ideas. The skill supplies questions to test them.

The [keyword discovery guide](references/keywords.md) covers alternate names such as `deps` and `dependencies`, compatible tools and the problem a user wants to solve. [npm's manifest documentation](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#keywords) gives no maximum keyword count. For example, [skills 1.11.0](https://registry.npmjs.org/skills/1.11.0) lists 83 keywords. Choose terms by relevance and search coverage.

The [research notes](RESEARCH.md#research-findings) cover discovery, package status, presentation and how to test the result. They include [a comparison of seven npm packages](RESEARCH.md#direct-check-1-search-by-name-and-by-task) and [what agent-packages extracts from Markdown](RESEARCH.md#direct-check-2-what-a-package-search-agent-can-read).

When you split a package, [Planning Agent Work](../planning-agent-work/README.md) can assign the public README and npm description to Project Marketing. [Executing Agent Work](../executing-agent-work/README.md) checks that assignment again before writing. You can get just those two pieces without starting a launch campaign.

[Vision and Scope](../vision-and-scope/README.md) defines the purpose. [Project Naming](../project-naming/README.md) chooses the name. [Synthetic developer testing](../synthetic-developer-testing/README.md) checks whether developers can complete a technical task. Project Marketing keeps the public API intact. It can flag adoption problems for [Writing Code](../writing-code/README.md).

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
