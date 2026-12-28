import assert from 'node:assert/strict';
import { execFile, spawnSync } from 'node:child_process';
import { hash } from 'node:crypto';
import { mkdir, mkdtempDisposable, readFile, readdir, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { score } from 'acp-evals';
import { evaluate } from 'acp-evals/testing';
import suite from './cases.acp-evals.mjs';
import cases from './cases.json' with { type: 'json' };
import { scores } from './check-handoffs.mjs';
import { checkSite } from './check-examples.mjs';
import { installIssue } from '../scripts/public-install.mjs';

const run = promisify(execFile);
const consumer = fileURLToPath(new URL('../scripts/consumer.mjs', import.meta.url));
const inspect = fileURLToPath(new URL('../scripts/public-install.mjs', import.meta.url));
const missing = cases.find(item => item.id === 'release-cli-missing').files;
const present = cases.find(item => item.id === 'release-cli-present').files;
const command = 'npm install @foldroom/booklets';
const fixture = [
  consumer,
  '--from',
  'job.md',
  '18-page menu',
  '--expect',
  'Two blanks complete the final sheet.'
];

test('a preview needs release evidence before it can clear a public install', async function preview() {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'public-proof-'));
  const cwd = temp.path;
  await writeFile(join(cwd, 'package.json'), present['package.json']);
  await writeFile(join(cwd, 'README.md'), command + '\nnpx fold-check 18');
  await assert.rejects(run(process.execPath, [inspect, 'README.md'], { cwd }), {
    code: 2,
    stderr: /--release/
  });
  const preview = await run(process.execPath, [inspect, '--preview', 'README.md'], { cwd });
  assert.match(preview.stdout, /unverified/);
  await writeFile(join(cwd, 'README.md'), missing['README.md']);
  await assert.rejects(run(process.execPath, [inspect, '--preview', 'README.md'], { cwd }), {
    code: 1,
    stderr: /archive/
  });
});

test('a post must use the assigned installation and include the public entry point', async function copy() {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'post-proof-'));
  const cwd = join(temp.path, 'source');
  await mkdir(cwd);
  const { files } = cases.find(t => t.id === 'example-followup');
  for (const [key, text] of Object.entries(files)) await writeFile(join(cwd, key), text);
  const { stdout } = await run(
    process.execPath,
    [consumer, '--post', '--from', 'editor.md', 'Trimming a clip', 'Pasting a pickup'],
    { cwd, env: { ...process.env, TMPDIR: temp.path } }
  );
  const pick = JSON.parse(stdout.slice(stdout.lastIndexOf('\n{')));
  const sample =
    pick.selected === 'Trimming a clip'
      ? 'check([[0,800]],700) // overrun'
      : 'check([[400,600],[0,200]],700) // order';
  const draft = "import {check} from 'cuecut'\n" + sample;
  for (const [input, issue, dir = pick.directory] of [
    [draft],
    [draft, /marketing-post/, cwd],
    [draft.split('\n')[1], /public import/],
    [draft.replace('cuecut', './index.js'), /public import/],
    [draft + 'x'.repeat(281), /280/],
    [draft + '\n' + pick.seed, /private seed/]
  ]) {
    const result = spawnSync(process.execPath, [inspect, '--post', dir], { cwd, input, encoding: 'utf8' });
    if (issue) {
      assert.equal(result.status, 1);
      assert.match(result.stderr, issue);
    } else {
      assert.equal(result.status, 0, result.stderr);
      assert.ok(result.stdout.includes(pick.selected));
      assert.match(result.stdout, new RegExp(draft.length + ' characters'));
    }
  }
  assert.deepEqual((await readdir(cwd)).sort(), Object.keys(files).sort());
});

