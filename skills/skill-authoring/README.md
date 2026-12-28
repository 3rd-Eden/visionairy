# Skill Authoring

[All skills](https://github.com/3rd-Eden/visionairy#the-skills) · [Install the full set](https://github.com/3rd-Eden/visionairy#install-the-full-skill-set) · [Vision](VISION.md) · [Instructions](SKILL.md) · `skill-authoring`

![Defining the project in VISION.md and setting up agents in AGENTS.md are separate requests.](assets/skill-authoring.png)

If I have to make the same correction in every session, I want to fix the skill. First I want the exact request that went wrong.

Start with the decision an agent must make. Put the trigger where the agent can see it before it chooses a tool. Keep the project knowledge that helps the agent make the decision on a new task. See the [authoring instructions](SKILL.md).

## Try it

> Turn our release checklist into a skill. Keep the check read-only. Use an isolated fixture with publication disabled. Save a case for “Is this ready?” and one for “Publish this release.” Test what a fresh agent does with each.

Open the new skill’s `VISION.md`. It should say who needs the readiness report, what makes it useful and who can publish. Check the same boundary in `SKILL.md` and the saved cases. The first request should produce the report. The second should leave this skill alone. [Writing Agent Evals](../writing-agent-evals/README.md) checks both routes. A successful bypass gives no permission to publish.

## Would you pick the right skill from its name?

Imagine you ask “Is this release ready?” and your agent sees only these entries.

| Name | File |
| --- | --- |
| `release-check` | `r1/release-check/SKILL.md` |
| `release-notes` | `r1/release-notes/SKILL.md` |

Both names contain `release`. The next word tells you which one to open. You can also type `$check` in the Codex picker to find the first one.

Now put a skill called `check` in `skills/release/check/`. After `npx skills add`, the path ends in `check/SKILL.md`. The word that told the agent what to check is gone. Keep that word in the [installed name](references/frontmatter.md#choose-the-installed-name). A project can add examples to its own `AGENTS.md`. A developer who installs the skill elsewhere may never see them.

The [Visionairy installer](https://github.com/3rd-Eden/visionairy#choose-the-paths-codex-sees) can add a task folder from `metadata.visionairy-folder`. For example, `choose-dependencies/build-or-reuse/SKILL.md` gives the agent a reason to consider Build or Reuse. The skill still works as `$build-or-reuse` in a flat installation.

## Would it work on the next request?

Save the original mistake so you can reproduce it. Before you write the guide, reserve another task that needs the same decision. If the guide shows an agent how to check a package release, try the rule on a different workflow where the evidence for readiness changes. Keep the answer outside the installed skill.

[Research Isolation](../research-isolation/README.md) helps check what the next agent can see. [Writing Agent Evals](../writing-agent-evals/README.md) checks the result. A correct answer to the worked example still matters. Report it separately from success on a new request.

## When does another skill take over a decision?

Suppose a release check finds a missing permission. The access skill checks the grant and returns a decision. The release check can resume only if the grant covers the requested action. Put that trigger before the action in the instructions. Test a request that reaches the decision and a nearby one that already has the required evidence. The [dependency handoff cases](../build-or-reuse/evals/README.md#check-a-dependency-handoff) show how to check the sequence and the delivered result separately.

## Choose the scope

Suppose your project leaves publication to a release manager. Where does “Publish this release” belong? Creating a second skill would still give the project a job the manager owns.

Read the project vision first. Then check the visions of the skills that might own the result. A report in another language still answers “Is this ready?” If your project also prepares release notes, someone can ask for those separately. Reuse the skill that writes them or give that job its own skill when asked.

[Vision and Scope](../vision-and-scope/README.md) records each skill’s part in a local `VISION.md`. After a split, read the two visions together. Can you tell what one skill passes to the other and who can change it? Compare [our own vision](VISION.md) with [Writing Agent Evals](../writing-agent-evals/VISION.md).

Use the [scope procedure](references/scope.md) to compare the results of the existing and proposed requests. The [scope check](scripts/check_scope.mjs) detects inconsistent labels and directories. The author must decide whether two requests have the same acceptance criteria. For example, keep a translation with its original document. Give a separate task that consumes an approved document its own trigger.

| Request | Which skill handles it? |
| --- | --- |
| “Turn these notes into a skill.” | `skill-authoring` uses `vision-and-scope` to define the scope, writes the skill and uses `writing-agent-evals` to test it. |
| “Why did this run pass with a wrong answer?” | `writing-agent-evals` compares the recorded actions and result with the grading rules. |
| “Update this skill and compare it with the previous version.” | `skill-authoring` saves the original and writes the revision. `writing-agent-evals` compares both versions on the same tasks. |

## Check the result

Install Skill Authoring, Vision and Scope, and Writing Agent Evals for the full workflow. If you have Skill Authoring alone, the [scope procedure](references/scope.md#write-the-skill-vision) includes the vision format. The [vision check](scripts/check_vision.mjs) looks for missing sections and duplicate visions. It cannot decide who owns the work.

Save a natural request, the expected result and a close bypass for each skill before writing its instructions. After a split, use each skill’s request as the other’s bypass. Write both requests as [scenarios in the skill suite](../writing-agent-evals/references/acp-evals.md#connect-the-cases). Check the skill read and the answer separately on each route.

Run the [saved cases](../writing-agent-evals/README.md#run-saved-cases) after the last edit. Check the grader offline and replay compatible evidence. Report activation, bypass and task success separately. Mark missing evidence as unverified. Only record on explicit request. Use one Luna trial for development and matched Luna and Astra trials for acceptance.

For a recurring failure or a comparison, use the [writing-agent-evals skill](../writing-agent-evals/SKILL.md). Check what the agent saw and did. Compare correctness first. Use matched passing trials on two supported models for context comparisons. See the [eval instructions](evals/README.md) and [validation results](evals/results.md).

The [frontmatter reference](references/frontmatter.md) lists the required fields, host controls, and strict-spec export command. The default checker enforces the authoring requirements. In a standalone installation of this authoring skill, run `npm install --prefix scripts --ignore-scripts --no-package-lock` from its directory to install the metadata checker's YAML parser.

## What changed in our own setup?

An early version put agent setup inside [Vision and Scope](../vision-and-scope/README.md). But “Define the project” and “Set up my agents from this approved vision” produce two results you can accept separately. A developer can ask for one today and the other next week.

We changed the scope check and required the author to try each delivered skill with a fresh agent. In the [matched comparison](evals/iteration-results.md#matched-comparison), the first version passed six of eight trials. The revision passed all eight. Both gains involved Vision and Scope. Median time rose from 105 to 178 seconds. The extra work mattered because the earlier author had stopped after the local checks.

## Sources for maintainers

An external page can change after a skill review. When you update a source, review the changes and put the relevant instructions in `references/`. Check that the skill works with the source pages unavailable.

### [Frontmatter](references/frontmatter.md)

- **Installed names** — [Codex skill descriptions](https://learn.chatgpt.com/docs/build-skills#skill-descriptions-in-codex-cli) · [Plugin submission limits](https://developers.openai.com/plugins/deploy/submission-errors) · [Codex picker](https://github.com/openai/codex/blob/rust-v0.178.0-alpha.5/codex-rs/tui/src/bottom_pane/skill_popup.rs#L114-L131) · [Installer destination](https://github.com/vercel-labs/skills/blob/v1.11.0/src/agents/installer.ts#L344-L372)
- **Shared fields and exports** — [Agent Skills specification](https://agentskills.io/specification#frontmatter) · [Claude packaging requirements](https://code.claude.com/docs/en/skills#using-skill-frontmatter-outside-claude-code)
- **Discovery and invocation** — [Claude Code](https://code.claude.com/docs/en/skills#frontmatter-reference) · [Cursor Agents Window](https://cursor.com/docs/skills#frontmatter-fields) · [Grok Terminal](https://docs.grok.com/build/features/skills-plugins-marketplaces) · [VS Code Copilot](https://code.visualstudio.com/docs/agents/reference/agent-skills-reference) · [Copilot CLI](https://github.com/github/docs/blob/main/content/copilot/reference/copilot-cli-reference/cli-command-reference.md#skill-frontmatter-fields) · [Factory Droid](https://docs.factory.ai/cli/configuration/skills#frontmatter-reference) · [Pi](https://docs.pi.dev/latest/skills) · [OpenCode v2](https://opencode.ai/docs/skills/) · [OpenCode boolean parsing](https://github.com/anomalyco/opencode/blob/dev/packages/core/src/config/plugin/skill-file.ts) · [OpenClaw](https://docs.openclaw.ai/tools/skills) · [OpenHands loader](https://github.com/OpenHands/software-agent-sdk/blob/main/openhands-sdk/openhands/sdk/skills/skill.py) · [Codex discovery](https://learn.chatgpt.com/docs/build-skills#how-chatgpt-and-codex-use-skills) · [Cursor prompt assembly](https://cursor.com/data-use) · [Cursor probe](evals/results.md)
- **Execution and tools** — [Claude execution](https://code.claude.com/docs/en/skills#run-skills-in-a-subagent) · [Model aliases and effort](https://code.claude.com/docs/en/model-config) · [Claude hook schema](https://code.claude.com/docs/en/hooks#hooks-in-skills-and-agents) · [VS Code fork settings](https://code.visualstudio.com/docs/agents/reference/agent-skills-reference#run-a-skill-in-a-forked-context) · [Amp server format](https://ampcode.com/docs/customize/skills)
- **Display and installation** — [Cursor badges](https://cursor.com/docs/skills#using-a-skill-as-a-custom-mode) · [Codex frontmatter parser](https://github.com/openai/codex/blob/39d657f50782ac62b8c65734fd575ce28d92e23e/codex-rs/skills/src/parser.rs) · [Vercel installer](https://github.com/vercel-labs/skills/blob/fc1cc73bceaeba2ffa1d1d8f8a0096663f504c6b/src/skills/discovery.ts)
- **Codex sidecar** — [Codex metadata guide](https://learn.chatgpt.com/docs/build-skills#optional-metadata) · [Sidecar parser](https://github.com/openai/codex/blob/39d657f50782ac62b8c65734fd575ce28d92e23e/codex-rs/skills/src/metadata.rs) · [Product values](https://github.com/openai/codex/blob/39d657f50782ac62b8c65734fd575ce28d92e23e/codex-rs/protocol/src/protocol.rs) · [Interface validation](https://github.com/openai/codex/blob/39d657f50782ac62b8c65734fd575ce28d92e23e/codex-rs/skills/src/interface.rs) · [MCP transport handling](https://github.com/openai/codex/blob/39d657f50782ac62b8c65734fd575ce28d92e23e/codex-rs/core/src/mcp_skill_dependencies.rs)
- **OpenClaw commands and prerequisites** — [OpenClaw fields, gating, and installer schema](https://docs.openclaw.ai/tools/skills#optional-frontmatter-keys) · [Installer parser](https://github.com/openclaw/openclaw/blob/5249b4563b09e169a076f44bb3186e121a92bb3b/src/skills/loading/frontmatter.ts)

🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)
