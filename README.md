# Visionairy

[![Visionairy — Put your vision into AI.](docs/images/visionairy.jpg)](https://3rd-eden.github.io/visionairy/)

We put **ai** in Visionairy so you can put **your vision into AI**.

## Everything starts with a vision

One engineer with a vision will out-innovate a product team without one.

Now give that engineer a team of coding agents. How do they build what
you have in mind if the vision stays in your head?

I can spend an afternoon with one agent working out why a decision
belongs in the application. Tomorrow a second agent builds it into the
library. A third documents it as a feature. All the tests pass.

That’s why I wrote these skills. They help me put the decision and the
reason for it in `VISION.md`. The next agent can read both before it
writes a line of code.

I named this project after the skill I used to call Visionairy.
Today it’s [Vision and Scope](skills/vision-and-scope/README.md).
It helps me put the vision into words. That vision is the red thread
that connects every skill to the outcome I want.

[Follow the red thread in The Hunt for the Flying Dutchman](https://3rd-eden.github.io/visionairy/).

## How I start a project

I explain what we’re building, who it’s for and where I want the project
to stop. Vision and Scope helps me work through the questions I haven’t
answered yet. We record those decisions in `VISION.md`.

Then we play around with names using [Project Naming](skills/project-naming/README.md).
By then we know enough about the project to tell whether a name fits.
There’s still plenty of room for a bad pun.

Once we have a name, we start building. I want the next agent to know
what we decided, even if it missed every one of those conversations.

[Install the full set](#install-the-full-skill-set) · [Browse the skills](#the-skills) · [Make them your own](skills/README.md#make-them-your-own) · [Try a fresh session](#what-survives-a-new-session)

## From vision to working software

Here’s one way the skills work together. Suppose we’re building a library.
What should a developer be able to do with it? Follow the yarn from that
decision in `VISION.md` to someone trying the example in the README.

<details open>
<summary>Follow the red thread from the first decision to the first API call</summary>

<a href="docs/images/red-thread.png">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/red-thread.png">
    <img src="docs/images/red-thread.gif" alt="Vision and Scope records a decision in VISION.md. The yarn links Project Naming and Build or Reuse to Writing Code and Project Marketing. Synthetic Developer Testing finds an awkward API. Writing Code revises it and the developer tries again.">
  </picture>
</a>

</details>

[Open the still diagram](docs/images/red-thread.png) · [Watch the animation](docs/images/red-thread.gif)

Here’s why I care about the arrows going back. If the example leaves out
a required step, [Project Marketing](skills/project-marketing/README.md)
can fix the README. If every developer has to write the same ten lines
of setup, I want [Writing Code](skills/writing-code/README.md) to take
another look at the API. Then we try the same task again.

## Install the full skill set

You’ll need Git, npm, Node.js 22.20 or later and an agent that supports
[Agent Skills](https://agentskills.io/). Review the skills before you install
them. They run with your agent’s permissions. The full set includes
[skills in progress](#try-a-skill-in-progress).

### Choose the paths Codex sees

When [Codex leaves descriptions out](https://learn.chatgpt.com/docs/build-skills#skill-descriptions-in-codex-cli),
the agent still gets each skill’s name and file path. Say you want a
regression test for a bug you just fixed. Under `.agents/skills/`, give
the skill a task folder. You can still type `$writing-tests`.

```text
regression-tests/writing-tests/SKILL.md
```

Start [guided setup](packages/onboard/README.md) in your project.

```sh
npx @visionairy/onboard
```

Starting with version 0.1.2, setup uses Git to read the latest skills
from [`main`](https://github.com/3rd-Eden/visionairy/tree/main/skills)
on GitHub. The preview and installation use the same commit in one
interactive session. Version 0.1.1 uses the files in the npm package.

Press **Enter** to install all skills. To see the names and paths
first, press **p** and then **Tab**. Press **Esc** to return.
To try the example above, press **/**, type `coverage` and press
**Enter**. Press **f** and type
`regression-tests`. The Codex preview changes as you type. Press
**Enter** to review your selection.

Press **a** to read the `AGENTS.md` that
[Agent Setup](skills/agent-setup/README.md) proposes. Its table links to
the installed files. Setup keeps existing instructions you wrote.
Start a new session in your project after setup.

Run the command again to update your selection. Add `--all` to
include new skills. Keep `.visionairy/skills.json` with the installed files
so the next run can recognize your folders and protect local edits.
For scripts and custom tools, use [`@visionairy/skills`](skills/README.md).

### Install from GitHub with the skills CLI

Run this from your project directory. Keep the quotes around `*` so the
[installer](https://github.com/vercel-labs/skills) selects every skill.
Choose the agents you use when prompted. This route uses the skill names
as folders. Use one installer per project to avoid duplicate skills.

```sh
npx skills add 3rd-Eden/visionairy \
  --skill '*'
```

Run the same command again to pick up new skills. Some skills need
[additional tools](skills/skill-authoring/README.md#check-the-result) or
[provider access](skills/use-subscriptions/README.md#setup) before you
can run them.

### Check generated instructions in CI

Pin the Agent Setup skill to the release or commit you reviewed. From the
consumer project root, use the directory from the `agent-setup` link in
`AGENTS.md`. This example uses the default task folder. For a flat install,
use `./.agents/skills/agent-setup`. Commit the generated
`.visionairy/agents.json` alongside `AGENTS.md`.

```sh
dir=.agents/skills/create-agents-md
setup=$dir/agent-setup/scripts
node "$setup/maintain.mjs" --check
```

The check exits 0 for current instructions, 1 for repairable drift and 2
for a conflict or invalid input. It writes nothing. Use the same pinned
release locally to preview a repair, then explicitly apply it after review.

```sh
node "$setup/maintain.mjs" --repair
node "$setup/maintain.mjs" --repair --apply
node "$setup/maintain.mjs" --check
```

A new pinned release can change generated routes and guidance. Until you
update the pin, changes in newer releases are invisible to this check.
Local edits and measured guidance can require owner review. See
[maintenance](skills/agent-setup/references/maintenance.md) for host inputs,
conflicts and recovery. Live agent behavior requires separate evaluations.

### Install as a plugin

If you use Codex, Claude Code or Grok Build across projects, you can install
the full set as a plugin in each host. The commands below add the marketplace
and install Visionairy for your user account. Review the skills first. They
run with your agent’s permissions.

**Codex**

```sh
codex plugin marketplace add \
  3rd-Eden/visionairy
codex plugin add \
  visionairy@visionairy-plugins
```

**Claude Code**

```sh
claude plugin marketplace add \
  3rd-Eden/visionairy
claude plugin install \
  visionairy@visionairy-plugins
```

**Grok Build**

Grok’s `--trust` flag skips the confirmation prompt. Use it after you review
the source.

```sh
grok plugin marketplace add \
  3rd-Eden/visionairy
grok plugin install visionairy --trust
```

If several marketplaces offer `visionairy`, use the qualified name that
Grok prints. Start a new session to see the installed skills. The host may
show a `visionairy` prefix beside each skill name.

Once the skills appear, [try the vision prompt](#give-your-agents-the-same-starting-point).
Your agent should ask you to resolve gaps in the project’s scope before it
writes `VISION.md`.

### Install with APM

To give your team the same revision of the skills in a project, use
[Microsoft Agent Package Manager](https://microsoft.github.io/apm/). Install
the [APM CLI](https://microsoft.github.io/apm/getting-started/installation/),
then run this from your project directory to install for Codex.

```sh
apm install 3rd-Eden/visionairy \
  --target codex
```

Use `--target claude` or `--target grok-build` for those hosts. APM writes
its manifest and lockfile in your project. Commit them to share the same
revision with your team. APM can install Claude’s copy as a native plugin.
Trust the project in Claude and start the session at the project root to
load that plugin. For worktrees or noninteractive Claude sessions, set
`skills: ["*"]` on the dependency in `apm.yml` to deploy the skills to
`.claude/skills/`.
See [APM’s target guide](https://microsoft.github.io/apm/consumer/choose-harnesses/)
for the files each target uses.

### Try a skill in progress

I want to hear where a skill falls short while we’re still writing it.
If you already have the full set, check what’s available on GitHub.

```sh
npx skills add 3rd-Eden/visionairy --list
```

To try one of those skills in a test project, replace `NAME` with its
name from the list.

```sh
npx skills add 3rd-Eden/visionairy --skill NAME
```

For changes that only exist locally, use the path to your Visionairy
checkout. For example, run this from the test project to try
[Use Subscriptions](skills/use-subscriptions/README.md).

```sh
npx skills add /path/to/visionairy --skill use-subscriptions
```

Try the request in the skill’s README in a fresh session. Where did you
have to step in? [Show us the request and what happened](CONTRIBUTING.md#give-feedback-on-a-skill).
A skill that took over when you expected it to stay out of the way
is worth reporting too.

## Give your agents the same starting point

Tell your agent about your project. Bring an RFC if you have one.
For an existing codebase, try this.

> Use `vision-and-scope` to establish our project vision. Read the README,
> the public API and the tests. Where do they disagree about what we
> should own? Ask me about those decisions before you write VISION.md.

Review the result. **`VISION.md` records what we decided.**
**`AGENTS.md` tells each agent how to use those decisions.** If we change
who owns a responsibility, I want to update that decision in one place.

If guided setup already created `AGENTS.md`, run it again after you save
`VISION.md` to add the link. If you have no `AGENTS.md`, ask your agent.

> Set up AGENTS.md for this repo.

[Agent Setup](skills/agent-setup/README.md) writes a link to the vision
and a table that tells agents which installed skill to read for each
kind of request. This works even when an editor hides skill descriptions.

The same file sets [when an agent should interrupt you](skills/agent-setup/README.md#what-needs-my-attention).
If you read English as a second language, have dyslexia or need time
to focus, you can ask for fewer updates without explaining why.
Keep decisions and failed checks visible. Open the evidence when
you need it.

For each additional line, try the task without it, with it and after removal. Did even one
agent make fewer mistakes or save work? Keep that gain for the people
who use that setup. A teammate whose editor already shows every skill
description can still preserve a route that helps someone else.

## What survives a new session?

Suppose we’ve decided that our project finds dependencies. The
application that uses it installs them. Now I close the chat.

Tomorrow I ask another agent to fix npm search. Before it touches the
code, I want to know what it thinks “fix search” means.

<a href="docs/images/fresh-session.png">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/fresh-session.png">
    <img src="docs/images/fresh-session.gif" alt="VISION.md leaves installation to the host. AGENTS.md tells the next agent to check ownership. In a new session the agent fixes search and leaves installation alone.">
  </picture>
</a>

Try this in a fresh session with the next change you actually want.

> Before you write any code, show me how a developer would use this.
> Which part do we own? What should we leave to the application?

That’s the first test of [our own vision](VISION.md). Can the next
agent explain a decision I made yesterday without me having to make
it all over again?

## The tests pass. Did we build the right thing?

The search test checks that the first result is the package I asked for.
It passes. Then I look at the diff. Why did a search change my
`package.json`?

<a href="docs/images/verify.png">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/verify.png">
    <img src="docs/images/verify.gif" alt="Search returns the right package but also changes package.json. Compare the manifest before and after the call. After the fix, search returns the same match and the manifest stays unchanged.">
  </picture>
</a>

I’d keep the assertion about the result and add another to the same test.
Call the public API in a throwaway project. Compare the manifest before
and after the call. The decision that the host owns installation just
became something we can verify on every change.

I also want to know why we added a dependency for something the runtime
already does, or why a fix to npm search touched the GitHub adapter.
I want my agents to ask those questions while they work.

## The skills

Start with the decision you need to make. These responsibilities overlap.
I want to verify a design before we build it and check the example again
when we change the API.

| Skill or guide | What I want to know |
| :---: | --- |
| [<img src="skills/vision-and-scope/assets/mascot.png" width="56" alt=""><br>Vision and Scope](skills/vision-and-scope/README.md) | **Establish the vision**<br>Who are we building this for, and where does our responsibility end? |
| [<img src="skills/agent-setup/assets/mascot.png" width="56" alt=""><br>Agent Setup](skills/agent-setup/README.md) | **Set up the agents** · [In progress](#try-a-skill-in-progress)<br>How will our first AGENTS.md connect agents to our vision, skills and project rules? |
| [<img src="skills/instruction-retro/assets/mascot.png" width="56" alt=""><br>Instruction Retro](skills/instruction-retro/README.md) | **Review the instructions** · [In progress](#try-a-skill-in-progress)<br>Which lines in AGENTS.md prevent a mistake or save a fresh agent work? |
| [<img src="skills/project-naming/assets/mascot.png" width="56" alt=""><br>Project Naming](skills/project-naming/README.md) | **Define the project**<br>Which names fit the story, are easy to spell and pass the unscoped npm check? |
| [<img src="skills/build-or-reuse/assets/mascot.png" width="56" alt=""><br>Build or Reuse](skills/build-or-reuse/README.md) | **Define the project**<br>Which business rule justifies keeping this code? |
| [<img src="skills/planning-agent-work/assets/mascot.png" width="56" alt=""><br>Planning Agent Work](skills/planning-agent-work/README.md) | **Plan the work**<br>Which skills, decisions and checks will a fresh worker need? |
| [<img src="skills/walkthrough/assets/mascot.png" width="56" alt=""><br>Walkthrough](skills/walkthrough/README.md) | **Review a design decision**<br>What changes for the user if we choose the other option? |
| [<img src="skills/writing-code/assets/mascot.png" width="56" alt=""><br>Writing Code](skills/writing-code/README.md) | **Build**<br>How small can the first call be? What happens when I change one requirement? |
| [<img src="skills/reversible-codemods/assets/mascot.png" width="56" alt=""><br>Reversible Codemods](skills/reversible-codemods/README.md) | **Build** · Manual only · [In progress](#try-a-skill-in-progress)<br>Can a codemod upgrade my callers and change them back without losing source or behavior? |
| [<img src="skills/writing-tests/assets/mascot.png" width="56" alt=""><br>Writing Tests](skills/writing-tests/README.md) | **Verify**<br>Which bug could we still ship with all our tests passing? |
| [<img src="skills/verifying-agent-work/assets/mascot.png" width="56" alt=""><br>Verifying Agent Work](skills/verifying-agent-work/README.md) | **Verify**<br>Does the build meet each promise, do the tests cover it and did workers use the required skills? |
| [<img src="skills/research-isolation/assets/mascot.png" width="56" alt=""><br>Research Isolation](skills/research-isolation/README.md) | **Verify**<br>Would we reach the same conclusion if we hadn't already picked a winner? |
| [<img src="skills/adversarial/assets/mascot.png" width="56" alt=""><br>Adversarial](skills/adversarial/README.md) | **Verify**<br>Where does another model think this change will break? |
| [<img src="skills/synthetic-developer-testing/assets/mascot.png" width="56" alt=""><br>Synthetic Developer Testing](skills/synthetic-developer-testing/README.md) | **Verify**<br>What did a developer have to work around, even when the example passed? |
| [<img src="skills/project-marketing/assets/mascot.png" width="56" alt=""><br>Project Marketing](skills/project-marketing/README.md) | **Explain**<br>What could a developer try on the project site, learn from the README and share with a colleague? |
| [<img src="skills/executing-agent-work/assets/mascot.png" width="56" alt=""><br>Executing Agent Work](skills/executing-agent-work/README.md) | **Orchestrate**<br>Which assignments can start, which skills apply and what can we reuse? |
| [<img src="skills/use-subscriptions/assets/mascot.png" width="56" alt=""><br>Use Subscriptions](skills/use-subscriptions/README.md) | **Orchestrate** · [In progress](#try-a-skill-in-progress)<br>Which subscription in my Gezellig route can take this task? |
| [<img src="skills/draft-and-judge/assets/mascot.png" width="56" alt=""><br>Draft and Judge](skills/draft-and-judge/README.md) | **Orchestrate**<br>What would a third provider keep from two independent solutions? |
| [<img src="skills/skill-authoring/assets/mascot.png" width="56" alt=""><br>Skill Authoring](skills/skill-authoring/README.md) | **Improve the setup**<br>How do I teach a skill the correction I keep making? |
| [<img src="skills/writing-agent-evals/assets/mascot.png" width="56" alt=""><br>Writing Agent Evals](skills/writing-agent-evals/README.md) | **Improve the setup**<br>Does a fresh agent know when to use that skill and when to leave it alone? |

Check what you can share before sending project material to another provider.

## How do I know the setup works?

If I keep making the same correction, I want to fix the setup.
First I need to know where it went wrong.

| [<img src="skills/vision-and-scope/assets/mascot.png" width="92" alt=""><br>Vision and Scope](skills/vision-and-scope/README.md) | [<img src="skills/skill-authoring/assets/mascot.png" width="92" alt=""><br>Skill Authoring](skills/skill-authoring/README.md) | [<img src="skills/writing-agent-evals/assets/mascot.png" width="92" alt=""><br>Writing Agent Evals](skills/writing-agent-evals/README.md) |
| :---: | :---: | :---: |
| Are we clear about what we own? | Can the agent apply the decision? | Does it work in a fresh session? |

We ran into this ourselves. We asked an agent to update Vision and Scope.
It gave the skill the job of writing `AGENTS.md` too. I can agree on
what we’re building today and set up my agents next week.
Those are two requests. We wanted the agent to recognize both.

Each skill now has its own `VISION.md`. [Vision and Scope](skills/vision-and-scope/VISION.md)
records what a project owns. [Agent Setup](skills/agent-setup/VISION.md)
links to the vision, routes requests to skills and tests additional rules.
[Instruction Retro](skills/instruction-retro/VISION.md)
uses those results when a correction calls for another review.
When you use the skills, your project’s vision still guides the work.

<a href="docs/images/skill-trials.png">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/skill-trials.png">
    <img src="docs/images/skill-trials.gif" alt="Skill Authoring passed six of eight trials before the revision and all eight after it. Both gains involved Vision and Scope.">
  </picture>
</a>

We changed how [Skill Authoring](skills/skill-authoring/README.md#what-changed-in-our-own-setup)
decides when to split the work. We also required the author to run the
skills it delivered. In [eight matched trials](skills/skill-authoring/evals/iteration-results.md#matched-comparison),
the pass count went from six to eight. Median time went from 105 to 178 seconds.

That’s what I want from this setup. I want to explain the project to
one agent and see those decisions in the work of the next one.

## Project status

Try [Agent Setup](skills/agent-setup/README.md) on a project without
an AGENTS.md. Use [Instruction Retro](skills/instruction-retro/README.md)
for a correction you keep making. [Tell us where you had to step in](CONTRIBUTING.md#give-feedback-on-a-skill).
[Try a skill in progress](#try-a-skill-in-progress)
as soon as it has a `SKILL.md`. Some directories in [skills/](skills/)
contain only design notes.

Visionairy is available under the [MIT License](LICENSE). Install the skills
from this repository. The root npm manifest is for development tools.

[Contributing](CONTRIBUTING.md) covers the test suite, how to reproduce
the evaluations and where to find the failed attempts.

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
