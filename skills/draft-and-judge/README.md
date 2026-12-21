# Draft and Judge

[All skills](https://github.com/3rd-Eden/visionairy#the-skills) · [Install the full set](https://github.com/3rd-Eden/visionairy#install-the-full-skill-set) · [Vision](VISION.md) · [Instructions](SKILL.md) · `draft-and-judge`

![Two providers receive the same brief in separate sessions. A third provider sees both drafts and combines them into one result.](assets/draft-and-judge.png)

Give two agents the same problem. Let each finish before either sees the other’s answer. Then give both attempts to a third agent and ask it to put the best parts together.

[Draft and Judge](SKILL.md) does that with three different model providers. It uses [Adversarial](../adversarial/README.md) to find available models, send each assignment and check which model actually answered. You need access to all three providers. Check what project material you can share with them.

## Try it

> Use `draft-and-judge` to write the first example for our README. Give both writers the same VISION.md, public API and install instructions. Ask the judge to combine the best parts and explain what a new developer can verify. Return the example in chat.

## Who sees what?

| Role | Receives | Returns |
| --- | --- | --- |
| First writer | The brief and source material | A complete example |
| Second writer | The same material in a fresh session | A second example |
| Judge | The original brief and both complete drafts | One example that meets the brief |

The default is one agent per provider. You can ask for more. With two per provider, four agents write drafts. One judge assesses them and the final judge gets all four drafts plus that assessment. If there are too few independent providers, the coordinator reports the gap.

The last step still belongs to us. [Project Marketing](../project-marketing/README.md) can run the chosen example against the installed build. If the two drafts relied on different defaults, does the combined version even work?

For [Project Naming](../project-naming/README.md), each writer tells the story behind each name. The judge sees both drafts and ranks the five best unscoped names that passed the naming review and npm check. It rejects phrases with the spaces removed before it weighs the stories for a creative brief. If fewer than five qualify, it explains why. You see the complete shortlist and make the choice.

For a review of one existing draft, ask [Adversarial](../adversarial/README.md) for a second opinion. The [consumer trials](evals/README.md) show how we check that the judge received every draft.

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
