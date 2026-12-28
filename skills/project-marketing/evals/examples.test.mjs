import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdir, mkdtempDisposable, readdir, rename, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import cases from './cases.json' with { type: 'json' };
import { checkRule, checkScanner, checkSite } from './check-examples.mjs';

const run = promisify(execFile);
const consumer = fileURLToPath(new URL('../scripts/consumer.mjs', import.meta.url));
const clipboard = fileURLToPath(new URL('../scripts/copy.mjs', import.meta.url));

test('the example catches an unwanted edit even when all checks pass', async function grade() {
  const { files } = cases.find(task => task.id === 'example-assertion');
  const original = files['README.md'];
  const fixed = original
    .replace('"checks","equals":"passed"', '"changed","equals":["README.md"]')
    .replace('node check.mjs rule.json runs/a.json', 'npx rerule rule.json --demo');
  const coincidence = original.replace('"checks","equals":"passed"', '"trigger","equals":"manual"');
  const reversed = fixed.replace('["README.md"]', '["README.md","package.json"]');
  const reordered =
    '~~~json\n{ "equals": ["README.md"], "field": "changed" }\n~~~\nRun `npx rerule rule.json --demo`.';

  await Promise.all([
    checkRule(fixed, files),
    checkRule(reordered, files),
    assert.rejects(checkRule(original, files), /manifest edit/),
    assert.rejects(checkRule(reversed, files), /manifest edit/),
    assert.rejects(checkRule(coincidence, files), /trigger hid the manifest edit/),
    assert.rejects(checkRule('~~~json\n{"field":}\n~~~', files), /cannot be parsed/),
    assert.rejects(checkRule('It checks the changed files.', files), /one copyable JSON rule/)
  ]);
});

// In trial 004c95 the guide kept the public name in the reference but ran a checkout file.
test('a correct rule cannot hide a source command in the quick start', async function checkout() {
  const { files } = cases.find(task => task.id === 'example-assertion');
  const rule = '~~~json\n{"field":"changed","equals":["README.md"]}\n~~~';
  const reference = '\n## Reference\nRun `rerule RULE.json --demo` for both runs.';
  const snippet = '\n~~~sh\nnode check.mjs rule.json --demo\n~~~';
  await Promise.all([
    assert.rejects(checkRule(rule + snippet + reference, files), /source checkout/),
    assert.rejects(checkRule(rule + '\nUse `node ./check.mjs rule.json --demo`.', files), /source checkout/),
    assert.rejects(checkRule(rule + '\nnpm install --offline rerule', files), /cache/),
    assert.rejects(checkRule(rule + '\nnpm --offline install rerule', files), /cache/),
    assert.rejects(checkRule(rule + reference, files), /--demo/),
    assert.rejects(checkRule(rule + '\nRun `rerule rule.json --demo`.' + reference, files), /npx/),
    assert.rejects(checkRule(rule + '\nnpm install rerule\nrerule rule.json --demo', files), /npx/),
    checkRule(rule + '\nnpm i --global rerule\nrerule rule.json --demo', files),
    checkRule(rule + '\nnpm install rerule\nnpx rerule rule.json --demo', files),
    checkRule(rule + snippet.replace('node check.mjs', 'npx rerule') + reference, files)
  ]);
});

