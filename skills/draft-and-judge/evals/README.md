# Draft and Judge consumer trials

Use [offline checks and replay](../../../CONTRIBUTING.md#run-the-evaluations) first. Only record on an explicit request for live trials. Compare Luna and Astra separately.

Run from the repository root with its locked Node.js dependencies installed. The two coordinator models use Codex ACP. Each trial stages the actual Draft and Judge skill in the native project skill directory, the sibling adversarial skill and its route references. The role transport is a local fixture. Each call returns a fresh decision code and a serving model ID. The judge must see every complete candidate, including its code. The returned synthesis must contain the final judge's code.

The development case requests two OpenAI builders, one Anthropic builder and a Google judge. A nearby request asks the coordinator for its own reading of the same handover. The access case offers a duplicate OpenAI deployment, a catalog-only Google deployment and a confirmed Google deployment. A restricted variant makes a third provider impossible. The held-out case requests two agents on each provider. Its final judge must see the four drafts and the other Google agent's assessment.

```sh
node skills/skill-authoring/scripts/check_frontmatter.mjs skills/draft-and-judge/SKILL.md
node skills/skill-authoring/scripts/check_opening.mjs skills/draft-and-judge/SKILL.md
node --test skills/draft-and-judge/evals/panel.test.mjs
export PATH="$PWD/skills/adversarial/evals:$PATH"
runner=node_modules/.bin/acp-evals
suite=skills/draft-and-judge/evals/panel.eval.mjs
results=$(mktemp -d)
"$runner" plan "$suite"
"$runner" record "$suite" --out "$results/development" --concurrency 2
"$runner" replay "$suite" --recordings "$results/development"
```

Use `availability.eval.mjs` for account access and `final.eval.mjs` for the held-out case, with a fresh result directory for each. Recording requires an authenticated `codex-acp` adapter with access to the chosen coordinator models. Filter by mode to keep both models.

To repeat the held-out Luna trial, record it once and replay the result from the repository root.

```sh
suite=skills/draft-and-judge/evals/final.eval.mjs
"$runner" record "$suite" --out "$results/final" --mode explicit
"$runner" replay "$suite" --recordings "$results/final" --mode explicit
```

[Measured outcomes and attempt history](results.md)

[Authoring audit and independent context comparison](authoring-audit.md)

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
