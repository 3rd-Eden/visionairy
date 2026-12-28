# Give the project a home

## Check the examples

For a repair, record the question, input and expected result for each existing example. Preserve useful inputs and results. Start in the visitor's project with the [public release](examples.md#test-from-the-readers-side). Replace every source command and private import. If the release lacks the command, explain that before any future instructions. Remove install buttons and download links. Never put a test archive on the site.

Show the complete contents of any required file before its first use. Give the file a name in the visitor's project root. Leave the repository's fixture path and file alone. Create the input from the page in the temporary directory. After editing the page, start the next test shell with the returned `enter` line. Keep page checks in a separate shell.

**Read just the runnable blocks on the finished page.** Can a visitor still reproduce every result on your list? A common regression is to show the same success twice and move the failure into the explanation. Keep the failing input in the example that teaches recovery. Run it there.

After editing, open the page and click each Copy button. Capture the text passed to `navigator.clipboard.writeText` without changing the user's clipboard. Compare it with the visible code. Test copied installs in an empty project. Offline, check the text against the release evidence and test the remaining commands with the packed build. Check every later snippet too. If a browser is unavailable, exercise the actual handler and report what you could not verify. A matching attribute alone cannot prove the button works.

For a trusted, self-contained HTML page, run the [Copy check](../scripts/copy.mjs) from the package root with Node.js 24 and Chrome or Chromium. It flags commands that still name the source file behind a public binary. Set `CHROME_PATH` if necessary. Replace the path with the page you edited.

```sh
node .agents/skills/project-marketing/scripts/copy.mjs path/to/page.html --keep 'first input' --keep 'second input'
```

For a repair, replace each `--keep` value with a literal input that identifies an original case. The check looks for those strings in the HTML source of `pre` blocks before starting the browser. Omit the options for a new page. Check each call and its result yourself. A string in a comment cannot prove the code uses it.

The check uses a temporary copy with inline scripts and styles only. It reports what each button wrote and whether that text appears in a code block. Compare each result with the intended block. For external scripts, frameworks or custom controls, use the running site in a test browser.

If Chrome cannot start, use the host's supported browser or request browser access when permitted. For a local handler test, read the button, its data and the visible example from the finished page. Invoke the page's actual handler with a test clipboard. Never type the expected command into the test button. Compare the captured write with the example and run that text. Report that the browser check remains open.

## Decide whether to build

After the vision check, follow the trail a visitor would take. Inspect the README, package homepage, repository About link, existing documentation, source branches, site files, custom domain and deployment configuration. Check the actual site and Pages settings when access and scope permit. A missing folder in one checkout says little about what is live. Check whether a parent project already hosts the package.

- **Existing site.** Review the first view, working example, deeper documentation and path from a shared link to first use. Check the audience against the confirmed vision. Flag any step that assumes visitors work in the repository. Check the current release and the campaign promise against the page. Give specific findings and improvements. Preserve working routes and identity. Build changes only on request. Do not offer a second site by default.
- **No site found on a full pass.** Use the host’s question tool when available. Ask once with a concrete idea. “Would you like a dedicated GitHub Pages site for [project]? Visitors could [action] and see [surprising consequence]. I can build a local preview and leave publication to you.” Offer a local preview or a pass without a site. If remote status is unknown, say what you checked and make the offer conditional. In a text-only session, include the question with the other results.
- **No answer, no site or no questions allowed.** Finish all other requested work. Leave site files, deployment, settings and links untouched. Never take silence as consent. Keep a decline across follow-ups. A pending vision still stops all marketing.
- **Build already requested.** Start the agreed work without repeating the offer. Honor the requested format and host. For a review or concept alone, show the idea in chat. Leave files alone.

## Make the work worth sharing

Find a result the reader would interrupt a colleague to show. Start with a real run and a plausible wrong prediction. Change one condition. What becomes obvious the moment both results are visible? What would someone send, to whom, and why would the recipient try it?

