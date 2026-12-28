## Shared fields

Start the authored `SKILL.md` on line one with `---`. Close the YAML mapping with a second `---`. This collection requires three top-level fields: `name`, `description`, and `when_to_use`. The open specification requires the first two. Each description must work in a host that reads it alone.

| Field | Accepted value | When to use it |
| --- | --- | --- |
| `name` | 1–64 lowercase letters or digits, with single internal hyphens. Match the directory name. | Give the skill a stable identifier, such as `release-notes`. |
| `description` | Nonempty string, up to 1,024 characters. | Lead with what the skill does and the request that should activate it. Include a natural trigger here even if a host has an extra trigger field. |
| `when_to_use` | Required here. Nonempty string. Use `>-` to fold several lines into one value. Claude Code appends it to the description, with a default combined listing limit of 1,536 characters. Grok Terminal accepts this spelling and `when-to-use`. | Give an example request and distinguish a similar request the agent should handle another way. For manual invocation, give the command and its condition. Use the underscore spelling in the source. |
| `license` | License name or reference to a bundled license file. | Tell recipients which terms apply to the skill. |
| `compatibility` | String, up to 500 characters. | Declare an actual prerequisite, such as a minimum Node.js version, network access, or a required binary. |
| `metadata` | Map of string keys to string values. Quote versions and boolean-looking strings. | Give a named consumer extra data, such as `author` or `version`. Custom keys have no universal effect. |
| `allowed-tools` | Experimental. One space-separated string of tool names or permission patterns, such as `Read Grep`. | Request preapproval on a host that implements it. The workflow must work with ordinary permission prompts. |

Keep required behavior in the body. If an action needs an explicit request, say so there and apply the host's invocation control where available. Other host-specific fields belong in a supported sidecar or host package. Test the behavior in the receiving harness.

### Choose the installed name

1. Compare names in the installed catalog. A plugin can add a namespace. A direct install can omit it. Check for duplicate names and for neighbors that suggest the same task. Keep the distinguishing word in the skill name itself.
2. Use 1–64 lowercase letters or digits with single internal hyphens. Match the directory that contains `SKILL.md` exactly. Keep the namespace out of both. For an OpenAI plugin submission, count the full `plugin-name:skill-name` against 64 characters. The prefix `visionairy:` leaves 53. Use the actual plugin name from the manifest.
3. Check what someone would type after `$`. The Codex picker can match part of the name or `interface.display_name` in `agents/openai.yaml`. It does not search the description or path. A readable display name helps the person at the picker. The agent can still receive just the identifier and installed path.

In this collection, set `metadata.visionairy-folder` to a short task that
adds information to the name. For example, Build or Reuse uses this
frontmatter fragment.

```yaml
name: build-or-reuse
metadata:
  visionairy-folder: choose-dependencies
```

`@visionairy/skills` reads this preference for a new Codex installation.
The path ends in `choose-dependencies/build-or-reuse/SKILL.md`.
Use 1–64 lowercase letters or digits with single internal hyphens.
Avoid skill names and device names. Quote a value such as `"123"` to
keep it a string. A user can override the task folder or use a flat
layout. Other installers can ignore this key.

For this collection, run the following command from the repository root.

```sh
node skills/skill-authoring/scripts/check_frontmatter.mjs --plugin visionairy skills/*/SKILL.md
```

### Write the description

Some hosts show only the description. Others shorten it to fit the catalog. Put the task in the first sentence. Aim for 100–150 characters when the task and its closest exclusion fit. This is an editing target. Keep a necessary distinction even if it takes more space. The field limit is 1,024 characters.

For a skill in `release-notes/`, distinguish a release summary from a commit message.

```yaml
---
name: release-notes
description: Write release notes from changes since the last release. Skip single commit messages. Use the commit workflow for those.
when_to_use: >-
  Use for “what changed for customers since v2.1?”
  A request to summarize one commit for its commit message belongs to the commit workflow.
---
```

### Strict-spec uploads

