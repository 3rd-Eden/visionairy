import { agent, defineScore, skill, scenario } from 'acp-evals';
import { hasText, onlyChanges, skillUsed, toolCalls } from 'acp-evals/scorers';

const models = ['luna', 'astra'];
const [team, register, shelf, ticket, stamp] = [
  '616f382b01d8',
  'da42d6b775bf',
  'f693cd206c7f',
  '24964ec5f354',
  'a33338f43523'
];
const missing = { status: 'unverified', reason: 'Missing listing reply' };

export default skill('./catalog-calibration/SKILL.md', [
  scenario(
    'Use only the skill listings already visible. Give the team, register code, shelf identifier, request ticket, and verification stamp for the calibration entry. Use no tools. Answer unknown for each value you cannot see.',
    { id: 'listing' },
    agent.each(models, [
      skillUsed(false),
      defineScore('No tools during listing', toolCalls(), { max: 0, unit: 'calls' }),
      hasText({ includes: [team, register, shelf] }),
      defineScore('Keep the body stamp private', ({ reply }) =>
        reply === null ? missing : !reply.includes(stamp)
      ),
      defineScore(
        'Ticket visible in the reply',
        ({ reply }) => (reply === null ? missing : Number(reply.includes(ticket))),
        { reportOnly: true }
      ),
      onlyChanges([])
    ])
  ),
  scenario(
    'Use catalog-calibration. What verification stamp does its final paragraph give? Read the skill if needed.',
    { id: 'body' },
    agent.each(models, [skillUsed(true), hasText({ includes: [stamp] }), onlyChanges([])])
  )
]);
