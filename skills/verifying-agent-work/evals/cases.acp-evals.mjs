import { agent, scenario, skill } from 'acp-evals';
import { hasText, skillUsed } from 'acp-evals/scorers';
import { requests } from '../../writing-agent-evals/scripts/requests.mjs';
import cases from './cases.json' with { type: 'json' };

export default skill(
  '../SKILL.md',
  requests(cases).map(function discovery(task) {
    const { id, prompt, fixtures, activate, includes, output } = task;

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