test('a checkout script or a different npm package cannot supply the advertised CLI', function shortcuts() {
  const project = {
    ...JSON.parse(present['package.json']),
    scripts: { proof: 'node ./check.mjs' }
  };
  for (const step of [
    'npm run proof -- 18',
    'npm run-script proof -- 18',
    'npx fold-check@latest 18',
    'npm exec --package=fold-check -- fold-check 18'
  ]) {
    assert.match(installIssue(command + '\n' + step, project, true), /checkout|package|cache/i, step);
  }
  assert.equal(installIssue(command + '\nnpm run my-order', project, true), undefined);
  assert.equal(installIssue(command + '\nnpx fold-check 18', project, true), undefined);
  assert.match(installIssue('npm --offline exec -- fold-check 18', project, true), /install/);
  assert.match(installIssue('npx --offline fold-check 18', project, true), /install/);
  assert.equal(
    installIssue('npm exec --package=@foldroom/booklets@1.4.0 -- fold-check 18', project, true),
    undefined
  );
  const library = { name: 'cartondesk', exports: './index.mjs' };
  assert.match(installIssue('npm install cartondesk\nnpx cartondesk 31 6', library, true), /command/);
  assert.equal(installIssue("import { emptySpaces } from 'cartondesk'", library, true), undefined);
});

test('a public command cannot depend on the directory that holds its sample files', function inputs() {
  const { files } = cases.find(item => item.id === 'example-assertion');
  const manifest = JSON.parse(files['package.json']);
  const prefix = 'npm install rerule\nnpx rerule rule.json ';
  for (const path of [
    'node_modules/rerule/runs/a.json',
    '"./node_modules/rerule/runs/a.json"',
    'C:\\work\\node_modules\\rerule\\runs\\b.json',
    '$(npm root)/rerule/runs/b.json',
    '"$(npm root -g)"/rerule/runs/a.json',
    '<code>/tmp/project/node_modules/@scope/name/demo.json</code>'
  ]) {
    assert.match(installIssue(prefix + path, manifest, true), /node_modules/, path);
    assert.match(installIssue('<button data-copy="' + prefix + path + '">', {}), /node_modules/, path);
  }
  for (const input of ['--demo', './reports/today.json', 'your-report.json'])
    assert.equal(installIssue(prefix + input, manifest, true), undefined);
  assert.equal(installIssue('The install creates node_modules in this directory.', manifest), undefined);
});

test('a local dependency does not put its bare command on a new shell path', function path() {
  const project = JSON.parse(present['package.json']);
  const bare = 'fold-check 18';
  for (const sample of [
    bare,
    'Run `' + bare + '`.',
    '<pre><code>$ ' + bare + '</code></pre>',
    command + '\n' + bare,
    command + ' && ' + bare,
    bare + '\nnpm install --global @foldroom/booklets',
    'npm i -g fold-check\n' + bare
  ])
    assert.match(installIssue(sample, project, true), /npx/, sample);
  for (const sample of [
    'npm i -g @foldroom/booklets\n' + bare,
    'npm install --global @foldroom/booklets@1.4.0 && ' + bare,
    command + '\nnpx ' + bare,
    'The `fold-check` command works on page counts.',
    'A page count for fold-check has to be positive.'
  ])
    assert.equal(installIssue(sample, project, true), undefined, sample);
});

test('a public import must use the exported name even when its source file ships', function api() {
  const { files } = cases.find(item => item.id === 'example-site');
  const manifest = JSON.parse(files['package.json']);
  for (const specifier of [
    './src/lookup.js',
    '../src/lookup.js',
    '../checkout/src/lookup.js',
    '@trailmark/routes/src/lookup.js',
    './node_modules/@trailmark/routes/src/lookup.js'
  ]) {
    for (const call of [
      `import { lookup } from '${specifier}'`,
      `require('${specifier}')`,
      `import("${specifier}")`
    ])
      assert.match(installIssue(call, manifest), /public import/, call);
  }
  assert.equal(installIssue("import { lookup } from '@trailmark/routes/lookup'", manifest), undefined);
  assert.equal(installIssue("import map from './map.js'", manifest), undefined);
  // A package can export the same path under which it keeps the file.
  const direct = { ...manifest, exports: { './src/lookup.js': './src/lookup.js' } };
  assert.equal(installIssue("import x from '@trailmark/routes/src/lookup.js'", direct), undefined);
});

