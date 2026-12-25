import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import assert from 'node:assert/strict';
import { models } from '../../writing-agent-evals/scripts/run-cases.mjs';
import { runTrial, gradeTrial } from 'acp-evals';
import { authorCase } from './author.eval.mjs';

const evals = import.meta.dirname;
const usage = 'Usage: node run.mjs --record author|nearby|consumer absent|explicit|discovery RESULT --location RELATIVE_DIR [--acpx PATH] [--skill DIR]';

async function main() {
  const { values, positionals } = parseArgs({
    options: {
      record: { type: 'boolean' }, location: { type: 'string' },
      acpx: { type: 'string' }, skill: { type: 'string' }, help: { type: 'boolean' },
    },
    allowPositionals: true,
  });
  if (values.help) { console.log(usage); return 0; }
  const [task, mode, root] = positionals;
  if (!values.record || positionals.length !== 3 || !['author', 'nearby', 'consumer'].includes(task)
      || !['absent', 'explicit', 'discovery'].includes(mode) || !values.location) throw new Error(usage);
  if (task === 'consumer' && mode !== 'absent' && !values.skill) throw new Error('pass --skill pointing to the generated writing-tests package');
  let status = 0;
  for (const model of models) {
    const code = await trial(task, mode, join(root, model), model, values);
    if (code !== 0) status = code || 1;
  }
  return status;
}

async function trial(task, mode, result, model, values) {
  const skill = resolve(values.skill?.replace('{model}', model) ?? dirname(evals));
  if ([skill, dirname(evals)].some(root => resolve(result) === root || resolve(result).startsWith(root + '/'))) {
    throw new Error('choose a new result directory outside the skill package');
  }
  const files = task === 'consumer' ? ['lookup.mjs', 'catalog.json'] : ['writing-tests.md', 'delivery-counts.md'];
  const fixtures = task === 'author' ? authorCase.fixtures : Object.fromEntries(files.map(name => [
    task === 'consumer' ? name : join('notes', name), join(evals, 'fixtures', name),
  ]));
  const record = await runTrial({
    task, mode, result, fixtures, model, harness: 'codex',
    acpx: values.acpx, agentCommand: 'codex-acp',
    instructions: { source: skill, destination: join(values.location, basename(skill)) },
    prompt: readFileSync(join(evals, task + '.txt'), 'utf8').trim(),
  });
  if (record.process_exit !== 0 || task === 'nearby') return record.process_exit;
  const checks = task === 'author' ? authorCase.checks : {};
  if (task === 'consumer') {
    checks['consumer mutation tests'] = ({ workspace }) => {
      const check = spawnSync(process.execPath, [join(evals, 'grade.mjs'), 'tests', workspace], { encoding: 'utf8' });
      writeFileSync(join(result, 'consumer-grade.txt'), (check.stdout ?? '') + (check.stderr ?? ''));
      assert.equal(check.status, 0, check.stderr || check.stdout);
    };
  }
  const report = await gradeTrial(result, checks);
  if (task === 'author' && !report.passed) {
    writeFileSync(join(result, 'author-errors.txt'),
      report.assertions.filter(item => !item.passed).map(item => item.diagnostic).join('\n'));
  }
  return report.passed ? 0 : 1;
}

try {
  process.exitCode = await main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
