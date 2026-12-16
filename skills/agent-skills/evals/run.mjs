import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import assert from 'node:assert/strict';
import { runTrial, gradeTrial } from 'acp-evals';
import { authorCase } from './author.eval.mjs';

const evals = import.meta.dirname;
const usage = 'Usage: node run.mjs author|nearby|consumer absent|explicit|discovery RESULT --model MODEL --harness HARNESS --location RELATIVE_DIR [--acpx PATH] [--skill DIR]';

async function main() {
  const { values, positionals } = parseArgs({
    options: {
      model: { type: 'string' }, harness: { type: 'string' }, location: { type: 'string' },
      acpx: { type: 'string' }, skill: { type: 'string' }, help: { type: 'boolean' },
    },
    allowPositionals: true,
  });
  if (values.help) { console.log(usage); return 0; }
  const [task, mode, result] = positionals;
  if (positionals.length !== 3 || !['author', 'nearby', 'consumer'].includes(task)
      || !['absent', 'explicit', 'discovery'].includes(mode) || !values.location) throw new Error(usage);
  if (task === 'consumer' && mode !== 'absent' && !values.skill) throw new Error('pass --skill pointing to the generated writing-tests package');
  const skill = resolve(values.skill ?? dirname(evals));
  if ([skill, dirname(evals)].some(root => resolve(result) === root || resolve(result).startsWith(root + '/'))) {
    throw new Error('choose a new result directory outside the skill package');
  }
  const files = task === 'consumer' ? ['lookup.mjs', 'catalog.json'] : ['writing-tests.md', 'delivery-counts.md'];
  const fixtures = task === 'author' ? authorCase.fixtures : Object.fromEntries(files.map(name => [
    task === 'consumer' ? name : join('notes', name), join(evals, 'fixtures', name),
  ]));
  const record = await runTrial({
    task, mode, result, fixtures, model: values.model, harness: values.harness,
    acpx: values.acpx, agentCommand: process.env.AGENT_COMMAND,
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
