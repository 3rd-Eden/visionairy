// Runs inside the verifier container. Each mutation has its own writable /tmp.
import { spawnSync } from 'node:child_process';
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';

const mutation = process.argv[2];
let source = readFileSync('lookup.mjs', 'utf8');
const catalog = JSON.parse(readFileSync('catalog.json', 'utf8'));
if (mutation === 'shape') {
  for (const row of Object.values(catalog)) {
    row.number = row.code;
    delete row.code;
  }
}
if (mutation === 'string') source = source.replace('? query :', '? undefined :');
if (mutation === 'object') source = source.replace(': query.name', ': undefined');

copyFileSync('lookup.test.mjs', '/tmp/lookup.test.mjs');
writeFileSync('/tmp/lookup.mjs', source);
writeFileSync('/tmp/catalog.json', JSON.stringify(catalog));
const result = spawnSync(process.execPath, ['--test', '--test-reporter=tap', 'lookup.test.mjs'], {
  cwd: '/tmp',
  timeout: 15_000,
  stdio: 'inherit'
});
if (result.error || result.signal) process.exitCode = 2;
else if (result.status === 0) process.exitCode = 0;
else process.exitCode = 1;
