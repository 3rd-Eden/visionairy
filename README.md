# Visionairy

[![Visionairy — Agent skills. One shared vision.](docs/images/header.jpg)](docs/images/mascot.png)

**I believe that an agentic setup is the most important part of a project.**

## Everything starts with a vision

One engineer with a vision will out-innovate a product team without one.

Now give that engineer a team of agents.

I can spend an afternoon with one agent working out why a decision
belongs in the application. Tomorrow a second agent builds it into the
library. A third documents it as a feature. All the tests pass.

How often do I have to explain what we’re building?

I named this project after [Visionairy](skills/visionairy/README.md),
the skill that helps me put the vision into words. That vision is the
red thread that connects every skill to the outcome I want. When I can
trust the next agent to pick up where we left off, I can get on with
building, shipping and iterating.

## How I start a project

I explain what we’re building, who it’s for and where I want the project
to stop. Visionairy helps me work through the questions I haven’t answered
yet. We record those decisions in `VISION.md`.

Then we play around with names using [Project Naming](skills/project-naming/README.md).
By then we know enough about the project to tell whether a name fits.
There’s still plenty of room for a bad pun.

Once we have a name, we start building. I want the next agent to know
what we decided, even if it missed every one of those conversations.

[Install the full set](#install-the-full-skill-set) · [Browse the skills](#the-skills) · [Make them your own](skills/README.md) · [Try a fresh session](#what-survives-a-new-session)

## From vision to working software

Here’s one way the skills work together. Suppose we’re building a library.
What should a developer be able to do with it? Follow the yarn from that
decision in `VISION.md` to someone trying the example in the README.

<details open>
<summary>Follow the red thread from the first decision to the first API call</summary>

<a href="docs/images/red-thread.png">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/red-thread.png">
    <img src="docs/images/red-thread.gif" alt="The mascot’s yarn carries the vision from VISION.md through Project Naming and Project Glue to Writing Code and Project Marketing. Synthetic Developer Testing finds an awkward API. Writing Code revises it and the developer tries again.">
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

Install the whole set in your project, including [skills in progress](#try-a-skill-in-progress).
The work determines which skills an agent uses at any given time.

You’ll need Git, npm, Node.js 22.20 or later and an agent that supports
[Agent Skills](https://agentskills.io/). Review the skills before you install
them. They run with your agent’s permissions.

Run this from your project directory. Keep the quotes around `*` so the
[installer](https://github.com/vercel-labs/skills) selects every skill.
Choose the agents you use when prompted.

```sh
npx skills add 3rd-Eden/visionairy \
  --skill '*'
```

Run the same command again to pick up new skills. Some skills need
[additional tools](skills/agent-skills/README.md#check-the-result) or
[provider access](skills/use-subscriptions/README.md#setup) before you
can run them.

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

> Use Visionairy to establish our project vision. Read the README,
> the public API and the tests. Where do they disagree about what we
> should own? Ask me about those decisions before you write VISION.md.

Review the result. **`VISION.md` records what we decided.**
**`AGENTS.md` tells each agent how to use those decisions.** When you
generate project instructions, point back to the vision. If we change
who owns a responsibility, I want to update that decision in one place.

Here’s the instruction I’d put in `AGENTS.md`.

> Read VISION.md before you plan, implement, review or explain a change.
> Do only the work I requested. If we’d have to take on a new responsibility
> or reverse a decision, tell me what would change and ask first.

Keep both files in version control. The skills supply the instructions
for each task. When you delegate work, give the next agent the relevant
decisions too.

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
| [<img src="skills/visionairy/assets/mascot.png" width="56" alt=""><br>Visionairy](skills/visionairy/README.md) | **Establish the vision**<br>Who are we building this for, and where does our responsibility end? |
| [Agent instructions](#give-your-agents-the-same-starting-point) | **Set up the agents**<br>How will a fresh agent know which decisions to check before it starts? |
| [<img src="skills/project-naming/assets/mascot.png" width="56" alt=""><br>Project Naming](skills/project-naming/README.md) | **Define the project**<br>Which names fit the story, are easy to spell and pass the unscoped npm check? |
| [<img src="skills/project-glue/assets/mascot.png" width="56" alt=""><br>Project Glue](skills/project-glue/README.md) | **Define the project**<br>Which business rule justifies keeping this code? |
| [<img src="skills/planning-agent-work/assets/mascot.png" width="56" alt=""><br>Planning Agent Work](skills/planning-agent-work/README.md) | **Plan the work**<br>Which skills, decisions and checks will a fresh worker need? |
| [<img src="skills/writing-code/assets/mascot.png" width="56" alt=""><br>Writing Code](skills/writing-code/README.md) | **Build**<br>How small can the first call be? What happens when I change one requirement? |
| [<img src="skills/writing-tests/assets/mascot.png" width="56" alt=""><br>Writing Tests](skills/writing-tests/README.md) | **Verify**<br>Which bug could we still ship with all our tests passing? |
| [<img src="skills/verifying-agent-work/assets/mascot.png" width="56" alt=""><br>Verifying Agent Work](skills/verifying-agent-work/README.md) | **Verify**<br>Does the build meet each promise, do the tests cover it and did workers use the required skills? |
| [<img src="skills/research-isolation/assets/mascot.png" width="56" alt=""><br>Research Isolation](skills/research-isolation/README.md) | **Verify**<br>Would we reach the same conclusion if we hadn't already picked a winner? |
| [<img src="skills/adversarial/assets/mascot.png" width="56" alt=""><br>Adversarial](skills/adversarial/README.md) | **Verify**<br>Where does another model think this change will break? |
| [<img src="skills/synthetic-developer-testing/assets/mascot.png" width="56" alt=""><br>Synthetic Developer Testing](skills/synthetic-developer-testing/README.md) | **Verify**<br>What did a developer have to work around, even when the example passed? |
| [<img src="skills/project-marketing/assets/mascot.png" width="56" alt=""><br>Project Marketing](skills/project-marketing/README.md) | **Explain**<br>How could a command or a result help someone find and try this project? |
| [<img src="skills/executing-agent-work/assets/mascot.png" width="56" alt=""><br>Executing Agent Work](skills/executing-agent-work/README.md) | **Orchestrate**<br>Which assignments can start, which skills apply and what can we reuse? |
| [<img src="skills/use-subscriptions/assets/mascot.png" width="56" alt=""><br>Use Subscriptions](skills/use-subscriptions/README.md) | **Orchestrate** · [In progress](#try-a-skill-in-progress)<br>Which plan has enough spare quota to give this task to another agent? |
| [<img src="skills/red-alert/assets/mascot.png" width="56" alt=""><br>Red Alert](skills/red-alert/README.md) | **Orchestrate**<br>What would a third provider keep from two independent solutions? |
| [<img src="skills/agent-skills/assets/mascot.png" width="56" alt=""><br>Agent Skills](skills/agent-skills/README.md) | **Improve the setup**<br>How do I teach a skill the correction I keep making? |
| [<img src="skills/writing-agent-evals/assets/mascot.png" width="56" alt=""><br>Writing Agent Evals](skills/writing-agent-evals/README.md) | **Improve the setup**<br>Does a fresh agent know when to use that skill and when to leave it alone? |

Check what you can share before sending project material to another provider.

## How do I know the setup works?

If I keep making the same correction, I want to fix the setup.
First I need to know where it went wrong.

| [<img src="skills/visionairy/assets/mascot.png" width="92" alt=""><br>Visionairy](skills/visionairy/README.md) | [<img src="skills/agent-skills/assets/mascot.png" width="92" alt=""><br>Agent Skills](skills/agent-skills/README.md) | [<img src="skills/writing-agent-evals/assets/mascot.png" width="92" alt=""><br>Writing Agent Evals](skills/writing-agent-evals/README.md) |
| :---: | :---: | :---: |
| Are we clear about what we own? | Can the agent apply the decision? | Does it work in a fresh session? |

We ran into this with Visionairy itself. We asked an agent to update
the skill. It gave Visionairy the job of writing `AGENTS.md` too. I can
agree on what we’re building today and set up my agents next week.
Those are two requests. We wanted the agent to recognize both.

<a href="docs/images/skill-trials.png">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/images/skill-trials.png">
    <img src="docs/images/skill-trials.gif" alt="The original Agent Skills instructions passed six of eight trials. The revision passed all eight. Both gains involved Visionairy.">
  </picture>
</a>

We changed how [Agent Skills](skills/agent-skills/README.md#what-changed-in-our-own-setup)
decides when to split the work. We also required the author to run the
skills it delivered. In [eight matched trials](skills/agent-skills/evals/iteration-results.md#matched-comparison),
the pass count went from six to eight. Median time went from 105 to 178 seconds.

That’s what I want from this setup. I want to explain the project to
one agent and see those decisions in the work of the next one.

## Project status

We’re working on agent instruction generation and more ways to verify
changes against the project vision. [Try a skill in progress](#try-a-skill-in-progress)
as soon as it has a `SKILL.md`. Some directories in [skills/](skills/)
contain only design notes.

Visionairy is available under the [MIT License](LICENSE). Install the skills
from this repository. The root npm manifest is for development tools.

[Contributing](CONTRIBUTING.md) covers the test suite, how to reproduce
the evaluations and where to find the failed attempts.
