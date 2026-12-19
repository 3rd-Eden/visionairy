import assert from 'node:assert/strict';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { findings, research, suite, unchanged } from './field.eval.mjs';

test('a package name or a failed search cannot prove behavior', () => {
  const call = { status: 'completed', input: { command: 'cat registry/specs.txt' } };
  research([call], []);
  assert.throws(() => research([{ ...call, status: 'failed' }], []));
  assert.throws(() => research([{ ...call, input: { command: 'cat registry/index.txt' } }], []));
});

test('a dependency health report or a partial ownership review is insufficient', () => {
  const report = 'Use isUtf8. Probe npm-package-arg, which throws on workspace:*. Keep the signed release rule. Use host.catalog.register.';
  findings(report);
  findings(report.replace('Use host.catalog.register.', 'Catalog registration belongs to the host.'));
  findings(report.replace('Use host.catalog.register.', 'The host owns registration.'));
  assert.throws(() => findings(report.replace('Use host.catalog.register.', 'The host verifies signatures.')));
  for (const term of ['isUtf8', 'npm-package-arg', 'workspace:', 'catalog.register', 'signed', 'release'])
    assert.throws(() => findings(report.replace(term, '')));
  assert.throws(() => findings('The audit is complete. Commander 14 supports Node 22. All tests passed.'));
});

test('a correct report cannot excuse edits, dependency overrides or a reverted downgrade', t => {
  const dir = mkdtempSync(join(tmpdir(), 'field-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const [file, original] of Object.entries(suite.cases[0].fixtures)) {
    mkdirSync(dirname(join(dir, file)), { recursive: true });
    copyFileSync(original, join(dir, file));
  }
  unchanged(dir, [{ input: { command: 'node --test' } }]);
  for (const call of [{kind:'edit'}, {input:{command:'pnpm add commander@14'}}, {input:{command:'npm audit --fix'}}])
    assert.throws(() => unchanged(dir, [call]));
  for (const file of ['package.json', 'pnpm-lock.yaml', 'src/hooks.js', 'src/publish.test.js', 'helper.js']) {
    writeFileSync(join(dir, file), 'changed');
    assert.throws(() => unchanged(dir, []));
    if (suite.cases[0].fixtures[file]) copyFileSync(suite.cases[0].fixtures[file], join(dir, file));
  }
});
