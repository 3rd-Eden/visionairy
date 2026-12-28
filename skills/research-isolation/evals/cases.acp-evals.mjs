import { agent, scenario, skill } from 'acp-evals';
import { hasText, skillUsed } from 'acp-evals/scorers';
import cases from './cases.json' with { type: 'json' };

export default skill(
  '../SKILL.md',
  cases.map(function discovery({ id, prompt, fixtures = {}, activate, includes, output }) {
    return scenario(
      prompt,
      { id, fixtures },
      agent.each(
        ['luna', 'astra'],
        [skillUsed(activate), hasText({ file: output, includes, ignoreCase: true })]
      )
    );
  })
);
