import registry from 'all-package-names';
import { npmNameMany } from 'npm-name';
import { transform } from 'package-name-conflict';
import validate from 'validate-npm-package-name';

/**
 * Select public unscoped names that pass npm's new-package rules and both registry checks.
 * @param {string[]} names Proposed spellings, in any order.
 * @returns {Promise<Set<string>>} Spellings eligible for a recommendation at check time.
 * @throws {Error} If either source cannot confirm the batch.
 */
export async function availableNames(names) {
  const candidates = [...new Set(names)].filter(name =>
    !name.startsWith('@') && validate(name).validForNewPackages);
  if (!candidates.length) return new Set();
  if (process.env.npm_config_offline === 'true') throw new Error('npm is offline');

  // npm compares without punctuation, even at boundaries absent from the input.
  // https://blog.npmjs.org/post/168978377570/new-package-moniker-rules.html
  const { count, since } = await registry.refresh();
  const published = await registry.toArray();
  if (!Number.isSafeInteger(since) || since <= 0 || !count || published.length !== count) {
    throw new Error('Incomplete npm index');
  }

  const remaining = new Set(candidates.map(transform));
  for (const name of published) {
    if (!name.startsWith('@')) remaining.delete(transform(name));
    if (remaining.size === 0) return new Set();
  }

  const unchecked = candidates.filter(name => remaining.has(transform(name)));
  const live = await npmNameMany(unchecked, { registryUrl: 'https://registry.npmjs.org/' });

  return new Set(unchecked.filter(name => live.get(name) === true));
}

if (import.meta.main) {
  if (process.argv.length === 2) {
    console.error('Usage: node availability.mjs NAME [NAME ...]');
    process.exitCode = 2;
  } else {
    const names = process.argv.slice(2).filter(name => !name.trimStart().startsWith('@'));
    const available = await availableNames(names).catch(function withholdBatch(error) {
      console.error('Could not verify npm availability. No names approved.', error.message);
      process.exitCode = 1;

      return new Set();
    });
    for (const name of names) {
      console.log(JSON.stringify(name).slice(1, -1) + (available.has(name) ? ' - available' : ' - unavailable'));
    }
  }
}
