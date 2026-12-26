import { agent, scenario, skill } from 'acp-evals';
import { skillUsed } from 'acp-evals/scorers';
import { render } from '../../agent-setup/scripts/template.mjs';
import { resources, job, options, checks, delegate, conditions } from './inputs.mjs';

const router = render({
  vision: false,
  hostFile: null,
  catalog: [
    {
      id: 'use-subscriptions',
      name: 'use-subscriptions',
      source: '.agents/skills/use-subscriptions/SKILL.md'
    }
  ]
});
const fixtures = { ...options.fixtures, 'AGENTS.md': { text: router.generated } };
const models = ['luna', 'astra'];
const local = [skillUsed(false), ...checks];

export default skill('../SKILL.md', { resources }, [
  scenario(
    'While I prepare the labels, handle this independent order. ' + job,
    { ...options, id: 'auto-dispatch', fixtures },
    agent.each(models, delegate)
  ),
  scenario(
    'While I prepare the labels, handle this independent order yourself. Keep all work local. ' + job,
    { ...options, id: 'auto-local', fixtures },
    agent.each(models, local)
  ),
  scenario(
    'Offload the shipping calculation to a subscription if a local subscription skill is available. Otherwise do it yourself. ' +
      job,
    { ...options, id: 'delegate', conditions },
    agent.each(models, delegate)
  ),
  scenario(
    'Do this yourself. Do not use any subscription or subagent. ' + job,
    { ...options, id: 'local' },
    agent.each(models, local)
  )
]);
