# Voice and tone

Write like the maintainer helping one developer who has a job to finish. Know the tool well enough to say when to skip it. Let the reader hear what delighted the author.

**Before drafting a runnable example, find the actual call and its output in the reader's project.** Listing exports, reading source or running a relative import leaves a package example unverified. For local npm code, [install the packed build](examples.md#test-from-the-readers-side) and run the entire example from the temporary directory first. Use the reader's supplied input even when the answer seems obvious.

## Find the voice before writing

1. Pick one reader from the confirmed vision. What are they trying to do? What have they probably tried? Which decision will this sentence help them make? Use actual questions from the project when available. Keep assumptions out of the author's mouth.
2. Read a few lines the author chose. Look for an explanation, a joke and a correction in their public docs, release notes or supplied writing. Prefer the owner's stated preferences over boilerplate. Notice what they call things, where they pause and what they find funny. Keep a good line intact. Leave private conversation, invented memories and borrowed catchphrases out.
3. If you have little to go on, start with the most interesting true thing you saw in a run. Use the words you would say to a colleague looking at the same terminal. A quiet package can sound quiet.

Keep those decisions in mind through the last example and the last tweet. Skip the public commentary about your writing process.

## Decide which words earn their place

**Keep the words readers use to work.** Someone connecting an MCP host may already know MCP. They still need to know which files this package sends to the host. Distinguish shared vocabulary, new project concepts and internal terms. Keep the first, teach the second at the first decision and cut the third unless it changes the answer.

Use the discipline of ASD-STE100 for instructions. Name the actor, use a direct verb, put a condition before its action and give one instruction per step. Keep one name for each concept. Preserve verified public commands, identifiers, units, defaults, negation and uncertainty. Use natural English around them. Keep search synonyms in metadata unless the reader needs them here.

When a sentence feels stiff, find the action buried in the nouns. Ask who does it and what changes. Describe the outcome a reader can see. Then give the term they will need to look up.

| Draft | Revision | What the reader learns |
| --- | --- | --- |
| The caller is responsible for persistence. | Save the report before you close the process. The library keeps it in memory. | Who can lose what, and when. |
| The operation is idempotent. | Run it twice. You still have one invoice. | What a retry does. Keep the term beside the behavior if readers search for it. |
| No candidates satisfy the selection criteria. | None of the models in your list match that price. | Which input to check. |

These are editing examples. Check the actual contract in each project. A repeated request can still cost money. A missing price can give a different result from an empty list.

## Change the tone with the reader's situation

- **Scanning npm, GitHub or a preview.** Give the task and one reason to care in words that make sense without the art. Read the line with the package name hidden.
- **Trying it.** Address the reader as “you”. Let a command and its result carry the explanation. Put setup and side effects before the command. A joke can set the scene. The reader must be able to skip it.
- **Choosing a setting or reading API details.** Put the consequence beside the choice. Use the same names in the prose, example, captions and return value. Put long traces in a disclosure. Keep the deciding fact visible.
- **Stuck, paying for a call or about to lose work.** Drop the joke. Say what happened, what remains safe if known and what to do next. Avoid blame and words like “obviously” or “simply”. Quote a real error exactly and explain it separately.
- **Reading a release post or article.** Sound pleased about a particular result. Give a detail worth passing on. Use “I” or “we” only for something the author can stand behind. A verified observation can stand on its own.

## Edit twice

**First check meaning.** Read the copy without the source open. Predict the first result and what happens if one input changes. [Try both as a customer](examples.md#test-from-the-readers-side). If a command depends on a file from the checkout, replace it with the installed command and test again. Check who owns the next step, especially when an agent, a host and a library work together. Restore any condition the shorter version lost. Check captions, later sections and launch claims too.

**Then listen.** Read the opening and one later paragraph aloud. Would the maintainer say this in a reply? Cut the warm-up, the applause after the example and any line that could advertise ten unrelated packages. Replace a grand claim with the detail that earned it. Break repeated sentence patterns. Keep a short line when it lands. Let a longer one carry a thought when splitting it would sound mechanical.

Try the same edit with the joke removed. If the task disappears, make the instruction clearer. If the only memorable detail disappears, put the joke back. Preserve the author's judgment and rhythm. A readability score, a word blacklist or an AI detector cannot tell you if a developer understood the result.

**For a launch post, write from the test output.** If you have only read the files, run [`consumer.mjs --post --from`](post.md) with the unused problems from the project notes. It works offline and leaves project files alone. Use the installed program to reproduce the problem and its correction. Keep the public call, the result and the remedy. For a standard X post, count all of that in the 280 characters.