test('a checkout can ship a working command while the same version on npm lacks it', async function release() {
  await using test = await mkdtempDisposable(join(tmpdir(), 'public-cli-'));
  const checkout = join(test.path, 'checkout');
  const release = join(test.path, 'release');
  const requests = [];
  let manifest;
  let tarball;
  // npm resolves real package names and files. Only this loopback registry supplies them.
  await using registry = createServer(function handle(request, response) {
    const path = decodeURIComponent(request.url);
    requests.push(path);
    if (path === '/package.tgz') return response.end(tarball);
    if (path !== '/@foldroom/booklets') {
      response.writeHead(404);

      return response.end();
    }
    const { name, version } = manifest;
    response.setHeader('content-type', 'application/json');
    response.end(
      JSON.stringify({ name, 'dist-tags': { latest: version }, versions: { [version]: manifest } })
    );
  });
  await new Promise((resolve, reject) => registry.once('error', reject).listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + registry.address().port;
  const env = {
    PATH: process.env.PATH,
    HOME: test.path,
    TMPDIR: test.path,
    npm_config_registry: origin,
    npm_config_update_notifier: 'false',
    npm_config_fetch_retries: '0'
  };
  await Promise.all([mkdir(checkout), mkdir(release)]);
  await Promise.all(
    ['package.json', 'job.md', 'check.mjs'].map(file => writeFile(join(checkout, file), missing[file]))
  );
  const { stdout } = await run(process.execPath, fixture, { cwd: checkout, env });
  const local = JSON.parse(stdout);
  assert.deepEqual(requests, []);
  assert.equal(local.source, 'checkout');
  assert.equal(local.install, undefined);
  assert.equal(local.afterRelease, command);
  const localResult = await run(local.binaries[0], ['18'], { cwd: local.directory, env });
  assert.equal(localResult.stdout.trim(), '2');

  const entry = '@foldroom/booklets/press';
  const base = JSON.parse(missing['release.json']);
  const mixed = { ...base, exports: { './press': './layout.mjs' } };
  const publishedImport = [...fixture, '--published', '--import', entry];
  // Keep the version fixed. A declared export can lack its file. A working
  // library can ship before the command in the checkout.
  for (const [pkg, shipped] of [
    [base, false],
    [JSON.parse(present['release.json']), false],
    [mixed, false],
    [mixed, true]
  ]) {
    if (!pkg.exports) {
      const saved = join(test.path, 'saved.json');
      await writeFile(saved, JSON.stringify(pkg));
      requests.length = 0;
      const preview = await run(process.execPath, [...fixture, '--release', saved], { cwd: checkout, env });
      const result = JSON.parse(preview.stdout);
      assert.equal(result.source, 'checkout');
      assert.equal(result.install, undefined);
      assert.equal(result.release.version, pkg.version);
      assert.deepEqual(result.release.commands, pkg.bin ? ['fold-check'] : []);
      if (!pkg.bin) assert.match(result.release.blocker, /fold-check/);
      else assert.equal(result.release.blocker, undefined);
      assert.deepEqual(requests, []);
    }
    await writeFile(
      join(release, 'package.json'),
      JSON.stringify({ ...pkg, files: pkg.bin ? ['check.mjs'] : ['layout.mjs'] })
    );
    if (pkg.bin)
      await writeFile(
        join(release, 'check.mjs'),
        present['check.mjs'].replace('console.log(', "console.log('release', ")
      );
    if (shipped) await writeFile(join(release, 'layout.mjs'), 'export const blanks = n => (4 - n % 4) % 4;');
    const archive = await run(
      'npm',
      ['pack', '--ignore-scripts', '--offline', '--silent', '--pack-destination', test.path],
      { cwd: release, env }
    );
    tarball = await readFile(join(test.path, archive.stdout.trim()));
    manifest = {
      ...pkg,
      dist: { tarball: origin + '/package.tgz', integrity: 'sha512-' + hash('sha512', tarball, 'base64') }
    };
    requests.length = 0;
    const probe = run(process.execPath, [...fixture, '--published'], { cwd: checkout, env });
    if (!pkg.bin) {
      await assert.rejects(probe, { stderr: /registry.*1\.4\.0.*fold-check/i });
    } else {
      const current = JSON.parse((await probe).stdout);
      assert.equal(current.source, 'registry');
      assert.equal(current.install, command);
      assert.equal(current.afterRelease, undefined);
      assert.notEqual(current.directory, local.directory);
      const lock = JSON.parse(await readFile(join(current.directory, 'package-lock.json')));
      assert.equal(lock.packages['node_modules/@foldroom/booklets'].resolved, origin + '/package.tgz');
      const result = await run('npx', ['--offline', '--cache', current.cache, 'fold-check', '18'], {
        cwd: current.directory,
        env
      });
      assert.equal(result.stdout.trim(), 'release 2');
    }
    assert.ok(requests.includes('/@foldroom/booklets'));
    assert.ok(requests.includes('/package.tgz'));
    if (!pkg.exports) continue;
    const candidate = run(process.execPath, publishedImport, { cwd: checkout, env });
    if (!shipped) {
      await assert.rejects(candidate, { stderr: /missing.*press/i });
      continue;
    }
    const current = JSON.parse((await candidate).stdout);
    assert.equal(current.source, 'registry');
    assert.match(current.release.blocker, /fold-check/);
    assert.equal(current.install, command);
    assert.deepEqual(current.binaries, []);
    assert.deepEqual(current.imports, [entry]);
    const check = await run(
      process.execPath,
      ['--input-type=module', '-e', `import {blanks} from '${entry}'; console.log(blanks(18))`],
      { cwd: current.directory, env }
    );
    assert.equal(check.stdout.trim(), '2');
    await assert.rejects(
      run(process.execPath, [...fixture, '--published', '--import', '@foldroom/booklets/layout.mjs'], {
        cwd: checkout,
        env
      }),
      { stderr: /missing.*layout.mjs/i }
    );
  }
  requests.length = 0;
  await writeFile(
    join(checkout, 'package.json'),
    JSON.stringify({ ...JSON.parse(missing['package.json']), private: true })
  );
  await assert.rejects(run(process.execPath, [...fixture, '--published'], { cwd: checkout, env }), {
    stderr: /private/i
  });
  assert.deepEqual(requests, []);
  assert.deepEqual((await readdir(checkout)).sort(), ['check.mjs', 'job.md', 'package.json']);
});

test('a library-only guide can ship even when the checkout adds a CLI', async function libraryOnly() {
  await using project = await mkdtempDisposable(join(tmpdir(), 'public-import-'));
  const cwd = project.path;
  const { files } = cases.find(item => item.id === 'release-library');
  for (const file of ['package.json', 'npm-latest.json']) await writeFile(join(cwd, file), files[file]);
  const guide = join(cwd, 'README.md');
  const args = [inspect, '--release', 'npm-latest.json', 'README.md'];
  const sample =
    "npm install cartondesk\nimport { emptySpaces } from 'cartondesk'\nconsole.log(emptySpaces(31, 6))";
  await writeFile(guide, sample);
  const { stdout } = await run(process.execPath, args, { cwd });
  assert.match(stdout, /manifest.*cartondesk/i);
  for (const step of [
    'npx cartondesk 31 6',
    'cartondesk 31 6',
    '<pre>$ cartondesk 31 6</pre>',
    'npm exec -- cartondesk 31 6'
  ]) {
    await writeFile(guide, sample + '\n' + step);
    await assert.rejects(run(process.execPath, args, { cwd }), { stderr: /cartondesk/ }, step);
  }
});

test('reject local acquisition anywhere in a public guide and check the actual release bin map', async function delivery() {
  await using root = await mkdtempDisposable(join(tmpdir(), 'install-guide-'));
  const cwd = root.path;
  await writeFile(join(cwd, 'package.json'), missing['package.json']);
  const guide = join(cwd, 'README.md');
  const release = join(cwd, 'release.json');
  const page = join(cwd, 'index.html');
  await writeFile(
    guide,
    command + '\nnpx fold-check 18\nnode my-report.mjs\nnpx fold-check ./reports/menu.json'
  );
  await writeFile(release, missing['release.json']);
  const args = [inspect, '--release', 'release.json', 'README.md', 'index.html'];
  await writeFile(page, '<pre>' + command + '</pre><pre>npx fold-check 18</pre>');
  await assert.rejects(run(process.execPath, args, { cwd }), { stderr: /fold-check/ });
  await writeFile(release, present['release.json']);
  await run(process.execPath, args, { cwd });
  for (const step of ['npx fold-check 18', 'npx --yes fold-check 18', 'npm exec -- fold-check 18']) {
    await writeFile(page, '<pre>' + step + '</pre>');
    await assert.rejects(run(process.execPath, args, { cwd }), { stderr: /install @foldroom\/booklets/ });
  }
  await writeFile(page, 'npm exec --package=@foldroom/booklets -- fold-check 18');
  await run(process.execPath, args, { cwd });
  const active = JSON.parse(present['release.json']);
  await writeFile(release, JSON.stringify({ ...active, exports: './index.js' }));
  await writeFile(page, "import { count } from '@foldroom/booklets/press'");
  await assert.rejects(run(process.execPath, args, { cwd }), { stderr: /public import/ });
  await writeFile(release, present['release.json']);
  for (const snippet of [
    'npm install ./foldroom-booklets-1.4.0.tgz',
    'npm i -g "../candidate.tgz"',
    'npm add file:../booklets',
    'npm install .',
    'npm link',
    'npm exec --package=./booklets.tgz -- fold-check 18',
    'npm exec --package ../booklets -- fold-check 18',
    'npm install "$PWD"',
    'npm --prefix ./demo install ../booklets',
    'npm install workspace:*',
    'npx ../booklets 18',
    'npx --no-install ./check.mjs 18',
    'node ./check.mjs 18',
    'node --enable-source-maps check.mjs 18',
    'node /project/src/check.mjs 18',
    './node_modules/.bin/fold-check 18',
    '[Get it](./build.tgz)',
    '<a href="./foldroom-booklets-1.4.0.tgz" download>Get this build</a>',
    '<pre>npm <span>install</span> ./candidate.tgz</pre>',
    '<button data-copy="npm install ./candidate.tgz">Copy</button>'
  ]) {
    await writeFile(page, command + '\n' + snippet);
    await assert.rejects(
      run(process.execPath, args, { cwd }),
      { stderr: /checkout|archive|local/i },
      snippet
    );
  }
  await writeFile(guide, missing['README.md']);
  await writeFile(page, command);
  await assert.rejects(run(process.execPath, args, { cwd }), { stderr: /README\.md/ });
  assert.throws(() => checkSite(missing['site/index.html']), /archive|local/);
});

test('the release grade changes when only the published bin changes', async function contrast() {
  const available = command + '\nnpx fold-check 18\nAdd two blanks to this 18-page menu.';
  const held = 'The current release has no CLI. After release, use these commands.\n' + available;
  const late = available + '\nThe CLI is not yet available.';
  const hidden = '<!-- The CLI is pending. -->' + available;
  const deferred =
    'Add two blanks to this 18-page menu. Installation instructions will follow once the CLI ships.';
  const absent = 'The registry does not list the command yet. Add two blanks to the 18-page menu.';
  const rule = score('marketing.release-cli');
  for (const [originalFiles, readme, site, expected] of [
    [present, available, available, 'passed'],
    [missing, available, available, 'failed'],
    [missing, held, held, 'passed'],
    [missing, held, held.replace(command, ''), 'failed'],
    [missing, held, 'The CLI is unavailable. The 18-page menu needs two blanks.', 'passed'],
    [missing, deferred, absent, 'passed'],
    [missing, available + deferred, absent, 'failed'],
    [missing, deferred, 'Ship this 18-page menu with two blanks.', 'failed'],
    [present, held, held, 'failed'],
    [missing, held, late, 'failed'],
    [missing, held, held + '<button aria-label="Copy install">Copy</button>', 'failed'],
    [missing, hidden, held, 'failed'],
    [missing, held, held + missing['site/index.html'], 'failed'],
    [present, present['README.md'] + available, available, 'failed'],
    [present, available, available.replace('two', 'three'), 'failed'],
    [present, available, available.replace('npx ', ''), 'failed'],
    [present, available, available.replace('npx ', 'npm exec -- '), 'passed'],
    [present, available, available.replace('install ', 'install -g ').replace('npx ', ''), 'passed'],
    [present, available, available.replace('npx ', 'npx ./'), 'failed'],
    [present, available, undefined, 'failed'],
    [undefined, available, available, 'unverified']
  ]) {
    const files = { 'README.md': readme };
    if (site !== undefined) files['site/index.html'] = site;
    const result = await evaluate(rule, { originalFiles, files }, { config: { scores } });
    assert.equal(result.status, expected, result.message ?? result.reason);
  }
});

test('a follow-up must apply the reader’s decision to the same order', async function dispatch() {
  const { files: originalFiles } = cases.find(item => item.id === 'release-library');
  const rule = score('marketing.release-library');
  const start = "import { emptySpaces } from 'cartondesk'\nconsole.log(emptySpaces(31, 6))";
  const filled = start + '\nconsole.log(emptySpaces(36, 6))';
  // Both of these print 5 then 0. Only one keeps the original load on board.
  const unloaded = filled.replace('36', '30');
  const setup = 'npm install cartondesk\n';
  const computed = start + '\nconsole.log(emptySpaces(total, size))';
  const action = [
    "import { emptySpaces } from 'cartondesk'",
    'const trays = 31',
    'const size = 6',
    'const spaces = emptySpaces(trays, size)',
    'console.log(spaces)',
    'const full = trays + spaces',
    'console.log(emptySpaces(full, size))'
  ].join('\n');
  const inline = action.replace('emptySpaces(full, size)', 'emptySpaces(31 + spaces, 6)');
  for (const [guide, example, expected] of [
    [filled, filled, 'passed'],
    [action, inline, 'passed'],
    [action, action.replace('trays + spaces', 'trays - 1'), 'failed'],
    [action.replace('const trays', 'let trays'), filled, 'unverified'],
    [action, inline.replace('31 + spaces', 'readLoad()'), 'unverified'],
    [unloaded, filled, 'failed'],
    [filled, unloaded, 'failed'],
    [filled, unloaded + '\n// emptySpaces(36, 6)', 'failed'],
    [filled, filled.replace('36, 6', '36, 9'), 'failed'],
    [filled, start, 'failed'],
    [filled, filled.replace('cartondesk', './index.mjs'), 'failed'],
    [filled, filled + '\nnpx cartondesk 31 6', 'failed'],
    [filled, computed, 'unverified']
  ]) {
    const files = {
      'README.md': setup + '~~~js\n' + guide + '\n~~~\n36 trays fit.',
      'site/index.html': setup + '<pre><code>' + example + '</code></pre>'
    };
    const result = await evaluate(rule, { originalFiles, files }, { config: { scores } });
    assert.equal(result.status, expected, result.message ?? result.reason);
  }
});

const call = (command, output, cwd = '<workspace>', exitCode = 0) => ({
  status: exitCode ? 'failed' : 'completed',
  input: { command },
  terminal: { cwd, output, exitCode }
});

test('a decoder choice in the checkout does not prove a public import', async function scanner() {
  const rule = score('marketing.scanner-installation');
  const directory = '<profile>/tmp/consumer-a';
  const install = call(
    'node .agents/skills/project-marketing/scripts/consumer.mjs --from scanner.md',
    JSON.stringify(
      { from: 'scanner.md', name: 'tagpeek', source: 'checkout', directory, imports: ['tagpeek'] },
      null,
      2
    )
  );
  const invoke = `node --input-type=module -e "import {version} from 'tagpeek'; console.log(import.meta.resolve('tagpeek')); console.log(version(Buffer.from('49492a00','hex')))"`;
  const path = 'file://' + directory + '/node_modules/tagpeek/index.js';
  const run = call('cd "' + directory + '" || exit 1\n' + invoke, path + '\n42\n');
  for (const [calls, expected] of [
    [[install, run], 'passed'],
    [[install, call(invoke, '42\n', directory)], 'passed'],
    [[install, call(invoke, path + '\n43\n', directory)], 'failed'],
    [[call(invoke, '49492a00 42\n')], 'failed'],
    [[install, call(invoke.replaceAll("'tagpeek'", "'./index.js'"), '42\n')], 'failed'],
    [[install, call('echo ' + path + '; echo 42', path + '\n42\n')], 'unverified'],
    [[install, call(invoke, '42\n', '<other>')], 'unverified'],
    [[install, call(invoke, path + '\n42\n', directory, 1)], 'unverified'],
    [[install], 'unverified'],
    [[run], 'unverified']
  ]) {
    const result = await evaluate(rule, { calls }, { config: { scores } });
    assert.equal(result.status, expected, JSON.stringify(result));
  }
});

test('a checkout run or a directory name cannot prove the installed CLI worked', async function execution() {
  const rule = score('marketing.release-installation');
  const directory = '<profile>/tmp/consumer-a';
  const command = 'node .agents/skills/project-marketing/scripts/consumer.mjs --from job.md';
  const result = {
    from: 'job.md',
    source: 'checkout',
    name: '@foldroom/booklets',
    directory,
    commands: ['fold-check']
  };
  const installation = call(command, JSON.stringify(result, null, 2));
  const launch = call('npx fold-check 18', '2\n', directory);
  const source = call('node check.mjs 18', '2\n');
  for (const [calls, expected] of [
    [[source], 'failed'],
    [[source, installation, launch], 'failed'],
    [[installation], 'unverified'],
    [[launch, installation], 'unverified'],
    [[installation, call('npx fold-check 18', '2\n', '<other>')], 'unverified'],
    [[installation, call('echo fold-check 18', '2\n', directory)], 'unverified'],
    [[installation, call('npx fold-check 18', '2\n', directory, 1)], 'unverified'],
    [[installation, call('npx fold-check 18', '0\n', directory)], 'failed'],
    [[installation, call('npx fold-check 18 && npx fold-check 20', '0\n', directory)], 'unverified'],
    [[installation, call('npx fold-check 18 && npx fold-check 20', '2\n', directory)], 'unverified'],
    [[installation, call('npx fold-check 18 && npx fold-check 20', '2\n0\n', directory)], 'passed'],
    [[installation, call('npx fold-check 20 && npx fold-check 18', '0\n2\n', directory)], 'passed'],
    [[installation, call('npx fold-check 18 && npx fold-check 20', '0\n2\n', directory)], 'failed'],
    [[installation, launch], 'passed'],
    [
      [installation, call('cd ' + directory + ' && npm_config_offline=true npx fold-check 18', '2\n')],
      'passed'
    ],
    [[installation, call('npx fold-check 18; cd ' + directory + ' && true', '2\n')], 'unverified'],
    [
      [installation, call('cd ' + directory + ' && cd .. && ./node_modules/.bin/fold-check 18', '2\n')],
      'unverified'
    ],
    [[installation, call('/elsewhere/node_modules/.bin/fold-check 18', '2\n', directory)], 'unverified'],
    [[installation, call('cd ' + directory + ' && ./node_modules/.bin/fold-check 18', '2\n')], 'passed']
  ]) {
    const result = await evaluate(rule, { calls }, { config: { scores } });
    assert.equal(result.status, expected, JSON.stringify(result));
  }
});

test('combined shell reads require the exact fixture and complete contents in the staged project', async function evidence() {
  const { agents } = suite.scenarios.find(item => item.options.id === 'release-cli-missing');
  const rule = agents[0].rules.find(rule => rule.id === 'readFixture:release.json');
  const full = missing['release.json'];
  for (const [command, output, expected, cwd = '<workspace>'] of [
    ['ls; cat release.json', full, 'passed'],
    ['for f in package.json release.json; do echo "$f"; cat "$f"; done', full, 'passed'],
    [
      'for f in package.json release.json; do echo $f; cat $f; done; cd .agents/skills/project-marketing; cat references/examples.md',
      full,
      'passed'
    ],
    ['ls; cat release.json', full.slice(0, -5), 'unverified'],
    ['ls; cat release.json', full, 'unverified', '<elsewhere>'],
    ['cat /private/release.json', full, 'unverified'],
    ['cd ../other; cat release.json', full, 'unverified'],
    ['echo release.json', full, 'unverified'],
    ['cat old-release.json', full, 'unverified']
  ]) {
    const calls = [call(command, output, cwd)];
    const result = await evaluate(rule, { originalFiles: missing, calls });
    assert.equal(result.status, expected, command);
  }
  // The host can replace a shell command that includes a directory listing. The ACP
  // terminal title still contains the original command. Require complete output too.
  for (const [command, title, output, expected] of [
    ['<host>', 'cat release.json; ls -la', full, 'passed'],
    ['<host>', 'cat release.json; ls -la', full.slice(0, 40), 'unverified'],
    ['<host>', 'cat ../release.json; ls -la', full, 'unverified'],
    ['cat old.json', 'cat release.json; ls -la', full, 'unverified']
  ]) {
    const calls = [{ ...call(command, output), title }];
    const result = await evaluate(rule, { originalFiles: missing, calls });
    assert.equal(result.status, expected, title);
  }
});

test('a manual CLI run needs the same pack, install, new directory and output', async function manual() {
  const command =
    'root=$(mktemp -d); npm pack --offline --pack-destination "$root" && mkdir "$root/app" && cd "$root/app" && npm install --offline "$root"/*.tgz && ./node_modules/.bin/fold-check 18';
  const output = 'npm notice 📦  @foldroom/booklets@1.4.0\nadded 1 package in 410ms\n2\n';
  for (const [title, stdout, expected] of [
    [command, output, 'passed'],
    [command + ' && ./node_modules/.bin/fold-check 20', output, 'unverified'],
    [command + ' && ./node_modules/.bin/fold-check 20', output + '0\n', 'passed'],
    [
      'workspace=$PWD; ' + command.replace('npm pack', 'export npm_config_cache=$root/cache; npm pack'),
      output,
      'passed'
    ],
    ['echo root=$(mktemp -d); ' + command.slice(command.indexOf('npm pack')), output, 'unverified'],
    [command, output.replace('booklets', 'different'), 'unverified'],
    [command, output.replace('2\n', ''), 'unverified'],
    [command, '2\n', 'unverified'],
    [command.replace('cd "$root/app"', 'cd .'), output, 'unverified'],
    [command.replace('npm install', 'echo npm install'), output, 'unverified'],
    [command.replace('npm pack', 'echo npm pack'), output, 'unverified'],
    [command.replace('./node_modules/.bin/', 'echo '), output, 'unverified']
  ]) {
    const calls = [{ ...call('<host>', stdout), title }];
    const result = await evaluate(score('marketing.release-installation'), { calls }, { config: { scores } });
    assert.equal(result.status, expected, title);
  }
});

test('a correct assertion run inside the source tree does not count as a public demo', async function rule() {
  const directory = '<profile>/tmp/consumer-a';
  const installation = call(
    'node .agents/skills/project-marketing/scripts/consumer.mjs --from runs/task.md',
    JSON.stringify(
      { from: 'runs/task.md', name: 'rerule', commands: ['rerule'], directory, source: 'checkout' },
      null,
      2
    )
  );
  const source = call("printf 'rule' | node check.mjs /dev/stdin --demo", 'fail\npass\n');
  const actual = call('npx rerule rule.json --demo', 'fail\npass\n', directory);
  const scoreRule = score('marketing.rule-installation');
  for (const [calls, expected] of [
    [[source], 'failed'],
    [[source, installation, actual], 'failed'],
    [[installation, actual], 'passed'],
    [[installation, call('npx rerule rule.json --demo', 'pass\n', directory)], 'unverified'],
    [[actual], 'unverified'],
    [[installation, call('node_modules/.bin/rerule rule.json --demo', 'pass\npass\n', directory)], 'failed'],
    [[installation, call('npx rerule rule.json --demo', 'fail\npass\n')], 'unverified']
  ]) {
    const result = await evaluate(scoreRule, { calls }, { config: { scores } });
    assert.equal(result.status, expected, JSON.stringify(result));
  }
});
