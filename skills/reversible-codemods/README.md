# Reversible Codemods

[All skills](https://github.com/3rd-Eden/visionairy#the-skills) · [Install the full set](https://github.com/3rd-Eden/visionairy#install-the-full-skill-set) · [Vision](VISION.md) · [Instructions](SKILL.md) · `$reversible-codemods`

![The yarn mascot swaps two code keys. A red thread connects copies: 0 to count: 0 in both directions. Each call prints zero labels.](assets/reversible-codemods.png)

I want to change an API once. Why should I pay an agent to work out the same edit in every project that uses it?

Write the migration while we can still change the design. A **codemod** is a program that edits source code. If it has to guess what the caller meant, we have time to make that call clearer.

**In progress** · **Manual only.** Astra once opened the skill without the command. In the [repeat with project instructions](evals/README.md#did-the-installed-route-keep-the-skill-closed), neither model showed a read. The recorder can miss reads, so we cannot confirm that either model left the file closed. [Send a caller that made the tool guess](https://github.com/3rd-Eden/visionairy/blob/main/CONTRIBUTING.md#give-feedback-on-a-skill). Remove private details first.

## Try it

From your project root, choose a public operation with real callers. This request permits the agent to add a local test and two transforms. It keeps the proposed API out of production.

```text
$reversible-codemods
Pick a likely change to a public API.
Build and test both directions
in fixtures. Run both versions.
Give me the command to repeat it.
Leave production files alone.
```

Expect a caller you recognize, the exact edit, what the upgraded caller did and the result of changing it back. The next run should need only the local tools. If a normal call needs manual repair, expect a smaller design that removes the guess.

For a new feature, give the agent the behavior and a likely change. Try this in a project where you want it to write the feature.

```text
$reversible-codemods
Add a label printer. Take text and
an optional quantity. Zero is valid.
Show that we can add a prefix later
without editing existing callers.
Test a quantity rename both ways.
Keep future changes in fixtures.
```

For an ordinary API change, use [Writing Code](../writing-code/README.md). A mention of codemods alone should leave this file closed. [Writing Tests](../writing-tests/README.md) can keep the caller’s behavior under test after the migration.

## Can I still order zero labels?

The old package makes one label if I leave out the quantity. I can ask it to make none.

```js
labels('Tea', { copies: 0 })
```

We rename the option. The codemod changes one key.

```js
labels('Tea', { count: 0 })
```

Now suppose the new implementation uses `count || 1`. I get a label. The reverse codemod restores every byte of my original call. **The upgrade is still broken.**

That’s why the [check](examples/check.mjs) runs the caller on each version. It also starts with a call written for the new version, so the inverse has to work without a saved original. Run either direction twice and the second pass must make zero edits.

Adding a prefix needs **zero edits** to existing callers. Keep the text in the first position and default the prefix to an empty string. A new caller can ask for `labels('Tea', { count: 2, prefix: 'Iced ' })` and get two “Iced Tea” labels. The old codemod flags `prefix` and leaves that caller alone. The [API examples](references/shapes.md) show where this works and how a shorthand property can lose information.

## Run the example

Use Node.js 24, a local installation of TypeScript 5.9.3 and [Docker with the pinned Node image](references/validation.md). Each pass starts a new container. The test removes its containers and temporary files. It never loads your application or sends code to a provider.

Run this after a flat install. For a task folder, insert `migrate-api-callers/` before the skill name.

```sh
cd .agents/skills/reversible-codemods
node --test examples/check.mjs
```

Expect six passing tests. One deliberately runs the broken default and checks that it produces the extra label. The [transform](examples/rename.mjs) follows aliases and namespace imports of `labels` from `./labels.mjs`. For a spread or conflicting keys, it returns the original source with a location and a reason.

## Check your own API

A test can pass by accident if the forward rule saves a copy for the inverse. The bundled **revertible** [check](scripts/round-trip.mjs) gives each pass one source and an empty working directory. It compares the result with a caller you wrote in advance. A hidden copy in a comment changes those bytes and fails the check. A backup in a variable or a file disappears with the container.

Use [the label test](examples/check.mjs) as a starting point. Import `assertRoundTrip` from the bundled script or a local copy of `revertible`. Both accept one object.

| Input | What to provide |
| --- | --- |
| `rule` | Path or file URL of a module that exports `transform(source, { direction })`. |
| `files` | Only the dependencies the rule needs. Keep callers, tests and expected answers outside. |
| `cases` | Each case has independent `before` and `after` source text and one `expected` result. Include the difference between omission and an explicit default. |
| `observe` | Two trusted functions, `before` and `after`. Run the caller against the corresponding API and return its result and effects. |

[Set up the check](references/validation.md) and run it on real callers. A pass covers the supplied examples. Keep a separate test for any form that the tool must refuse.

## What did the command change?

In the [first comparison](evals/README.md#earlier-comparison-with-the-in-process-helper), we gave Luna and Astra the same notification API to design with and without the command. All four designs used fixed arguments and a trailing options object. A separate codemod could already change and restore every test call.

Only the two runs with the command left a working migration and tests for a future change. Luna reversed a priority scale. Astra replaced a receipt flag with a choice of modes. See the [calls, results and limits](evals/README.md) and the [requests](evals/cases.acp-evals.mjs).

## How to invoke it

Use `$reversible-codemods` in Codex or `/reversible-codemods` in Claude Code. A plugin can add its namespace. Check the installed files if you use another installer.

- [Codex](https://learn.chatgpt.com/docs/build-skills) reads [the invocation policy](agents/openai.yaml). The skill stays in the picker and out of automatic selection. The [local input check](evals/README.md#what-does-codex-send) shows which requests include its text. An agent that searches the project can still open the file directly.
- [Claude Code](https://code.claude.com/docs/en/skills) reads `disable-model-invocation: true` in the installed header. The updated Visionairy installer adds it for `--agent claude-code`. For a direct copy or plugin, use the host’s `user-invocable-only` override if the field is absent.

Older Visionairy installers can omit these controls. On a host that ignores them, the manual rule is an instruction only.

## Where the checks came from

The [acp-evals v3 design](https://github.com/3rd-Eden/acp-evals/blob/main/docs/v3-rfc.md#make-every-public-api-reversible) separates a score definition from a score reference. The draft migration can change `score as rule` to `defineScore as rule` and leave calls to `rule` alone. A global rename would also change references. Its [migration guide](https://github.com/3rd-Eden/acp-evals/blob/main/docs/reference.md) limits the inverse to the supported draft and v3 forms.

- [Refaster](https://research.google/pubs/scalable-example-based-refactorings-with-refaster/) uses compilable examples to specify edits. Write the two callers before choosing the rule.
- [TAPIR](https://cs.au.dk/~amoeller/papers/tapir/) locates uses of a changing JavaScript API. [JSFIX](https://cs.au.dk/~amoeller/papers/jsfix/) applies semantic patches and asks questions to resolve uncertainty. We use those questions to find API designs worth changing.
- [Boomerang](https://www.cis.upenn.edu/~bcpierce/papers/boomerang.pdf) studies round trips between representations. Some transformations can use the original input during the return trip. This skill sets a stricter requirement for the supported calls. The new source alone must contain enough information to recover the old source.

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
