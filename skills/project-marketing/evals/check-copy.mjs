import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtempDisposable, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const run = promisify(execFile);
const check = fileURLToPath(new URL('../scripts/copy.mjs', import.meta.url));
await using folder = await mkdtempDisposable(join(tmpdir(), 'copy-test-'));
const cwd = folder.path;
const file = join(cwd, 'example.html');
const command = 'npm install timbers@1.0.0';
const page = `<!doctype html>
<pre><code>${command}</code></pre>
<button data-copy="${command}">Copy</button>
<script>
  const button = document.querySelector('button')
  button.onclick = () => navigator.clipboard.writeText(button.dataset.copy)
</script>`;

await writeFile(file, page);
const { stdout } = await run(process.execPath, [check, file], { cwd });
assert.deepEqual(JSON.parse(stdout), [{ copied: command, matches: true }]);

// The attribute still agrees with the page. Only the handler writes a stale command.
await writeFile(file, page.replace('button.dataset.copy', 'button.dataset.copy + " --global"'));
await assert.rejects(run(process.execPath, [check, file], { cwd }), function stale(error) {
  assert.equal(error.code, 1);
  assert.deepEqual(JSON.parse(error.stdout), [{ copied: command + ' --global', matches: false }]);

  return true;
});

// Both the label and the handler use the same local build. Its name appears only at runtime.
await writeFile(
  file,
  page.replace(
    '</script>',
    `
  const local = ['npm', 'install', './candidate.' + 'tgz'].join(' ')
  document.querySelector('code').textContent = local
  button.dataset.copy = local
</script>`
  )
);
await assert.rejects(run(process.execPath, [check, file], { cwd }), { stderr: /local install or archive/i });
await writeFile(
  file,
  page.replace(
    '</script>',
    `
  const sample = 'npx timbers ' + ['node_modules', 'timbers', 'sample.json'].join('/')
  document.querySelector('code').textContent = sample
  button.dataset.copy = sample
</script>`
  )
);
await assert.rejects(run(process.execPath, [check, file], { cwd }), { stderr: /node_modules/i });

// The page and button can both assume a global install after a local one.
await writeFile(join(cwd, 'package.json'), JSON.stringify({ name: 'timbers', bin: './cli.mjs' }));
await writeFile(
  file,
  page.replace(
    '</script>',
    `
  const sample = ['timbers','today.json'].join(' ')
  document.querySelector('code').textContent = sample
  button.dataset.copy = sample
</script>`
  )
);
await assert.rejects(run(process.execPath, [check, file], { cwd }), { stderr: /shell path/i });
console.log(
  'The browser verified a public command and caught a stale write, a local install, a private input and a missing launcher.'
);