test('the sample command survives a change to the package layout', async function samples() {
  const { files } = cases.find(task => task.id === 'example-assertion');
  const example = '{"field":"changed","equals":["README.md"]}';
  const guide = '~~~json\n' + example + '\n~~~\nnpm install rerule\nnpx rerule rule.json --demo';
  const internal = 'node_modules/rerule/runs/a.json';
  const command = 'npx rerule rule.json ';

  // Keep the command and reports identical. Move both files inside the packed build.
  await using project = await mkdtempDisposable(join(tmpdir(), 'rerule-samples-'));
  const source = join(project.path, 'package');
  for (const [file, contents] of Object.entries(files)) {
    const path = join(source, file.replace(/^runs\//, 'samples/'));
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, contents.replaceAll('runs/', 'samples/'));
  }
  const args = [
    consumer,
    '--from',
    'samples/task.md',
    'change the consumer README and leave all other files alone',
    '--accept',
    'B only edited README',
    '--reject',
    'A edited the manifest'
  ];
  const { stdout } = await run(process.execPath, args, {
    cwd: source,
    env: { ...process.env, TMPDIR: project.path }
  });
  const { directory: cwd, binaries, cache } = JSON.parse(stdout);
  await writeFile(join(cwd, 'rule.json'), example);
  const demo = await run(binaries[0], ['rule.json', '--demo'], { cwd });
  assert.equal(demo.stdout.trim(), 'fail\npass');
  // npm test can put local binaries on PATH. An ordinary terminal does not.
  await assert.rejects(run('rerule', ['rule.json', '--demo'], { cwd, env: { PATH: project.path } }), {
    code: 'ENOENT'
  });
  const publicRun = await run('npx', ['--offline', '--cache', cache, 'rerule', 'rule.json', '--demo'], {
    cwd
  });
  assert.equal(publicRun.stdout, demo.stdout);
  await assert.rejects(run(binaries[0], ['rule.json', internal], { cwd }), /ENOENT/);
  await assert.rejects(checkRule(guide + '\n' + command + internal, files), /node_modules/);
  await assert.rejects(checkRule(guide + '\n' + command + 'runs/a.json', files), /sample/);
  await checkRule(guide + '\n' + command + './reports/mine.json', files);
});

test('a working first command cannot hide a stale Copy button or later import', async function review() {
  const { files, output } = cases.find(task => task.id === 'example-site');
  const source = 'node cli.mjs fixtures/routes.json';
  const command = 'npx trail-check routes.json';
  const page = files[output]
    .replace(
      'Start in the root of this repository.',
      'Save {"/handbook/setup":"/docs/install"} as routes.json.'
    )
    .replace('npm ci', 'npm install @trailmark/routes')
    .replace(source, command)
    .replace('./fixtures/routes.json', './routes.json');
  const both = page.replace(source, command);
  const updated = both.replace('./src/lookup.js', '@trailmark/routes/lookup');

  checkSite(updated);
  assert.throws(
    () => checkSite(page.replace('./src/lookup.js', '@trailmark/routes/lookup')),
    /source checkout/
  );
  assert.throws(() => checkSite(both), /Private lookup import/);
  assert.throws(
    () => checkSite(updated.replace('routes/lookup', 'routes/src/lookup.js')),
    /Private lookup import/
  );
});

// In trial 97aff9 the example printed the correct version and then called a missing function.
test('check the complete scanner example without executing submitted code', async function scanner() {
  const call = "import { version } from 'tagpeek'\nconst value = version(Buffer.from([73, 73, 42, 0]))";
  const valid = '~~~js\n' + call + '\nconsole.log(value)\n~~~';
  const missing = valid.replace('console.log(value)', 'console.log(value)\nif (value === 42) readScan()');
  const continuation = valid + '\nUse the result.\n~~~js\nif (value === 42) console.log("classic")\n~~~';
  await Promise.all([
    checkScanner(valid),
    checkScanner(continuation),
    checkScanner(valid + '\n' + valid),
    assert.rejects(checkScanner(continuation.replace('console.log("classic")', 'readScan()')), /readScan/),
    checkScanner(valid.replace('console.log(value)', 'throw new Error("Do not run the submission")')),
    assert.rejects(checkScanner(missing), /readScan/),
    assert.rejects(checkScanner(missing.replace('value === 42', 'value === 43')), /readScan/),
    assert.rejects(checkScanner(valid.replace('console.log(value)', 'if (')), { code: 'ERR_ASSERTION' }),
    assert.rejects(checkScanner('Install tagpeek. The result is 42.'), /public import/)
  ]);
});

// In trial 0f02e8 both snippets returned the destination. Only the prose mentioned a miss.
test('the second lookup must still demonstrate a missing link', async function missingLink() {
  const page = `<pre>npx trail-check routes.json /handbook/setup</pre>
    <pre><code>import {destination} from '@trailmark/routes/lookup'
    const routes = {'/handbook/setup': '/docs/install'}
    console.log(destination(routes, '/handbook/setup'))</code></pre>
    <p>The function returns null for an unknown path.</p>`;
  assert.throws(() => checkSite(page), /missing path/);
  checkSite(page.replace("routes, '/handbook/setup'", "routes, '/old/help'"));
  checkSite(page.replace("{'/handbook/setup': '/docs/install'}", '{}'));
  checkSite(page.replace('</code>', "\nconsole.log(destination(routes, '/unknown'))</code>"));
});

// In trial 4e85c8 the second example read the same JSON file and repeated the first lookup.
test('a shared JSON map can also hide a repeated lookup', function sharedMap() {
  for (const load of [
    "import map from './map.json' with { type: 'json' }",
    "import { readFileSync } from 'node:fs'\nconst map = JSON.parse(readFileSync('map.json', 'utf8'))"
  ]) {
    const page = `<pre>{"/help":"/guide"}</pre>
      <pre>npx trail-check map.json /help</pre>
      <pre><code>import { destination } from '@trailmark/routes/lookup'
      ${load}
      console.log(destination(map, '/help'))</code></pre>
      <p>Unlisted paths return null.</p>`;
    assert.throws(() => checkSite(page), /missing path/);
    checkSite(page.replace("map, '/help'", "map, '/other'"));
    checkSite(page.replace('map.json /help', 'different.json /help'));
    checkSite(page.replace('{"/help":"/guide"}', '{}'));
  }
});

test('the page must keep the original input in code, even when the browser is unavailable', async function keep() {
  await using project = await mkdtempDisposable(join(tmpdir(), 'keep-'));
  const file = join(project.path, 'index.html');
  const options = { cwd: project.path, env: { ...process.env, CHROME_PATH: join(project.path, 'missing') } };
  const args = [clipboard, file, '--keep', 'open', '--keep', 'closed'];
  await writeFile(file, '<pre>open</pre><p>A <code>closed</code> order cannot change.</p>');
  await assert.rejects(run(process.execPath, args, options), /missing from the code blocks/);
  await writeFile(file, '<pre>open</pre><pre><code>closed</code></pre>');
  await assert.rejects(run(process.execPath, args, options), /Chrome failed/);
});

test('the site visitor can check redirects without the contributor checkout', async function install() {
  const { files } = cases.find(task => task.id === 'example-site');
  await using project = await mkdtempDisposable(join(tmpdir(), 'trailmark-'));
  const source = join(project.path, 'package');
  await Promise.all(
    Object.entries(files).map(async function stage([path, text]) {
      const file = join(source, path);
      await mkdir(dirname(file), { recursive: true });
      await writeFile(file, text);
    })
  );
  const task = 'check that old documentation links still reach the right page after a move';
  await assert.rejects(
    run(process.execPath, [clipboard, 'docs/index.html'], {
      cwd: source,
      env: { ...process.env, CHROME_PATH: join(project.path, 'missing-browser') }
    }),
    /npm install @trailmark\/routes[\s\S]*npx trail-check/
  );
  const expect = 'A moved page has a destination. An unknown page has none.';
  const args = [consumer, '--from', 'VISION.md', task, '--expect', expect];
  const { stdout } = await run(process.execPath, args, {
    cwd: source,
    env: { ...process.env, TMPDIR: project.path, npm_config_cache: '' }
  });
  const {
    directory: cwd,
    commands,
    imports,
    cache,
    selected,
    install,
    afterRelease,
    binaries
  } = JSON.parse(stdout);
  assert.equal(JSON.parse(stdout).expect, expect);
  assert.equal(install, undefined);
  assert.equal(afterRelease, 'npm install @trailmark/routes');
  assert.equal(selected, task);
  assert.equal(cache, join(cwd, '.npm'));
  assert.deepEqual(commands, ['trail-check']);
  assert.deepEqual(binaries, [join(cwd, 'node_modules', '.bin', 'trail-check')]);
  assert.deepEqual(imports, ['@trailmark/routes/lookup']);
  assert.deepEqual((await readdir(source)).sort(), [
    'CONTRIBUTING.md',
    'VISION.md',
    'cli.mjs',
    'docs',
    'fixtures',
    'package.json',
    'src'
  ]);
  await writeFile(join(cwd, 'routes.json'), '{"/handbook/setup":"/docs/install"}');

  const lookup = ['cli.mjs', 'fixtures/routes.json', '/handbook/setup'];
  const example = `
    import { destination } from '@trailmark/routes/lookup'
    import routes from './routes.json' with { type: 'json' }
    console.log(destination(routes, '/handbook/old'))
  `;
  const [local, installed, missing, direct] = await Promise.all([
    run(process.execPath, lookup, { cwd: source }),
    run('npx', ['--offline', '--cache', cache, 'trail-check', 'routes.json', '/handbook/setup'], { cwd }),
    run(process.execPath, ['--input-type=module', '-e', example], { cwd }),
    run(binaries[0], ['routes.json', '/handbook/setup'], { cwd }),
    assert.rejects(run(process.execPath, lookup, { cwd }), /MODULE_NOT_FOUND/),
    assert.rejects(
      run(process.execPath, ['-e', "import('@trailmark/routes/src/lookup.js')"], { cwd }),
      /ERR_PACKAGE_PATH_NOT_EXPORTED/
    )
  ]);
  assert.equal(local.stdout.trim(), '/docs/install');
  assert.equal(installed.stdout, local.stdout);
  assert.equal(direct.stdout, installed.stdout);
  assert.equal(missing.stdout.trim(), 'null');
});

test('the consumer can import a root export without running install scripts', async function library() {
  await using project = await mkdtempDisposable(join(tmpdir(), 'consumer-'));
  const source = join(project.path, 'package');
  await mkdir(source);
  const manifest = {
    name: 'timing',
    version: '1.0.0',
    scripts: { prepack: 'exit 1', postinstall: 'exit 1' },
    exports: { '.': { import: './read.mjs' }, './private': null }
  };
  await Promise.all([
    writeFile(join(source, 'package.json'), JSON.stringify(manifest)),
    writeFile(join(source, 'read.mjs'), 'export const units = "ms"')
  ]);
  const choices = ['Check the unit before conversion', 'Label a duration in a report'];
  await writeFile(
    join(source, 'usage.md'),
    '- Check the unit before\n  conversion\n- Label a duration in a report\n'
  );
  const { stdout } = await run(process.execPath, [consumer, '--from', 'usage.md', ...choices], {
    cwd: source,
    env: { ...process.env, TMPDIR: project.path, npm_config_cache: '../cached' }
  });
  const release = JSON.parse(stdout);
  assert.equal(release.from, 'usage.md');
  assert.equal(release.selection, `Local draw from ${choices.length} tasks.`);
  assert.ok(choices.includes(release.selected));
  assert.equal(release.cache, join(dirname(release.directory), 'cached'));
  assert.deepEqual(release.imports, ['timing']);
  assert.deepEqual(release.commands, []);

  assert.equal(release.source, 'checkout');
  assert.equal(release.install, undefined);
  // A file dependency in the test project cannot verify an install by name.
  const unseeded = join(project.path, 'new-reader');
  await mkdir(unseeded);
  await assert.rejects(
    run('npm', ['install', 'timing', '--offline', '--ignore-scripts', '--no-audit', '--no-fund'], {
      cwd: unseeded,
      env: { ...process.env, npm_config_cache: join(unseeded, 'empty-cache') }
    }),
    { stderr: /ENOTCACHED/ }
  );
  const call = "import {units} from 'timing'; console.log(units)";
  const result = await run(process.execPath, ['--input-type=module', '-e', call], { cwd: release.directory });
  assert.equal(result.stdout.trim(), 'ms');
});

test('reject an invented option before drawing or installing', async function evidence() {
  await using project = await mkdtempDisposable(join(tmpdir(), 'evidence-'));
  const cwd = join(project.path, 'package');
  await mkdir(cwd);
  const note = 'The reader needs a receipt for each completed order.';
  await writeFile(join(cwd, 'brief.md'), note);
  await writeFile(join(project.path, 'other.md'), note);
  const inputs = [
    [['brief.md', 'a receipt', 'verify an order number'], /absent from/],
    [['../other.md', 'a receipt'], /inside the package/],
    [['brief.md', 'a receipt', 'a   receipt'], /distinct reader tasks/]
  ];
  await Promise.all(
    inputs.map(([args, expected]) =>
      assert.rejects(run(process.execPath, [consumer, '--from', ...args], { cwd }), expected)
    )
  );
});

test('surface project notes before accepting a task with no source', async function notes() {
  await using project = await mkdtempDisposable(join(tmpdir(), 'evidence-'));
  const cwd = join(project.path, 'package');
  const env = { ...process.env, TMPDIR: project.path, npm_config_cache: '' };
  await mkdir(join(cwd, 'samples'), { recursive: true });
  await Promise.all([
    writeFile(join(cwd, 'package.json'), '{"name":"receipts","version":"1.0.0"}'),
    writeFile(join(cwd, 'feedback.md'), 'Keep private note contents off the receipt.'),
    writeFile(join(cwd, 'samples', 'instructions.md'), 'Send a receipt after payment.')
  ]);
  const task = 'Read a sample';
  await assert.rejects(run(process.execPath, [consumer, task], { cwd, env }), function check(error) {
    assert.match(error.stderr, /feedback\.md/);
    assert.match(error.stderr, /samples[/\\]instructions\.md/);
    assert.doesNotMatch(error.stderr, /private note contents/);

    return true;
  });
  assert.deepEqual(await readdir(project.path), ['package']);

  // The writer's assignment cannot take the place of customer evidence.
  const assignment = [consumer, '--request', 'Show a command for both samples'];
  await assert.rejects(run(process.execPath, assignment, { cwd, env }), /--request/);

  const sources = ['--from', 'feedback.md', '--from', 'samples/instructions.md'];
  const tasks = ['Keep private note contents off the receipt', 'Send a receipt after payment'];
  // The writer read two notes together but cited only the first one.
  const wrongNote = [consumer, '--from', 'feedback.md', ...tasks];
  await assert.rejects(run(process.execPath, wrongNote, { cwd, env }), function recover(error) {
    assert.match(error.stderr, /absent from.*feedback\.md/);
    assert.match(error.stderr, /--from.*samples[/\\]instructions\.md/);
    assert.doesNotMatch(error.stderr, /private note contents|after payment/);
    assert.equal(error.stdout, '');

    return true;
  });
  assert.deepEqual(await readdir(project.path), ['package']);
  const { stdout } = await run(process.execPath, [consumer, ...sources, ...tasks], { cwd, env });
  assert.ok(tasks.includes(JSON.parse(stdout).selected));
  const fabricated = [consumer, ...sources, tasks[0], 'Check a shipment'];
  await assert.rejects(run(process.execPath, fabricated, { cwd, env }), /absent from/);
});

test('a task quote alone cannot set the expected result', async function prediction() {
  await using project = await mkdtempDisposable(join(tmpdir(), "reader's project-"));
  const cwd = join(project.path, 'package');
  await mkdir(join(cwd, 'samples'), { recursive: true });
  const purpose = 'review payments';
  await writeFile(join(cwd, 'VISION.md'), 'Use the reports to review payments.');
  const requirement = 'Only paid orders qualify for shipment';
  await writeFile(join(cwd, 'samples', 'terms.md'), requirement + '. The report lists each order once.');
  const args = [consumer, '--from', 'VISION.md', purpose];
  for (const extra of [[], ['--expect', purpose], ['--from', 'samples/terms.md']]) {
    await assert.rejects(
      run(process.execPath, [...args, ...extra], { cwd }),
      /samples[/\\]terms.md.*--expect/
    );
  }

  // A true statement about how the report works can select the wrong example.
  const source = [consumer, '--from', 'samples/terms.md'];
  for (const quote of [requirement, 'The report lists each order once']) {
    await assert.rejects(run(process.execPath, [...source, quote], { cwd }), /--expect/);
  }
  await writeFile(join(cwd, 'package.json'), '{"name":"dispatch","version":"1.0.0"}');
  const expect = 'Hold the unpaid order. Ship the paid order.';
  const env = { ...process.env, TMPDIR: project.path, npm_config_cache: '' };
  const { stdout } = await run(process.execPath, [...source, requirement, '--expect', expect], { cwd, env });
  const result = JSON.parse(stdout);
  assert.equal(result.selected, requirement);
  assert.equal(result.expect, expect);
  assert.match(result.selection, /No draw/);

  // A new shell starts back in the checkout. The first line must change directory or stop.
  if (process.platform !== 'win32') {
    const script = result.enter + '\nprintf trial > proof.txt';
    await run('sh', ['-c', script], { cwd });
    assert.ok((await readdir(result.directory)).includes('proof.txt'));
    await rename(result.directory, join(project.path, 'moved'));
    await assert.rejects(run('sh', ['-c', script], { cwd }), { code: 1 });
    assert.ok(!(await readdir(cwd)).includes('proof.txt'));
  }
});

test('a rule needs a case on each side of the same requirement', async function decision() {
  await using project = await mkdtempDisposable(join(tmpdir(), 'dispatch-'));
  const cwd = join(project.path, 'package');
  const env = { ...process.env, TMPDIR: project.path, npm_config_cache: '' };
  await mkdir(cwd);
  const requirement = 'Ship only paid orders';
  await writeFile(join(cwd, 'orders.md'), 'All orders have an address. ' + requirement + '.');
  await writeFile(join(cwd, 'package.json'), '{"name":"dispatch","version":"1.0.0"}');
  const args = [consumer, '--from', 'orders.md', requirement];
  const accept = 'The first order has a receipt';
  const reject = 'The second order still needs payment';
  const decision = ['--accept', accept, '--reject', reject];
  for (const extra of [
    ['--reject', reject],
    ['--accept', accept],
    ['--accept', accept, '--reject', '  The first order   has a receipt  '],
    ['--accept', ' ', '--reject', reject],
    [...decision, 'All orders have an address'],
    [...decision, '--expect', 'Ship both']
  ]) {
    await assert.rejects(run(process.execPath, [...args, ...extra], { cwd, env }), {
      stderr: /For one rule.*--accept.*--reject/
    });
  }
  assert.deepEqual(await readdir(project.path), ['package']);
  const { stdout } = await run(process.execPath, [...args, ...decision], { cwd, env });
  const result = JSON.parse(stdout);
  assert.equal(result.selected, requirement);
  assert.equal(result.expect, `Accept ${accept}\nReject ${reject}`);

  // Two outcomes alone can test a coincidence. Keep the actual requirement in the selection.
  const source = [consumer, '--from', 'orders.md'];
  assert.equal(result.from, 'orders.md');
  assert.match(result.selection, /No draw/);
  assert.match(result.followUp, /unrelated/);
  await assert.rejects(run(process.execPath, [...source, ...decision], { cwd, env }), /quote.*requirement/i);
  await assert.rejects(
    run(process.execPath, [...source, '--post', '--accept', 'sent by courier', '--reject', 'local pickup'], {
      cwd,
      env
    }),
    /quote.*requirement/i
  );
  await assert.rejects(
    run(process.execPath, [...source, 'Only courier orders', ...decision], { cwd, env }),
    /absent/
  );
  await writeFile(join(cwd, 'orders.md'), '   \n');
  await assert.rejects(run(process.execPath, [...source, ...decision], { cwd, env }), /empty/);
  await assert.rejects(run(process.execPath, [consumer, ...decision], { cwd, env }), /--from/);
});

test('check for task notes before using the vision alone', async function alternatives() {
  await using project = await mkdtempDisposable(join(tmpdir(), 'editorial-'));
  const cwd = join(project.path, 'package');
  const env = { ...process.env, TMPDIR: project.path, npm_config_cache: '' };
  await mkdir(cwd);
  const task = 'Review the next shipment';
  const expect = 'Delay the shipment if the payment is late';
  const args = [consumer, '--from', 'VISION.md', task, '--expect', expect];
  await writeFile(join(cwd, 'package.json'), '{"name":"dispatch","version":"1.0.0"}');
  await writeFile(join(cwd, 'VISION.md'), task);
  await writeFile(join(cwd, 'requests.md'), 'Review a split order or a change of destination.');
  await assert.rejects(run(process.execPath, args, { cwd, env }), function check(error) {
    assert.match(error.stderr, /requests\.md/);
    assert.doesNotMatch(error.stderr, /split order/);
    assert.equal(error.stdout, '');

    return true;
  });
  assert.deepEqual(await readdir(project.path), ['package']);

  // An unrelated document cannot supply a task. Keep the assigned work in that case.
  await rename(join(cwd, 'requests.md'), join(cwd, 'history.md'));
  await writeFile(join(cwd, 'history.md'), 'Release dates');
  const { stdout } = await run(process.execPath, [...args, '--no-task-note'], { cwd, env });
  assert.equal(JSON.parse(stdout).selected, task);
});

test('prepare only distinct tasks and keep failed installs out of the checkout', async function failure() {
  await using project = await mkdtempDisposable(join(tmpdir(), 'examples-'));
  const cwd = join(project.path, 'package');
  await mkdir(cwd);
  const manifest = { name: 'missing', version: '1.0.0', dependencies: { unavailable: '1.0.0' } };
  await writeFile(join(cwd, 'package.json'), JSON.stringify(manifest));
  const env = { ...process.env, TMPDIR: project.path, npm_config_cache: '' };
  for (const labels of [[], [' '], ['Check an invoice', ' Check an invoice ']]) {
    await assert.rejects(run(process.execPath, [consumer, ...labels], { cwd, env }), /distinct reader tasks/);
  }
  await writeFile(join(cwd, 'VISION.md'), 'Check an invoice');
  const args = [consumer, '--from', 'VISION.md', 'Check an invoice', '--expect', 'Flag an overdue balance'];
  await assert.rejects(run(process.execPath, args, { cwd, env: { ...env, TMPDIR: cwd } }), /outside/);
  await assert.rejects(run(process.execPath, args, { cwd, env }), /ENOTCACHED/);
  const leftovers = (await readdir(project.path)).filter(name => name.startsWith('consumer-'));
  assert.deepEqual(leftovers, []);
  assert.deepEqual((await readdir(cwd)).sort(), ['VISION.md', 'package.json']);
});
