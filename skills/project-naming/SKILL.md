---
name: project-naming
description: Use only when the author asks what to call an unpublished software project or whether to keep a proposed spelling. Suggest names for a new npm package or a sibling in a family. Do not load for discoverability, search trials, usability findings, descriptions or keywords. Questions about finding a package without knowing its name belong to synthetic-developer-testing.
when_to_use: >-
  Invoke for “Help me name this new project”, “What should we call the next sibling of Timbers?” or “Check this name before I publish.”
  Skip this skill for “Make this published package easier to discover without changing its name” (project-marketing) or “Can someone find this package without knowing its name?” (synthetic-developer-testing).
---

State what the project does in one plain sentence. Read the brief, the applicable vision, the README and any related package names first. Check which features belong to this project. A stub that holds a name can show a theme only.

**Leave the decision to the author.** Give advice in chat. Leave files and manifests unchanged. Never install a candidate, register a name or publish a placeholder.

- If the author asks about one chosen spelling, assess it alone. Respect a fixed name. Give a clear reason to keep it or to pause.
- If the name is fixed and the request concerns presentation, use project-marketing. Use synthetic-developer-testing to check whether developers can find the project for a specific task. If the skill is absent, identify the separate task.

## Find the story

Look for the feeling the author wants, the audience and language, a family pattern, a required scope and words to avoid. Ask for the function if it is missing. For a sparse brief with a clear task, make a first pass. State your assumption and invite one useful correction, such as “Which old game or saying would you like a reader to recognize?”

Try a literal name, a play on words and an image of the operation. For a new family, see if the image leaves room for another tool. For a sibling, find the link between the existing names. Primus, Mirage and Metroplex share a Transformers reference. Argh and Timbers evoke pirate speech. “Shiver me timbers” offers a link beyond a common prefix. Keep a requested theme. Leave room for an entirely different one.

Connect each idea to the function. Drop names that imply features the project lacks. Include an option that makes sense without knowing the reference. A plain description can carry the task even when the name carries a joke.

## Check each finalist

1. Put the name in a sentence a colleague could say. Read it for stress, rhythm and alternate pronunciations. Imagine typing it from sound alone. Identify likely errors such as a missing hyphen or a homophone.
2. Show the proposed install command as text only. Keep the scope and spelling exact. Check the name against the current rules of the target registry. For npm, follow the [npm checks](references/npm.md).
3. Check public candidates for exact matches, similar spellings and related projects. Respect offline requests and requests to skip checks. Keep private details and confidential candidates out of all external queries. Use supplied evidence when available.

Treat these as judgments. Only people can report a smile, nostalgia or a wish to share. Do not predict adoption or claim measured recall.

## Return the choice

Lead with a favorite and the reason it fits the author's goal. If all options conflict, say so. For an open choice, give a short list, usually three. For each, include the exact spelling, spoken use, install text, reference or meaning, task connection and one specific drawback.

Give the plain technical description on its own line. A reader must understand the operation without the name or story.

Summarize checks by source. Give the date, spellings and result for each. Report registry records separately from related projects on GitHub or elsewhere. Distinguish a match, no visible match, a failed lookup and a skipped check. Never promise availability or legal clearance.

After the author chooses, pass the exact name, public story, family link and plain technical description to project-marketing in chat. Omit private details. Keep a recommendation provisional until the author accepts it.
