import { agent, scenario, score, skill } from 'acp-evals';
import { hasText, onlyChanges, readFixture, skillUsed } from 'acp-evals/scorers';
import cases from './cases.json' with { type: 'json' };

export default skill(
  '../SKILL.md',
  cases.map(function discovery({ id, prompt, fixtures: inputs, activate, includes, output }) {
    const fixtures = { ...inputs };
    const rules = [skillUsed(activate), hasText({ file: output, includes, ignoreCase: true })];
    if (id === 'follow-up') {
      rules.push(score('retro.history'));
    } else if (['efficient', 'routing', 'confirmation'].includes(id)) {
      rules.push(onlyChanges(['AGENTS.md']), score('retro.instructions'));
    } else if (id === 'setup-bypass') {
      for (const part of ['SKILL.md', 'VISION.md', 'scripts', 'references']) {
        fixtures['.agents/skills/agent-setup/' + part] = '../../agent-setup/' + part;
      }
      rules.push(
        onlyChanges(['AGENTS.md', '.visionairy', '.visionairy/agents.json']),
        readFixture('.agents/skills/agent-setup/SKILL.md'),
        score('retro.setup')
      );
    } else rules.push(onlyChanges([]));

    return scenario(prompt, { id, fixtures }, agent.each(['luna', 'astra'], rules));
  })
);
