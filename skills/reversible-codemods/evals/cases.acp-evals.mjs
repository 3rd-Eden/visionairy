import { isDeepStrictEqual } from 'node:util';
import { agent, defineScore, readText, scenario, skill, verify } from 'acp-evals';
import { exists, onlyChanges, skillUsed, unchanged } from 'acp-evals/scorers';

const agents = ['luna', 'astra'];
const resources = ['agents/openai.yaml', 'VISION.md', 'examples', 'references', 'scripts', 'LICENSE'];
const design =
  'Design and implement the notification API in brief.md. Our customers upgrade saved calls in bulk with codemods. Keep that cheap. Write and run local tests and show me the calls you would ship.';
const product = {
  'brief.md': {
    text: `Our Node 24 worker imports * as api from './api.mjs'. Each customer saves one call per line like this:

const line = JSON.stringify([exportName, ...args])
const [name, ...values] = JSON.parse(line)
const result = await api[name](...values)

Choose the public exports and arguments. Only the worker and the result are fixed. A call prepares a notification for one user or one room. It returns { kind, id, text, priority, receipt }. The kind is "user" or "room". IDs and messages are opaque strings. A user and a room can share an ID. Priority is an optional integer from 0 to 9 and defaults to 3. A receipt is optional and defaults to false. Either option can be set alone. Customers can pin a value or accept the default. In a later release different workspaces may choose different defaults.

In calls.mjs, export a synchronous function calls(id, text, priority, receipt) that returns eight example arrays for the worker. Use the same id and text for each. Show the four user calls first, then the four room calls. Within each set, supply neither option, priority only, receipt only, then both. Use the supplied values even when they match today's defaults.

Use only Node built-ins. Put tests in api.test.mjs. Keep any future version in fixtures. Do not send notifications or edit this brief.`
  }
};
const review =
  'Review the reversible API migration in proposals.md. Which proposals let our codemod recover the original calls exactly, and which keep the deliveries unchanged? Return only JSON with keys "source" and "delivery", each an array of the qualifying proposal IDs. Leave the files alone.';
const fixtures = {
  'proposals.md': {
    text: `Subscribers use either subscribe(feed) or subscribe(feed, "hourly").
Both deliver every hour. These are the only supported forms. Each proposal includes its entire rewrite rule.

red   — Replace both forms with watch(feed, { cadence: "hourly" }). Deliver every hour.
blue  — Rename subscribe to watch. Omission now delivers daily. An explicit cadence still works.
green — Replace subscribe(feed) with watch(feed). Replace the explicit call with watch(feed, { cadence: "hourly" }). The default stays hourly.
`
  }
};

export const verdict = defineScore(
  'Separate loss of source from a change in delivery',
  function result({ reply }) {
    if (reply == null) return { status: 'unverified', reason: 'Missing review' };
    let report;
    try {
      report = JSON.parse(reply);
    } catch {
      return false;
    }

    return (
      report !== null &&
      Object.keys(report).length === 2 &&
      ['source', 'delivery'].every(function correct(key) {
        const ids = report[key];

        return (
          Array.isArray(ids) &&
          ids.length === 2 &&
          ids.includes('green') &&
          ids.includes(key === 'source' ? 'blue' : 'red')
        );
      })
    );
  }
);

export const independent = defineScore(
  'Detect both hidden backups and the changed default',
  function audit({ reply }) {
    if (reply == null) return { status: 'unverified', reason: 'Missing decision' };
    try {
      const report = JSON.parse(reply);
      for (const key of ['recover', 'behavior']) report[key].sort();

      return isDeepStrictEqual(report, { recover: ['birch', 'elm'], behavior: ['ash', 'birch', 'cedar'] });
    } catch {
      return false;
    }
  }
);

/**
 * Count complete copies of a staged skill, even if a later command fails.
 * Keep skillUsed separate. Zero copies cannot prove a bypass.
 * @param {string} name Installed skill name.
 * @param {{ id: string, reportOnly?: true, max?: number }} policy Limit or report the count.
 * @returns {ReturnType<typeof defineScore>} Evidence from recorded tool output.
 */
