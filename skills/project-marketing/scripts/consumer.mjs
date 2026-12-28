import { execFileSync, spawnSync } from 'node:child_process';
import { hash } from 'node:crypto';
import { existsSync, statSync } from 'node:fs';
import { mkdtemp, readdir, readFile, realpath, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join, resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import { examplePrompt, promptLines } from './prompts.mjs';
import { binaries as commandMap, releaseStatus } from './public-install.mjs';

const { values, positionals } = parseArgs({
  options: {
    help: { type: 'boolean', short: 'h' },
    post: { type: 'boolean' },
    prompts: { type: 'string' },
    published: { type: 'boolean' },
    import: { type: 'string' },
    release: { type: 'string' },
    from: { type: 'string', multiple: true },
    seed: { type: 'string' },
    expect: { type: 'string' },
    accept: { type: 'string' },
    reject: { type: 'string' },
    'no-task-note': { type: 'boolean' }
  },
  allowPositionals: true
});
if (values.help) {
  console.log(`Run from the product root. Use exact quotes from the reader's task notes.

  consumer.mjs --from FILE 'task' --expect 'action, result and reason'
  consumer.mjs --from FILE 'requirement' --accept 'case and reason' --reject 'case and violation'
  consumer.mjs --post --from FILE 'first unused problem' 'second unused problem'
  consumer.mjs --prompts COUNT

Repeat --from for additional files. Add --seed TOKEN to keep a prompt assignment.
Use --expect for a single task. Use --prompts alone to assign positions before drafting.
For npm, the default installs a packed checkout offline in a temporary project.
Add --release FILE to compare a saved registry manifest, or --published to
install the public package online. To test a released library while a CLI is
pending, add --import PACKAGE or --import PACKAGE/SUBPATH to --published.
Use the returned enter command to run tests.
A successful checkout test cannot establish what a reader can install.`);
  process.exit(0);
}
if (values.prompts !== undefined) {
  if (positionals.length || Object.keys(values).length !== 1) {
    throw new Error('Use --prompts alone. Give each writer one line before selecting a task.');
  }
  for (const line of promptLines(Number(values.prompts))) console.log(line);
  process.exit(0);
}
const whitespace = /\s+/g;
const rule = values.accept !== undefined || values.reject !== undefined;
const tasks = positionals.map(text => text.trim().replace(whitespace, ' '));
if (values.post && !values.from?.length) {
  throw new Error(
    'Use --post --from FILE with exact quotes for the unused problems. Keep any assigned --seed.'
  );
}
if ((!tasks.length && !rule) || tasks.includes('') || new Set(tasks).size !== tasks.length) {
  throw new Error('Supply distinct reader tasks as quoted arguments. Use one task if it fits best.');
}

const root = await realpath(process.cwd());
const prefix = join(root, sep);

// Mention overlooked instructions alongside the data. List names only, one level down.
async function notes(folder = '.') {
  const found = [];
  for (const entry of await readdir(folder, { withFileTypes: true })) {
    const { name } = entry;
    if (name.startsWith('.')) continue;
    const path = join(folder, name);
    if (entry.isDirectory() && folder === '.') {
      if (['node_modules', 'vendor', 'dist', 'build', 'coverage'].includes(name)) continue;
      found.push(...(await notes(path)));
    } else if (entry.isFile() && /\.(md|mdx|rst|adoc)$/i.test(name)) {
      found.push(path);
    }
    if (found.length >= 16) break;
  }

  return found.slice(0, 16);
}

// Verify the evidence for every alternative before the draw, including those that lose.
const sources = values.from ?? [];
if (!sources.length) {
  const files = await notes();
  throw new Error(
    `Use --from FILE and quote the reader's requirement or all equally useful new problems. Read the notes beside the inputs. Project documents include ${JSON.stringify(files)}.`
  );
}
const documents = [];
for (const path of sources) {
  const file = await realpath(path);
  if (!file.startsWith(prefix) || !(await stat(file)).isFile()) {
    throw new Error('Choose a project note inside the package.');
  }
  const text = (await readFile(file, 'utf8')).replace(whitespace, ' ');
  if (!text.trim()) throw new Error('The task note is empty.');
  documents.push({ file, text });
}
documents.sort((a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : 0));
const matches = tasks.map(task => documents.filter(note => note.text.includes(task)));
const missing = matches.flatMap((notes, index) => (notes.length ? [] : [index + 1]));
if (missing.length) {
  const files = await notes();
  throw new Error(
    `Task numbers ${missing.join(', ')} absent from ${JSON.stringify(sources)}. No selection yet. Check which file contains each phrase. Repeat --from for each source and retry with all the tasks. Project documents include ${JSON.stringify(files)}.`
  );
}

// Predict the result before seeing the program's answer. A random choice has no winner yet.
const overview = join(root, 'VISION.md');
const visionOnly = (matches.length ? matches : [documents]).some(notes =>
  notes.every(note => note.file === overview)
);
let expect = values.expect?.trim().replace(whitespace, ' ');
// A rule has two predictions for one assignment. It needs no list of choices.
if (rule) {
  const accept = values.accept?.trim().replace(whitespace, ' ');
  const reject = values.reject?.trim().replace(whitespace, ' ');
  if (tasks.length !== 1 || expect !== undefined || !accept || !reject || accept === reject) {
    throw new Error(
      'For one rule, quote the unmet requirement from the assignment. Use --from FILE "exact requirement" --accept "case and why it complies" --reject "case and what it violates". Both reasons must address the same requirement. Omit --expect.'
    );
  }
  expect = `Accept ${accept}\nReject ${reject}`;
}
if ((tasks.length === 1 || visionOnly) && (!expect || tasks.includes(expect))) {
  const files = await notes();
  throw new Error(
    `Read the assignment beside the inputs. Project documents include ${JSON.stringify(files)}. Quote the reader's requirement with --from. For a rule, supply --accept and --reject with the cases and reasons. Otherwise use --expect with each predicted result and its cause.`
  );
}

// A broad purpose can fit every example, including the one a previous post already used.
if (visionOnly && !values['no-task-note']) {
  const files = await notes();
  const other = files.filter(
    path => !/^(?:VISION|README|AGENTS|LICENSE|CONTRIBUTING|CHANGELOG)\.md$/i.test(path)
  );
  if (other.length) {
    throw new Error(
      `Only the vision supports a choice. Read the project notes in ${JSON.stringify(other)} before selecting. Quote the task from its source with --from. For another post, exclude earlier lessons and supply all equally useful new problems together. Use --no-task-note only if the other notes contain no relevant task.`
    );
  }
}

// Writers can quote different parts of a sentence or list the choices in a different order.
// Put the problems back in the order of the sources before using the prompt seed.
const ordered = tasks.map(function locate(task, index) {
  const note = matches[index][0];

  return { task, source: documents.indexOf(note), offset: note.text.indexOf(task) };
});
ordered.sort((a, b) => a.source - b.source || a.offset - b.offset);
for (let index = 1; index < ordered.length; index++) {
  const previous = ordered[index - 1];
  const current = ordered[index];
  if (previous.source === current.source && current.offset < previous.offset + previous.task.length) {
    throw new Error('The task quotes overlap. Give separate evidence for each problem.');
  }
}
const choices = ordered.map(item => item.task);
const { seed, key, position, question } = examplePrompt(values.seed);
// A fixed assignment (including a rule with two predictions) still uses one position.
if (position > Math.max(1, choices.length)) {
  throw new Error('No unused problem for this draft. Find more evidence or request fewer drafts.');
}
let selected = choices[0];
if (choices.length > 1) {
  // Allocate from the same random starting point, without replacement. Keep retries stable.
  const start = hash('sha256', key, 'buffer').readUInt32BE(4);
  selected = choices[(start + position - 1) % choices.length];
}
let followUp;
if (rule) {
  followUp =
    'Compare each prediction with the quoted requirement. If the assignment never asks about the difference you chose, replace the rule. Swap an unrelated difference. Both verdicts must hold. Then change the required fact and check that the verdict changes.';
} else if (tasks.length === 1) {
  followUp =
    'Does the quote include the reader’s decision? For a follow-up, apply that decision to the original input. A different input can produce the same result.';
}
const brief = { candidates: choices.length, seed, question, selected, followUp };

// Keep the post guide, task and installation together. A seed alone let writers stop here.
const guides = [];
if (values.post) {
  for (const name of ['post', 'examples', 'voice']) {
    const path = new URL('../references/' + name + '.md', import.meta.url);
    guides.push((await readFile(path, 'utf8')).trim());
  }
  guides.push('Example seed ' + seed + ' — ' + question);
}

if (!values.published && !values.release && !existsSync('package.json')) {
  const result = { ...brief, expect, next: 'No npm manifest here. Test the supported installation.' };
  console.log([...guides, JSON.stringify(result, null, 2)].join('\n\n'));
  process.exit(0);
}

// Keep the trial outside the package. A self-import can hide missing files.
const temp = await realpath(tmpdir());
if (temp === root || temp.startsWith(prefix)) {
  throw new Error('Choose a temporary directory outside the package with TMPDIR.');
}

const checkout = JSON.parse(await readFile('package.json', 'utf8'));
const { name } = checkout;
const published = values.published === true;
if (published && values.release)
  throw new Error('Choose a registry install or a saved manifest for the offline test.');
let release = values.release
  ? releaseStatus(checkout, JSON.parse(await readFile(values.release, 'utf8')))
  : undefined;
if (published && checkout.private) throw new Error('Do not query a registry for a private checkout.');
if (typeof name !== 'string' || !/^(?:@[\w~-][\w.~-]*\/)?[\w~][\w.~-]*$/.test(name)) {
  throw new Error('Use an npm package name, not a path or URL.');
}
const entry = values.import;
if (entry !== undefined && (!published || !(entry === name || entry.startsWith(name + '/')))) {
  throw new Error('Use --import with --published and a public import from ' + name + '.');
}
const directory = await mkdtemp(join(temp, 'consumer-'));
let ready = false;
try {
  // The host can allow writes in the temporary project but deny writes to ~/.npm.
  const cache = resolve(process.env.npm_config_cache || join(directory, '.npm'));
  const flags = [
    published ? '--prefer-online' : '--offline',
    '--ignore-scripts',
    '--no-audit',
    '--no-fund',
    '--loglevel=error',
    '--cache',
    cache
  ];
  // An existing file: dependency can satisfy "npm install name" without any registry request.
  // Always start empty and install exactly one source.
  let spec = name;
  if (!published) {
    const archive = execFileSync('npm', ['pack', ...flags, '--pack-destination', directory], {
      encoding: 'utf8'
    }).trim();
    spec = './' + archive;
  }
  await writeFile(join(directory, 'package.json'), '{"private":true}\n');
  execFileSync('npm', ['install', ...flags, '--no-global', '--package-lock', spec], { cwd: directory });

  // Use the installed manifest. Show public names, never their source targets.
  const installed = join(directory, 'node_modules', name);
  const manifest = JSON.parse(await readFile(join(installed, 'package.json'), 'utf8'));
  const { version, exports, main } = manifest;
  const commands = Object.keys(commandMap(manifest));
  if (published) {
    const lock = JSON.parse(await readFile(join(directory, 'package-lock.json'), 'utf8'));
    const dependency = lock.packages?.['node_modules/' + name];
    if (manifest.name !== name || !/^https?:\/\//.test(dependency?.resolved ?? '')) {
      throw new Error('Could not confirm a registry installation of ' + name + '.');
    }
    release = releaseStatus(checkout, manifest);
    if (entry) {
      // Check the export and the file. Node can resolve a path absent from the archive.
      // Run only Node's resolver here. The writer must still test the public call.
      const probe = spawnSync(
        process.execPath,
        ['--input-type=module', '--eval', 'console.log(import.meta.resolve(process.argv[1]))', '--', entry],
        { cwd: directory, encoding: 'utf8' }
      );
      if (probe.error) throw probe.error;
      const file = probe.status === 0 && fileURLToPath(probe.stdout.trim());
      if (
        !file ||
        !file.startsWith(installed + sep) ||
        !statSync(file, { throwIfNoEntry: false })?.isFile()
      ) {
        throw new Error('Missing public import ' + entry + ' in the installed release.');
      }
    } else if (release.blocker) throw new Error(release.blocker + ' Do not substitute a local archive.');
  }
  const binaries = commands.map(command => join(directory, 'node_modules', '.bin', command));
  for (const file of binaries) {
    if (!existsSync(file)) throw new Error('Missing installed command ' + basename(file));
  }
  const keys = Object.keys(exports ?? {}).filter(key => key.startsWith('.'));
  const imports = [];
  for (const key of keys) {
    if (exports[key] !== null) imports.push(name + key.slice(1));
  }
  if (!keys.length && (exports || main || existsSync(join(installed, 'index.js')))) imports.push(name);

  let selection = 'No draw. If several new problems fit equally well, submit them together.';
  if (rule) selection = 'No draw. Check both predictions against the assignment.';
  if (tasks.length > 1) selection = `Local draw from ${tasks.length} tasks.`;
  const install = 'npm install ' + name;
  const from = sources.length === 1 ? sources[0] : sources;
  // A new shell can start in the checkout again. Stop before any write if the project is gone.
  const enter =
    process.platform === 'win32' ? undefined : `cd '${directory.replaceAll("'", "'\\''")}' || exit 1`;
  // Keep the assignment with the installation. Do not write the seed to the product.
  if (values.post)
    await writeFile(
      join(directory, '.marketing-post.json'),
      JSON.stringify({ name, version, seed, selected }),
      { mode: 0o600 }
    );
  const result = {
    from,
    selection,
    ...brief,
    expect,
    directory,
    enter,
    binaries,
    name,
    version,
    source: published ? 'registry' : 'checkout',
    release,
    install: published ? install : undefined,
    afterRelease: published || checkout.private ? undefined : install,
    distribution: published
      ? 'Test the installed entry point here before claiming support.'
      : 'This is a packed checkout. Keep the archive private. Test the public install in an empty project when permitted.',
    commands,
    cliCheck: commands.length
      ? 'Use enter. Run one CLI test per tool call. Check the installed binary and repeat with npx in that directory. For an offline test use --offline and the returned cache. Keep test flags private. Use the documented command for bundled samples. Never send readers into node_modules. Show npm install ' +
        name +
        ' then npx with the command name. A local install leaves the bare command off the shell path. Hold both steps if the command has yet to ship.'
      : undefined,
    imports: entry ? [entry] : imports,
    libraryCheck:
      entry || imports.length
        ? 'In this directory, print import.meta.resolve for the public import. Check the path under node_modules. Run the problem and its correction here. Run the final block alone in a fresh process.'
        : undefined,
    cache,
    postCheck: values.post
      ? 'Show the problem, one public call with its result and the remedy. Keep the second call in the test. For a standard X post aim for 220 characters. Check the draft from the package root with the skill’s public-install.mjs --post DIRECTORY. Use this temporary directory and pass the draft on standard input.'
      : undefined
  };
  console.log([...guides, JSON.stringify(result, null, 2)].join('\n\n'));
  ready = true;
} finally {
  if (!ready) await rm(directory, { recursive: true, force: true });
}
