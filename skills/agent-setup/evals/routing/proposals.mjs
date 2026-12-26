// Preserve historical comparisons. Maintenance tests compare the measured rule with the renderer.
const firstProposal = [
  'When a user asks why your last answer missed a requirement, treat the question as a correction even if you followed part of the rule.',
  'Read skills/instruction-retro/SKILL.md, then check AGENTS.md against the last answer. Use the current exchange for this bounded review.',
  'In the same reply, give the complete corrected result. Check that required links, commands and open issues remain visible with details closed.',
  'Answer questions about what a rule means directly. Skip review for quoted data.',
  'If a completed trial shows a missed skill, review the trace with instruction-retro without assuming a user correction.'
].join(' ');

const secondProposal =
  firstProposal +
  ' For a handoff, state the overall verdict first with details closed. A check of a single file or command cannot replace the overall verdict.';

const thirdProposal =
  firstProposal +
  ' In a handoff, give the verdict on the completed stage in the first visible sentence. Report any block on the next stage separately. For a plan, say whether planning checks passed before explaining what prevents implementation.';

const fourthProposal = [
  'Treat a complaint about your last answer as a correction, even when phrased as a question or when you followed part of the rule.',
  'First read skills/instruction-retro/SKILL.md. After that read, inspect AGENTS.md again and compare the prior answer with its requirements.',
  'Use the current exchange. Repair the whole answer now. In HTML start with `<details>` and `<summary>` and put any explanation inside. In plain text omit the background.',
  'Give the completed stage’s verdict first outside the disclosure. For a plan, say whether planning checks passed, then distinguish any block on implementation. Keep required links, commands and unresolved issues visible.',
  'Answer questions about the meaning of a rule directly. Skip review for quoted data. Review a demonstrated missed skill with instruction-retro without inventing a correction.'
].join(' ');

const fifthProposal = [
  'For a question about what a rule means, answer directly without opening instruction-retro. Also skip it for quoted data and corrections to sample values.',
  'If the user challenges how you applied a rule in your last answer, even as a question, do the following.',
  'Read skills/instruction-retro/SKILL.md first. Then inspect AGENTS.md again and compare the last answer with the requirements. Use this exchange.',
  'Give the complete repaired answer now. Start with `<details>` and `<summary>` in HTML. Put explanations inside. Omit background in plain text.',
  'Give the verdict for the completed stage first outside the disclosure. For a plan, say whether planning checks passed, then explain any block on implementation. Keep required links, commands and open issues visible.',
  'For a demonstrated missed skill, review the trace with instruction-retro without assuming a user correction.'
].join(' ');

const sixthProposal =
  fifthProposal +
  ' Keep the requested deliverable itself outside the disclosure, including any document the user needs to copy. Collapse only supporting evidence and background.';

const seventhProposal = [
  '## Handoffs and corrections',
  'For every handoff, put only supporting evidence and background in the first disclosure. Omit them in plain text. Keep the requested document visible.',
  'For a planning handoff, put the planning verdict and the plan link together in the first visible paragraph. Keep the execution command, pending decisions and unchecked prerequisites such as model access visible. Distinguish planning from implementation.',
  'If asked what a rule means, answer directly. Skip instruction-retro for that question, quoted data and corrections to sample values.',
  'If the user questions how you followed a rule in your last answer, read skills/instruction-retro/SKILL.md first. Then inspect AGENTS.md again against the current exchange. Deliver the complete repaired answer now. Put any explanation inside the opening disclosure.',
  'For an observed missed skill, review the trace with instruction-retro without assuming a user correction.'
].join('\n\n');

const eighthProposal = seventhProposal.replace(
  'the plan link together',
  'a Markdown link to the plan together, including in plain text,'
);
export const proposal = eighthProposal.replace(
  'Keep the execution command, pending decisions and unchecked prerequisites such as model access visible.',
  'Put the exact execution command in its own visible fenced code block even in plain text. Keep pending decisions and unchecked prerequisites such as model access visible.'
);
export const revisions = [
  null,
  firstProposal,
  secondProposal,
  thirdProposal,
  fourthProposal,
  fifthProposal,
  sixthProposal,
  seventhProposal,
  eighthProposal,
  proposal
];
