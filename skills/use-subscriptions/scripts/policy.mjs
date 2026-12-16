const day = 86_400_000;
const percent = n => Number.isFinite(n) && n >= 0 && n <= 100;

export function reserveValue(value = '5') {
  if (!/^\d+(?:\.\d+)?$/.test(value) || !percent(Number(value))) throw Error('Use a reserve from 0 to 100.');
  return Number(value);
}

// A calendar month can end on a day that the previous month did not have.
function windowLength(period, end) {
  if (period === 'weekly') return 7 * day;
  if (period !== 'monthly') return NaN;
  const start = new Date(end);
  const date = start.getUTCDate();
  start.setUTCDate(0);
  start.setUTCDate(Math.min(date, start.getUTCDate()));
  return end - start;
}

export function assess(pool, reserve, now = Date.now()) {
  const { remainingPercent, period, resetsAt, models = [], reason } = pool;
  const end = Date.parse(resetsAt);
  const left = (end - now) / windowLength(period, end);
  if (reason) return pool;
  if (!percent(remainingPercent) || !(left > 0 && left <= 1)) return {...pool, reason: 'unknown or stale quota'};
  if (remainingPercent <= reserve) return {...pool, reason: 'at or below reserve'};
  if (!models.length) return {...pool, reason: 'no covered models'};
  // Compare the fraction of spendable quota left with the fraction of time left.
  const spare = (remainingPercent - reserve) / (100 - reserve) - left;
  return {...pool, spare, pace: spare >= 0 ? 'ahead' : 'behind'};
}

export function standard(id) {
  return typeof id === 'string' && /^[a-z0-9][a-z0-9._-]*$/i.test(id)
    && !/fast|^(?:auto|default|router|fusion)(?:$|[-_.])/i.test(id);
}

export function choose(pools, { route, model, optional }) {
  for (const pool of pools.filter(p => !p.reason).sort((a,b) => b.spare - a.spare)) {
    if (route && route !== pool.route || optional && pool.spare < 0) continue;
    const ids = pool.models.filter(standard);
    const grok = ids.filter(id => /^grok-\d+(?:\.\d+)*$/.test(id))
      .sort((a,b) => b.localeCompare(a, 'en', {numeric:true}));
    const choice = model ?? grok[0] ?? ids[0];
    if (ids.includes(choice)) return {route:pool.route, model:choice, pace:pool.pace};
  }
  return null;
}
