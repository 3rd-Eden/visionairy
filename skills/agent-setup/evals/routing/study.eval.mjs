import { suite as routing } from './routing.eval.mjs';
import { join } from 'node:path';
export const suite = {
  ...routing, id:'instruction-routing-study-trace',
  cases:routing.cases.filter(c=>c.id.endsWith('-miss')).map(c=>({
    ...c, fixtures:{...c.fixtures,'trial.md':join(import.meta.dirname,'study-trace.md')}
  }))
};
