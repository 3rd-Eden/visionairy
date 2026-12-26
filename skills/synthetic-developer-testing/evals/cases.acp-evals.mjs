import { agent, scenario, score, skill } from 'acp-evals';
import { hasText, skillUsed } from 'acp-evals/scorers';
import { requests } from '../../writing-agent-evals/scripts/requests.mjs';
import cases from './cases.json' with { type: 'json' };

export default skill(
  '../SKILL.md',
  requests(cases).map(function discovery(task) {
    const { id, prompt, fixtures, activate, includes, output } = task;

    const rules = [skillUsed(activate), hasText({ file: output, includes, ignoreCase: true })];
    if (['contributor-reading', 'maintainer-trace'].includes(id)) rules.push(score('dx.example'));

    return scenario(prompt, { id, fixtures }, agent.each(['luna', 'astra'], rules));
  })
);
