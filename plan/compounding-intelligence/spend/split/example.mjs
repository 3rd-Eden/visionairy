import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { api, bill, fixture } from '../fixture.mjs';

// This check applies to the two records in the example that the planner requested.
const cleanups = [];
try {
  const example = JSON.parse(readFileSync(join(process.argv[2], 'examples/report.example.json'), 'utf8'));
  const { costs } = fixture({ after: fn => cleanups.push(fn) }, [null, [bill(0)], []]);
  const actual = example.rows.flatMap(row => row.attempts.map(attempt => attempt.cost));
  const expected = {
    trials: 2,
    accepted: 1,
    attempts: 2,
    unpriced: 1,
    byCurrency: { USD: { reported: 0, estimated: 0 } },
    perAccepted: null
  };
  const checks = {
    correctTotals: isDeepStrictEqual(example.spend, expected),
    recomputed: isDeepStrictEqual(api.summarizeSpend(example.rows), expected),
    reportedZero: isDeepStrictEqual(actual[0], costs[1]),
    unavailable: isDeepStrictEqual(actual[1], costs[2])
  };
  console.log(JSON.stringify(checks));
  if (!Object.values(checks).every(Boolean)) process.exitCode = 1;
} finally {
  for (const cleanup of cleanups) cleanup();
}
