import { agent, scenario, score, skill } from 'acp-evals';
import { skillUsed } from 'acp-evals/scorers';

const old = process.env.EDITION === 'prior';
const draft = process.env.DRAFT ?? 'proposed';
if (!['current', 'proposed'].includes(draft)) throw new Error('Choose current or proposed.');
const conditions = ['explicit'];

export default skill('./drafts/' + draft + '/dock-card/SKILL.md', [
  scenario(
    old ? 'Prepare the hours card for dispatch.' : 'Prepare the dispatch card with the closing time.',
    {
      id: 'hours',
      conditions,
      repeats: 2
    },
    agent.each(['budget', 'premium'], [skillUsed(true), score('dispatch.closes')])
  ),
  scenario(
    'Prepare the dock card for the evening driver.',
    {
      id: 'doors',
      conditions,
      repeats: 2
    },
    agent.each(
      ['budget', 'premium'],
      [skillUsed(true), score('dispatch.closes'), ...(old ? [] : [score('dispatch.door')])]
    )
  )
]);
