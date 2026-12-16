# Discover npm keywords

For GitHub topics, use the same search research and then [rank the candidates for GitHub](github.md#discover-and-rank-topics). GitHub allows 20 topics. That limit applies only to GitHub.

**npm documents no maximum keyword count. Set no limit of your own.** Honor a limit the user gives you. Otherwise, keep every accurate term that gives someone a useful way to find the package. A long list is fine. A short list is fine only after you have checked what it leaves out.

## 1. Start with searches

Write down what a developer might type before they know the package name. Try the problem, the operation, the result they want and the tool they already use. Include the words a coding agent would send to a registry. Use the user's words first so the existing description does not narrow the search.

Read the current keywords, public examples, CLI help, exports and installation instructions. Check the README, issues and companion skills for names people actually use. Separate shipped behavior from plans.

## 2. Expand the vocabulary before you prune it

Work through every row. Collect all useful terms in each applicable row. A single representative term can leave out people who use another name for the same thing.

| Look for | Questions to ask | Possible terms for a package search CLI |
| --- | --- | --- |
| Task | What does the user want to do? What is the underlying operation? | `package-search`, `package-discovery`, `dependency-search`, `package-ranking` |
| Alternate names | What do people call the same thing in issues, shell commands and code reviews? Which abbreviations do they use? | `dependencies`, `deps`, `packages`, `modules`, `libraries` |
| Inputs and outputs | What sources, formats and artifacts does the tool handle? | `npm`, `github`, `npm-search`, `github-search`, `json` |
| Audience | Who chooses the package? Who runs it? | `agents`, `coding-agents`, `ai-agents`, `developer-tools` |
| Ecosystem and use | Which runtime, language, interface or installation method would narrow a search? | `nodejs`, `javascript`, `typescript`, `cli`, `npx`, `agent-skills` |
| Compatible tools | Which editors, frameworks or agent harnesses can use it? What short and product names do users recognize? | `claude`, `claude-code`, `codex`, `cursor`, `opencode`, `github-copilot` |
| Benefit | What work, time or resources can the user save? | `code-reuse`, `context-window`, `context-optimization`, `token-efficiency` |

These are candidates for one example. Build a fresh list for each package. For agent tools, inspect the companion skill and the supported installation targets. A documented skill installation can justify a harness name. Check what the user gets there. A shell command alone gives little reason to tag every tool that can run it. Claim a plugin, extension or MCP server only when the package supplies one.

## 3. Check neighboring packages

Find packages that solve the same problem and packages that reach the same audience. Inspect their actual keyword arrays. Compare the terms they use with yours. Look for useful vocabulary missing from either list.

When online research is in scope, use public terms and a public registry. For example, these commands find nearby packages, show one published manifest and check a specific tag.

```sh
npm search "find npm packages" --json
npm view skills description keywords --json
npm search "keywords:agent-skills" --json
```

Offline, use available manifests, saved comparisons, examples and issues. Keep private details out of external queries.

Registry counts show how many packages use a tag. They do not measure searches or predict ranking. Zero hits alone cannot disqualify an accurate term. A common tag still needs a reason to belong here.

## 4. Check coverage and accuracy

Review the original and proposed terms together. For each one, ask what someone searching for it would expect and where the package delivers that result. Keep useful short and long forms such as `deps` and `dependencies`. Remove duplicates, unrelated brands, speculative features and misleading claims. Preserve direction and scope. A tool that lists dependencies does not automatically audit them.

**Before you finish, try to find a missing search.** Imagine someone who knows only the shorthand, someone looking for a tool for their harness and someone who knows only the benefit. Check that the final keywords cover each relevant search. If there is a gap, expand the list again. Stop when the remaining candidates are redundant or unsupported. Never trim a useful list to a preferred size.

Use an array of nonempty strings in the installable package's `package.json`. Check the final diff against the requested scope. For a keyword review, show the proposed array in chat and explain important additions and exclusions. Leave the files unchanged.
