# @visionairy/onboard

Choose the skills your team needs and check the paths your agent will see.
Setup can also create your first `AGENTS.md`. Its table links each task to
the copy you installed in the project.

## Set up a project

Use Node.js 22.20 or later and npm. Review the skills before you use them.
They run with your agent’s permissions.

**Before the first npm release**, run these commands from a fresh
[Visionairy checkout](https://github.com/3rd-Eden/visionairy).
Replace `../my-project` with an existing project directory.

```sh
npm ci --omit=dev --ignore-scripts \
  --workspace @visionairy/onboard
npm run onboard -- --cwd ../my-project
```

After the first npm release, start in your project and run
`npx @visionairy/onboard`.

If npm asks to download the package, check its name and version first.
The red thread leads from your project to the keys you can use. Press
**Enter** on the first screen to install all 19 skills for Codex.
You can use the arrow keys or go straight to a choice.

| Key | What you can do |
| --- | --- |
| **/** | Search by name, task or folder. Press **Enter** to review one match. To select several, use **Tab** on each one. **Ctrl+U** clears the search. |
| **f** | Change a task folder. If you have several skills, type part of a name and press **Tab** to complete it. Watch the Codex path change as you type. |
| **p** | Check each skill path. For Codex, press **Tab** to see the skill listing. The preview uses `r1` for `.agents/skills`. Your session can assign a different number. |
| **a** | Read the proposed `AGENTS.md`. [Agent Setup](https://github.com/3rd-Eden/visionairy/tree/main/skills/agent-setup) generates the text and the links. |
| **g** | Preview the Codex, shared or Claude Code layout before the first install. |
| **s** | Switch between skills alone and skills with project instructions. |

Use **↑** and **↓** to read longer previews. Press **Esc** to go back
or cancel from the main screen. Setup writes files only when you choose
the install or update action.

The mascot winks and changes tools in a 256-color terminal with
enough space. Start typing at any time. Use `--no-motion` to skip the
animation or set `NO_COLOR=1` for plain text.

## Try one skill

You fixed a bug. Press **/**, type `coverage` and press **Enter** to
choose Writing Tests. Press **f**, type `regression-tests` and press
**Enter**. Check the proposed path before you install. You can also
preview that change with the command below after the npm release.

```sh
npx @visionairy/onboard --dry-run \
  --skill writing-tests --folder \
  writing-tests=regression-tests
```

The preview shows `.agents/skills/regression-tests/writing-tests/SKILL.md`.
Replace `--dry-run` with `--yes` to install it. Start a new Codex session
in the project and type `$writing-tests`. The folder gives the agent one
more clue when the skill listing omits descriptions.

For a checkout, pass the same options after `npm run onboard -- --cwd ../my-project`.

## Keep the team’s choices

- **Instructions.** A new `AGENTS.md` points to `VISION.md` when you have
  one. Run setup again if you add the vision later. Keep the generated
  `.visionairy/agents.json` with the file. Setup keeps existing instructions
  you wrote and stops if your edits conflict with a generated change.
- **Updates.** Keep `.visionairy/skills.json` with the skills. Run setup
  again to update installed skills in their saved folders. Select more
  with `--skill` or use `--all` for the whole collection. A smaller
  selection leaves other skills in place.
- **Other layouts.** Use `--flat` for `.agents/skills/writing-tests`
  or `--agent claude-code` for `.claude/skills/writing-tests`. Choose
  the agent on the first install. If all installed skills use a flat
  layout, new skills do too. Custom task folders use the Codex layout.
- **Scripts.** Use `--json` for a preview and `--json --yes` to apply
  it. Without a terminal, setup previews changes unless you pass `--yes`.
  Use `--skills-only` to leave project instructions alone. To see the
  proposed text, use `--show-instructions` without `--yes`. It can
  include your local guidance. Check the output before you share it.

Run `npx @visionairy/onboard --help` for all options. To integrate the
installer in your own tool, use [@visionairy/skills](https://github.com/3rd-Eden/visionairy/tree/main/skills).

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
