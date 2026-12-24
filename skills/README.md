# Make them your own

![The red yarn mascot shares a card from its collection. The yellow one draws a star in the eye on its own copy.](../docs/images/make-it-yours.jpg)

I’ve been hoarding these skills for way too long. At some point I figured,
well, I find this stuff incredibly useful. Maybe somebody else does too.

And yes, you’re more than welcome to [install the whole lot](../README.md#install-the-full-skill-set)
and use them as is. But I wrote [these skills](../README.md#the-skills)
around the way **I** work. I have absolutely no idea how *you* work.

I’d be just as happy if you spent an afternoon going through this repo,
didn’t install a single skill and went back to your agent with a prompt
like this.

> Hey Bozo, have a look at https://github.com/3rd-Eden/visionairy.
> I really like what they’re doing here. You’ve seen how I work. What
> could we learn from this? What would you do differently for me?
> Let’s start building our own collection.

That’s why I open source things.

## “I like the bit where you test the skills.”

Great. Take that bit.

[Skill Authoring](skill-authoring/README.md) is how I get my agents to write
skills. It uses [Vision and Scope](vision-and-scope/README.md) to give each skill
its own `VISION.md`. [Writing Agent Evals](writing-agent-evals/README.md) is how I get
them to automatically test what they’ve just written. I want to know if a
fresh agent can figure out when to use a skill, when to leave it alone
and whether it actually does what I asked.

If that sounds like a good foundation for your own collection, fork the
repo or literally copy and paste those three directories into yours. Take
the scripts and examples with you and keep the [MIT license](../LICENSE)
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

## “I like the whole vision thing, but I want it to do more.”

When I asked an agent to update [Vision and Scope](vision-and-scope/README.md), it
gave the skill the job of writing `AGENTS.md` too. I want to be able to
figure out what we’re building today and decide how to set up my agents
next week. We actually [tested whether the next agent would keep those
two jobs separate](skill-authoring/evals/iteration-results.md#matched-comparison).

You might go, “Every single time I approve a vision, I ask my agent to
generate `AGENTS.md`. Why the hell would I want to ask twice?”

Something I went out of my way to prevent might be the very first thing
you add. **You have my blessing.** Change the skill. Change the eval.
Record your decision in [the skill’s vision](vision-and-scope/VISION.md).
Check who owns setup in your collection. Make sure your version
generates `AGENTS.md` when you approve the vision
and leaves it alone while you’re still figuring things out.

And if you think, “Hey, maybe he’d like this as well,” by all means,
open a pull request. I might decline it because it doesn’t fit
[the vision I have for this project](../VISION.md). You don’t have to
convince me to change my workflow before you can improve yours.

If you try one of the [skills I’m still working on](../README.md#try-a-skill-in-progress),
I’d love to hear [where you had to step in](../CONTRIBUTING.md#give-feedback-on-a-skill).

And if you end up building your own collection, send me a link.
I’d love to see what I can learn from you.

![The red and yellow heroes each unwind a curl from their heads. Their strands cross and form a heart around the words “Open Source”.](../docs/images/open-source.jpg)

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
