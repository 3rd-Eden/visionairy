import { agent, scenario, score, skill } from 'acp-evals';
import { hasText, onlyChanges, skillUsed } from 'acp-evals/scorers';
import cases from './cases.json' with { type: 'json' };

export default skill(
  '../SKILL.md',
  { resources: ['LICENSE', 'VISION.md', 'references', 'scripts'] },
  cases.map(function discovery({ id, prompt, fixtures = {}, activate, includes, output }) {
    const rules = [skillUsed(activate), hasText({ file: output, includes, ignoreCase: true })];
    if (id === 'readme-pilot' || id === 'protocol') rules.push(onlyChanges([]));
    if (['contributor-reading', 'maintainer-trace'].includes(id)) rules.push(score('dx.example'));

    return scenario(prompt, { id, fixtures }, agent.each(['luna', 'astra'], rules));
  })
);
