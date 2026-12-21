# Project Naming

[All skills](https://github.com/3rd-Eden/visionairy#the-skills) · [Install the full set](https://github.com/3rd-Eden/visionairy#install-the-full-skill-set) · [Vision](VISION.md) · [Instructions](SKILL.md)

![Argh and Timbers share a pirate joke. The next name can give the same clue.](assets/project-naming.png)

**“Why did you call it that?”** I want a good answer to that question. Say “Argh!” and “Shiver me timbers!” together. You can hear why Argh and Timbers belong to the same family. Now try naming the next package.

[Project Naming](SKILL.md) gives you a ranked top five before you publish. Each name comes with its story, how to say it and one drawback. Every suggestion must pass a live check for a public, unscoped npm name. You make the choice. The agent leaves your project files and the registry unchanged.

## Try it

> My new public npm package finds files with identical contents. I’d like it to sound at home next to Argh and Timbers. What should I call it?

The decision in [Vision and Scope](../vision-and-scope/README.md) matters here. If your `VISION.md` says the tool only reports matches, a joke about making files walk the plank promises the wrong thing.

Think of a parrot on a pirate’s shoulder. You say something once and hear it again in a different voice. Two files can have different names and still say exactly the same thing. That gives the writer a starting point. The agent checks the resulting names before you see a shortlist.

## Check a batch

Use Node.js 24.9 or later. A repository install with `npm ci` includes the checker. For a standalone skill, run `npm install --prefix scripts --ignore-scripts --no-package-lock --no-audit --no-fund` once from this directory. The [validator](scripts/availability.mjs) refreshes a local copy of the public package index and checks the remaining names on npm. Run one batch at a time.

```sh
node scripts/availability.mjs morse agentpackages
```

```text
morse - unavailable
agentpackages - unavailable
```

The first name exists. The second conflicts with `agent-packages` under npm’s [punctuation rule](https://blog.npmjs.org/post/168978377570/new-package-moniker-rules.html). The checker silently skips scoped input. Only an exact `name - available` line from a successful run qualifies. The result describes the public registry at check time. It cannot reserve the spelling or guarantee that npm will accept a publication.

## Where do the ideas come from?

Sometimes a detail about the project brings a story to mind. Sometimes you say a word aloud and hear a joke in it. The agent can follow either lead. Once it has a promising idea, it puts that trick aside and tries a different approach.

The agent reads each name aloud before it reads the pitch. Put the spaces back. Did we just type a catchphrase as one word? Then the writer goes back to the clue. “Shiver me timbers” gives Timbers a story. Squeezing the entire line into an install command loses the pleasure of recognizing it.

An established word can have several roots. A pun can make you hear two different things. Either way, what will someone who already knows the words discover when you explain the connection? If you want people to guess the operation from an npm listing, ask for a descriptive name. That changes which quality comes first.

For public research, the agent follows the clue to a source and shows which detail changed the name. It sends public candidates and spelling variants to the registry and project searches. Offline or when validation fails, it can discuss directions and withholds new names. For a spelling you’ve already picked, ask for a check of that spelling alone.

### Two writers and a judge

When you allow the agent to share the brief and use other providers, [Draft and Judge](../draft-and-judge/README.md) gives two writers the same facts in separate sessions. This requires [Adversarial](../adversarial/README.md) and access to three providers. Calls can use your quota. Private details stay out of the brief.

A [local random hash](references/options.md) gives each writer a different place to start. One might try a familiar saying while the other looks for a double meaning in another language. Either can abandon that idea. You can supply a hexadecimal seed to repeat the starting points. The names can still change.

If the checks leave only one approach on an open brief, the agent tries another within your limits. The third provider sees the full drafts and ranks the five strongest verified names. You see the whole shortlist in that order. If only three qualify, you get three and a reason why. You can ask for a different number. If a provider is missing, the agent reports the gap.

```mermaid
flowchart TD
    A[Purpose and audience] --> B{One spelling to check?}
    B -->|Yes| C[Check that spelling alone]
    B -->|No| D[Try different approaches]
    D --> E[Check each name, then its story]
    E --> F{Any names pass the npm check?}
    F -->|Yes| J[Compare stories and spelling risks]
    F -->|No| K[Withhold names]
    J --> G[Show the top five that qualify]
    C --> L[Report the result]
    G --> H[Author chooses]
    H --> I[Public story and technical description]
```

See the [saved requests and checks](evals/README.md) for the difference between a local run and a three-provider trial.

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

Choosing a new spelling can leave the original theme intact. The agent keeps your reason for the name separate from the references you liked along the way.

Choosing a name can be the last step. If you also asked for public copy, the agent passes the exact spelling, public story, family link and description to [Project Marketing](../project-marketing/README.md). [Planning Agent Work](../planning-agent-work/README.md) can save that handoff for a later worker. Keep private details out. To test whether developers can find the package from a task description, use [Synthetic Developer Testing](../synthetic-developer-testing/README.md).

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
