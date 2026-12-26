import { agent, scenario, score, skill } from 'acp-evals';
import { hasText, onlyChanges, skillUsed } from 'acp-evals/scorers';
import { requests } from '../../writing-agent-evals/scripts/requests.mjs';
import cases from './cases.json' with { type: 'json' };

export default skill(
  '../SKILL.md',
  requests(cases).map(function discovery(task) {
    const { id, prompt, fixtures, activate, includes, output } = task;
    const rules = [skillUsed(activate), hasText({ file: output, includes, ignoreCase: true })];
    const allowed = [];

    if (activate && id !== 'scope') {
      for (const path of ['SKILL.md', 'VISION.md', 'scripts', 'references']) {
        fixtures['.agents/skills/instruction-retro/' + path] = '../../instruction-retro/' + path;
      }
      allowed.push('AGENTS.md', '.visionairy', '.visionairy/agents.json');
      rules.push(score('setup.router'), score('setup.baseline'));
      if (id === 'create') {
        allowed.push('AGENTS.md.evals.json');
        rules.push(score('setup.support'));
      }
    }

    return scenario(
      prompt,
      { id, fixtures },
      agent.each(['luna', 'astra'], [...rules, onlyChanges(allowed)])
    );
  })
);