Develop [independent directions](visual-identity.md#develop-an-original-direction) before selecting a format. Consider the strongest teaching idea, the most surprising interaction and the most expressive use of the project's identity. Compare them on the same task. Choose the one that makes the result hardest to forget and easiest to use. A single extraordinary reference page can carry the project. Avoid making a visitor sit through a film to reach it.

For example, a color tool could let two people compare how the same ink looks on different papers. A parser could turn an error reference into a detective story where deleting one character changes the verdict. A numerical library might need one beautifully annotated counterexample. Use these as questions about form. Build from the actual project and its evidence.

For an original site, prototype the hardest moment first. Try two genuinely different treatments of that moment at phone size. One might let a visitor discover a mistake through play. Another might make the same mistake instantly visible in a diagram. Keep the one that best explains the decision and gives someone a reason to share it. Respect an established direction. Spend the production effort on that moment, its transitions and its consequences. Replace stock art, filler copy and placeholder interactions before showing the result.

**Review the rendered work and revise it before delivery.**

1. Hide the name and logo. Point to a specific shape, sentence, action or sequence that depends on this project's behavior. If a competitor could keep the design by changing labels, replace the concept.
2. Follow the first surprising moment into the documentation. Change one thing. Does the explanation predict the next result, including a limit? If the page merely repeats the headline, develop the example.
3. Open the most shareable part in isolation. Can the recipient tell what happened, reproduce it and get to the source? Keep the deciding context in the fragment, image or example. Never expose private inputs to make a link interesting.
4. Remove the spectacle. Can a hurried reader still find the rule and copy the first working step? Restore the art. What does it teach or make memorable that was missing without it? Cut decoration that competes with the work.

Give the owner the strongest example and the specific reason a reader might pass it on. Treat that reason as a prediction until people do.

## Build the approved experience

Read [voice](voice.md) and [visual identity](visual-identity.md). Give the short creative brief before production. Work in the agreed location. Preserve existing documentation and URLs. Keep the site separate from package contents and private campaign files. Follow [example selection](examples.md) for what visitors see and copy. A site built inside the repository still serves people who installed the product elsewhere. If the work needs a new implementation, read and apply writing-code before implementing the agreed interaction. Check its output against the real example. If the skill is unavailable, use the existing project conventions and disclose the missing handoff. Keep the product API intact.

- **First view.** Show the project in action. Give the visitor something meaningful to try or a question they can answer. Make the name, benefit, installation or first use and source easy to find. A headline, stock illustration and feature grid leave the job unfinished.
- **Payoff.** Let the visitor manipulate a real input, inspect a worked example or choose a path. Make the consequence visible. Follow it into a second decision with different stakes. Use original artwork, movement, typography, sound or a [film](video.md) where it matters. Keep sound under user control. Match the campaign without making the page a gallery of ads.
- **Documentation.** Provide a direct path to prerequisites, a copyable example, expected output, failure or limitation, recovery and deeper reference. Keep essential information searchable and selectable. Prefer one maintained source. Link to authoritative documentation when it already exists.
- **Sharing.** Give the strongest moment a stable address. Open it in a fresh session. Restore only safe public examples. Include a descriptive title, summary, favicon and a preview image that works at small size. Check what a crawler can read before scripts run. A URL fragment can take a person to a scene even when the social preview describes the whole page.

## Check the preview and publication separately

Serve the built output locally under the expected project path, including any repository prefix. Test a direct visit, refresh, nested links, media, keyboard navigation, touch, reduced motion and a narrow phone. Check the first useful view on a slow connection. Keep the task usable when media fails.

**Follow each path from the rendered page.** Check the install action, downloads and [examples](#check-the-examples). Inspect the final screens and fix anything generic, clipped or misleading. Give the owner a working preview and identify unverified paths.

**Publishing requires an explicit request.** A full pass, an accepted preview or a GitHub settings update alone leaves deployment alone. Reuse an existing authorization for the specified destination. Check ownership, visibility, Pages source, domain, automatic deployment triggers and exactly which files will be public. A private repository can serve a public site. Never publish an entire docs tree without inspecting it. Preserve unrelated files, settings and custom domains.

For an authorized release, use the existing supported deployment path. For a new Pages site, choose a branch and folder or an Actions build appropriate to the project. Check the deployed revision, then open the public URL and repeat the critical checks. A successful build alone cannot verify the public site.

After verification, connect the live URL to the README, GitHub About homepage, npm homepage and campaign within the owner's scope. Preserve an existing destination that serves another purpose. Read back changes. A local manifest edit cannot update a published package. Report the preview, deployment, live checks and each link separately. Keep unverified URLs out of public copy.
