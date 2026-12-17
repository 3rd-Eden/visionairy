# Original agent notes on a suspected research bias

> **Unverified account.** An earlier agent wrote these design notes after a reported incident. They record that agent's interpretation and proposals. They do not establish the cause of the incident or the owner's views. Treat the text below as historical input only. See the [evidence review](../RESEARCH.md) and [current instructions](../SKILL.md).

## Research

The purpose of this skill is to find out what the evidence supports before a project shapes the answer.

Suppose we ask an agent to research how to evaluate a coding assistant. If it reads our test runner first, it already has a list of things to look for. It can find an excellent source for every feature we built and still miss the most important question. Would a maintainer accept the resulting patch?

**A useful research report should still make sense if we replace the project with a competing implementation.**

## Separate research from application

For a request such as “Research best practices and audit our package,” do the work in two stages.

1. Establish the criteria from independent sources. Save the findings and their limits in `RESEARCH.md`.
2. Read the project and apply those criteria. Save the evidence, exceptions and recommendations in `AUDIT.md`.

If the user asks only for research, stop after the first stage. For a question about the project itself, such as “Why did our last release fail?”, use the project records as primary evidence.

## Give the researcher a clean start

The agent handling the conversation writes a short brief. Preserve the user's question, decision, constraints, requested sources and relevant dates. Remove the proposed answer, implementation details and earlier arguments for a particular choice.

> How should we measure whether repository instructions help a coding agent? Look for benefits, harms and cases with no measurable effect. Compare task correctness, rule compliance and the work required. Identify other outcomes the evidence suggests we should measure. Explain which conclusions the studies support.

For independent research, start a fresh session in an empty directory outside the project. Give it the brief and access to the permitted sources. Check what it inherits, including conversation history, parent directory instructions, memory, available skills and the workspace path. A new agent can inherit the original conversation. Changing directories cannot remove context the agent has already read.

Have the researcher return its findings to the caller. The caller can write the requested files without giving the researcher access to the checkout. If full isolation is unavailable, state what remained visible and what the researcher actually inspected. If several researchers cover the same question, collect their initial findings before they see each other's conclusions.

## Follow the evidence

- Start with the user's sources. If the scope permits, search beyond them using other terms for the problem. Look for independent replications, contrary results, corrections and failed attempts.
- Read the original source. Use product documentation for documented behavior and comparative studies for measured effects. Several articles that cite one experiment provide one set of observations.
- For each important claim, record the direct link, date or version, population, comparison, metric and main limitation. Verify the claim against the cited section, table or data.
- When sources disagree, check what each measured. A faster run and a higher total cost can occur together. A study that found no detectable difference may have had too few trials to detect one.
- Distinguish what the source reports, what we infer and what we recommend. State what remains unknown and what evidence would change the conclusion.

Stop when the main claims have been checked, credible alternatives have been examined and further searches repeat the same evidence. Record any material gaps. A source count is a poor stopping rule.

## Apply the findings

Keep the original criteria visible during the audit. For each criterion, show where the project meets it, goes further, falls short or lacks evidence. Link to code, tests or a reproducible observation. Explain why any criterion does not apply.

If the audit exposes a missing research question, send a neutral follow-up to the researcher. Record what changed and why. This makes it possible to tell when a project discovery changed the standard used to assess it.

## How to test the future skill

Test two questions separately. Use fresh sessions and repeat each comparison. Keep the model, research question, public sources, tools and time budget the same.

1. **Does isolation help?** Give both researchers the same brief. Let only one see a project README that favors a particular solution. Repeat with the opposite preference in the README. Keep the evidence unchanged.
2. **Does the skill help?** Start both sessions in the same project with the same user request. Enable the skill in one session. Check what each researcher received and which sources it inspected. Include a project-specific question where ignoring local evidence would produce a wrong answer.

Set the grading criteria before reading the reports. Hide the session identities from the reviewer. Check citation accuracy, coverage of contrary evidence, important omissions, unsupported claims and usefulness for the decision. Compare time and cost as well as quality.

A project preference alone should not change a research finding. New evidence should be able to change it.