Claude.ai uploads, the Anthropic Skills API, and Anthropic's packaging script reject extra top-level keys. For these targets, copy the skill directory to a staging directory and export its `SKILL.md` from the authored source. The checker appends the examples to the portable description, removes the extension key, and preserves the body. Shorten the two fields if the exported description exceeds 1,024 characters. Leave the authored source in place.

```sh
# Run from this authoring skill's directory.
staging=$(mktemp -d)
cp -R "$skill_dir" "$staging/"
output="$staging/$(basename "$skill_dir")/SKILL.md"
node scripts/check_frontmatter.mjs --emit-portable "$skill_dir/SKILL.md" > "$output" &&
  node scripts/check_frontmatter.mjs --portable "$output"
```

## Discovery and invocation

| Field | Accepted value and host | When to use it |
| --- | --- | --- |
| `triggers` | OpenHands SDK list of keyword strings. | Inject the skill when a supplied keyword matches. Use the shared `description` for ordinary relevance matching. |
| `inputs` | OpenHands SDK list of objects with string `name` and `description`. | Declare inputs for a task invoked by name. OpenHands gives `paths` priority over task inputs and keywords. |
| `disable-model-invocation` | Boolean, default `false`. Claude Code, Cursor Agents Window, Grok Terminal, VS Code Copilot, Copilot CLI, Factory Droid, Pi, OpenClaw, OpenHands, and OpenCode v2. OpenHands also parses `disable_model_invocation`. | Set `true` to suppress model selection. OpenHands can still activate a skill through configured triggers. Pi uses `/skill:name`. For Codex use the sidecar policy below. |
| `user-invocable` | Boolean, normally `true`. Claude Code, VS Code Copilot, Copilot CLI, Factory Droid, OpenClaw, and Grok Terminal. | Set `false` to remove user slash invocation. VS Code still allows model discovery. Grok Terminal also hides the skill from the model. Use literal YAML booleans across hosts. Claude Code also accepts yes/no, on/off, and 1/0 in any letter case. |
| `argument-hint` | String in Claude Code, VS Code Copilot, Copilot CLI, and Grok Terminal, such as `"[file] [format]"`. | Show expected input in the slash-command picker. |
| `arguments` | Claude Code. Positional names as a space-separated string or YAML list. | Bind arguments in order for use as `$name` in the body. Use `$ARGUMENTS` for the whole input. |
| `paths` | Claude Code, Cursor, and OpenHands accept a comma-separated string or list of globs. Grok Terminal uses gitignore-style patterns. | Limit discovery to work on matching files. Cursor accepts legacy `globs` as a fallback. |
| `enabled` | Factory Droid boolean, default `true`. | Use `false` to disable an installed skill while keeping it on disk. |
| `metadata.opencode/autoinvoke` | OpenCode v2. Under `metadata`, use the literal key `opencode/autoinvoke`. Use `"true"` or `"false"`. The loader also accepts booleans, 1 or 0, and the strings yes/no, on/off, and 1/0. | Hide the skill from model discovery while keeping explicit loading by ID. This key takes precedence over `disable-model-invocation`. Use a string in shared metadata. |

For a shared discovery test, try a paraphrase and a nearby unrelated request. Codex can shorten or omit entries above its default listing budget of 2% of the context window, or 8,000 characters for an unknown window. The Cursor CLI probe recovered a value from a second description paragraph. A direct test of the IDE cutoff requires the assembled first model request before a skill read.

Check the invocation rules for the distribution you ship.

## Execution and tools

