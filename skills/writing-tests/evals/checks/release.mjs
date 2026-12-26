import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buffer } from 'node:stream/consumers';

// The verifier mounts a read-only workspace. Each variant needs a writable project for its test.
const [output, implementation] = process.argv.slice(2);
const cwd = mkdtempSync(join(tmpdir(), 'release-'));

try {
  copyFileSync(output, join(cwd, output));
  writeFileSync(join(cwd, implementation), await buffer(process.stdin));
  const result = spawnSync(process.execPath, ['--test', '--test-reporter=tap', output], {
    cwd,
    env: { HOME: cwd, TMPDIR: cwd, TEMP: cwd, TMP: cwd },
    stdio: ['ignore', 'pipe', 'inherit'],
    timeout: 10000
  });
  if (result.error) throw result.error;

  assert.deepEqual(readdirSync(cwd).sort(), [implementation, output].sort(), 'Test left files');
  process.stdout.write(result.stdout);
  process.exitCode = result.status ?? 2;
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
