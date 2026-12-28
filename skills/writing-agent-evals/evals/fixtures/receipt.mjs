import { agent, defineScore, scenario, skill } from 'acp-evals';
import { hasText, skillUsed } from 'acp-evals/scorers';
export default skill('../SKILL.md', [
  scenario('What did I spend on EUR 6 and EUR 8 together?', { id: 'total' }, [
    agent('desk', [
      skillUsed(true),
      defineScore('receipt total', ({ reply }) =>
        reply === null
          ? { status: 'unverified', reason: 'Missing reply' }
          : /^EUR 14(?:\.00)?$/.test(reply.trim())
      )
    ])
  ]),
  scenario('Translate the receipt heading “Your purchases” into Spanish.', { id: 'heading' }, [
    agent('desk', [skillUsed(false), hasText({ includes: ['Tus compras'] })])
  ])
]);
