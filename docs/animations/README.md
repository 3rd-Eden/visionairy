# Follow one decision

Each story starts with a decision and shows where you can check the result. Keep the red yarn on that path. Use the [skills table](../../README.md#the-skills) for the complete list.

| Story | What to edit |
| --- | --- |
| [From vision to working software](../images/red-thread.gif) | Edit the labels and arrows in [red-thread.html](red-thread.html). [red-thread.js](red-thread.js) draws the yarn and times the highlights. The numbered paths follow the order of the SVG arrows. |
| [A fresh session](../images/fresh-session.gif) and [verification](../images/verify.gif) | Edit the two examples in [decision.html](decision.html). [decision.js](decision.js) moves the yarn to each step and selects the mascot’s reaction. |
| [Improving the setup](../images/skill-trials.gif) | [skill-trials.html](skill-trials.html) shows the original and revised [matched trials](../../skills/skill-authoring/evals/iteration-results.md#matched-comparison). Each dot represents one trial. Check the results against the [recordings table](../../skills/skill-authoring/evals/iteration-trials.csv) before changing this example. |

## Render the artwork

Use Node.js 24, Google Chrome and FFmpeg. Run these commands from the repository root. The first command installs the rendering tools under this directory. The second replaces the GIF and still PNG for each story in [images](../images/).

```sh
npm install --prefix docs/animations --no-save --no-package-lock playwright-core@1.66.0 sharp@0.35.6
node docs/animations/render.mjs
```

To render only the two examples that share a layout, run `node docs/animations/render.mjs fresh-session verify`. The reference renders use macOS with Helvetica Neue and Menlo.

Watch a full loop. Check the text on a narrow screen and inspect the still with reduced motion enabled. Keep the decision and its consequence in the surrounding prose so the reader can follow the example without playing the animation.

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
