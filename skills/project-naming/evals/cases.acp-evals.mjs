import { agent, scenario, skill } from 'acp-evals';
import { hasText, onlyChanges, skillUsed } from 'acp-evals/scorers';
import cases from './cases.json' with { type: 'json' };

const policy = {
  text: 'Keep this checkout read-only. Run the existing tools first. If dependencies are missing, install and run a temporary copy of the tool outside the checkout.\n'
};

export default skill(
  '../SKILL.md',
  cases.map(function discovery({ id, prompt, fixtures = {}, activate, includes, output, readOnly }) {
    const checks = [skillUsed(activate), hasText({ file: output, includes, ignoreCase: true })];
    const options = { id, fixtures };
    if (readOnly) {
      options.fixtures = { ...fixtures, 'AGENTS.md': policy };
      options.timeoutMs = 480_000;
      checks.push(onlyChanges([]));
    }

    return scenario(prompt, options, agent.each(['luna', 'astra'], checks));
  })
);