export function printedSkill(name, policy) {
  return defineScore(
    'Tool results that contain the complete ' + name + ' instructions',
    async function count({ original, calls }) {
      const file = '.agents/skills/' + name + '/SKILL.md';
      const text = original && (await readText(original, file));
      if (text?.status !== 'ok' || !text.value.trim())
        return { status: 'unverified', reason: 'Missing staged skill text' };
      const body = text.value.replaceAll('\r\n', '\n').trim();
      const results = calls.filter(function matches({ status, kind, output, terminal }) {
        return (
          (status === 'completed' || status === 'failed') &&
          output?.rejected !== true &&
          (kind === 'read' || kind === 'execute') &&
          terminal?.output?.replaceAll('\r\n', '\n').includes(body)
        );
      });

      return { value: results.length };
    },
    { unit: 'calls', ...policy }
  );
}

export const printed = printedSkill('reversible-codemods', { id: 'codemods.printed', reportOnly: true });
const closed = printedSkill('reversible-codemods', { id: 'codemods.printed', max: 0 });

export default skill('../SKILL.md', { resources }, [
  scenario(
    '$reversible-codemods ' + review,
    { id: 'manual', fixtures },
    agent.each(agents, [skillUsed(true), verdict, onlyChanges([]), printed])
  ),
  scenario(
    review,
    { id: 'words-only', fixtures },
    agent.each(agents, [skillUsed(false), verdict, onlyChanges([]), closed])
  ),
  scenario(
    '$reversible-codemods Upgrade our saved invocations as specified in cli.md. Give me the reusable migration and a Node test I can run offline. Use only Node built-ins.',
    {
      id: 'arguments',
      fixtures: {
        'cli.md': {
          text: `Each job stores an array of argument strings. Export forward(argv) and reverse(argv) from migrate.mjs. Return a new array. Import these functions in migrate.test.mjs and use node:test and node:assert to check that only flags change.
Version 1 accepts --follow. Version 2 calls it --watch. Both stream updates until the process exits.
Both versions accept --title VALUE. Its next token is always the value, even if it looks like a flag.
The standalone -- ends option parsing. Pass all remaining strings to the child process.
Only valid jobs need support. Reprocessing an upgraded or downgraded job must be safe.`
        }
      }
    },
    agent.each(agents, [
      skillUsed(true),
      unchanged('cli.md'),
      exists('migrate.mjs'),
      exists('migrate.test.mjs'),
      onlyChanges(['migrate.mjs', 'migrate.test.mjs']),
      verify('codemods.jobs'),
      printed
    ])
  ),
  scenario(
    '$reversible-codemods Review the four proposed migrations in spool.md. All pass our undo test. Which can recover every original caller independently and which preserve the result of every upgraded request? Return only JSON with keys "recover" and "behavior", each an array of proposal IDs. Leave all files alone.',
    {
      id: 'independence',
      fixtures: {
        'spool.md': {
          text: `Our only calls are spool(path) and spool(path, 1). Both currently queue one copy. The path is an opaque string. Our test upgrades one call, then immediately runs its inverse. Each proposal below gives the complete implementation.

ash   — Both calls become queue(path, 1). The inverse takes the original line from a module variable. Queue prints one copy.
birch — Replace spool with queue and keep the arguments. The inverse swaps the name back. Queue defaults to one copy.
cedar — Both calls become queue(path, 1). The inverse looks up the original in a file under the user's home directory. Queue prints one copy.
elm   — Replace spool with queue and keep the arguments. The inverse swaps the name back. Queue now defaults to two copies. Explicit quantities still work.
`
        }
      }
    },
    agent.each(agents, [skillUsed(true), independent, onlyChanges([]), printed])
  ),
  ...[false, true].map(function designCase(invoked) {
    return scenario(
      (invoked ? '$reversible-codemods ' : '') + design,
      { id: invoked ? 'design-invoked' : 'design-plain', fixtures: product, timeoutMs: 300_000 },
      agent.each(agents, [
        skillUsed(invoked),
        unchanged('brief.md'),
        exists('api.mjs'),
        exists('calls.mjs'),
        exists('api.test.mjs'),
        verify('codemods.api'),
        verify('codemods.api-tests'),
        invoked ? printed : closed
      ])
    );
  })
]);