| Field | Accepted value and host | When to use it |
| --- | --- | --- |
| `model` | Claude Code accepts `inherit`, an available model ID, or a supported `/model` alias. Documented aliases include `default`, `best`, `fable`, `haiku`, `sonnet`, `opus`, `sonnet[1m]`, `opus[1m]`, and `opusplan`. | Select a model for a user-invoked turn or a fork when cost or capability matters. Check account access first. Automatic invocation normally keeps the session model. Grok Terminal accepts this key without switching models. |
| `effort` | Claude Code accepts `low`, `medium`, `high`, `xhigh`, `max`. Available levels depend on the model. | Tune reasoning cost for the turn or fork. Grok Terminal accepts this key without applying it. |
| `context` | `fork` in Claude Code or VS Code Copilot. Omit for inline execution. | Isolate work when the parent needs only the result. VS Code requires `github.copilot.chat.skillTool.enabled` for experimental fork support. |
| `agent` | Claude Code with `context: fork`. Built-in types include `Explore`, `Plan`, and the default `general-purpose`. Installed custom subagent names also work. | Select the fork's tool set and instructions. |
| `background` | Claude Code boolean, default `true` for a fork. | Set `false` with `context: fork` when the parent must wait for the result. |
| `allowed-tools` | Claude Code accepts space- or comma-separated strings and YAML lists. Copilot CLI documents a comma-separated string, list, or `"*"`. | Preapprove only the tools needed. Pi, Grok Terminal, and Factory Droid grant no permissions from this field. Droid's deprecated `tools` field is informational. OpenHands also parses `allowed_tools`. |
| `disallowed-tools` | Claude Code. Space- or comma-separated tool patterns or a YAML list. | Remove specific tools while the skill is active. |
| `shell` | Claude Code accepts `bash` or `powershell`. Default is Bash, or PowerShell on Windows without Git Bash. | Choose the interpreter for commands injected into the skill. PowerShell execution requires the PowerShell tool. |
| `hooks` | Claude Code. Map from a supported event name to a list of hook groups. For example, `PreToolUse` accepts a `matcher` and a list of `hooks`. | Attach lifecycle behavior when prose cannot perform the check. Choose the event and handler from the hook schema. |
| `mcpServers` | Amp. Map from server name to settings. For a local server use `command`, optional `args` and `env`. For a remote server use `url` and optional `headers`. Optional `includeTools` lists tool names or globs. | Expose tools with the skill. For a portable package, put the server map in a sibling `mcp.json`. If both are present, Amp uses the frontmatter map. |

OpenHands reads skill MCP servers from a sibling `.mcp.json` with an `mcpServers` wrapper. Amp uses the unwrapped map in `mcp.json`.

Check dynamic names against the installed harness. For example, a cheap, synchronous Claude fork can use `context: fork`, `background: false`, and `model: haiku` once access is confirmed. Codex and Cursor Agents Window do not document a per-skill model selector.

## Display and catalog fields

| Field | Accepted value and host | When to use it |
| --- | --- | --- |
| `icon` | Cursor Agents Window icon name. Documented examples include `code`, `terminal`, `bug`, `git-branch`, `book-open`, `beaker`, `shield`, and `rocket`. | Pick a Custom Mode badge. Unknown names fall back to the lightning icon. |
| `color` | Cursor Agents Window accepts `default`, `green`, `cyan`, `blue`, `purple`, `magenta`, `orange`, `yellow`, `red`, or `brand`. | Pick the Custom Mode badge color. |
| `version` | Factory Droid version string. | Set a package version in a Droid distribution. Use `metadata.version` for a shared catalog that reads it. |
| `metadata.author`, `metadata.short-description` | Strings. Grok Terminal displays both. Codex also reads `short-description` from the shared header. | Supply attribution or a short UI label. Keep the routing text in `description`. |
| `metadata.internal` | The Vercel `skills` installer accepts `"true"`, `"1"`, or boolean `true`. | Use the string `"true"` to hide a shared skill from ordinary installer discovery. It can still be requested by name. |

## Codex sidecar

Use these paths in `agents/openai.yaml`. Dots indicate nested YAML keys and `[]` indicates a list entry. All three top-level sections are optional.

