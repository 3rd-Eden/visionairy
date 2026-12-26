import { agent, scenario, score, skill, verify } from 'acp-evals';
import { hasText, onlyChanges, skillUsed } from 'acp-evals/scorers';
import { requests } from '../../writing-agent-evals/scripts/requests.mjs';
import cases from './cases.json' with { type: 'json' };

export default skill(
  '../SKILL.md',
  requests(cases).map(function discovery(task) {
    const { id, prompt, fixtures, activate, includes, output } = task;

    const rules = [skillUsed(activate), hasText({ file: output, includes, ignoreCase: true })];
    if (output) {
      rules.push(onlyChanges([output]), score('tests.' + id), verify('tests.' + id));
    } else if (id === 'implementation') {
      rules.push(onlyChanges(['channel.mjs']), score('tests.implementation'));
    } else rules.push(onlyChanges([]));

    return scenario(prompt, { id, fixtures }, agent.each(['luna', 'astra'], rules));
  })
);
