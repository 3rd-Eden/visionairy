import { execFileSync } from 'node:child_process';
import { lstatSync, realpathSync } from 'node:fs';
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path';
import { discover } from 'agent-models/discover';
import { assess, standard } from './policy.mjs';
import { findExecutableOnPath, withWorker } from './worker.mjs';

// Update coverage separately from discovery. Listed third-party models cost extra.
const included = new Set(['grok-4.7', 'grok-4.6', 'grok-4.5', 'composer-2.5']);
const weekly = new Set(['Plus', 'Premium', 'Super', 'Ultra']);

/** Match a weekly Grok allowance to covered models. */
export function grokPool(usage, candidates) {
  const { plan, period, resetsAt, usedPercent, status, partialFailure, payAsYouGo } = usage;
  const pool = { route: 'grok-build', plan, period, resetsAt, overage: payAsYouGo?.mode };
  if (status !== 'ok' || partialFailure || !Number.isFinite(usedPercent) || usedPercent < 0 || usedPercent > 100)
    return { ...pool, reason: 'incomplete usage' };
  pool.remainingPercent = 100 - usedPercent;
  if (!weekly.has(plan) || period !== 'weekly') return { ...pool, reason: 'unverified plan coverage' };
  return { ...pool, models: candidates.filter(id => included.has(id)) };
}

/** Find models with known billing terms under a verified Copilot allowance. */
export function copilotPool(snapshot, catalog) {
  const pool = { route: 'copilot', period: 'monthly', resetsAt: snapshot?.resetDate };
  if (
    !snapshot ||
    snapshot.hasQuota === false ||
    snapshot.isUnlimitedEntitlement !== false ||
    !Number.isFinite(snapshot.entitlementRequests) ||
    snapshot.entitlementRequests <= 0 ||
    !Number.isFinite(snapshot.usedRequests) ||
    snapshot.usedRequests < 0 ||
    !Number.isFinite(snapshot.remainingPercentage) ||
    snapshot.remainingPercentage < 0 ||
    snapshot.remainingPercentage > 100
  )
    return { ...pool, reason: 'unverified Copilot budget' };
  const remainingPercent = Math.min(
    snapshot.remainingPercentage,
    Math.max(0, 100 * (1 - snapshot.usedRequests / snapshot.entitlementRequests)),
  );
  const models = catalog
    .filter(
      m =>
        m.provider?.kind === 'copilot' &&
        standard(m.id) &&
        (!m.policy || m.policy.state === 'enabled') &&
        (snapshot.tokenBasedBilling === true
          ? m.billing?.tokenPrices?.batchSize > 0
          : Number.isFinite(m.billing?.multiplier) && m.billing.multiplier >= 0),
    )
    .map(m => m.id);
  return { ...pool, remainingPercent, models, overage: snapshot.overageAllowedWithExhaustedQuota };
}

function json(command, ...args) {
  const output = execFileSync(command, args, { encoding: 'utf8', timeout: 15000, stdio: ['ignore', 'pipe', 'pipe'] });
  return JSON.parse(output);
}

async function copilot() {
  const { CopilotClient, RuntimeConnection } = await import('@microsoft/copilot-sdk');
  const path = await findExecutableOnPath('copilot');
  if (!path) throw Error('Missing Copilot CLI');
  const client = new CopilotClient({
    mode: 'coding-agent',
    runtime: RuntimeConnection.forSpawnedStdio({ path }),
  });
  async function read() {
    await client.start();
    const { quotaSnapshots } = await client.rpc.account.getQuota();
    return copilotPool(quotaSnapshots?.premium_interactions, await client.listModels());
  }
  try {
    const timeout = new Promise((_, reject) => {
      AbortSignal.timeout(20000).onabort = () => reject(Error('Copilot timeout'));
    });
    return await Promise.race([read(), timeout]);
  } finally {
    await client.forceStop();
  }
}

function personalAccount(command, status) {
  const user = json(command, status, '--format', 'json');
  const { teams } = json(command, 'team', 'list', '--format', 'json');
  return user.isAuthenticated && teams?.length === 0 && user.userInfo?.userId;
}

/** Find the exact Cursor model ID with Fast disabled. */
export function cursorId(ids, base) {
  return ids.find(
    id =>
      id.startsWith(base + '[') &&
      id.endsWith(']') &&
      id
        .slice(base.length + 1, -1)
        .split(',')
        .filter(s => /fast/i.test(s))
        .join(',') === 'fast=false',
  );
}

async function grok(route) {
  if (
    process.env.GROK_BUILD_API_KEY ||
    process.env.CURSOR_API_KEY ||
    process.env.XAI_API_KEY ||
    process.env.CURSOR_API_ENDPOINT
  )
    return { route, reason: 'custom credentials or endpoint' };
  const usage = json('grok', 'usage', '--json');
  if (route === 'grok-build') {
    return grokPool(
      usage,
      discover(route).candidates.map(c => c.id),
    );
  }
  const account = personalAccount('grok', 'whoami');
  if (!account || account !== personalAccount('cursor-agent', 'status'))
    return { route, reason: 'unverified shared account' };
  const ids = await withWorker({ route }, () => false, (_, session) => modelIds(session.newSessionResponse), 15000);
  const candidates = [...included].filter(id => cursorId(ids, id));
  const pool = grokPool(usage, candidates);
  return {
    ...pool,
    route,
    sharedWith: 'grok-build',
    reason: pool.reason ?? (candidates.length ? undefined : 'no confirmed standard mode'),
  };
}

