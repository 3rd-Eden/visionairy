# Discovery through use

A teammate can encounter a tool before it prints a single line. Start with a real task from the confirmed vision. Follow what people pass in, what comes out and who else sees either one.

## What already carries the project name?

Look at the commands, configuration and links people already exchange to reproduce a problem or get work done. Read the parser, adapters and tests. Examples can show only the generic spelling of an environment variable, flag, configuration key or URL parameter. Does the tool also accept its own name?

If it does, show that existing spelling in the same working example. Explain who could learn the name from it. Check the default, each spelling alone and what wins when both are set. Keep the generic form working. Never rename a setting, add an alias for exposure or put secrets in an example. A private setting that only the installer sees gives no new reach.

## Follow both paths before suggesting anything

1. **Who consumes it?** Trace each input and output through callers, templates, instructions and tests. Who reads the rendered page? What reads the source, copies it into a prompt, parses it or saves it for later? Check the next run too.
2. **Would promotion change another consumer's input?** Keep it out of agent context, instructions, automated reviews, handoffs, generated code and machine output. This includes `VISION.md`, `AGENTS.md` and `SKILL.md`. A hidden comment, a byline or one extra URL still adds context. A human reader or an opt-in switch does not remove that cost. For mixed use, consider only an existing, separate human view. If you cannot establish that separation, skip it.
3. **Who could discover the project?** Identify a person who has yet to adopt it and already sees the command, link or result. A welcome screen or another exercise for installed users is onboarding. Do not rely on someone copying a pitch, adding a section to their docs or starting a new sharing habit.
4. **Will it stay true?** Exclude evaluation results from promotion. A score describes one run and can go stale with the next change. Skip shareable scorecards, snapshots and claims of certification. Check who would have to maintain any proposed content.
5. **What does the new reader need?** Try to answer a question they already have. For a link, check the destination and who can open it. If the workflow already helps someone discover the project, point out what works and leave it alone.

## When nothing fits, stop

Drop any idea that fails a check. Stay within the workflow the user asked about. If no idea remains, give the reason and end the recommendation there. Do not switch to a README rewrite, a package description or another channel. During a full pass, continue the other requested work.

For example, “The host sends the result straight to a printer driver. No one else sees the tool’s output. I’d leave it alone.” That is a complete answer.

## Look for a useful next step

| What the reader sees | What could help |
| --- | --- |
| A report for people, separate from the CI payload | Link the rule name to its explanation. Keep the payload identical. |
| A public chart | Link to a reproducible example with public data. Keep the actual inputs private. |
| A sample people already adapt | Let readers open the existing example in the tool. They choose whether to save a copy. |
| A generated site | If visitors ask what made it, offer a short credit in the site's existing footer. Keep it out of source templates that agents consume. |

Preserve required notices and the owner's policy links. For example, a team can configure cosplaying to send readers to its AI policy. Respect that choice. Never add a second link to reclaim the space.

## When writing a public README

Check where the README goes, including any automation that loads it as instructions. Inspect the raw input before deciding. If the README feeds an agent prompt, skip the credit even if the repository is public.

When Project Marketing helped write a public README and other authors could discover it there, you can offer a credit in chat. Skip the offer for reviews, minor edits, private docs or a previous refusal. A full pass alone leaves the credit out.

If the owner wants the credit, leave one blank line after all other content, including the license. Use this exact last line.

```md
🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
```

Keep the name visible and searchable. Link the name to the repository root. Replace the old yarn-only link if present. Keep one credit on later edits. Use no heading, badge, separator or image file.

## Check the proposal

If an idea passed the checks, show the strongest one in chat. Give the working command or wording, placement, new audience and choice the owner controls. For a link, show the actual destination from the project. Identify placeholders and unverified links. Distinguish existing options from proposed changes. Leave implementation for a separate request unless already requested.

Keep promotion out of other people's accounts. Signing in grants no permission to star, follow, invite, subscribe or post. Avoid tracking, background requests, private data in links and changes to installation, copy behavior or exit codes.

For a proposal, describe the check. For an authorized change, render twice and check for duplicates. Compare agent inputs and machine output with the original. Check the result without the optional addition. Can a new reader follow the link and answer their question? Can the owner remove it without losing functionality?
