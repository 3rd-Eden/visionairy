# Walkthrough

[All skills](https://github.com/3rd-Eden/visionairy#the-skills) · [Install the full set](https://github.com/3rd-Eden/visionairy#install-the-full-skill-set) · [Vision](VISION.md) · [Instructions](SKILL.md)

![The yarn teacher points a tiny gloved hand at A on the blackboard. Preview sends no email. B sends the invitation immediately.](assets/walkthrough.png)

**I clicked Invite. Did we just email 400 people?**

That’s a good question to ask while we still have a plan. Walkthrough shows what your agent thinks will happen. Each example shows a decision and its consequences. If the plan already answers the question, you can finish without a single popup.

## Try it

Mention `$walkthrough` in Codex or `/walkthrough` in Claude Code. Give your agent a plan or paste this example. The agent sees the proposal and relevant project files. It can show a local preview with sample data. It sends no invitations and leaves project files alone.

> Walk me through this proposal before we build it. Our VISION.md says organizers control when guests get email. The plan says an organizer can select 400 guests and click Invite. Show me how that would work.

> **I recommend a preview.** You get one last chance to catch a wrong guest list.
>
> Click **Invite** → review **400 guests** → **0 emails sent**.
>
> Click **Send** → **400 emails sent**.
>
> Sending immediately saves a click. A mistake reaches all 400 guests.

<details>
<summary>What keeps the preview from sending mail?</summary>

```js
function onInvite(guests) {
  return showPreview(guests, {
    onSend: () => mail.send(guests)
  })
}
```

The preview gets a function to call later. Close it without clicking **Send** and the mail service receives zero calls.

</details>

The proposal leaves one choice open. **What should Invite do?** A picker can offer **Preview before sending** and **Send immediately**. The host supplies the shortcuts. In plain chat you can reply **A** or **B**.

Try **“Neither. Invite gives me a link. Our partners send the email.”**

Now the same click gives you a link and sends zero emails. If you give the partner the link on Tuesday, can they email guests before your Thursday launch? That’s the decision about control in `VISION.md`.

## Use your own plan

> $walkthrough Show me what the caller supplies in plan/recognizers.

[Planning Agent Work](../planning-agent-work/README.md) supplies the plan. Walkthrough checks what happened since it was written. If the team has already built the change, expect to see what worked before, what breaks and how to adapt. A completed build can still teach you something.

Ask for more detail, skip ahead or stop at any time. Trying a preview leaves the decision open. Give any corrections back to [Planning Agent Work](../planning-agent-work/README.md#try-it) when you want the plan and worker assignments updated.

## Explore the example

On a desktop with a visualization directory, the agent can use the [preview helper](scripts/preview.mjs) to let you switch between examples. The helper uses Node.js and sample data. Try another path without committing to it.

In a planning chat or a fork, you can invoke Walkthrough on its own. It uses the latest plan. Compare examples within a decision or jump to another decision in the menu.

**Looks right** moves to the next decision without sending a message. **Skip** leaves it open. At the end you can see which decisions you confirmed and revisit any of them. These choices stay in the preview. They never start a build.

Only **Request a change** opens a text box. Describe the correction and choose **Send to chat**. In a standalone preview, copy the reply and paste it into chat. The agent can then show the corrected example and continue the review.

Some skill lists show only names and paths. If a natural request gets a summary, mention `$walkthrough` explicitly. You can still ask for a walkthrough after the build.

## When to skip it

Ask for a summary if you just need the meeting notes. Use [Executing Agent Work](../executing-agent-work/README.md) to start an approved plan and [Verifying Agent Work](../verifying-agent-work/README.md) to check a finished build.

[Run the evaluations](evals/README.md) · Inspired by Matt Pocock’s [grill-me](https://github.com/mattpocock/skills#productivity).

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
