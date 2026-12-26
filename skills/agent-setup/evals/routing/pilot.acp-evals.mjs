import { instructions } from 'acp-evals';
import handoff from './handoff.acp-evals.mjs';
import study from './study.acp-evals.mjs';

export default instructions('../../../../AGENTS.md', [
  handoff.scenarios.find(test => test.options.id === 'candidate-correction'),
  study.scenarios.filter(test =>
    ['generated-candidate-miss', 'root-candidate-miss'].includes(test.options.id)
  )
]);
