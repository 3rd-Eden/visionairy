# Writing Code

[All skills](https://github.com/3rd-Eden/visionairy#the-skills) · [Install the full set](https://github.com/3rd-Eden/visionairy#install-the-full-skill-set) · [Vision](VISION.md) · [Instructions](SKILL.md)

![A preview caller can ask for a 16∶9 ratio directly when the project owns the height calculation.](assets/writing-code.png)

Show me the code I’ll have to write to use it. Now change one real requirement. Did I just lose all the defaults? Do I need to fork the project to use the client my application already has?

## Try it

> Design the smallest call that creates a 16∶9 preview at a given width. I also need to supply exact dimensions for an existing integration. Show me both calls before you implement anything.

Here’s the calculation I’d have to put in every caller.

```js
await preview(source, { width, height: Math.round(width * 9 / 16) });
```

Here’s what I wanted to say.

```js
await preview(source, { width, ratio: '16:9' });
```

These are [API sketches](references/interfaces.md). Check `VISION.md` before moving the calculation. Who decides how to round? Can we crop the image? When the caller already knows the height, keep that call useful too.

If another agent will build the caller, use [Planning Agent Work](../planning-agent-work/README.md) to give both workers the same rounding rule and expected dimensions. [Executing Agent Work](../executing-agent-work/README.md) combines the changes and asks [Verifying Agent Work](../verifying-agent-work/README.md) to try the caller with the real library.

```js
await preview(source, { width, height });
```

## I’m going to read the source too

[Build or Reuse](../build-or-reuse/README.md) asks which code we should own. Once we know that, I care just as much about [where it lives](references/architecture.md).

If a private helper has one caller, keep the work in that caller. Calling it twice still gives you one caller. We care enough about this distinction to [teach Biome how to count](scripts/writing.js) and [test the rule](evals/lint.test.mjs) against callbacks, recursion and repeated calls.

- [Where does the catch end?](references/errors.md) A failed request and a bug in the code that processes a successful response deserve different treatment. I want the stack trace to tell me which function broke.
- [When does the timeout start?](references/performance.md) If the deadline covers the entire request, a retry gets the time that’s left.
- [What can the next caller change?](references/architecture.md#give-the-caller-control) Give them a way to supply the client they already use. Add an extension point when a real variation needs one.
- [What changes on another platform?](references/platforms.md) Check what a browser user has to download. Use the latest LTS for development and declare the lowest runtime you verified.

Let types and documentation describe the caller’s contract. Check external data where it enters the system. Keep the business rules visible. When a simpler design breaks compatibility, show the old and new calls and the version impact. Respect any compatibility constraints the project sets.

Want to test the next API change before you ship this one? Invoke [Reversible Codemods](../reversible-codemods/README.md) with `$reversible-codemods`. It checks whether a tool can upgrade the caller, preserve its behavior and restore the original source.

If a feature seems to need a new adapter, pause before writing it. [Build or Reuse](../build-or-reuse/README.md) checks the API and who owns the missing operation. If our package should provide it and we can change it, test the fix in that package and try the original call again. A change to a product rule alone stays with the caller.

## Try it outside the checkout

Run the formatter, [the Biome check](references/readability.md#run-the-check) and the project tests. If an optimization makes the code harder to read, show me the benchmark. Include the small inputs. We’ll be running those too.

For npm, run `npm pack` and install the tarball in an empty project. Check what the editor suggests, what the types say comes back and what actually happens on the second call. Ask [Synthetic Developer Testing](../synthetic-developer-testing/README.md) to watch someone try it with just the README and the installed build.

I want another agent to be able to replace the implementation using the public documentation and integration tests. Ask [Writing Tests](../writing-tests/README.md) to check what the caller gets back. For the preview, would the suite catch a change in rounding at an odd width? Would it still accept a different image library?

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
