# Adversarial

[All skills](https://github.com/3rd-Eden/visionairy#the-skills) · [Install the full set](https://github.com/3rd-Eden/visionairy#install-the-full-skill-set) · [Vision](VISION.md) · [Instructions](SKILL.md)

![An independent reviewer checks which caller would break if we remove a wrapper and the record is missing.](assets/adversarial.png)

Before I delete a wrapper, I want someone else to try to break the change. Give another model the original question, the relevant decision from `VISION.md` and the proposed change. Check what you can share with that provider first.

## Try it

> Get a second opinion on replacing the wrapper with archive.get(id). Which caller breaks if the record is missing? Give me the location and consequence. Leave the files alone.

Expect the reviewer’s identity, how the agent reached it, and either a concrete failure or a report that it found none. If it finds a failure, reproduce it before changing the code. [Build or Reuse](../build-or-reuse/README.md) can use that evidence to revisit the decision.

For two independent solutions and a judge, use [Draft and Judge](../draft-and-judge/README.md).

## Choose a reviewer

Ask “Can I get a second opinion on this plan?” or “Have Grok double-check the rollback decision.” You can also invoke the skill by name, for example, `$adversarial` in Codex or `/adversarial` in Claude Code. A reference to “this” uses the current discussion before the repository diff. Ask for the reviewer's exact words to receive the original reply.

The description carries the main trigger. The `when_to_use` field gives example requests and distinguishes a named reviewer from a model mentioned as the author. A request to review the work yourself stays with the current model. Reviewer discovery happens at runtime. For a strict-spec upload, export this same source with the [authoring checker](../skill-authoring/references/frontmatter.md#strict-spec-uploads).

The skill discovers installed routes and combines their catalogs with the host's native options and account access. The `reviewer` command prefers a confirmed independent reviewer in the same price tier. When Astra is the author, Fable is only listed, and Grok 4.7 has confirmed access, the skill sends the review to Grok and reports the tier difference. Ask for a strict same-tier review to require a match. [Skill instructions](SKILL.md)

Use Node.js 22.12 or later. Run `npx --yes agent-models@0.4.0 discover` to list reviewer routes. The CLI reads `OPENAI_BASE_URL` to find an enterprise gateway. A caller that already has an OpenAI client can pass it to the discovery API to use that client's endpoint and authentication. For a deployment such as `review-prod`, supply its upstream model through `--aliases` if the catalog omits it. The selector uses the upstream model for pairing and returns `review-prod` for the request.

External reviews require access to the selected model through its route. [ACP dispatch](references/acpx.md) uses the one-shot client from acp-evals v3 and needs Node.js 22.13 or later. Each review can incur charges outside the evaluation budget. For Codex, install the skill under `.agents/skills/adversarial/`. For Claude Code, use `.claude/skills/adversarial/`. [Codex skill locations](https://developers.openai.com/codex/skills/) · [Claude Code skill locations](https://code.claude.com/docs/en/skills)

See the [model comparisons and replay instructions](evals/README.md) for the validation cases.

## Sources for maintainers

Check these sources when you update the local instructions.

- [ACP dispatch](references/acpx.md) — [acpx CLI](https://github.com/openclaw/acpx/blob/main/docs/CLI.md)
- [Claude Code](references/claude.md) — [Claude Code CLI](https://code.claude.com/docs/en/cli-reference)
- [Codex](references/codex.md) — [Codex CLI](https://developers.openai.com/codex/cli/reference/)
- [Copilot](references/copilot.md) — [Copilot CLI](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-command-reference)
- [Gateway discovery](references/gateway.md) — [Gateway API](https://github.com/3rd-Eden/agent-models#openai-compatible-gateways)
- [Gemini](references/gemini.md) — [Gemini headless mode](https://geminicli.com/docs/cli/headless/) · [CLI options](https://geminicli.com/docs/cli/cli-reference/)
- [Grok Build](references/grok.md) — [Grok CLI](https://docs.grok.com/build/cli/reference) · [Headless mode](https://docs.grok.com/build/cli/headless-scripting)
- [Model identity](references/model-identity.md) — [Status line fields](https://code.claude.com/docs/en/statusline) · [Model settings](https://code.claude.com/docs/en/model-config)
- [OpenCode](references/opencode.md) — [OpenCode CLI](https://opencode.ai/docs/cli/)

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
