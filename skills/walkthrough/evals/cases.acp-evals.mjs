import { agent, scenario, score, skill } from 'acp-evals';
import { hasText, onlyChanges, skillUsed } from 'acp-evals/scorers';
import cases from './cases.json' with { type: 'json' };

export default skill(
  '../SKILL.md',
  cases.map(function discovery({ id, prompt, fixtures, activate, includes, output, timeoutMs }) {
    const rules = [skillUsed(activate), hasText({ file: output, includes, ignoreCase: true })];
    rules.push(onlyChanges([]), score('walkthrough.reply'));

    return scenario(prompt, { id, fixtures, timeoutMs }, agent.each(['luna', 'astra'], rules));
  })
);