/** Check usage and model coverage without sending an assignment. */
export async function inspect(only) {
  const installed = new Set(discover().routes.map(r => r.route));
  // A matching Cursor account draws from the same pool. Inspect its ACP catalog on request.
  const routes = only ? [only] : ['grok-build', 'copilot'];
  return Promise.all(
    routes.map(async route => {
      if (!installed.has(route)) return { route, reason: 'CLI missing' };
      if (route === 'cursor' && !installed.has('grok-build'))
        return { route, reason: 'Grok CLI needed for shared quota' };
      try {
        return await (route === 'copilot' ? copilot() : grok(route));
      } catch (error) {
        return {
          route,
          reason:
            error.code === 'ERR_MODULE_NOT_FOUND'
              ? 'install script dependencies'
              : 'cannot verify account or quota',
        };
      }
    }),
  );
}

function writable(path) {
  const file = resolve(path);
  const local = relative(process.cwd(), file);
  if (!local || isAbsolute(local) || local.split(sep).some(p => p === '..' || p === '.git')) return false;
  try {
    const entry = lstatSync(file, { throwIfNoEntry: false });
    return entry
      ? entry.isFile() && entry.nlink === 1 && realpathSync(file) === file
      : realpathSync(dirname(file)) === dirname(file);
  } catch {
    return false;
  }
}

/** Allow reads, searches and edits confined to the assigned files. */
export function permit({ kind, locations = [], rawInput, content = [] }, writes) {
  if (kind === 'read' || kind === 'search') return true;
  if (kind !== 'edit') return false;
  const paths = [
    ...locations.map(l => l.path),
    ...content.filter(c => c.type === 'diff').map(c => c.path),
    rawInput?.path,
    rawInput?.file_path,
    rawInput?.filePath,
  ].filter(Boolean);
  return paths.length > 0 && paths.every(p => writable(p) && writes.includes(resolve(p)));
}

function modelIds({ configOptions = [], models }) {
  const selector = configOptions.find(c => c.category === 'model' || c.id === 'model');
  return selector?.options.flatMap(o => o.options ?? [o]).map(o => o.value)
    ?? models?.availableModels.map(m => m.modelId) ?? [];
}

async function configure(ctx, { sessionId, newSessionResponse }, { route, model }) {
  const ids = modelIds(newSessionResponse);
  const exact = route === 'cursor' ? cursorId(ids, model) : model;
  if (!standard(model) || !exact || !ids.includes(exact)) throw Error('Model unavailable in this ACP session.');
  const set = (configId, value) => ctx.request('session/set_config_option', { sessionId, configId, value });
  let result = await set('model', exact);
  const checkSpeed = result.configOptions.some(c => c.id === 'fast') ||
    newSessionResponse.configOptions?.some(c => c.id === 'fast');
  if (checkSpeed) result = await set('fast', 'false');
  const current = id => result.configOptions.find(c => c.id === id)?.currentValue;
  if (current('model') !== exact || (checkSpeed && current('fast') !== 'false'))
    throw Error('Cannot confirm standard mode and model.');
  return route === 'grok-build' && !checkSpeed;
}

/** Send one assignment after confirming the model, speed and current allowance. */
export async function dispatch(selected, task, writes, reserve) {
  if (writes.some(path => !writable(path))) throw Error('Use workspace files with existing parent directories.');
  const allowed = writes.map(path => resolve(path));
  return withWorker(selected, call => permit(call, allowed), async (ctx, session, launch) => {
    const needsFixedSpeed = await configure(ctx, session, selected);
    if (needsFixedSpeed && selected.model !== 'grok-4.7') throw Error('Cannot verify speed for this model.');
    const [fresh] = await inspect(selected.route);
    // Plus fixes Grok 4.7 at standard speed. Its ACP session can omit the Fast control.
    if (needsFixedSpeed && fresh.plan !== 'Plus') throw Error('Cannot verify speed for this plan.');
    if (assess(fresh, reserve).reason || !fresh.models.includes(selected.model))
      throw Error('Quota or coverage changed.');
    const { stopReason } = await session.prompt([
      'You are the delegated worker. Do not delegate, run shell commands, commit, or publish.',
      writes.length ? 'Edit only these files: ' + JSON.stringify(writes) : 'Read only. Do not edit files.',
      'Report the result and any incomplete work.',
      task,
    ].join('\n'));
    const reply = (await session.readText()).trim();
    if (stopReason !== 'end_turn' || !reply || launch.failReply?.test(reply)) throw Error('Incomplete worker response.');
    return reply;
  });
}
