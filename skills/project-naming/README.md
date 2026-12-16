# Project Naming

[All skills](../../README.md#the-skills) · [Install the full set](../../README.md#install-the-full-skill-set) · [Skill instructions](SKILL.md)

![Argh and Timbers share a pirate joke. The next name can give the same clue.](assets/project-naming.png)

Say “Argh!” and “Shiver me timbers!” together. You can hear why Argh and Timbers belong to the same family. The npm description still needs to say what the code does.

[Project Naming](SKILL.md) helps you choose a name before you publish. It can start a family, name a sibling or check a single spelling. You get a recommendation in chat. You keep the decision. The skill leaves your files and the registry unchanged.

Read the decision in [Visionairy](../visionairy/README.md) first. If the project only finds duplicate files, a name that promises to delete them sets the wrong expectation.

## Try it

> My new npm package finds files with identical contents. I like wordplay. What should I call it?

Start with the task. Add a language, a feeling, a favorite story or a scope if it matters. Say “offline” to keep candidates out of public searches. See the [worked example](#worked-example) and [saved cases](evals/cases.json).

```mermaid
flowchart TD
    A[Purpose and audience] --> B{Have a name?}
    B -->|Yes| C[Assess that spelling]
    B -->|No| D[Explore stories and plain terms]
    C --> E[Check sound, spelling and conflicts]
    D --> E
    E --> F[Recommendation in chat]
    F --> G[Author chooses]
    G --> H[Public story and technical description]
```

## Worked example

**My pick is `double-take-files`.** You do a double take when you see the same thing twice. It fits the joke and has fewer obvious project conflicts in this search. The shared description is **Finds files with identical contents.** These install commands show the spelling only. Do not run them.

**“Double Take Files found another copy.”** Seeing double gives the name a second meaning. Someone may type “doubletake” as one word.

`npm install double-take-files`

**“File Twins found another copy.”** Twins suggest a matching pair without an inside joke. A reader may assume it finds only pairs.

`npm install file-twins`

**“Echo Scout found another copy.”** A scout looks for repeats. A later tool could share the scouting theme. An echo suggests audio files only.

`npm install echo-scout`

On 14 December 2026, I checked these unscoped names on the [public npm registry](https://github.com/npm/registry/blob/main/docs/REGISTRY-API.md). Each exact request and each variant returned HTTP 404. As controls, [primus](https://registry.npmjs.org/primus) and [@babel/core](https://registry.npmjs.org/@babel%2fcore) returned matching records.

I checked the spelling variants on npm and searched GitHub for each quoted name with `in:name`.

- `double-take-files` — I checked `doubletakefiles`, `doubletake-files` on npm. I found no GitHub matches.
- `file-twins` — I checked `filetwins`, `files-twins` on npm. I found one GitHub match. [file_twins](https://github.com/zhtut/file_twins) also works with files.
- `echo-scout` — I checked `echoscout`, `echo-scouts` on npm. I found seven GitHub matches, including [echo-scout](https://github.com/hhaquang4/echo-scout).

The first ten npm search results for each candidate contained no exact match. GitHub results show potential confusion even when npm has no visible record. These checks cannot promise availability or legal clearance.

## What makes a family?

**Primus** draws on Transformers. Mirage, Fortress Maximus, Metroplex and Omega Supreme reward readers who know that world. **Argh**, **Timbers** and **Flying Dutchman** draw on pirate stories and wordplay. Flying Dutchman holds a name. Its stub tells us little about the intended product.

A name like `agent-packages` can explain a function directly. A themed name can prompt a question, a smile or a memory. You can try either, or bring a new theme. Keep each project's voice and give readers a clear description even when they miss the joke.

## Evidence behind the checks

**Could someone install the wrong package?** [Neupane and colleagues](https://www.usenix.org/conference/usenixsecurity23/presentation/neupane) studied several ways package names can cause confusion on npm. Compare spelling, punctuation and the full scope. Check which project a similar name identifies.

**Does brevity help?** In a [programmer recall experiment](https://www.sciencedirect.com/science/article/pii/S0167642309000343), longer code identifiers took more time to process and reduced accuracy. The task involved source code. Try the complete install name. Avoid a fixed length target based on identifier research.

**Can people recall or recognize the name?** [Lerman and Garbarino](https://doi.org/10.1002/mar.10028) found different results for recall and recognition of consumer brand names. After a delay, ask for the name without hints. Then ask which name appeared in a list of similar names. Score each result separately.

**Can someone say it and type it?** [Bao and colleagues](https://doi.org/10.2501/S002184990808015X) studied pronunciation and consumer preference. [Luna and colleagues](https://doi.org/10.1016/j.jcps.2012.02.003) linked spelling a heard brand correctly to later recall. Show the spelling to one reader and ask them to say it. Let another hear it once and type it without seeing the text. Record the exact errors.

Consumer brand studies suggest questions for developers. None of these studies establishes that a themed package name helps or hurts adoption. Ask people about their own reactions. An agent's preference cannot tell you whether the joke worked.

## Registry rules and next steps

The [npm guidelines](https://docs.npmjs.com/package-name-guidelines/) favor descriptive names and caution against similar spellings. Check the [CLI rules](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#name) and [npm validator](https://github.com/npm/validate-npm-package-name) for new packages. npm describes [punctuation conflicts](https://blog.npmjs.org/post/168978377570/new-package-moniker-rules.html) and [separate scopes](https://docs.npmjs.com/about-scopes/). Its [name policy](https://docs.npmjs.com/policies/disputes/) prohibits publishing a package just to reserve a name. See the [lookup procedure](references/npm.md).

After you choose, give [Project Marketing](../project-marketing/README.md) the exact spelling, public story, family link and description. Keep private details out. To test whether developers can find the package from a task description, use [Synthetic Developer Testing](../synthetic-developer-testing/README.md).
