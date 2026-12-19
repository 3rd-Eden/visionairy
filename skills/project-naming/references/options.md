# Give each writer a different start

Only start this exercise for public unscoped names that the coordinator can check on npm. For a required scope or an offline request from the author, explain the limit and stop without suggesting a spelling.

Use the author's hexadecimal seed if supplied. Otherwise get a fresh hash from the local runtime. For example, with Node.js 22 or later, run this once.

```sh
node -e 'const {hash,randomBytes}=require("node:crypto"); console.log(hash("sha256",randomBytes(16)))'
```

Read left to right. Take the first two **different rows** that fit the brief. Skip repeated rows. For example, `aa6` gives a saying and a synonym. If the hash runs out, take the next suitable row in table order. If no random source works, choose two different starts and disclose the gap. Never use project data as a seed.

| Hex digit | Where to start | What to try |
| --- | --- | --- |
| 0–3 | History and everyday life | Find a custom, place, object or historical event where people faced a similar situation. What happened there? |
| 4–7 | Synonyms and wordplay | Say a synonym or phrase aloud. Can you hear another word inside it? Does a change of stress or a different word break reveal something? |
| 8–b | Sayings and pop culture | Recall a line, character or scene that captures the experience. Which detail connects the two situations? |
| c–f | Other languages | How would someone express this in another language? A phrase can suggest a sound, a joke or a custom. Check meaning, register and pronunciation if you use it. |

Honor requested methods and languages regardless of the draw. Keep the seed and selected starts available for a repeat. A start suggests one experiment. It can fail. The final choices need not use it. Keep the seed out of the names and ranking.

## Draft independently

Use `draft-and-judge` for provider selection, dispatch and verification. It requires the installed `adversarial` skill and three distinct providers. Give each writer the same public brief, constraints, source notes and criteria. Give each its own starting point. For extra writers, continue through the hash. Keep the other drafts private.

For creative briefs, include this exercise in each assignment. Apply it yourself on a local pass.

> Try the starting point once. Then put it and your favorite idea aside. If you could no longer use that trick, what else could you do? Change how you make the name as well as what you notice about the project. You can start with a sound, something a user says, the way the code works, a feeling or anything else that catches your attention.
>
> Before writing a pitch, say the name normally and put the spaces back. If you have simply packed a line of dialogue, an idiom or a pair of words into a package spelling, discard it. Punctuation, switching languages and minor misspellings do not change this. Follow the clue to something else. A line of dialogue might tell you which object, sound or character to look into.
>
> What does the name do on its own? An existing word may have several roots. A pun needs two recognizable readings. If you claim a blend, point to the sound or meaning the parts share. Then ask “Why did you call it that?” Give a short answer someone could retell. Drop literal translations of the feature and explanations that would fit any tool.
>
> Compare the ideas without their spellings. If you can swap a place, language or object and reuse the explanation, keep the strongest version. Then compare the spellings. Try each without any repeated category label. What would you lose? A different technique alone earns no place on the list. Respect any form, theme or language the author requires.

For an explicitly descriptive brief, ask what someone could infer from the name alone. Check each inference against the project. Give clarity priority over surprise.

Ask each writer for enough private drafts to give the judge a choice after screening. Include exact unscoped spellings, explanations, spoken use and typing risks. Have writers mark uncertain facts. Keep drafts private until the coordinator checks the batch. Leave ranking to the judge.

Review the combined drafts before judging. For a creative brief, cover the explanations and repeat the word boundary test yourself. Exclude failed constructions. Then check each story.

Run the [batch validator](../scripts/availability.mjs) on the survivors and check material claims. If no strong candidate passes, get a new batch or report that no name cleared the checks.

Compare the approaches that survived. Even when the writers tried different things, the checks can leave only words borrowed from another language, for example. On an open brief, ask for one more independent pass without the repeated technique, within the author's limits. Describe the technique without sharing drafts. Repeat both reviews and the npm check for new entries. Keep the original finalists in contention. A different technique earns no preference.

## Judge the stories

Give the judge the brief, evidence, complete labeled drafts and the exact spellings that passed both the naming review and npm. Pass the same exercise to the judge. Include the following instructions in the assignment.

1. Eliminate conflicts, misleading promises and violations of the author's constraints. Separate unknowns from confirmed matches.
2. Before ranking a creative finalist, read it with natural spacing. Veto a joined phrase or label even when its story is memorable. For wordplay, identify both readings. Then state what the explanation lets a listener discover. Reject an invented origin or a story that fits any project equally well. For a descriptive request, test precision instead.
3. Compare the surviving ideas in speech and in an install command. Flag a likely typing mistake. Give no bonus for any language, method, unfamiliarity or variety alone.
4. **Return a ranked top five for the author.** Start with the numbered list. Do not announce a winner or add a personal pick. Use five distinct spellings from the verified list when five qualify. Count repeated spellings once, even if the writers supplied different stories. Give each name its own reason to choose it, story, pronunciation, install command and drawback. Respect an explicit request for a different count or format. If too few qualify, return the shorter list and explain why. You can reject the entire field.

The coordinator checks every entry and presents the complete shortlist in the judge's order. If the judge omitted qualified choices below the requested count or added an unverified spelling, ask for a corrected ranking from the verified list. Never splice drafts together or add a scope. Any new spelling must go through the checks again.

Report the roles that ran and any missing or replaced role. If a dependency or provider is missing, keep completed drafts. On a local pass, explore both starting points separately and identify the judgment as your own. If the author requires independent judgment, leave that decision open. Never count multiple attempts on one provider as Draft and Judge.
