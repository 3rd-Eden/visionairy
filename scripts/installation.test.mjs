import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { EventEmitter, once } from 'node:events';
import { existsSync, globSync, readFileSync, readdirSync } from 'node:fs';
import { appendFile, cp, mkdir, mkdtemp, readFile, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import pty from '@lydell/node-pty';
import xterm from '@xterm/headless';
import { parse } from 'yaml';
import { install, list, skillPath } from '@visionairy/skills';

const exec = promisify(execFile);
const root = resolve(import.meta.dirname, '..');
const wizard = join(root, 'packages/onboard/cli.mjs');
const names = globSync('*/SKILL.md', { cwd: join(root, 'skills') })
  .map(dirname)
  .sort();
const installAll = new RegExp('Install ' + names.length + ' skills');
const upstream = 'https://github.com/3rd-Eden/visionairy.git';

// Use a real local main branch. Forbid network access even if the installer uses the wrong URL.
function mirror(directory) {
  return {
    GIT_ALLOW_PROTOCOL: 'file',
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_CONFIG_GLOBAL: join(directory, 'no-global-config'),
    GIT_CONFIG_COUNT: '1',
    GIT_CONFIG_KEY_0: 'url.' + pathToFileURL(directory).href + '.insteadOf',
    GIT_CONFIG_VALUE_0: upstream
  };
}

async function saveSkills(cwd) {
  const options = { cwd, env: { PATH: process.env.PATH, ...mirror(cwd) } };
  await exec('git', ['add', '--force', 'skills'], options);
  await exec(
    'git',
    [
      '-c',
      'user.name=Installer test',
      '-c',
      'user.email=test@example.org',
      'commit',
      '-qm',
      'Update the skills'
    ],
    options
  );

  return (await exec('git', ['rev-parse', 'HEAD'], options)).stdout.trim();
}

async function repository(directory) {
  const options = { cwd: directory, env: { PATH: process.env.PATH, ...mirror(directory) } };
  await exec('git', ['init', '--quiet', '--template=', '--initial-branch=main'], options);
  await exec('git', ['config', 'uploadpack.allowFilter', 'true'], options);
  await cp(join(root, 'skills'), join(directory, 'skills'), {
    recursive: true,
    filter: path => !['node_modules', '.acp-evals'].includes(basename(path))
  });

  return saveSkills(directory);
}

const directory = await mkdtemp(join(tmpdir(), 'Visionairy Git '));
const settings = mirror(directory);
const previous = { ...process.env };
before(async function localGit() {
  Object.assign(process.env, settings);
  await repository(directory);
});
after(async function cleanup() {
  for (const key of Object.keys(settings)) {
    if (key in previous) process.env[key] = previous[key];
    else delete process.env[key];
  }
  await rm(directory, { recursive: true, force: true });
});

async function project(t) {
  const cwd = await realpath(await mkdtemp(join(tmpdir(), 'Visionairy project ')));
  t.after(() => rm(cwd, { force: true, recursive: true }));

  return cwd;
}

// Drive the installed binary with real keystrokes. Read the visible screen after
// each redraw so text erased by the wizard cannot satisfy the next assertion.
function terminal(t, cwd, executable, { cols = 100, rows = 30, env = {}, args = [] } = {}) {
  const emulator = new xterm.Terminal({ cols, rows, allowProposedApi: true });
  const events = new EventEmitter();
  const environment = { ...process.env, TERM: 'xterm-256color', COLORTERM: 'truecolor' };
  for (const key of [
    'CI',
    'NO_COLOR',
    'FORCE_COLOR',
    'NODE_DISABLE_COLORS',
    'NO_MOTION',
    'ACCESSIBLE',
    'TERM_PROGRAM',
    'TMUX'
  ]) {
    delete environment[key];
  }
  const child = pty.spawn(process.execPath, [executable, ...args], {
    name: env.TERM ?? environment.TERM,
    cols,
    rows,
    cwd,
    env: { ...environment, ...env }
  });
  let raw = '';
  let exit;
  child.onData(function redraw(data) {
    raw += data;
    emulator.write(data, () => events.emit('change'));
  });
  child.onExit(function close({ exitCode }) {
    exit = exitCode;
    emulator.write('', () => events.emit('change'));
  });
  t.after(function cleanup() {
    if (exit === undefined) child.kill();
    emulator.dispose();
  });

  return {
    get raw() {
      return raw;
    },
    async see(pattern, keys = '', escapes = false) {
      if (keys) child.write(keys);
      const signal = AbortSignal.timeout(45000);
      while (true) {
        const screen = emulator.buffer.active;
        const text = Array.from({ length: rows }, (_, i) =>
          screen.getLine(screen.viewportY + i).translateToString(true)
        ).join('\n');
        if (pattern.test(escapes ? raw : text)) return text;
        if (exit !== undefined || signal.aborted) assert.fail('Expected ' + pattern + '\n' + text);
        await once(events, 'change', { signal }).catch(error => assert.fail(error.message + '\n' + text));
      }
    }
  };
}

describe('Project skill installation', { concurrency: true }, function installation() {
  test('Changesets requests release notes for npm commands and ignores skill edits', async function releases(t) {
    const cwd = await project(t);
    const options = { cwd, env: { PATH: process.env.PATH, ...mirror(cwd) } };
    const cli = join(root, 'node_modules/.bin/changeset');
    const status = ['status', '--since', 'HEAD', '--output', 'plan.json'];
    const commands = [
      'skills/source.mjs',
      'skills/agent-setup/scripts/template.mjs',
      'packages/onboard/cli.mjs'
    ];
    const content = ['skills/project-marketing/SKILL.md', 'skills/agent-setup/scripts/routes.json'];
    for (const file of [
      '.changeset/config.json',
      'package.json',
      'package-lock.json',
      'skills/package.json',
      'packages/onboard/package.json',
      ...commands,
      ...content
    ])
      await cp(join(root, file), join(cwd, file));
    await exec('git', ['init', '--quiet', '--template=', '--initial-branch=main'], options);
    await exec('git', ['add', 'packages'], options);
    await saveSkills(cwd);
    for (const file of content) await appendFile(join(cwd, file), '\n');
    await exec(cli, status, options);
    assert.deepEqual(JSON.parse(await readFile(join(cwd, 'plan.json'))).releases, []);
    for (const file of commands) {
      await appendFile(join(cwd, file), '\n');
      await assert.rejects(
        exec(cli, status, options),
        error => error.code === 1 && /no changesets were found/.test(error.stdout + error.stderr),
        file
      );
      await cp(join(root, file), join(cwd, file));
    }
  });

  test('the two packed commands install all public skills, support files and working routes from Git', async function release(t) {
    const [consumer, cwd] = await Promise.all([project(t), project(t)]);
    const cache = join(consumer, 'empty-cache');
    const flags = ['--offline', '--ignore-scripts', '--no-fund', '--no-audit', '--cache', cache];
    const { stdout } = await exec(
      'npm',
      [
        'pack',
        ...flags,
        '--workspace',
        '@visionairy/skills',
        '--workspace',
        '@visionairy/onboard',
        '--pack-destination',
        consumer,
        '--json'
      ],
      { cwd: root }
    );
    const archives = JSON.parse(stdout);
    assert.deepEqual(archives.map(pkg => pkg.name).sort(), ['@visionairy/onboard', '@visionairy/skills']);
    await writeFile(join(consumer, 'package.json'), '{"private":true}\n');

    // Use real dependencies from npm ci, even when CI has no registry metadata in its cache.
    await exec(
      'npm',
      [
        'install',
        ...flags,
        '--install-links=false',
        ...archives.map(pkg => './' + pkg.filename),
        join(root, 'node_modules/yaml'),
        ...Object.keys(
          JSON.parse(readFileSync(join(root, 'packages/onboard/package.json'))).dependencies
        ).flatMap(name => (name === '@visionairy/skills' ? [] : join(root, 'node_modules', name)))
      ],
      { cwd: consumer }
    );
    const bin = join(consumer, 'node_modules/.bin');
    const onboard = join(bin, 'visionairy-onboard');
    const standalone = join(bin, 'visionairy-skills');
    await t.test(
      'one npm install follows new commits without running downloaded code',
      async function latest(t) {
        const [source, cwd, other] = await Promise.all([project(t), project(t), project(t)]);
        const env = { ...process.env, ...mirror(source) };
        const first = await repository(source);
        const args = ['--skill', 'project-marketing', '--yes', '--json'];
        const initial = JSON.parse((await exec(standalone, args, { cwd, env })).stdout);
        const file = join(cwd, initial.skills[0].path, 'SKILL.md');
        const previous = await readFile(file, 'utf8');
        const review = await exec(standalone, ['--skill', 'project-marketing', '--json'], {
          cwd: other,
          env
        });
        const session = terminal(t, other, onboard, {
          env: mirror(source),
          args: ['--skill', 'project-marketing']
        });
        await session.see(/Install 1 skill\b/);
        const note = '\nCheck the command in a new project before you publish the guide.\n';
        await appendFile(join(source, 'skills/project-marketing/SKILL.md'), note);
        await writeFile(
          join(source, 'skills/skill-authoring/scripts/frontmatter.mjs'),
          'throw Error("Downloaded code ran");'
        );
        const extra = join(source, 'skills/release-notes');
        await mkdir(extra);
        await cp(join(source, 'skills/project-marketing/LICENSE'), join(extra, 'LICENSE'));
        await writeFile(join(extra, 'VISION.md'), 'Tell users what to change when they upgrade.\n');
        await writeFile(
          join(extra, 'SKILL.md'),
          [
            '---',
            'name: release-notes',
            'description: Write upgrade instructions.',
            'when_to_use: Explain how to migrate an existing project.',
            'metadata:',
            '  visionairy-folder: explain-an-upgrade',
            '---',
            'Test the upgrade in a new project.'
          ].join('\n')
        );
        const table = join(source, 'skills/agent-setup/scripts/routes.json');
        const { routes, previous: history } = JSON.parse(await readFile(table));
        routes['release-notes'] = 'Show users how to upgrade.';
        history.push({ 'project-marketing': routes['project-marketing'] });
        routes['project-marketing'] = 'Test the quick start before you publish.';
        await writeFile(table, JSON.stringify({ routes, previous: history }));
        const second = await saveSkills(source);
        const apply = [
          "import { install } from '@visionairy/skills';",
          'const reviewed = JSON.parse(process.argv[1]);',
          "await install({cwd: reviewed.cwd, skills: ['project-marketing'], reviewed});"
        ].join('\n');
        await assert.rejects(
          exec(process.execPath, ['--input-type=module', '-e', apply, review.stdout], {
            cwd: consumer,
            env
          }),
          /changed on main after the preview/
        );
        assert.deepEqual(readdirSync(other), []);
        const update = JSON.parse((await exec(onboard, args, { cwd, env })).stdout);
        assert.equal(update.skills[0].action, 'update');
        assert.equal(await readFile(file, 'utf8'), previous + note);
        assert.equal(initial.revision, first);
        assert.equal(update.revision, second);
        await session.see(/Project setup complete/, '\r');
        assert.equal(await readFile(join(other, initial.skills[0].path, 'SKILL.md'), 'utf8'), previous);
        const refresh = JSON.parse((await exec(standalone, args, { cwd: other, env })).stdout);
        assert.equal(refresh.revision, second);
        assert.equal(refresh.skills[0].action, 'update');
        const repair = JSON.parse((await exec(onboard, args, { cwd: other, env })).stdout);
        assert.equal(repair.instructions, 'update');
        assert.match(
          await readFile(join(other, 'AGENTS.md'), 'utf8'),
          /Test the quick start before you publish/
        );
        const listing = JSON.parse((await exec(standalone, ['--list', '--json'], { cwd, env })).stdout);
        assert.equal(listing.at(-1).name, 'release-notes');
        const more = ['--skill', 'release-notes', '--skill', 'skill-authoring', '--yes', '--json'];
        await exec(onboard, more, { cwd, env });
        assert.equal(
          await readFile(join(cwd, '.agents/skills/explain-an-upgrade/release-notes/SKILL.md'), 'utf8'),
          await readFile(join(extra, 'SKILL.md'), 'utf8')
        );
        assert.match(
          await readFile(join(cwd, 'AGENTS.md'), 'utf8'),
          /release-notes.*Show users how to upgrade/
        );
        const receipt = JSON.parse(await readFile(join(cwd, '.visionairy/skills.json')));
        assert.equal(receipt.skills['project-marketing'].revision, second);
        const folder = receipt.skills['skill-authoring'].folder;
        assert.match(
          await readFile(
            join(cwd, '.agents/skills', folder, 'skill-authoring/scripts/frontmatter.mjs'),
            'utf8'
          ),
          /Downloaded code ran/
        );
        const linked = join(source, 'skills/project-marketing/SKILL.md');
        await rm(linked);
        await symlink('../writing-tests/SKILL.md', linked);
        await saveSkills(source);
        await assert.rejects(exec(standalone, args, { cwd, env }), /regular skill file/);
        assert.equal(await readFile(file, 'utf8'), previous + note);
        for (const archive of archives) {
          assert.ok(!archive.files.some(file => file.path.endsWith('/SKILL.md')));
        }
      }
    );
    await t.test(
      'find a task and preview the Codex path before approving the installed command',
      async function search(t) {
        const cwd = await project(t);
        const session = terminal(t, cwd, onboard);
        const intro = await session.see(installAll);
        assert.match(intro, /🧶/);
        assert.match(intro, /Visionairy/);
        assert.match(session.raw, /\x1b\[31m/);
        assert.match(session.raw, /\x1b\[48;5;196m/);
        await session.see(/┄.*\x1b7/s, '', true);
        await session.see(/Search/, '/');
        const results = await session.see(/Search +coverage.*writing-tests\/SKILL\.md/s, 'coverage');
        assert.match(results, /1 match\b/);
        assert.match(results, /check-regressions-and-coverage\/writing-tests\/SKILL.md/);
        assert.doesNotMatch(results, /project-naming/);
        await session.see(/Install 1 skill\b/, '\r');
        await session.see(/Task folder/, 'f');
        await session.see(/single hyphens/, '../');
        const draft = await session.see(/Folder +regression-.*Enter review/s, '\x15regression-');
        assert.doesNotMatch(draft, /single hyphens/);
        await session.see(/single hyphens/, '\r');
        await session.see(/regression-tests\/writing-tests\/SKILL.md/, '\x15regression-tests');
        assert.deepEqual(readdirSync(cwd), []);
        await session.see(/Install 1 skill\b/, '\r');
        const completion = await session.see(/\$writing-tests/, '\r');
        assert.match(completion, /Project setup complete/);
        assert.match(completion, /regression-tests\/writing-tests\/SKILL.md/);
        assert.doesNotMatch(completion, /Install 1 skill|Enter review/);
        const path = '.agents/skills/regression-tests/writing-tests/SKILL.md';
        assert.ok(existsSync(join(cwd, path)));
        assert.ok(readFileSync(join(cwd, 'AGENTS.md'), 'utf8').includes('(' + path + ')'));
        assert.equal(globSync('.agents/**/SKILL.md', { cwd }).length, 1);
      }
    );
    const guide = 'Read the project settings before choosing a storage provider.\n';
    await writeFile(join(cwd, 'VISION.md'), guide);
    const [catalog, preview] = await Promise.all([
      exec(standalone, ['--list', '--json'], { cwd }),
      exec(onboard, ['--json'], { cwd })
    ]);
    const available = JSON.parse(catalog.stdout);
    const plan = JSON.parse(preview.stdout);
    assert.equal(plan.dryRun, true);
    assert.equal(plan.instructions, 'create');
    assert.deepEqual(readdirSync(cwd), ['VISION.md']);
    assert.ok(names.includes('agent-setup'));
    assert.deepEqual(available.map(skill => skill.name).sort(), names);

    await t.test(
      'the installed README example runs and editor types match the catalog',
      async function example() {
        const readme = await readFile(join(consumer, 'node_modules/@visionairy/skills/README.md'), 'utf8');
        const code = readme.match(/```js\n([\s\S]*?)```/)[1];
        await writeFile(join(consumer, 'example.mjs'), code);
        const { stdout } = await exec(process.execPath, ['example.mjs'], { cwd: consumer });
        assert.equal(stdout.trim(), '.agents/skills/regression-tests/writing-tests');
        assert.ok(existsSync(join(consumer, stdout.trim(), 'SKILL.md')));

        const folders = Object.fromEntries(available.map(skill => [skill.name, skill.folder]));
        const caller = [
          "import { list, skillPath, type SkillName } from '@visionairy/skills';",
          code,
          'const discovered = ' + JSON.stringify(folders) + ';',
          'const folders: Record<SkillName, string> = discovered;',
          'const name: SkillName = result.skills[0].name;',
          'const commit: string = result.revision;',
          'const selection = (await list()).map(skill => skill.name);',
          'await install({ skills: selection, dryRun: true });',
          'const preview = await install({ folders, dryRun: true, includeCatalog: true });',
          'const path: string = skillPath(preview.catalog![0], preview.agent);',
          'await install({ folders, reviewed: preview });',
          '// @ts-expect-error misspelled skill',
          "await install({ skills: ['writing-test'] });",
          '// @ts-expect-error misspelled folder key',
          "await install({ folders: { 'writing-test': 'regressions' } });"
        ].join('\n');
        await writeFile(join(consumer, 'example.mts'), caller);
        const compiler = join(root, 'node_modules/typescript/bin/tsc');
        const build = exec(
          process.execPath,
          [compiler, '--strict', '--module', 'nodenext', '--noEmit', 'example.mts'],
          { cwd: consumer }
        );
        await build.catch(error => assert.fail(error.stdout || error.message));
      }
    );
    const { stdout: installed } = await exec(onboard, ['--yes', '--json'], { cwd });
    assert.deepEqual(JSON.parse(installed), { ...plan, dryRun: false });
    const router = readFileSync(join(cwd, 'AGENTS.md'), 'utf8');
    assert.equal(readFileSync(join(cwd, 'VISION.md'), 'utf8'), guide);
    assert.ok(router.startsWith('Read [VISION.md](VISION.md)'));
    assert.equal(globSync('.agents/**/SKILL.md', { cwd }).length, names.length);

    const files = ['VISION.md'];
    for (const { name, folder } of available) {
      const source = readFileSync(join(root, 'skills', name, 'SKILL.md'), 'utf8');
      assert.ok(folder, name);
      assert.equal(parse(source.split('---')[1]).metadata['visionairy-folder'], folder);
      const path = '.agents/skills/' + folder + '/' + name;
      const file = path + '/SKILL.md';
      const text = readFileSync(join(cwd, file), 'utf8');
      assert.equal(parse(text.split('---')[1]).name, name);
      assert.ok(router.includes('[' + name + '](' + file + ')'), file);
      assert.ok(existsSync(join(cwd, path, 'LICENSE')));
      assert.ok(existsSync(join(cwd, path, 'VISION.md')));
      files.push(file);
    }
    for (const file of globSync('.agents/**/*.md', { cwd })) {
      const markdown = readFileSync(join(cwd, file), 'utf8')
        .replace(/^---\r?\n[\s\S]*?\n---\r?\n/, '')
        .replace(/```[\s\S]*?```/g, '');
      for (const [, ref] of markdown.matchAll(/\]\(([^)#\s]+)(?:#[^)]*)?\)/g)) {
        if (/^[a-z]+:/.test(ref)) continue;
        assert.ok(existsSync(join(cwd, dirname(file), ref)), file + ' links to ' + ref);
      }
    }
    const setup = '.agents/skills/create-agents-md/agent-setup/scripts/';
    const compare = exec(process.execPath, [setup + 'compare.mjs', '--plan'], { cwd });
    compare.child.stdin.end(
      JSON.stringify({
        baseline: 'AGENTS.md',
        files,
        line: 'Keep project settings local.',
        target: 'Choose storage for this project.',
        protected: 'Check the storage example.',
        checks: 'Read project settings.'
      })
    );
    const [check, repeat, comparison] = await Promise.all([
      exec(process.execPath, [setup + 'maintain.mjs', '--check'], { cwd }),
      exec(onboard, ['--json', '--yes'], { cwd }),
      compare
    ]);
    assert.deepEqual(JSON.parse(comparison.stdout).files, files);
    assert.equal(JSON.parse(check.stdout).status, 0);
    const again = JSON.parse(repeat.stdout);
    assert.equal(again.instructions, 'keep');
    assert.equal(again.skills.filter(skill => skill.action === 'keep').length, names.length);
  });

  test('an unavailable Git source leaves the project alone and help still works', async function offline(t) {
    const [cwd, empty, scratch] = await Promise.all([project(t), project(t), project(t)]);
    const env = { ...process.env, ...mirror(empty), TMPDIR: scratch };
    for (const command of [wizard, join(root, 'skills/bin.mjs')]) {
      const args = [command, '--yes', '--json'];
      await assert.rejects(exec(process.execPath, args, { cwd, env }), /Could not read main/);
      const missing = { cwd, env: { ...env, PATH: empty } };
      await assert.rejects(exec(process.execPath, args, missing), /Install Git/);
      assert.match((await exec(process.execPath, [command, '--help'], missing)).stdout, /--list/);
      assert.match((await exec(process.execPath, [command, '--version'], missing)).stdout, /^\d+\.\d+\.\d+/);
    }
    assert.deepEqual(readdirSync(cwd), []);
    assert.deepEqual(globSync('visionairy-*', { cwd: scratch }), []);
  });

  test('preview choices use the installed folder even when that skill is outside the selection', async function catalog(t) {
    const cwd = await project(t);
    await install({ cwd, skills: ['writing-tests'], folders: { 'writing-tests': 'checks' } });
    const options = { cwd, skills: ['writing-code'], dryRun: true };
    const preview = await install({ ...options, includeCatalog: true });
    const saved = preview.catalog.find(skill => skill.name === 'writing-tests');
    assert.equal(skillPath(saved), '.agents/skills/checks/writing-tests');
    assert.equal(skillPath(saved, 'claude-code'), '.claude/skills/writing-tests');
    assert.equal(preview.skills.length, 1);
    assert.equal((await install(options)).catalog, undefined);
    assert.equal(
      (await install({ ...options, flat: true, includeCatalog: true })).catalog.every(skill => !skill.folder),
      true
    );
    assert.throws(() => skillPath({ name: 'writing-tests', folder: '../unsafe' }), /Invalid folder/);
    const result = await install({ ...options, dryRun: false, reviewed: preview });
    assert.deepEqual(result.catalog, preview.catalog);
  });

  test('the Codex listing matches every skill that Enter installs on the first run', async function firstRun(t) {
    const cwd = await project(t);
    const session = terminal(t, cwd, wizard, { cols: 120, rows: 32 });
    await session.see(installAll);
    await session.see(/Tab Codex preview/, 'p');
    const listing = await session.see(/Codex preview.*Tab paths/s, '\t');
    const entries = Array.from(listing.matchAll(/- (\S+): \(file: r1\/(\S+)\)/g), match => match.slice(1));
    const catalog = await list();
    assert.deepEqual(
      entries.map(([name]) => name),
      catalog.map(skill => skill.name).sort()
    );
    await session.see(installAll, '\r');
    assert.deepEqual(readdirSync(cwd), []);
    const done = await session.see(/\$vision-and-scope/, '\r');
    assert.match(done, new RegExp(names.length + ' skills ready for Codex'));
    const instructions = readFileSync(join(cwd, 'AGENTS.md'), 'utf8');
    for (const [name, file] of entries) {
      assert.ok(existsSync(join(cwd, '.agents/skills', file)), name);
      assert.ok(instructions.includes('[' + name + '](.agents/skills/' + file + ')'), name);
    }
    const repeat = terminal(t, cwd, wizard);
    await repeat.see(/Everything is up to date/);
    await repeat.see(/No files changed/, '\r');
  });

  test('a dumb terminal shows a read-only preview without cursor control', async function dumb(t) {
    const cwd = await project(t);
    const session = terminal(t, cwd, wizard, { env: { TERM: 'dumb' } });
    await session.see(/No files changed. Use --yes/);
    assert.doesNotMatch(session.raw, /\x1b\[|🧶/);
    assert.deepEqual(readdirSync(cwd), []);
  });

  test('choose multiple tasks, correct an empty search and go back from a preview', async function pick(t) {
    const cwd = await project(t);
    const session = terminal(t, cwd, wizard, { cols: 80, rows: 24, args: ['--no-motion'] });
    const intro = await session.see(installAll);
    assert.match(intro, /Visionairy/);
    await session.see(/Search/, '/');
    await session.see(/No matches/, 'nothing-found');
    await session.see(/Try another name/, '\r');
    await session.see(/1 match\b/, '\x15coverage');
    await session.see(/1 selected/, '\t');
    await session.see(/project-naming/, '\x15publication');
    await session.see(/2 selected/, '\t');
    await session.see(/Install 2 skills/, '\r');
    const paths = await session.see(/Skill paths.*Enter back/s, 'p');
    assert.match(paths, /writing-tests/);
    assert.match(paths, /project-naming/);
    const listing = await session.see(/Codex preview.*Tab paths/s, '\t');
    assert.match(listing, /- project-naming:.*file: r1\/choose-an-npm-name/s);
    assert.match(listing, /- writing-tests:.*file: r1\/check-regressions-and-coverage/s);
    await session.see(/Skill paths.*Enter back/s, '\t');
    await session.see(/Install 2 skills/, '\x1b');
    const proposal = await session.see(/Proposed AGENTS.md.*Enter back/s, 'a');
    const generated = await install({
      cwd,
      skills: ['project-naming', 'writing-tests'],
      instructions: true,
      dryRun: true,
      includeMarkdown: true
    });
    assert.ok(proposal.includes(generated.markdown.slice(0, 40)));
    await session.see(/2 \/ \d+.*\[writing-tests\]/s, '\x1b[B');
    await session.see(/Install 2 skills/, '\r');
    await session.see(/Where does your/, 'g');
    await session.see(/\.claude\/skills/, '\x1b[B\x1b[B');
    await session.see(/Install 2 skills/, '\x1b');
    await session.see(/Setup cancelled/, '\x03');
    assert.doesNotMatch(session.raw, /┄|\x1b7/);
    assert.deepEqual(readdirSync(cwd), []);
  });

  test('narrow monochrome terminals keep the main action and allow cancellation from a folder edit', async function narrow(t) {
    const cwd = await project(t);
    const session = terminal(t, cwd, wizard, { cols: 40, rows: 16, env: { NO_COLOR: '1' } });
    const initial = await session.see(installAll);
    assert.match(initial, /Visionairy/);
    await session.see(/Search/, 'f');
    await session.see(/1 match\b/, 'coverage');
    await session.see(/Search +writing-tests/, '\t');
    await session.see(/Task folder/, '\r');
    await session.see(/Setup cancelled/, '\x03');
    assert.doesNotMatch(session.raw, /\x1b\[[0-9;]*m|┄/);
    assert.deepEqual(readdirSync(cwd), []);
  });

  test('a custom task folder survives updates and keeps the skill callable', async function custom(t) {
    const cwd = await project(t);
    const options = { cwd, skills: ['project-marketing'], folders: { 'project-marketing': 'reader-guides' } };
    const pending = install(options);
    assert.ok(pending instanceof Promise);
    const {
      skills: [placement]
    } = await pending;
    const path = '.agents/skills/reader-guides/project-marketing';
    assert.equal(placement.path, path);
    const instructions = readFileSync(join(cwd, path, 'SKILL.md'), 'utf8');
    assert.match(instructions, /^name: project-marketing$/m);
    assert.ok(instructions.includes('(references/voice.md)'));
    assert.ok(existsSync(join(cwd, path, 'references/voice.md')));
    assert.ok(!existsSync(join(cwd, 'AGENTS.md')));
    assert.ok(!existsSync(join(cwd, '.agents/skills/project-marketing')));
    const repeat = await install({ cwd });
    assert.equal(repeat.skills.length, 1);
    assert.equal(repeat.skills[0].path, path);
    assert.equal(repeat.skills[0].action, 'keep');
    assert.equal(
      (await list()).find(skill => skill.name === 'project-marketing').folder,
      'write-docs-and-launch-copy'
    );
  });

  test('a nested host install can supply a portable catalog for a separate project', async function host(t) {
    const [home, cwd] = await Promise.all([project(t), project(t)]);
    const { skills } = await install({ cwd: home, skills: ['writing-tests', 'agent-setup'] });
    const setup = join(home, skills.find(skill => skill.name === 'agent-setup').path, 'scripts');
    const { stdout } = await exec(process.execPath, [join(setup, 'setup.mjs'), '--apply'], { cwd });
    assert.ok(stdout.includes('| `writing-tests` |'));
    assert.ok(!stdout.includes(home));
    assert.ok(!stdout.includes('.agents/'));

    // The isolated comparison copy uses the same folder structure under its own root.
    const isolated = await install({ cwd, skills: ['writing-tests', 'agent-setup'] });
    const files = isolated.skills.map(skill => skill.path + '/SKILL.md');
    const compare = exec(process.execPath, [join(setup, 'compare.mjs'), '--plan'], { cwd });
    compare.child.stdin.end(
      JSON.stringify({
        files,
        baseline: 'AGENTS.md',
        line: 'Keep cached files in the project.',
        target: 'Choose a cache path.',
        protected: 'Check the cache example.',
        checks: 'Use a local path.'
      })
    );
    assert.deepEqual(JSON.parse((await compare).stdout).files, files);
  });

  test('a preview cannot approve new instruction files that appeared after review', async function review(t) {
    const cwd = await project(t);
    const options = { cwd, skills: ['writing-tests'], instructions: true };
    const file = join(cwd, 'AGENTS.md');
    await writeFile(file, 'Team rules.');
    const reviewed = await install({ ...options, dryRun: true });
    assert.equal(reviewed.instructions, 'preserve');
    await rm(file);
    await assert.rejects(install({ ...options, reviewed }), /preview/i);
    assert.deepEqual(readdirSync(cwd), []);
    const current = await install({ ...options, dryRun: true });
    const created = await install({ ...options, reviewed: current });
    assert.equal(created.instructions, 'create');
  });

  test('the optional instruction preview shows the exact proposal and catches later edits', async function instructions(t) {
    const cwd = await project(t);
    const command = join(root, 'packages/onboard/cli.mjs');
    const args = [command, '--skill', 'writing-tests', '--show-instructions', '--json'];
    const { stdout } = await exec(process.execPath, args, { cwd });
    const reviewed = JSON.parse(stdout);
    assert.equal(reviewed.dryRun, true);
    assert.ok(reviewed.markdown.includes('[writing-tests](' + reviewed.skills[0].path + '/SKILL.md)'));
    await assert.rejects(exec(process.execPath, [...args, '--yes'], { cwd }), /--show-instructions/);
    assert.deepEqual(readdirSync(cwd), []);
    const options = { cwd, skills: ['writing-tests'], instructions: true };
    await install({ ...options, reviewed });
    const file = join(cwd, 'AGENTS.md');
    assert.equal(readFileSync(file, 'utf8'), reviewed.markdown);

    await writeFile(join(cwd, 'VISION.md'), 'Use the local cache.');
    const update = await install({ ...options, dryRun: true, includeMarkdown: true });
    assert.ok(update.markdown.startsWith('Read [VISION.md](VISION.md)'));
    const local = reviewed.markdown + '\n## Team\nReview the cache policy.\n';
    await writeFile(file, local);
    await assert.rejects(install({ ...options, reviewed: update }), /preview/);
    assert.equal(readFileSync(file, 'utf8'), local);
    const normal = await exec(process.execPath, [command, '--json'], { cwd });
    assert.equal(JSON.parse(normal.stdout).instructions, 'update');
    assert.doesNotMatch(normal.stdout, /cache policy|markdown/);
    const current = await install({ ...options, dryRun: true, includeMarkdown: true });
    await install({ ...options, reviewed: current });
    assert.equal(readFileSync(file, 'utf8'), current.markdown);
    assert.ok(current.markdown.includes('Review the cache policy.'));
  });

  test('a script can select, update and expand a partial collection without prompts', async function flags(t) {
    const cwd = await project(t);
    const command = join(root, 'packages/onboard/cli.mjs');
    const selected = ['--skill', 'writing-tests', '--folder', 'writing-tests=regression-tests'];
    const { stdout } = await exec(
      process.execPath,
      [command, ...selected, '--skills-only', '--yes', '--json'],
      { cwd }
    );
    const installed = JSON.parse(stdout);
    assert.equal(installed.instructions, 'skip');
    assert.equal(installed.skills[0].path, '.agents/skills/regression-tests/writing-tests');
    assert.ok(!existsSync(join(cwd, 'AGENTS.md')));
    const repeat = await exec(process.execPath, [command, '--skills-only'], { cwd });
    assert.match(repeat.stdout, /up to date/);
    const full = await exec(process.execPath, [command, '--all', '--dry-run', '--json'], { cwd });
    const preview = JSON.parse(full.stdout);
    assert.equal(preview.skills.length, (await list()).length);
    assert.equal(preview.skills.find(skill => skill.name === 'writing-tests').action, 'keep');
    assert.equal(globSync('.agents/**/SKILL.md', { cwd }).length, 1);
    await assert.rejects(
      exec(process.execPath, [command, '--all', ...selected, '--json', '--yes'], { cwd }),
      error => error.code === 1 && !error.stdout && JSON.parse(error.stderr).error.includes('--skill')
    );
  });

  test('adding skills to a flat project keeps the layout and points to the chosen project', async function expand(t) {
    const [cwd, checkout] = await Promise.all([project(t), project(t)]);
    const command = join(root, 'packages/onboard/cli.mjs');
    const { stdout } = await exec(
      process.execPath,
      [command, '--cwd', cwd, '--skill', 'writing-tests', '--flat', '--yes'],
      { cwd: checkout }
    );
    assert.ok(stdout.includes('Start a new Codex session in ' + cwd));
    assert.deepEqual(readdirSync(checkout), []);
    const full = await install({ cwd, skills: 'all', instructions: true });
    assert.ok(full.skills.some(skill => skill.action === 'add'));
    for (const skill of full.skills) assert.equal(skill.path, '.agents/skills/' + skill.name);
    const moved = await install({
      cwd,
      folders: { 'writing-tests': 'regression-tests' },
      instructions: true
    });
    assert.equal(moved.skills.find(skill => skill.action === 'move').folder, 'regression-tests');
  });

  test('a folder move updates generated links and preserves local guidance and files', async function move(t) {
    const cwd = await project(t);
    const selection = { cwd, skills: ['planning-agent-work', 'instruction-retro'], instructions: true };
    const initial = await install({ ...selection, flat: true });
    const file = join(cwd, 'AGENTS.md');
    const local = '\n## Team\nUse the production parser.\n';
    const original = readFileSync(file, 'utf8') + local;
    await writeFile(file, original);
    const old = '.agents/skills/instruction-retro';
    assert.equal(initial.skills.find(skill => skill.name === 'instruction-retro').path, old);
    await writeFile(join(cwd, old, 'notes.txt'), 'Owner file');
    const folders = { 'instruction-retro': 'review-corrections' };
    const path = '.agents/skills/review-corrections/instruction-retro';
    const preview = await install({ ...selection, folders, dryRun: true });
    assert.equal(preview.instructions, 'update');
    assert.deepEqual(
      preview.skills.find(skill => skill.name === 'instruction-retro'),
      { name: 'instruction-retro', folder: 'review-corrections', from: old, path, action: 'move' }
    );
    assert.equal(readFileSync(file, 'utf8'), original);
    assert.ok(!existsSync(join(cwd, path)));
    await assert.rejects(install({ ...selection, folders, instructions: false }), /AGENTS.md/);
    await install({ ...selection, folders });
    assert.equal(readFileSync(file, 'utf8'), original.replaceAll(old, path));
    assert.equal(readFileSync(join(cwd, old, 'notes.txt'), 'utf8'), 'Owner file');
    assert.ok(!existsSync(join(cwd, old, 'SKILL.md')));
    assert.equal((await install(selection)).instructions, 'keep');
  });

  test('owner instructions survive a partial install for a flat host', async function owner(t) {
    const cwd = await project(t);
    const file = join(cwd, 'AGENTS.md');
    const source = 'Use the company build.\r\n';
    await writeFile(file, source);
    const result = await install({
      cwd,
      agent: 'claude-code',
      skills: ['writing-tests'],
      instructions: true
    });
    assert.equal(result.instructions, 'preserve');
    assert.equal(result.skills[0].path, '.claude/skills/writing-tests');
    assert.equal(readFileSync(file, 'utf8'), source);
    assert.ok(!existsSync(join(cwd, '.visionairy/agents.json')));
    assert.ok(!existsSync(join(cwd, '.agents')));
    await assert.rejects(install({ cwd, folders: { 'writing-tests': 'checks' } }), /Codex layout/);
  });

  test('onboarding adds a moved skill that was installed separately', async function add(t) {
    const cwd = await project(t);
    await install({ cwd, skills: ['writing-code'], instructions: true });
    await install({ cwd, skills: ['writing-tests'], flat: true });
    const updated = await install({
      cwd,
      skills: ['writing-tests'],
      folders: { 'writing-tests': 'check-regressions' },
      instructions: true
    });
    assert.equal(updated.instructions, 'update');
    const router = readFileSync(join(cwd, 'AGENTS.md'), 'utf8');
    assert.ok(router.includes('[writing-code]('));
    assert.ok(router.includes('[writing-tests](.agents/skills/check-regressions/writing-tests/SKILL.md)'));
    assert.ok(!existsSync(join(cwd, '.agents/skills/writing-tests')));
  });

  test('a broken record cannot claim an owner file or change another skill', async function record(t) {
    const cwd = await project(t);
    const record = join(cwd, '.visionairy/skills.json');
    const skill = 'writing-tests';
    const {
      skills: [first]
    } = await install({ cwd, skills: [skill] });
    const original = JSON.parse(readFileSync(record));
    const { files, folder } = original.skills[skill];
    const other = join(cwd, first.path, 'notes.txt');
    await writeFile(other, readFileSync(join(cwd, first.path, 'LICENSE')));
    const cases = [
      { folder, files: { ...files, 'notes.txt': files.LICENSE } },
      { folder, files: { ...files, 'references/../notes.txt': files.LICENSE } },
      { folder, files: { ...files, LICENSE: 'invalid' } },
      { folder: '../escape', files },
      { folder, files: {} }
    ];
    for (const entry of [...cases, null]) {
      const contents = entry ? JSON.stringify({ ...original, skills: { [skill]: entry } }) : '{';
      await writeFile(record, contents);
      await assert.rejects(
        install({ cwd, skills: ['writing-code', skill], flat: true }),
        /Invalid .visionairy\/skills.json/
      );
      assert.equal(readFileSync(record, 'utf8'), contents);
      assert.ok(existsSync(other));
      assert.ok(!existsSync(join(cwd, '.agents/skills/writing-code')));
    }
  });

  test('preview and apply both stop when a previous install needs attention', async function pending(t) {
    const cwd = await project(t);
    const stage = join(cwd, '.visionairy/skills.stage');
    await mkdir(stage, { recursive: true });
    for (const dryRun of [true, false]) {
      await assert.rejects(install({ cwd, skills: ['writing-tests'], dryRun }), /interrupted install/);
    }
    assert.deepEqual(readdirSync(cwd), ['.visionairy']);
    assert.deepEqual(readdirSync(stage), []);
  });

  test('a failed instruction write restores a moved skill and the original record', async function rollback(t) {
    const cwd = await project(t);
    const {
      skills: [first]
    } = await install({ cwd, skills: ['writing-tests'], flat: true });
    const state = join(cwd, '.visionairy/skills.json');
    const before = await readFile(state);
    const skill = join(cwd, first.path, 'SKILL.md');
    const original = await readFile(skill);
    const preview = await install({
      cwd,
      folders: { 'writing-tests': 'regressions' },
      instructions: true,
      dryRun: true
    });
    assert.equal(preview.skills[0].action, 'move');
    assert.equal(preview.instructions, 'create');

    // Let the move finish. Agent Setup then fails on the journal sync under
    // Node 26 permissions, or on the denied AGENTS.md write on earlier versions.
    const scratch = await project(t);
    await assert.rejects(
      exec(
        process.execPath,
        [
          '--permission',
          '--allow-child-process',
          '--allow-fs-read=*',
          '--allow-fs-write=' + scratch,
          '--allow-fs-write=' + join(cwd, '.agents'),
          '--allow-fs-write=' + join(cwd, '.visionairy'),
          join(root, 'packages/onboard/cli.mjs'),
          '--folder',
          'writing-tests=regressions',
          '--yes'
        ],
        { cwd, env: { ...process.env, TMPDIR: scratch } }
      ),
      error =>
        error.code === 1 &&
        /--allow-fs-write|fsync API is disabled when Permission Model is enabled/.test(error.stderr)
    );

    assert.deepEqual(readFileSync(skill), original);
    assert.deepEqual(readFileSync(state), before);
    assert.deepEqual(readdirSync(join(cwd, '.visionairy')), ['skills.json']);
    assert.deepEqual(readdirSync(join(cwd, '.agents/skills')), ['writing-tests']);
    assert.ok(!existsSync(join(cwd, 'AGENTS.md')));
    const retried = await install({ cwd, folders: { 'writing-tests': 'regressions' }, instructions: true });
    assert.deepEqual(retried, { ...preview, dryRun: false });
  });

  test('skills alone leave a linked AGENTS.md outside the project alone', async function linked(t) {
    const [cwd, outside] = await Promise.all([project(t), project(t)]);
    const file = join(outside, 'AGENTS.md');
    await writeFile(file, 'Shared rules.');
    await symlink(file, join(cwd, 'AGENTS.md'));
    const options = { cwd, skills: ['writing-code'] };
    const result = await install(options);
    assert.equal(result.instructions, 'skip');
    assert.equal(readFileSync(file, 'utf8'), 'Shared rules.');
    await assert.rejects(install({ ...options, instructions: true }), /Symlink/);
  });

  test('reject a bad override before creating even the valid part of a batch', async function invalid(t) {
    const cwd = await project(t);
    const skills = ['writing-code', 'writing-tests'];
    for (const folder of [
      '',
      '..',
      'a/b',
      '/root',
      'a\\b',
      'con',
      'A',
      'a--b',
      'agent-setup',
      'z'.repeat(65)
    ]) {
      await assert.rejects(
        install({ cwd, skills, folders: { 'writing-tests': folder } }),
        /Invalid folder for writing-tests/
      );
    }
    await assert.rejects(install({ cwd, skills, folders: { 'writing-test': 'checks' } }), /writing-test/);
    await assert.rejects(install({ cwd, skills: ['writing-test'] }), /--list/);
    assert.deepEqual(readdirSync(cwd), []);
    const folder = 'z'.repeat(64);
    const ok = await install({ cwd, skills, folders: { 'writing-tests': folder } });
    assert.ok(existsSync(join(cwd, '.agents/skills', folder, 'writing-tests/SKILL.md')));
    assert.equal(ok.skills.length, 2);
  });

  test('an unmanaged copy or a link into another project cannot be replaced', async function collision(t) {
    const [cwd, outside] = await Promise.all([project(t), project(t)]);
    const folder = join(cwd, '.agents/skills');
    const legacy = join(folder, 'writing-tests');
    const path = join(legacy, 'SKILL.md');
    const source = '---\nname: writing-tests\n---\nPersonal instructions.\n';
    await mkdir(legacy, { recursive: true });
    await writeFile(path, source);
    const options = { cwd, skills: ['writing-code', 'writing-tests'], instructions: true };
    await assert.rejects(install(options), /already exists.*writing-tests\/SKILL.md/);
    assert.equal(readFileSync(path, 'utf8'), source);
    await rm(legacy, { recursive: true });
    await symlink(outside, join(folder, 'outside'));
    await assert.rejects(install({ ...options, folders: { 'writing-tests': 'outside' } }), /Symlink/);
    assert.deepEqual(readdirSync(outside), []);
    assert.deepEqual(readdirSync(folder), ['outside']);
    assert.deepEqual(readdirSync(cwd), ['.agents']);
  });

  test('a local edit blocks the batch and a missing installed file can be restored', async function edits(t) {
    const cwd = await project(t);
    const options = { cwd, skills: ['writing-tests'], instructions: true };
    const {
      skills: [skill]
    } = await install(options);
    const file = join(cwd, skill.path, 'references/assertions.md');
    const [original, before] = await Promise.all([
      readFile(file),
      readFile(join(cwd, '.visionairy/skills.json'))
    ]);
    await writeFile(file, 'Team rules.\n');
    await assert.rejects(
      install({ ...options, skills: ['writing-code', 'writing-tests'] }),
      /Local changes.*assertions.md/
    );
    assert.equal(readFileSync(file, 'utf8'), 'Team rules.\n');
    assert.deepEqual(readFileSync(join(cwd, '.visionairy/skills.json')), before);
    assert.doesNotMatch(readFileSync(join(cwd, 'AGENTS.md'), 'utf8'), /writing-code/);
    assert.equal(globSync('.agents/**/SKILL.md', { cwd }).length, 1);
    await rm(file);
    const restored = await install(options);
    assert.equal(restored.skills[0].action, 'update');
    assert.deepEqual(readFileSync(file), original);
    assert.deepEqual(readdirSync(join(cwd, '.visionairy')).sort(), ['agents.json', 'skills.json']);
  });
});
