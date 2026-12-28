# Project marketing

Workshop decisions and research. See the [package overview](README.md) and [skill instructions](SKILL.md).

The original brief starts with a maintenance cost. A package that nobody adopts still needs care. The search for a plugin interface described as middleware led to four goals. Find accurate keywords, use alternate technical terms naturally, serve developers and agents in one consistent README and move contributor instructions to a dedicated file.

## What we decided

“We want this package to go viral.” Give a developer a reason to try it and a concrete result worth showing a colleague. Discovery, a successful first use and a memorable identity all matter. A generated announcement cannot establish adoption.

**Use a consistent README structure and quality standard. Give each package its own voice and visual identity.** A developer should know where to find installation instructions even when every project looks different.

1. Read the package vision, the author's decisions and the existing identity. [Visionairy](../vision-and-scope/SKILL.md) establishes intent and boundaries. Use an established vision directly. Get owner confirmation for a new or revised draft before marketing starts. Check the released API, examples and tests for what can be promised today. A placeholder that reserves a name can establish a theme only.
2. Discover the words potential users use. Check the task, alternate terminology, architecture, underlying operations, inputs, outputs and related tags. Use accurate terms across the package description, keywords, headings and examples. A search for a plugin system can miss a middleware stack. Check whether it registers plugins, executes them or does both before claiming support.
3. Keep the README for people and agents adopting the package. Put contributor setup, build and test procedures, implementation internals and release instructions in `CONTRIBUTING.md`. Link there. Keep installation requirements, runtime constraints and user-visible behavior in the README.
4. Preserve personality. Primus and its Transformers family, Argh and Timbers show how references can reward recognition. Flying Dutchman illustrates a naming theme only. Its current contents reserve the name. Someone who misses the joke must still be able to use the package.
5. Include distinctive artwork and visible evidence of the result. Prefer an animated GIF for motion. Use a screenshot when the result is clear in one frame. Treat the image shown before someone clicks a shared repository link as its own design task. The author singled out Gum's purple and pink packaging, continuous background, large lettering and short purpose line.
6. Write like the maintainer explaining a real decision. Check that the reader can predict the result. Preserve the author's humor where it helps.
7. Check what people pass in and what they receive. Look for an existing path to a new reader that leaves agent inputs and automation intact.
8. Review the project site or offer a dedicated GitHub Pages experience. Let visitors reach the most surprising example directly. Keep local production and publication separate.
9. Give the author a timed campaign with two finished videos, evidence images, five posts and an article. Keep delivery separate.
10. Set a target for organic sharing before launch. Compare the observed result with that target and report actual use separately.

## Separate responsibilities

- [Project naming](../project-naming/README.md) helps choose a name before publication. Keep the selected name and story. A marketing pass must preserve the identity of an existing package.
- [Synthetic developer testing](../synthetic-developer-testing/README.md) independently assesses whether developers or coding agents can find and use the package for a specific task. Give the test designer unmodified materials and a task. Keep the marketing rationale out of participant sessions.
- [Writing code](../writing-code/README.md) owns API changes and developer experience. If a credible example requires excessive setup, show the real steps and report the friction.
- [Project Glue](../build-or-reuse/references/npm.md) describes the searcher's perspective. Use it to identify missing terms. Search matches alone cannot establish fit.

The [saved cases](evals/cases.acp-evals.mjs) cover a themed, complete micro package with years of inactivity, a misleading synonym, an unshipped feature and requests to name or test a package.

## Research findings

