# @visionairy/skills

Put the words your team uses in the paths Codex sees. A request for a
regression test can lead to `regression-tests/writing-tests/SKILL.md`.
You can still invoke `$writing-tests`.

[Guided setup](https://github.com/3rd-Eden/visionairy#choose-the-paths-codex-sees) · [Install from JavaScript](#install-from-javascript) · [Make them your own](#make-them-your-own)

## Choose the folder

Use Git, npm and Node.js 22.20 or later. Each run reads the latest skills
from [`main`](https://github.com/3rd-Eden/visionairy/tree/main/skills) on
GitHub. If Git cannot read the collection, the installer leaves your
project unchanged. Review the skills before use. They run with your
agent’s permissions. Preview the change from your project.

```sh
npx @visionairy/skills --dry-run \
  --skill writing-tests --folder \
  writing-tests=regression-tests
```

Replace `--dry-run` with `--yes` to install the skill. The command writes
`.agents/skills/regression-tests/writing-tests/SKILL.md` and the files
the skill needs. It leaves project instructions alone. To create or
update links in a generated `AGENTS.md`, use `@visionairy/onboard`.

Each skill proposes a task folder in its frontmatter. For example, the
default for Writing Tests is `metadata.visionairy-folder` set to
`check-regressions-and-coverage`. The extra directory keeps the actual
[skill name](https://agentskills.io/specification#name-field) equal to the
directory that holds `SKILL.md`.

- Run `npx @visionairy/skills --list` to see the defaults. Repeat `--skill`
  or `--folder` to choose more than one. Use 1–64 lowercase letters or
  digits with single internal hyphens. Avoid skill names and device names.
- Use `--flat` for hosts that need `.agents/skills/<name>/SKILL.md`.
  Use `--agent claude-code` for `.claude/skills/<name>/SKILL.md`.
  If all installed skills use a flat layout, new skills do too.
- Start with all skills or choose a few. Later runs use the selection
  and paths in `.visionairy/skills.json`. Pass `--all` to include new skills.
  Changing a folder moves the managed files. Your own files stay in place.
- Check `revision` in the `--json` output for the commit used by this run.
  The record for each skill saves the commit that last wrote its files.
  Each separate command checks Git again, even after a dry run.
- The installer stops at a conflicting edit, link or existing copy from
  another installer. Keep a copy of your edits before you restore a
  managed file. Use `--dry-run` to check the result.

## Install from JavaScript

Run `npm install @visionairy/skills`. Run this
module from the project where you want the skill.

```js
import { install } from '@visionairy/skills';

const result = await install({
  skills: ['writing-tests'],
  folders: {
    'writing-tests': 'regression-tests'
  }
});

console.log(result.skills[0].path);
```

It prints `.agents/skills/regression-tests/writing-tests`. Pass `cwd`
for another project, `dryRun: true` for a preview or `instructions: true`
to include project instructions. Add `includeMarkdown: true` to see the
proposed `AGENTS.md` in `result.markdown` when it changes. Pass a dry run
as `reviewed` on the next call to stop if the Git commit, proposed actions,
paths or reviewed text change.

Use `list()` for the default names, tasks, descriptions and folders.
In TypeScript, pass the `name` from that list to select a skill added
since your installer release.
For a picker, pass `includeCatalog: true` with `dryRun: true`. Each
entry in `result.catalog` uses the project's saved folder or your
override, even if you have yet to select that skill.
`skillPath(entry, result.agent)` returns its project directory.

## Make them your own

![The red yarn mascot shares a card from its collection. The yellow one draws a star in the eye on its own copy.](https://raw.githubusercontent.com/3rd-Eden/visionairy/main/docs/images/make-it-yours.jpg)

I’ve been hoarding these skills for way too long. At some point I figured,
well, I find this stuff incredibly useful. Maybe somebody else does too.

And yes, you’re more than welcome to [install the whole lot](https://github.com/3rd-Eden/visionairy#install-the-full-skill-set)
and use them as is. But I wrote [these skills](https://github.com/3rd-Eden/visionairy#the-skills)
around the way **I** work. I have absolutely no idea how *you* work.

I’d be just as happy if you spent an afternoon going through this repo,
didn’t install a single skill and went back to your agent with a prompt
like this.

> Hey Bozo, have a look at https://github.com/3rd-Eden/visionairy.
> I really like what they’re doing here. You’ve seen how I work. What
> could we learn from this? What would you do differently for me?
> Let’s start building our own collection.

That’s why I open source things.

### “I like the bit where you test the skills.”

Great. Take that bit.

[Skill Authoring](https://github.com/3rd-Eden/visionairy/blob/main/skills/skill-authoring/README.md) is how I get my agents to write
skills. It uses [Vision and Scope](https://github.com/3rd-Eden/visionairy/blob/main/skills/vision-and-scope/README.md) to give each skill
its own `VISION.md`. [Writing Agent Evals](https://github.com/3rd-Eden/visionairy/blob/main/skills/writing-agent-evals/README.md) is how I get
them to automatically test what they’ve just written. I want to know if a
fresh agent can figure out when to use a skill, when to leave it alone
and whether it actually does what I asked.

If that sounds like a good foundation for your own collection, fork the
repo or literally copy and paste those three directories into yours. Take
the scripts and examples with you and keep the [MIT license](https://github.com/3rd-Eden/visionairy/blob/main/LICENSE)
with your copy.

You can also let `npx` do the copying. Read the instructions first.
Skills run with your agent’s permissions. Run this from your project.

```sh
npx skills add 3rd-Eden/visionairy \
  --skill vision-and-scope skill-authoring \
  writing-agent-evals --copy
```

Now think about the last thing you had to explain to Bozo for the
umpteenth time. I’d start there.

### “I like the whole vision thing, but I want it to do more.”

When I asked an agent to update [Vision and Scope](https://github.com/3rd-Eden/visionairy/blob/main/skills/vision-and-scope/README.md), it
gave the skill the job of writing `AGENTS.md` too. I want to be able to
figure out what we’re building today and decide how to set up my agents
next week. We actually [tested whether the next agent would keep those
two jobs separate](https://github.com/3rd-Eden/visionairy/blob/main/skills/skill-authoring/evals/iteration-results.md#matched-comparison).

You might go, “Every single time I approve a vision, I ask my agent to
generate `AGENTS.md`. Why the hell would I want to ask twice?”

Something I went out of my way to prevent might be the very first thing
you add. **You have my blessing.** Change the skill. Change the eval.
Record your decision in [the skill’s vision](https://github.com/3rd-Eden/visionairy/blob/main/skills/vision-and-scope/VISION.md).
Check who owns setup in your collection. Make sure your version
generates `AGENTS.md` when you approve the vision
and leaves it alone while you’re still figuring things out.

And if you think, “Hey, maybe he’d like this as well,” by all means,
open a pull request. I might decline it because it doesn’t fit
[the vision I have for this project](https://github.com/3rd-Eden/visionairy/blob/main/VISION.md). You don’t have to
convince me to change my workflow before you can improve yours.

If you try one of the [skills I’m still working on](https://github.com/3rd-Eden/visionairy#try-a-skill-in-progress),
I’d love to hear [where you had to step in](https://github.com/3rd-Eden/visionairy/blob/main/CONTRIBUTING.md#give-feedback-on-a-skill).

And if you end up building your own collection, send me a link.
I’d love to see what I can learn from you.

![Two smiling yarn heroes hold a red and yellow heart around the words “Open Source”.](https://raw.githubusercontent.com/3rd-Eden/visionairy/main/docs/images/open-source.jpg)

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
