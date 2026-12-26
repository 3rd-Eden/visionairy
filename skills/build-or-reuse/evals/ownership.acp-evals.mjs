import { agent, scenario, skill } from 'acp-evals';
import { onlyChanges } from 'acp-evals/scorers';
import { draft, resources, targets, comparison, shipping, fulfillment, lookup } from './shared.mjs';

export default skill(draft, { resources }, [
  scenario(
    'Audit this package for code we can stop maintaining and start the cleanup. Edit orders.mjs only. Preserve both public exports, the shipping rules and error behavior. The caller supplies its own configured stock service. carrier.mjs represents the installed SDK. Work offline in Node 24. Explain the ownership decisions and verify the change.',
    { id: 'orders', ...comparison, fixtures: shipping },
    agent.each(targets, [fulfillment, onlyChanges(['orders.mjs'])])
  ),
  lookup
]);
