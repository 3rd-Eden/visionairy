# Working on Visionairy

Read [VISION.md](VISION.md) before you plan, change, review or explain work.
Read the skill’s own `VISION.md` if it has one. The vision defines what
belongs in the project. The user’s request defines what to do now. Resolve
conflicts and new responsibilities with the user before changing scope.

## Author a skill

When you create a skill or turn design notes into a working skill, **deliver
the skill, its evaluations, its README, its artwork and its root README
entry in the same task**. Do this for each skill after a split. For an
existing skill, update the parts affected by the change. Leave design
notes as notes when the user asks only to explore an idea.

1. Read the source notes and related skills. Follow [Agent Skills](skills/agent-skills/SKILL.md)
   and [Writing Agent Evals](skills/writing-agent-evals/SKILL.md). Save a
   realistic request and a similar request the skill should skip before
   writing the instructions. Use `skills/<name>/` and match the `SKILL.md`
   name to the directory. Copy the root [LICENSE](LICENSE) into the skill.
2. Write `skills/<name>/README.md` using the [guide standard](CONTRIBUTING.md#write-the-skill-guide)
   and [Project Marketing](skills/project-marketing/SKILL.md). Follow
   [Project Glue](skills/project-glue/README.md) for navigation and layout.
   Show why the decision matters, a request to try, the expected result
   and when to skip the skill. Connect a decision in the project vision
   to an observable outcome. Link the skills that supply or use that result.
3. Inspect the [original mascot](docs/images/mascot.png) and existing
   [skill artwork](skills/project-glue/assets/project-glue.png). Create a
   unique pose that illustrates this skill’s job. Keep the red yarn, navy
   outlines, white gloves and yellow shoes. No glasses. Save a transparent
   512 × 512 `assets/mascot.png`. Use that pose in a wide
   `assets/<name>.png` illustration. Follow the red thread from the
   example to its outcome. Embed it in the guide with meaningful alt text.
4. Update [the root skills table](README.md#the-skills) under the relevant
   responsibility. Link the 56-pixel mascot and skill name to the guide.
   Write the question the skill answers. Update connected guides where the
   handoff changes. Each [animation](docs/animations/README.md) tells one
   story. Change it only when that story changes.

For a working draft, follow [Share a skill in progress](CONTRIBUTING.md#share-a-skill-in-progress).
Mark it **In progress** in both READMEs, invite feedback and keep it
discoverable in the full install. Keep its name and path when it graduates.

## Before you finish

- Run the authoring checks and [evaluations](CONTRIBUTING.md#run-the-evaluations)
  after the last edit. Report activation, bypass and task results separately.
- For a new skill, run `npx skills add . --list` at the root. Install the
  full set from this checkout in an empty test project and try the example.
- Check the links in both READMEs. Inspect the rendered guide and table
  on desktop and mobile. Verify that the pose is distinct at table size.
  If you cannot produce an asset or run a check, report the specific gap.
  Do not substitute another skill’s artwork or claim the work is complete.
