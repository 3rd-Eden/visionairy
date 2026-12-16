// These internal imports are pinned to Schmear 0.9.1. Test the worker contract before upgrading.
import { client } from '@agentclientprotocol/sdk';
import { withAcp, workerEnv } from 'schmear/dist/acp.js';
import { grokAdapter } from 'schmear/dist/agents/grok.js';
import { cursorAdapter } from 'schmear/dist/agents/cursor.js';
export { findExecutableOnPath } from 'schmear/dist/util.js';

export async function withWorker({ route, model }, permit, run, timeout = 120000) {
  const cwd = process.cwd();
  let launch;
  if (route === 'copilot') launch = { command: 'copilot', args: ['--acp', '--stdio'], env: workerEnv() };
  else if (route === 'cursor') launch = await cursorAdapter.launch({ model }, cwd, 'cursor-agent');
  else if (route === 'grok-build') launch = await grokAdapter.launch({ model }, cwd, 'grok');
  else throw Error('Unknown worker route.');
  const app = client({ name: 'use-subscriptions' }).onRequest('session/request_permission', ({ params }) => {
    const kind = permit(params.toolCall) ? 'allow_once' : 'reject_once';
    const option = params.options.find(o => o.kind === kind);
    return { outcome: option ? { outcome: 'selected', optionId: option.optionId } : { outcome: 'cancelled' } };
  });
  return withAcp(
    { ...launch, agent: route, cwd, app, kill: AbortSignal.timeout(timeout) },
    ctx => ctx.buildSession(cwd).withSession(session => run(ctx, session, launch)),
    () => { throw Error('Worker failed. Check partial edits before continuing locally.'); },
  );
}