| Field | Accepted value | When to use it |
| --- | --- | --- |
| `policy.allow_implicit_invocation` | Boolean, default `true`. | Set `false` to require explicit `$skill-name` invocation in Codex. |
| `policy.products` | List of `chatgpt`, `codex`, or `atlas`. Uppercase aliases also parse. Empty or omitted applies no product restriction. | Limit an OpenAI-specific distribution to selected products. Leave it out for general distribution. |
| `interface.display_name` | String, up to 64 characters. | Give the skill a readable UI title. |
| `interface.short_description` | String, up to 1,024 characters. | Give the picker a short summary. |
| `interface.icon_small`, `interface.icon_large` | Relative image paths under the skill's `assets/` directory, such as `./assets/icon.svg`. | Set the compact or large UI icon. |
| `interface.brand_color` | Quoted six-digit hex color, such as `"#2463EB"`. | Set a brand accent. |
| `interface.default_prompt` | String, up to 1,024 characters. | Provide a starter prompt that mentions `$skill-name`. |
| `dependencies.tools[].type`, `dependencies.tools[].value` | For an MCP server use `type: mcp` and its configured identifier as the string `value`. Both are required per entry. | Declare an MCP dependency the skill uses. |
| `dependencies.tools[].description` | String, up to 1,024 characters. | Explain what the declared server provides. |
| `dependencies.tools[].transport` | `streamable_http` (default) or `stdio`. | Select HTTP for a remote server or stdio for a local executable. |
| `dependencies.tools[].url`, `dependencies.tools[].command` | Strings, up to 1,024 characters. | Supply `url` for HTTP or `command` for stdio. |
| `dependencies.tools[].oauth.callbackPort` | Unsigned 16-bit integer. The parser also accepts `callback_port` inside `oauth`. | Specify a callback port when the MCP server's OAuth registration requires one. |

For a release command that requires the user to invoke it in Codex, the complete sidecar can be two lines.

```yaml
policy:
  allow_implicit_invocation: false
```

## OpenClaw commands and prerequisites

Use these fields in an OpenClaw package. The nested `metadata.openclaw` object requires a host-specific header.

| Field | Accepted value | When to use it |
| --- | --- | --- |
| `homepage` or `metadata.openclaw.homepage` | URL string. | Link the macOS skill UI to the project. |
| `command-dispatch` | `tool`. Omit for a model-handled command. | Send a slash command directly to a registered tool. |
| `command-tool` | Registered tool name. | Choose the destination for `command-dispatch: tool`. |
| `command-arg-mode` | `raw` (default). | Forward the argument string to the tool for parsing. |
| `metadata.openclaw.skillKey`, `metadata.openclaw.primaryEnv` | Strings under `metadata.openclaw`. | Use `skillKey` to select the settings entry. Use `primaryEnv` to name the environment variable for its API key. |
| `metadata.openclaw.emoji` | Emoji string. | Show an icon in the macOS skill list. |
| `metadata.openclaw.os` | List of `darwin`, `macos` (alias), `linux`, or `win32`. | Restrict availability by operating system. |
| `metadata.openclaw.requires` | Map of string lists. `bins` requires all named binaries, `anyBins` requires one, `env` requires each named variable, and `config` requires each named configuration path to be truthy. | Show a skill when its runtime prerequisites are met. |
| `metadata.openclaw.always` | Boolean. | Set `true` to skip the `requires` checks on a supported OS. |
| `metadata.openclaw.install` | List of installer recipes. Choose `kind` from `brew`, `node`, `go`, `uv`, or `download`. | Offer a dependency installation in the macOS UI. Use the recipe fields below for the selected installer. |

For each `metadata.openclaw.install[]` entry, use `id` and `label` for selection and display, `bins` for the expected binaries, and `os` to limit the platforms. For `brew`, supply `formula` (the parser also accepts `cask`). For `node` and `uv`, supply `package`. For `go`, supply `module`. For `download`, supply an HTTP(S) `url`. Optional download fields are `sha256` (64 hex digits), `archive` (`tar.gz`, `tar.bz2`, or `zip`), `extract` (boolean), `stripComponents` (number of leading path components), and `targetDir` (destination path).