| Question | Proposed decision | Evidence to check |
| --- | --- | --- |
| [Developer decisions](#what-makes-a-developer-keep-or-replace-a-package) | State the fit, cost and limits before installation. | Can a reader reject the wrong tool for the right reason? |
| [Information architecture](#design-the-readme-around-the-first-successful-use) | Keep the first use visible. Collapse optional detail. | What disappears in rendered Markdown or extracted text? |
| [Visual communication](#choose-a-demonstration) | Show motion when the change matters. | Can a reader identify the input, action and result? |
| [Brand and memory](#what-readers-remember) | Connect the reference to the task. | Can someone recall the name and explain the purpose later? |
| [Technical writing](#test-the-example-as-a-consumer) | Start with the smallest complete example. | Does the published example run with the advertised install? |
| [Example selection](#what-should-vary-between-examples) | Vary the situation within the work people do. | Who needs this result, and what would they do differently if it changed? |
| [Voice and tone](#write-like-the-person-who-built-it) | Keep the author's voice and explain the choice. | Can a reader predict what changes with a different input? |
| [Launch campaign](#give-people-something-worth-sharing) | Give each post a separate job. | What could someone try after seeing just this post? |
| [Discovery](#help-someone-find-it-without-knowing-the-name) | Check different words and search surfaces. | Does a task query find a suitable package without its name? |
| [Discovery through use](#when-the-result-reaches-someone-else) | Follow the result to the next reader. | Does the reader have a reason to follow the link? |
| [Experimental design](#how-to-test-these-decisions) | Test tasks independently and ask humans about reactions. | Which result would change the recommendation? |

This review continued in the original workshop context. It used published studies, platform documentation, public examples and the author's screenshot. The four direct checks cover registry search, text extraction, a published example and wording in five READMEs. No human or simulated participant compared drafts for this review.

### Help someone find it without knowing the name

In [five vocabulary studies](https://zhang.ist.psu.edu/teaching/504/readings/Furnas.pdf), two people independently chose the same term less than 20% of the time in each domain. This 1987 result explains why alternate terms matter. It cannot predict an npm search rank.

| Surface | Evidence and proposed action |
| --- | --- |
| [npm website](https://docs.npmjs.com/searching-for-and-choosing-packages-to-download/) | Search uses the title, description, README and keywords. Keep the name. Put the operation and its result in the description. Use keywords for accurate alternatives. |
| [GitHub repository search](https://docs.github.com/en/search-github/searching-on-github/searching-for-repositories) | The default fields are name, description and topics. README search requires a qualifier such as `in:readme`. Write a useful About description and propose relevant topics even if the README is excellent. |
| [Google Search](https://developers.google.com/search/docs/fundamentals/seo-starter-guide) | A search result can use a passage from the page. Put the task and result in a clear sentence. Google can match related terms and ignores the HTML keywords tag. Keep npm keywords in the package manifest. Avoid repeating every variant in prose. |
| [agent-packages](https://github.com/3rd-Eden/agent-packages) | A matching passage can help an agent check a capability. Write a whole sentence that names the operation, its direction and its limits. Distinguish what the package does from what a dependency or caller does. |

Start with a user task before reading competing descriptions. Compare the words in real questions, alternatives, examples and issues. Check the actual version before adopting a term. For a converter, “HTML to Markdown” and “Markdown to HTML” describe different products. Test the wrong direction as well. Never add unsupported competitor names, integration claims or unrelated popular keywords.

For a workspace, check which directory ships. [npm reads the package root README](https://docs.npmjs.com/about-package-readme-files/) and updates the package page on publication of a new version. A GitHub edit can leave the npm page unchanged. Distinguish prepared files, remote settings and published state. Do not publish a release or change remote settings as a side effect of drafting.

#### Direct check 1. Search by name and by task

I queried the public [npm registry search endpoint](https://registry.npmjs.org/-/v1/search?text=argv%20parser&size=20) with `text` set to each phrase and `size=20`. I recorded the one-based position of the exact package name. Each name alone ranked first. A dash means the target was absent from the returned page. The registry rate-limited eight requests. All eight completed on a slower retry.

| Package and observed version | Search A | Rank | Search B | Rank |
| --- | --- | ---: | --- | ---: |
| [primus 8.0.9](https://github.com/primus/primus) | real-time abstraction | 3 | switch websocket frameworks | 7 |
| [argh 1.0.0](https://github.com/3rd-Eden/argh) | argv parser | 2 | parse command line options | — |
| [timbers 1.0.0](https://github.com/3rd-Eden/timbers) | short long flags | — | alias cli options | — |
| [supply 0.0.4](https://github.com/bigpipe/supply) | plugin system | — | middleware stack | — |
| [finn 1.1.0](https://github.com/observing/finn) | css preprocessor | — | css transformations | — |
| [ora 10.0.0](https://github.com/sindresorhus/ora) | terminal spinner | 1 | loading indicator | — |
| [chalk 6.0.1](https://github.com/chalk/chalk) | terminal styling | — | color console output | 10 |

Five of 14 task queries returned the target in the first 20 results. Even Supply already mentions both plugins and middleware in its description. A missing result calls for investigation. Adding another synonym cannot guarantee a rank.

This was a convenience sample with handpicked queries after reading metadata. It tests one endpoint at one time. It cannot establish the effect of a name, estimate typical search success or show what an edit would change. For a comparison, collect additional phrases from independent users before editing. Record results for the same queries and an unchanged comparison package after publication. Report index changes separately from checks on local drafts.

A [2024 JavaScript package selection study](https://clei.org/cleiej/index.php/cleiej/article/view/663) found that the models it tested could explain recommendations while ranking less effectively than the specialist system. Those models and tasks differ from today's agents. Grade retrieval, selection and the accuracy of the explanation separately.

### What makes a developer keep or replace a package

A [2021 analysis of 19,652 Java repositories](https://hehao98.github.io/files/2021-migration-empirical.pdf) found 14 reasons for switching libraries, including integration, usability and maintenance. A [2024 preliminary study of 2,763 npm libraries](https://arxiv.org/abs/2406.11363) linked dependency removal to size and performance concerns. These studies describe existing projects. They cannot tell us why an individual visitor left a README.

For a small library, make the cost of adoption easy to assess. State the supported environment, the task the caller still owns and any meaningful runtime dependency or side effect. Compare alternatives on the same input. A claim about bundle size needs the version, build and unit. Omit comparisons that cannot be reproduced.

For example, [Argh](https://github.com/3rd-Eden/argh) parses options. [Timbers](https://github.com/3rd-Eden/timbers) works on an object after parsing. Someone who already has a parser can use Timbers directly. That distinction helps a reader avoid an unnecessary dependency and gives each sibling a reason to exist.

### Tell readers when a small package is done

**A micro package can be complete for years.** Time since the last commit tells us when the repository changed. It cannot tell us whether the author considers the scope complete, whether the package still works or whether someone will fix a bug.

The [study of 393 GitHub READMEs](https://soarsmu.github.io/papers/2019/Prana2019CategorizingGithubReadme.pdf) classified 4,226 sections and found frequent gaps in purpose and status. [Interviews with 16 developers and a survey of 115](https://pure.tudelft.nl/ws/portalfiles/portal/82396020/Selecting_Third_Party_Libraries_The_Practitioners_Perspective.pdf) identified documentation and maintenance among selection factors. This describes what developers consider. A commit count is a poor answer to their underlying question.

Separate three questions in the README when they affect adoption.

| Reader question | Evidence |
| --- | --- |
| Does it do everything the author intends? | An explicit scope statement or maintainer decision. A small public API alone cannot settle this. |
| Will it work in my project? | Released version, runtime requirements and checks actually run. State the tested combination when useful. |
| What happens if I find a bug? | A stated support policy, issue route, archive notice or migration advice. Check whether an [npm deprecation](https://docs.npmjs.com/deprecating-and-undeprecating-packages-or-package-versions/) applies to one version or the whole package. |

[Repo Status](https://www.repostatus.org/) distinguishes stable, usable software with limited support from software whose maintainers have stopped support. [Moment](https://momentjs.com/docs/) makes its own maintenance policy prominent. Neither policy applies automatically to another package.

When a maintainer confirms both scope and support, the README can say this.

> **Feature complete.** This package does one thing. No new features are planned. We still review bug reports and compatibility fixes.

If the maintainer has only confirmed that the package is complete, omit the support promise. If intent is unknown, describe verified behavior and ask the maintainer only when the answer changes the guidance. Never manufacture activity, suggest a release to appear active or infer abandonment from age.

### Design the README around the first successful use

The proposed default order below is an editorial choice. A [study of 5,000 repositories](https://petertsehsun.github.io/papers/jss_2023_readme.pdf) found associations between README features and popularity. It did not establish a causal recipe for adoption.

| Order | What the reader should get |
| --- | --- |
| 1. Name, artwork and opening | A distinctive first impression, a plain sentence about the task and a reason to care. Show the result early. Keep the promise legible without images. |
| 2. Why and fit | A recognizable problem, a concrete advantage and any reason to choose something else. Put a material limitation or status warning before installation. |
| 3. Install and quick start | Requirements, a copyable command, the smallest useful example and the expected result. Start in a clean consumer project. |
| 4. Examples | Real tasks in increasing complexity. Reuse the opening demonstration so a reader can reproduce it. |
| 5. API and limits | Inputs, outputs, defaults, errors, compatibility and tradeoffs. Link deeper reference material when it interrupts the first use. |
| 6. Help and project status | Support route, maintenance expectations and license. A link to `CONTRIBUTING.md` is enough for contributors. |

Keep the order predictable. Combine short sections for a single-function package. Add a comparison, migration guide or FAQ only when it answers a real decision. Include badges that communicate useful facts. [GitHub builds a table of contents](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-readmes) from headings. Use clear labels even when the prose is playful.

In a [controlled study of REST API documentation](https://homepages.ecs.vuw.ac.nz/~craig/publications/vlhcc2017-sohan.pdf), developers given usage examples completed tasks more successfully. The study involved one API. [Google's sample code guidance](https://developers.google.com/tech-writing/two/sample-code) recommends testing examples and showing dependencies and expected output. Run the advertised path against the version a reader receives. Label fragments. Report examples that could not be verified.

A [study of over 100,000 documentation users across four cloud services](https://cmustrudel.github.io/papers/chi2024doc_logs.pdf) observed different reading patterns. This motivates testing short and detailed paths. It does not prove that collapsed sections improve adoption.

Use [GitHub's details and summary elements](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/organizing-information-with-collapsed-sections) for long responses, exhaustive options or additional integration examples. A label such as “Full JSON response” tells the reader what they will find. Keep prerequisites, side effects, limitations and the first example visible. Check rendered pages and raw Markdown. Test what the agent actually receives before assuming it can read collapsed content.

The [GOV.UK design research on details](https://design-system.service.gov.uk/components/details/) reports that some readers avoid opening a disclosure because they expect to leave the page. Try reading the README with every disclosure shut. A newcomer must still be able to decide, install, run and recognize success. An advanced reader should know which disclosure to open from its label alone.

#### Direct check 2. What a package search agent can read

I passed the sentence “Run asynchronous hooks in registration order.” through the local [README reader](https://github.com/3rd-Eden/agent-packages/blob/35eb234aed7f2b2c0d53d56f9856d28ce550bffb/src/readme.js) and [evidence selector](https://github.com/3rd-Eden/agent-packages/blob/35eb234aed7f2b2c0d53d56f9856d28ce550bffb/src/relevance.js). The checkout reported version 0.3.0 at commit `35eb234`, with Marked 18.4.1 and Node 24.9.0. Each fixture began with the same unrelated sentence. I supplied one candidate at a time to `readmes()` and searched its passages with `evidence()` for `asynchronous hooks`.

| Placement | Result in this checkout |
| --- | --- |
| Markdown paragraph, list item or fenced example | Each yielded the sentence as evidence. |
| Heading alone, table cell, image alt text, HTML image title, centered HTML paragraph or summary label | None yielded the sentence. |
| Text immediately after the summary without a blank line | The reader skipped it. |
| Markdown paragraph separated from the summary by a blank line | The reader retained it. |
| Paragraph identical to the package description | The reader retained it. The selector skipped the duplicate. |
| Paragraph beyond the first 32,768 characters | The reader skipped it. It also caps extraction at 100 passages. |
| A sentence denying support for asynchronous hooks | The selector returned the denial as evidence. Check the meaning before accepting a match. |

Use ordinary Markdown for the first useful claim. Keep the claim outside any centered HTML artwork. Use a distinct example to substantiate the description. Keep alt text for readers. Other agents can process HTML differently, so these results apply only to this reader.

```markdown
The runner awaits each hook before it starts the next one.

<details>
<summary>Execution order for asynchronous hooks</summary>

Run asynchronous hooks in registration order.

</details>
```

### What should vary between examples?

The old instructions asked for a meaningful input and a reproducible result. An agent could meet both requirements by choosing an easy result first and inventing a reason to show it. The missing check was whether someone already had a reason to do the work.

In [the Deadass example](https://github.com/3rd-Eden/deadass#quick-start), the byte dump proves that an order ends in a line feed. [The author spotted a similar check elsewhere](https://x.com/3rdEden/status/2135150343407153557). Who needs that last byte? A developer trying to keep an agent working needs to distinguish an edit from evidence that the fix works.

**Can the model pick a random starting point?** In [Ansari’s experiment, table 6](https://arxiv.org/pdf/2610.36178#page=13), 42 was the most probable choice from 1 to 100 in 13 of 33 instruction-tuned conditions. Other choices led in the remaining 20. This measures a preference under a particular prompt. It cannot explain the origin of any one example.

**What does a seed buy?** [Agrawal and Goyal, table 1 and §5](https://arxiv.org/pdf/2601.18053), tested 100 list prompts, each repeated 100 times. With a fresh random word, the median number of distinct items for unordered lists rose from 18 to 35 on Gemma 3 4B and from 16 to 18 on Claude 3.5 Sonnet. [Misaki and Akiba, §5.1.2](https://arxiv.org/pdf/2510.21150#page=7), also found that varying an external string helped DeepSeek-R1 sample from a fixed set of choices. Neither study tested whether a developer would use a generated example.

**How do we get two different drafts?** [Misaki and Akiba’s open-ended trials, appendix on external randomness](https://arxiv.org/pdf/2510.21150#page=30) also found limits to supplying a random string alone. An external seed can help the writer start somewhere new. Two writers can still choose the same problem from a short list. For two equally probable choices, two independent draws agree half the time.

The [consumer check](scripts/consumer.mjs) with `--prompts` gives each writer a question, a position and the command to use that position. A question alone leaves the writer free to pick the first plausible task. The prompt tells the writer how to use the seed with evidence from the project. When writers submit their choices, the same command uses the shared key to draw one random starting point and assign successive positions in the same list of unused problems. A retry keeps its position. A position past the available problems stops the selection. This is a design choice for this skill. The research did not test this procedure.

**What should stay fixed?** [Microsoft’s guidance on examples](https://learn.microsoft.com/en-us/style-guide/developer-content/code-examples) starts with common tasks. Keep the purpose, requested inputs and verified results fixed. A change to a number can leave the whole lesson unchanged. Conversely, the same command can teach a different decision. [A reanalysis of text similarity](https://arxiv.org/abs/2609.33936) found substantial overlap even between answers with different ideas. Check the decision and the remedy across the [whole set of drafts](evals/README.md#example-selection). Writers can interpret the evidence differently, so compare their actual examples before delivery.

### Test the example as a consumer

A [2011 Microsoft field study](https://www.microsoft.com/en-us/research/publication/field-study-api-learning-obstacles/) collected experiences from over 440 developers. Obstacles included understanding intent and finding the API for a scenario. Use a verb and an outcome for the example heading. Explain where the input comes from, which operation changes it and what to expect. Leave exhaustive signatures and variations in the reference.

The old check covered the first example and changed runnable examples. A site could pass a preview while its Copy button still gave visitors a command that worked only in the source repository. The folder that holds the site tells us where to build it. The confirmed audience tells us where each example must work.

For npm, the [`bin` field](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#bin) gives the installed command name. [Node.js package entry points](https://nodejs.org/api/packages.html#package-entry-points) determine which imports work. A private file can ship in the archive and still fail as an import. [npm exec](https://docs.npmjs.com/cli/v11/commands/npm-exec/) can fetch a missing package. Check which installation ran. The [offline site test](evals/examples.test.mjs) compares the same task inside a checkout and outside it with only the packed package installed.

An empty project answers a second question. Can the reader get that build? [npm install](https://docs.npmjs.com/cli/v11/commands/npm-install/) accepts a name, a folder or an archive. In a project where we had installed an archive, installing the name offline kept the local dependency. The command worked there and failed in an empty project. [npm view](https://docs.npmjs.com/cli/v11/commands/npm-view/) can show which commands the release declares. The [registry test](evals/release.test.mjs) keeps the version fixed and changes which build the registry serves. Only the release with an installed command supports a public quick start.

#### Direct check 3. The first example in Timbers

I checked the [published Timbers 1.0.0 archive](https://registry.npmjs.org/timbers/-/timbers-1.0.0.tgz) against the registry checksum and placed its manifest and implementation in a temporary consumer project. Node 24.9.0 ran the [README usage example](https://github.com/3rd-Eden/timbers#usage) as CommonJS with only Timbers available.

1. The original example stopped at a syntax error. A period follows `process.cwd()` where the object needs a comma.
2. With only that punctuation fixed, Node could not find `argh`. The installation example specifies only `timbers`.
3. This standalone version passed an assertion on the complete returned object. It also shows that the short key remains.

```js
const timbers = require('timbers');
const flags = timbers(['-c, --cwd'], { c: 'src' });
console.log(flags);
// { c: 'src', cwd: 'src' }
```

I also ran `timbers(['-c, --cwd'], { cwd: 'dist', c: 'src' })`. The returned object was `{ cwd: 'src', c: 'src' }`. With only `{ cwd: 'dist' }`, the result was `{ cwd: 'dist' }`. A caller that wants to reject conflicting values must check them before the call.

Keep the pirate opening. Put the standalone example first. Follow it with the Argh integration and name both packages in that install step. A maintainer's checkout could hide the missing dependency. These observations concern the documentation. The package was left unchanged.

### Make the package recognizable before the click

The author's hover card for [Gum](https://github.com/charmbracelet/gum) shows a pink wordmark, a pack of gum, bubbles and one line about shell scripts on a continuous purple field. The artwork carries the theme. The text explains the use. The surrounding dark card belongs to the client.

In this example, the public page specified the same [repository image](https://repository-images.githubusercontent.com/502193049/988f298e-d3fa-4337-9e46-0c54df302946) in `og:image` and `twitter:image`. The [README source](https://github.com/charmbracelet/gum/blob/main/README.md) uses separate header art and a demonstration GIF with a link to the script. The screenshot client's choice of tag and color remains unknown.

Plan three related assets. Give each a distinct job.

1. **Link preview.** Compose a self-contained image with the name, one recognizable object and a short promise. Extend the background to the edges and keep key content clear of the crop. Check it at actual card size. [GitHub recommends 1280 × 640 pixels](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/customizing-your-repositorys-social-media-preview) and accepts PNG, JPG or GIF under 1 MB. Prepare a static PNG by default. GitHub has a separate Social preview setting. A README header alone cannot set it.
2. **README header.** Carry the same visual idea into a layout that works on narrow screens and light or dark backgrounds. Keep the package name and purpose as searchable text. Preserve existing artwork when it works. Develop original assets for this package.
3. **Demonstration.** Show one real task from input to visible outcome. Prefer an animated GIF for a CLI or interaction, a screenshot for a static result and a small input/output example for an invisible transformation. Provide the command or source beside the image. Never depict invented results as product output.

Give an informative image [an alt description of its result](https://www.w3.org/WAI/tutorials/images/informative/). Use `title` for optional context. Keep a useful final frame. Text alternatives explain content and do not stop motion. For automatic motion beside text, [W3C guidance](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html) supports a short animation that stops within five seconds total or a way to pause, stop or hide longer motion. A two-second loop that repeats forever still runs longer than five seconds.

### Choose a demonstration

A [2020 review of 194 studies](https://doi.org/10.1111/jcal.12476) found a useful distinction. In a reanalysis, animation helped when learners needed to understand how something changed over time. This evidence concerns learning. It leaves the effect on package clicks and installs open.

| What the reader needs to see | Proposed demonstration | Keep available as text |
| --- | --- | --- |
| A CLI prompt filters a list or a UI reacts to input | A short GIF from a real run. Start just before the interaction and hold the final state. | Command, input and expected selection |
| A theme, formatter or report changes appearance | A screenshot or two stills at the same scale | The setting that produces the visible difference |
| A utility transforms a value | A copyable before-and-after example, as in Timbers | Exact input, return value and any mutation |
| A dispatcher calls handlers in order | A short event trace. Use motion if timing changes the meaning. | Registration order, observed order and failure behavior |

Use the first frame and the last frame as a check. If two stills lose the important part, show the transition. If the crucial information is a value someone will copy, let them copy it. Test the asset at README width and at phone width. If a reader has to zoom into the terminal, recapture a smaller task.

### What readers remember

In [three experiments with fictitious brands](https://repositorio.ucp.pt/bitstream/10400.14/41215/1/69797778.pdf), a name and logo that evoked the same idea often helped recall. Recognition showed a different pattern. This gives us a hypothesis for Gum's packaging, with no evidence of an effect on npm installs. [bat](https://github.com/sharkdp/bat) connects its visual joke to the familiar `cat` command. [ora](https://github.com/sindresorhus/ora) puts its personality in runnable examples. [Primus](https://github.com/primus/primus) pairs a reference with a technical explanation. Borrow the approach and preserve the author's own voice.

Two findings qualify the case for personality. In [three advertising studies from 2009](https://doi.org/10.1002/cb.278), humor could improve memory for an ad while making the product harder to remember. [Three studies published in 2025](https://doi.org/10.1002/mar.70042) found a recall benefit from nostalgia, particularly for familiar, personally relevant brands. Remembering a film and remembering a new package named after it are different tasks.

Keep the reference next to the useful operation. For example, “Argh! Shiver me timbers. Give `-c` and `--cwd` the same value after parsing.” Later, ask readers to name the package and explain what they would use it for. Ask about the theme last to avoid giving away the answer. Preserve the author's humor even if the opening needs a clearer explanation.

### Write like the person who built it

We want readers to understand the advice and recognize who gave it. Test each goal separately. A sentence can sound warm and give dangerous advice. A precise sentence can leave the reader wondering what to do. The [voice guide](references/voice.md) turns these findings into an editing procedure.

#### Where controlled English helps

[ASD-STE100 Issue 9](https://www.asd-ste100.org/assets/files/ASD-STE100_ISSUE9.pdf) covers technical vocabulary and procedural writing. Rule 1.11 keeps the name of an item stable. Rules 5.2–5.4 separate instructions, use commands and put necessary conditions first. Apply those rules where a developer has to act. A CLI flag can keep its exact spelling. The sentence around it can say when to use it. Treat this as an adaptation. Formal compliance would require a wider check of vocabulary and grammar.

Two studies of aircraft maintenance instructions help set expectations. [Shubert and colleagues](https://journals.sagepub.com/doi/10.2190/WG69-D74B-4DLL-2WBK) found that readers understood complex procedures better and located information more easily. Completion times were similar. [Chervak and colleagues](https://journals.sagepub.com/doi/10.1177/154193129604000502) found particular benefits for difficult work cards and people who spoke English as a second language. Both studies predate Issue 9 and concern maintenance tasks. They give us a reason to simplify a risky setup step. They tell us little about the rhythm of a good story.

#### What developers need to know

[Robillard and DeLine](https://www.microsoft.com/en-us/research/publication/field-study-api-learning-obstacles/) studied developers learning APIs at Microsoft. Developers needed intent, examples and a way to connect an API to their situation. [Uddin and Robillard](https://www.cs.mcgill.ca/~martin/papers/ieeesw2015.pdf) found that practitioners rated ambiguous, incomplete and incorrect content especially severe. Cutting a paragraph can make all three worse. Save the condition that changes which command to run or which value to check.

In [an experiment with 650 people](https://journals.sagepub.com/doi/10.1177/0261927X20902177), technical jargon made science information harder to process even when readers had definitions. Those participants were reading science material. A developer who searched for an MCP host has different prior knowledge. Keep the term that got them here. Spend the explanation on what the package adds. Show which files the host receives or what survives the next session. A glossary cannot make that decision for them.

#### What makes a voice recognizable

[Google's developer style guide](https://developers.google.com/style/tone) recommends the directness of a knowledgeable colleague. Its [editing exercise](https://developers.google.com/tech-writing/two/editing) starts from a reader and a task. [Mailchimp's guide](https://styleguide.mailchimp.com/voice-and-tone/) distinguishes a stable voice from tone that changes with the reader's situation. These are editorial practices. For a themed package, keep a character's reaction near a result. Put a plain recovery instruction next to a failure. Readers can enjoy the first and find the second in a hurry.

Compare the public openings of [Argh](https://github.com/3rd-Eden/argh), [Timbers](https://github.com/3rd-Eden/timbers) and [Primus](https://github.com/primus/primus). Argh takes pride in doing one small job. Timbers turns the name of its sibling into the first word of a joke. Primus puts a Transformers reference beside the cost of getting stuck with one transport. What connects them is the maintainer's opinion about how much of a developer's code the package should own. Copying the pirate vocabulary into a new project would miss that.

For example, after the Timbers greeting we could write “Extend your CLI with seamless argument aliasing.” That sentence gives the reader no way to tell when to call the package. Try “Already parsed `-c`? Timbers gives `--cwd` the same value.” The second line keeps the casual opening, shows the result and tells someone who already chose a parser why this package still fits.

In [a short story experiment](https://pmc.ncbi.nlm.nih.gov/articles/PMC11244532/), access to generated ideas improved some individual ratings while making stories more alike. [A study of biomedical abstracts](https://pubmed.ncbi.nlm.nih.gov/40601754/) found shifts in the frequency of particular style words across millions of texts. Neither study identifies who wrote a given README. Our practical response is to start with the owner's own language and a surprising observation from this project. A fixed collection of approved jokes or replacement adjectives risks making every package sound alike.

#### What a specialist model can measure

[Jacob Posel shared a tweet writer](https://x.com/jacob_posel/status/2127470258923712881). His [published method](https://huggingface.co/poseljacob/Inkling-2-Mini-tweet-v5/blob/main/METHODOLOGY.md) describes 619 tweets from 64 accounts, comparisons on matched topics and checks on authors held out of training. One incoherent draft earned a 93% human score. The team added separate checks for logic and fidelity. The reported detector performance measures classification under their test conditions. It cannot tell us whether a developer can use a package.

Borrow the separation of tests. Start from the few facts a post must preserve. Draft from those facts in the author's voice. Then compare the claim with the original result, including the inconvenient detail. Only then judge how the line sounds. This works with the model already available. If we compare specialist writers later, give them the same evidence, hide model labels and reserve whole packages for the final test.

#### Direct check 4. Read five package READMEs

These observations from local checkouts suggest changes to test with readers.

| Package | What to keep or change | What to check |
| --- | --- | --- |
| agent-models | Keep “Same pigeon, different feathers.” Replace “no single known tier” with the cause. “Haiku 4.5 and 5.5 have different prices. Include the version so `tier` can pick a price band.” | Can a reader distinguish an unknown band from an empty list of alternatives? |
| dryrag | “Decides what makes a revision fresh” leaves the choice implicit. Try “Your app decides when to reuse a file. If the test command changes, mark the old file `stale` in `assess`.” | Can a reader tell which input belongs in the key and which should trigger a new revision? |
| agent-packages | Keep the search for middleware that can run a stack. One candidate could only print it. Keep the partial search warning beside the result. | Can a reader explain why the agent sees a short list even though the CLI reads many files? The byte count describes output. |
| melusine | Keep the question about being a quarter short. Explain why the test can fail even when the vending machine takes the correct branch. | Can a reader predict the final check after changing the credit? |
| acp-evals | Keep the tape analogy. Put the rule about new instructions beside the promise of another look at a run. | Does the reader know when they need a new recording? |

We checked the first distinction with `agent-models` 0.4.0 locally. With an empty candidate list, `tier('haiku', [])` returned `undefined`. Specifying 4.5 returned the `low` band. Specifying 5.5 returned `default`. Both versions returned an empty `models` array. The reader needs to know whether to specify a version, check for missing prices or supply more candidates.

For an independent check, give different readers the same task with the old or revised text. Ask what will happen before they run the command. Change one input and ask again. Record predictions, incorrect actions and requests for help. Then ask which line they remember and whether it sounds like the maintainer. Keep that judgment separate from developer task success. [Readability formulas](https://www.ahrq.gov/talkingquality/resources/writing/tip6.html) miss much of what makes a passage understandable. A shorter sentence can still hide the actor.

### What the command tells you

In an isolated review of Diagnostics, the agent checked who reads the logs. It missed the name already present in an input. A maintainer can send a teammate a reproduction command that starts with `DIAGNOSTICS=queue`. The teammate can learn which library controls the trace without adding a word to the log.

The [development examples](https://github.com/3rd-Eden/diagnostics/blob/94164af010e7fc8b72c509636378bef20f6b3dac/README.md#processenv) use `DEBUG`. The [Node adapter](https://github.com/3rd-Eden/diagnostics/blob/94164af010e7fc8b72c509636378bef20f6b3dac/adapters/process.env.js#L9-L11) reads `DEBUG || DIAGNOSTICS`. We ran a logger named `queue` with each variable set separately. Both printed `queue: retry`. With `DEBUG=web` and `DIAGNOSTICS=queue` together, the logger stayed silent. The [browser adapter](https://github.com/3rd-Eden/diagnostics/blob/94164af010e7fc8b72c509636378bef20f6b3dac/adapters/hash.js#L9-L11) also accepts `#diagnostics=queue`. This verifies the options. How often people exchange them remains unknown.

### When the result reaches someone else

The person who picks a tool and the person who first sees its work can be different people. The [discovery guide](references/discovery-through-use.md) checks who else uses that work before considering a link.

**What we missed in Visionairy.** A contributor can read `VISION.md` on GitHub. An agent loads it on every task. A byline would consume context each time. The same problem applies to a review passed to another agent. The [README extraction check](#direct-check-2-what-a-package-search-agent-can-read) also shows why the rendered page alone cannot establish what an agent receives.

The owner ruled out distributing evaluation results. A snapshot ages as the project changes. Asking authors to maintain extra documentation for us adds work. A prompt for someone who has already adopted the tool serves a different purpose. The optional README credit pairs the yarn with the name Visionairy. Readers can search for the name or follow the link to the repository. The credit stays out of agent inputs.

There was a simpler fix in our own guides. In a clean project install, all 11 guides pointed to `../../README.md` for the skills table and installation instructions. All 22 links resolved to a missing `.agents/README.md`. The guides now point to the public sections and keep their own instructions local.

| What the reader wants | Examples in use | What to check |
| --- | --- | --- |
| Who made this? | [cosplaying](https://github.com/3rd-Eden/cosplaying#set-the-attribution-text) links to the package by default. Teams can change the byline and point it to their policy. [Renovate](https://docs.renovatebot.com/configuration-options/#prfooter) lets maintainers set the last line of a generated pull request. [Sphinx](https://www.sphinx-doc.org/en/master/usage/configuration.html#confval-html_show_sphinx) has a switch for the generator credit. | Does the owner want the credit? Can they remove it without losing a required disclosure? |
| Why did this happen? | [ESLint rules](https://eslint.org/docs/latest/extend/custom-rules) can supply a documentation URL that an editor shows at a violation. | Does the link explain this rule? Can the host already show it? |
| Can I reproduce it? | A [Prettier bug report](https://github.com/prettier/prettier/issues/20048) links to the playground. [StackBlitz](https://developer.stackblitz.com/guides/integration/open-from-github) lets readers open a project's example. | Can the reader try a public example without exposing the sender's data? |
| Is this still passing? | [GitHub Actions](https://docs.github.com/en/actions/how-tos/monitor-workflows/add-a-status-badge) lets maintainers copy a workflow badge into a README. | Which branch does it describe? Can the recipient see it? Does it load an external resource? |

**Who gets to decide?** In [T3 Code at revision 74f98bd](https://github.com/pingdotgg/t3code/blob/74f98bd35a8b4eac9961862a3c080efd90c4110a/apps/web/src/components/GitHubStarPrompt.tsx), the prompt checks for an existing star and offers a choice. The button calls the action. Dismissal is recorded. This path gives no evidence that connecting GitHub adds a star. On a shared machine, even the connected account can belong to someone else. A plain link lets the reader choose on GitHub.

[GitHub's rules](https://docs.github.com/en/site-policy/acceptable-use-policies/github-acceptable-use-policies) restrict advertising in other people's accounts and inauthentic activity. [Google's link spam examples](https://developers.google.com/search/docs/essentials/spam-policies#link-spam) include links distributed in site templates and footers to manipulate rankings. Keep optional credit relevant and visible. A small font cannot fix an unwanted promotion. The [CLI guidelines](https://clig.dev/#output) explain why a line added to standard output can also reach the next program in a pipe.

**Check the destination.** We sent `<small>Made with [Example](https://example.org/).</small>` to [GitHub's Markdown endpoint](https://docs.github.com/en/rest/markdown/markdown#render-a-markdown-document) in `gfm` mode. It kept the link and removed the tags. An HTML anchor inside `<small>` gave the same result. Markdown emphasis survived. Check other renderers separately.

**What would count as success?** In [Aral and Walker's randomized trial](https://aisel.aisnet.org/icis2010_submissions/44/), personal messages led to more adoptions per message. Broadcasts reached more people and led to more adoptions overall. That Facebook study cannot predict adoption from a README credit. Try the handoff with and without the proposed link. Ask recipients to explain a result or reproduce it. Ask senders whether they would keep the link. Treat actual reuse as separate evidence.

### Give people something worth sharing

The [wasmshake install post](https://x.com/Cyb3ristic/status/2135466655224398165) closes a thread. The [16.3-second opening](https://x.com/Cyb3ristic/status/2135451264108671230) shrinks one package on screen as a mascot shakes. At about eight seconds the same operation repeats across five packages. Sound follows the movement. The command stays on screen at the end.

The [25.4-second follow-up](https://x.com/Cyb3ristic/status/2135451267476476034) starts with a cost question. It shows blurred placeholders becoming photos in two interfaces. The next images cover [other packages](https://x.com/Cyb3ristic/status/2135451269615550860) and [a deployment constraint](https://x.com/Cyb3ristic/status/2135451272233005158). A reader gets a reason to care before the final links.

This is the production standard for a campaign. Show a result, show what someone can do with it, test its limits and make it easy to try. The thread illustrates the sequence. We did not reproduce its benchmarks or cost estimates. The clips alone cannot tell us how they were made or how many viewers adopted the package.

Pick a demonstration with a surprising, verifiable result. Try an origin story, a before-and-after example, a small teaching moment or a common misconception. Use the strongest angle the evidence supports. Show the command or essential code, the outcome and a direct link. For an article, expand the problem and explain the tradeoffs. Keep the final draft in chat.

In [a developer study of Twitter](https://research.cs.queensu.ca/home/ahmed/home/teaching/CISC880/F18/papers/Software-Developers-Twitter-DCS-350-IR.pdf), researchers surveyed 271 GitHub users, interviewed 27 developers and conducted a follow-up survey with 1,413 respondents. Developers reported learning about tools, keeping up with changes and promoting projects. These are self-reported uses of a particular platform. They suggest a useful writing test. What can another developer teach a colleague by forwarding this link?

Use the opening tweet to show the benefit. Give each follow-up a different job. Let readers try one thing, see where a choice matters, read a worked article and discuss a real obstacle. A reader may see these in any order. If a necessary caveat will not fit, narrow the claim. [X counts standard posts by weight](https://docs.x.com/fundamentals/counting-characters). A link uses 23 characters, even when the article still needs a URL.

The [campaign guide](references/campaign.md) uses days 0, 2, 4, 6 and 8. This is an editorial choice. It leaves time to answer questions between posts. Publishing the article an hour before its tweet gives the author a chance to check the live link. [Research on repeated advertising](https://ucrisportal.univie.ac.at/en/publications/advertising-repetition-a-meta-analysis-on-effective-frequency-in-/) concerns exposure and recall under other conditions. A publishing schedule cannot guarantee that any developer sees a given post. We have no evidence for a universal best hour or interval.

Before the next post, look for a concrete attempt, a question about a step or an example from a user's own project. Use repeated questions to improve that post and the relevant README section. Compare campaigns only when release size, audience and observation windows are comparable. Record what changed. A rise in visits after a post alone cannot establish cause.

A [study of 44,544 tweets linking to 2,370 repositories](https://cmustrudel.github.io/papers/fang2022twitter.pdf) found a larger effect on stars than on new contributors. It did not measure sustained library use. The platform and population also differ from a future launch. Treat [GitHub visits, referrals and clones](https://docs.github.com/en/repositories/viewing-activity-and-data-for-your-repository/viewing-traffic-to-a-repository) as attention signals. A working integration, repeat use or an independent downstream example is stronger evidence of adoption.

The author's account of the search for a plugin system suggests this opening tweet.

> We went looking for a plugin system. The package we needed called it middleware.
>
> Try searching by what the code does.
>
> `npx agent-packages "plugin system" "plugin manager" "middleware stack" "hook runner" "compose middleware"`
>
> https://github.com/3rd-Eden/agent-packages

[npm's 2014 explanation of download counts](https://blog.npmjs.org/post/92574016600/numeric-precision-matters-how-npm-download-counts-work.html) included automated downloads. This historical definition cannot establish the exact current filters. A download count alone cannot identify distinct adopters. Track reach, first success and sustained use separately.

### How to test these decisions

The [GOV.UK usability testing guide](https://www.gov.uk/service-manual/user-research/using-moderated-usability-testing) recommends believable tasks with a clear goal and no clues to the solution. [τ-bench in 2024](https://arxiv.org/abs/2406.12045) checked end states across repeated runs and found inconsistent agent performance. A [2026 comparison with human participants](https://arxiv.org/abs/2601.17087) found that changing the simulated user model shifted agent success by up to nine percentage points in retail tasks. The magnitude does not transfer directly to coding. It justifies separating human reactions from agent behavior.

For developer tasks, give [synthetic developer testing](../synthetic-developer-testing/README.md) the baseline, candidate and a neutral task. Keep expected outcomes in the grader. Test brand memory separately with people. These are proposed trials.

| Decision | Change one thing | Measure | What would change the recommendation? |
| --- | --- | --- | --- |
| Is the first example sufficient? | Standalone example first versus an integration first | Run in a clean consumer project. Record successful output, missing installs and outside help. | If the short path hides a required step, restore it. |
| Should a section collapse? | Identical text expanded or collapsed | Check whether readers find the answer, time to find it and whether the target agent receives the text. | Move missed prerequisites or common answers into view. |
| Does motion help? | Same task and wording with a GIF or matched stills | Ask people to predict the next state and repeat the action. | Prefer stills when motion obscures the result or readers miss a step. |
| Does the theme reinforce the package? | Same name and promise with two visual treatments | Record unaided name recall and correct task recall after the same delay. Ask about prior familiarity. | If readers remember only the joke, connect the art more closely to the task. |
| Is the recommendation accurate? | A suitable task and a near miss | Check both correct selection and correct rejection. | If success depends on a capability the package lacks, revise the claim. |

Freeze the implementation, budget, tools and inputs. Give each participant one version to prevent carryover. Assign human participants randomly where practical. Run agents repeatedly in fresh sessions with the same model. Keep the grader blind to the variant. Report successes over completed trials, timeouts, missing evidence and regressions separately. For a single example, report the observation without a population estimate.

Use field data for voluntary sharing and repeat use. A simulated endorsement cannot establish either. A human response about the theme also cannot establish that the package works.

## Proposed handoff for authoring

A full pass prepares the package metadata, consumer README, contributor material that needs to move, visible demonstration, header and link preview. Preserve useful existing assets. Apply and verify [GitHub settings](references/github.md) within scope and finish with the timed campaign and its media. A focused refresh changes only the requested material and reports related gaps. Keep releases and social posts separate.

The eight questions now have evidence and proposed decisions. The exact order of sections, the choice of visual by task and the effect of personality on real recommendations still need comparative trials. Keep these questions open when converting this research into skill instructions.
