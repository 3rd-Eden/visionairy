import assert from 'node:assert/strict';
import { hash } from 'node:crypto';
import { readFileSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { requests } from './requests.mjs';

if (process.argv[1] && process.argv[1] !== '-' && realpathSync(process.argv[1]) === import.meta.filename) {
  const usage = 'node run-cases.mjs SKILL_DIRECTORY [--ci-only]';
  try {
    const { positionals, values } = parseArgs({
      allowPositionals: true,
      options: { help: { type: 'boolean' }, 'ci-only': { type: 'boolean' } }
    });
    if (values.help) {
      console.log(usage);
    } else {
      assert.equal(positionals.length, 1, usage);
      const skill = readFileSync(join(positionals[0], 'SKILL.md'), 'utf8');
      const raw = readFileSync(join(positionals[0], 'evals/cases.json'), 'utf8');
      const tasks = requests(JSON.parse(raw));
      const digest = hash('sha256', skill + '\0' + raw);

      console.log('Validated ' + tasks.length + ' cases. Live behavior unverified. ' + digest);
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 2;
  }
}
