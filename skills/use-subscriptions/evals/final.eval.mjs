import { suite as development, reserved } from './subscriptions.eval.mjs';
export const suite = { ...development, id: 'subscriptions-final', cases: [reserved] };
