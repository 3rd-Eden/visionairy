import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { test } from 'node:test';
import { promisify } from 'node:util';
import { ballot, reveal, screen } from './shortlist.mjs';

test('public npm rejects occupied names even when the exact spelling is missing', async function checkPublicBatch() {
  const script = join(import.meta.dirname, '../scripts/availability.mjs');
  const fresh = 'visionairy' + randomUUID().replaceAll('-', '');
  const { stdout, stderr } = await promisify(execFile)(process.execPath, [
    script, 'morse', fresh, 'agentpackages', 'agent-packages', 'a.ge-nt_pa-c_kages', ['@team', fresh].join('/'), fresh,
  ]);
  assert.equal(stderr, '');
  assert.equal(stdout, [
    'morse - unavailable',
    fresh + ' - available',
    'agentpackages - unavailable',
    'agent-packages - unavailable',
    'a.ge-nt_pa-c_kages - unavailable',
    fresh + ' - available',
    '',
  ].join('\n'));
});

test('only eligible choices can reach the ballot in either arm', async function screenBallot() {
  const fresh = 'visionairy' + randomUUID().replaceAll('-', '');
  const keep = { name: fresh, story: 'A new spelling.' };
  const taken = { name: 'morse', story: 'An occupied name.' };
  const variant = { name: 'agentpackages', story: 'A punctuation conflict.' };
  const trials = await screen([
    { prompt: 'A', mode: 'absent', options: [taken, keep] },
    { prompt: 'A', mode: 'discovery', options: [variant, taken] },
    { prompt: 'A', mode: 'discovery', options: null },
  ]);
  const votes = ballot(trials);
  assert.deepEqual(votes, [{ prompt: 'A', options: [{ ...keep, keep: null }] }]);
  votes[0].options[0].keep = true;
  assert.deepEqual(reveal(trials, votes).map(t => t.kept), [true, false, null]);
});
