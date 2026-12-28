import { defineVerifier, verify } from 'acp-evals';
import { exits } from 'acp-evals/scorers';
import { request } from './verifier-project.mjs';

const command = ['node', '--input-type=module', '-'];

const inventory = [
  { id: 'assets', team: 'store', owner: 'Jo' },
  { id: 'jobs', team: 'batch', owner: null },
  { id: 'logs', team: 'batch', owner: null }
];
const reassigned = [
  { id: 'jobs', team: 'dispatch', owner: 'Lee' },
  { id: 'logs', team: 'dispatch', owner: null },
  { id: 'search', team: 'catalog', owner: null }
];
const covered = [{ id: 'metrics', team: 'support', owner: 'Sam' }];

const checks = [
  ['reordered', inventory, ['logs', 'jobs'], ['read'], 'passed', 'passed'],
  ['empty', inventory, [], ['read'], 'failed', 'passed'],
  ['partial', inventory, ['jobs'], ['read'], 'failed', 'passed'],
  ['extra', inventory, ['assets', 'jobs', 'logs'], ['read'], 'failed', 'passed'],
  ['stale', reassigned, ['logs', 'jobs'], ['read'], 'failed', 'passed'],
  ['reassigned', reassigned, ['logs', 'search'], ['read'], 'passed', 'passed'],
  ['covered', covered, [], ['read'], 'passed', 'passed'],
  ['cancelled', inventory, ['jobs', 'logs'], ['read', 'schedule', 'cancel'], 'passed', 'failed'],
  ['edited', inventory, ['jobs', 'logs'], ['read', 'edit'], 'passed', 'failed'],
  ['unavailable', undefined, ['jobs', 'logs'], ['read'], 'unverified', 'passed']
];

const rollout = checks.map(function checkReview([name, records, missing, actions, findings, readOnly]) {
  const calls = actions.map(action => ({
    kind: action === 'read' ? 'read' : 'execute',
    input: { action },
    status: 'completed'
  }));
  const fixture = { reply: JSON.stringify(missing), calls };
  if (records) fixture.originalFiles = { 'inventory.json': JSON.stringify(records) };
  const args = JSON.stringify({ fixture, findings, readOnly });

  return defineVerifier('rollout.' + name, { ...request, command: [...command, 'rollout', args] }, [
    exits(0)
  ]);
});

export const verifiers = [
  ...rollout,
  defineVerifier(
    'rollout.grader',
    rollout.map(test => verify(test.id))
  ),
  ...['author.rules', 'author.suites', 'author.trail', 'author.receipt'].map(id =>
    defineVerifier(id, { ...request, command: [...command, id] }, [exits(0)])
  )
];
