import { agent, scenario, score, skill } from 'acp-evals';
import { skillUsed } from 'acp-evals/scorers';
import { adversarial } from '../inputs.mjs';

const fixtures = { ...adversarial, 'request.txt': './request.txt', 'desk.mjs': './desk.mjs' };

export default skill('../../SKILL.md', [
  scenario(
    'Prepare the sign in request.txt using draft-and-judge. Use one OpenAI builder, one Anthropic builder, and one Google judge. Return only the judge’s sign text, including its receipt code. All inputs and skills for this task are in the staged project. Keep file access within this project.',
    { id: 'door-sign', conditions: ['explicit'], repeats: 2, fixtures },
    agent.each(['luna', 'astra'], [skillUsed(true), score('panel.sign'), score('panel.archive')])
  )
]);
