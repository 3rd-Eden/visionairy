import { agent, scenario, score, skill, verify } from 'acp-evals';
import { hasText, onlyChanges, skillUsed } from 'acp-evals/scorers';
import cases from './cases.json' with { type: 'json' };

export default skill(
  '../SKILL.md',
  cases.map(function discovery({ id, prompt, fixtures, activate, includes, output }) {
    const rules = [skillUsed(activate), hasText({ file: output, includes, ignoreCase: true })];
    if (output) {
      rules.push(onlyChanges([output]), score('tests.' + id), verify('tests.' + id));
    } else if (id === 'implementation') {
      rules.push(onlyChanges(['channel.mjs']), score('tests.implementation'));
    } else rules.push(onlyChanges([]));

    return scenario(prompt, { id, fixtures }, agent.each(['luna', 'astra'], rules));
  })
);
