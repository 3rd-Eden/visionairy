import { readFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { text as stdinText } from 'node:stream/consumers';
import { parseArgs } from 'node:util';

/**
 * Read npm's command names independently of filenames or package scope.
 * @param {object} manifest The manifest for one build.
 * @returns {Record<string, string>} Installed name to entry file.
 */
export function binaries({ name, bin }) {
  return typeof bin === 'string' ? { [basename(name)]: bin } : (bin ?? {});
}

/** Compare the commands in a packed build with one registry manifest. */
export function releaseStatus(manifest, release) {
  const { name, version } = release;
  if (!manifest.name || name !== manifest.name || !version) {
    throw new Error('Use the full registry manifest for ' + manifest.name + '.');
  }
  const commands = Object.keys(binaries(release));
  const missing = Object.keys(binaries(manifest)).filter(command => !commands.includes(command));
  const blocker = missing.length
    ? 'The registry manifest for ' +
      name +
      '@' +
      version +
      ' has no ' +
      missing.join(', ') +
      '. Hold those commands until release.'
    : undefined;

  return { name, version, commands, missing, blocker };
}

/**
 * Find checkout setup in public npm instructions, including a copied command.
 * @param {string} source Public text or page source.
 * @param {object} manifest Manifest for the package under review.
 * @param {boolean} [complete] Check for setup before a command in a complete guide.
 * @param {ReturnType<typeof releaseStatus>} [release] Commands missing from the release.
 * @returns {string|undefined} The issue found, if any. Presence in a registry needs separate evidence.
 */
export function installIssue(source, manifest, complete = false, release) {
  const text = source
    .replace(/<\/?(?:span|code|strong|em|b)\b[^>]*>/gi, '')
    .replace(/&(?:nbsp|#32);/gi, ' ')
    .replace(/&(?:quot|#34);/gi, '"')
    .replace(/\\\r?\n/g, ' ')
    .replaceAll('\\', '/')
    .replace(/\bnpm\s+--prefix(?:=|\s+)\S+\s+/g, 'npm ')
    .replace(/\bnpm\s+--offline\s+exec\b/g, 'npm exec --offline');

  // Local installation puts the binary in node_modules/.bin. npm scripts and
  // launchers such as npx can find it. An ordinary shell cannot.
  const commands = Object.keys(binaries(manifest));
  if (complete && commands.length) {
    let global = false;
    const lines = text.replace(/<\/?(?:pre|p|div|br)\b[^>]*>/gi, '\n').split(/[\n;&|]/);
    for (const line of lines) {
      const step = line.trim().replace(/^\$\s+/, '');
      const words = step.replace(/["'`]/g, '').split(/\s+/);
      if (
        words[0] === 'npm' &&
        ['install', 'i', 'add'].includes(words[1]) &&
        (words.includes('-g') || words.includes('--global')) &&
        words.some(word => word === manifest.name || word.startsWith(manifest.name + '@'))
      )
        global = true;
      // Include inline commands. A name in prose and a reference with placeholder
      // arguments are not instructions to run a specific example.
      const inline = Array.from(step.matchAll(/`([^`]+\s[^`]+)`/g), m => m[1]);
      for (const sample of [step, ...inline]) {
        const [binary, arg] = sample.split(/\s+/);
        if (!commands.includes(binary) || /^[A-Z][A-Z_]+(?:\.[a-z]+)?$/.test(arg)) continue;
        if (release?.missing.includes(binary)) return release.blocker;
        if (!global)
          return (
            'A local install leaves ' +
            binary +
            ' off the shell path. Show npm install ' +
            manifest.name +
            ' and npx ' +
            binary +
            '.'
          );
      }
    }
  }

  // npm run reads scripts from the reader's project. Installing a dependency
  // does not add its scripts to the reader's own package.json.
  for (const match of text.matchAll(/\bnpm[ \t]+run(?:-script)?[ \t]+["']?([\w:.-]+)/g)) {
    const script = manifest.scripts?.[match[1]];
    if (typeof script !== 'string') continue;
    for (const file of Object.values(binaries(manifest))) {
      if (script.split(/[\s"';|&]+/).some(word => word.replace(/^\.\//, '') === file.replace(/^\.\//, ''))) {
        return 'The script ' + match[1] + ' belongs to the checkout. Use the installed command.';
      }
    }
  }

  // An offline drafting request says nothing about a new reader's cache.
  if (
    complete &&
    /\bnpm\s+(?:--offline\s+(?:i|install|add)\b|(?:i|install|add)\s+[^\n;<|&]*--offline\b)/.test(text)
  ) {
    return 'An offline install assumes that the new reader already has the package in the npm cache. Show the public install.';
  }

  // Inspect the destination even when the link label or the next command looks public.
  if (/(?:\bhref\s*=\s*["']?|\]\()[^"'\s>]*\.(?:tgz|tar\.gz)(?=[?#"'\s>)]|$)/i.test(text)) {
    return 'Remove the archive download from the public npm instructions.';
  }
  // A file can ship without a public path. Check input arguments and copy text too.
  if (/(?:\bnode_modules|\$\(npm\s+root(?:\s+[^)]*)?\)["']?)\/(?:@[\w.-]+\/)?[\w.-]+\//i.test(text)) {
    return 'A local path into node_modules can change. Use a public import, the documented sample command or a file the reader creates.';
  }
  let installed = false;
  for (const match of text.matchAll(
    /\b(?:(?:npm|pnpm|yarn|bun)\s+(?:i|install|add|link)|npm\s+exec|npx)\b[^;&|\n<]*/g
  )) {
    const line = match[0].replace(/["'\x60]/g, '');
    const [tool, ...args] = line
      .trim()
      .replace(/^npm\s+exec\b/, 'npx')
      .split(/\s+/);
    // Arguments after a binary can name the reader's own files. Check the package and
    // command separately so that "npm exec --package=name -- bin ./input" stays valid.
    const packages = [];
    let command;
    if (tool === 'npx') {
      for (let i = 0; i < args.length; i++) {
        const arg = args[i];
        if (arg === '--package' || arg === '-p') packages.push(args[++i]);
        else if (arg.startsWith('--package=')) packages.push(arg.slice('--package='.length));
        else if (!arg.startsWith('-')) {
          command = arg;
          break;
        }
      }
    } else packages.push(...args.slice(1));
    const local =
      /^(?:\S+@)?(?:file:|link:|workspace:|\.{1,2}(?:\/|$)|\/|~\/|[a-z]:\/|\$\{?PWD\}?\b)|\.(?:tgz|tar\.gz)\b/i;
    if ((tool !== 'npx' && args[0] === 'link') || [command, ...packages].some(spec => local.test(spec))) {
      return 'A local install or archive cannot establish the public npm install. Use the published package name.';
    }
    if (!complete || !manifest.name) continue;
    const named = packages.some(spec => spec === manifest.name || spec?.startsWith(manifest.name + '@'));
    if (tool !== 'npx' && named) installed = true;
    if (!command) continue;
    const base = command.replace(/(.+)@[^@]+$/, '$1');
    if (release?.missing.includes(base)) return release.blocker;
    if (base === manifest.name && !commands.length) {
      return 'The manifest for ' + manifest.name + ' has no command. Verify a public entry point.';
    }
    // A package specifier can make npx fetch a namesake even after a correct install.
    if (
      base !== manifest.name &&
      commands.includes(base) &&
      (base !== command || (packages.length && !named))
    ) {
      return 'Use the package ' + manifest.name + ' to provide ' + base + '. Check the install and command.';
    }
    if (command !== manifest.name && commands.includes(command) && !named && !installed)
      return 'Show npm install ' + manifest.name + ' before npx ' + command + '. The names differ.';
  }

  // Match entry files, not a script the reader creates in their own directory.
  const words = text.split(/[\s"'\x60<>;&|()]+/);
  const tokens = new Set(words);
  for (const [command, file] of Object.entries(binaries(manifest))) {
    const target = file.replace(/^\.\//, '');
    if (
      tokens.has('./' + target) ||
      words.some(function sourceCall(word, i) {
        if (word !== target && !word.endsWith('/' + target)) return false;
        let previous = i - 1;
        while (words[previous]?.startsWith('-')) previous--;

        return words[previous] === 'node';
      })
    ) {
      return (
        'This command needs a source checkout. Check npm install ' +
        manifest.name +
        ' and npx ' +
        command +
        ' against the release.'
      );
    }
  }

  // A public subpath can point at a private source file. Cover explicit targets and
  // conditions here. Only a run from a separate installation can verify resolution.
  const { name, main, exports } = manifest;
  if (!name) return;
  const targets = new Set();
  function collect(value) {
    if (typeof value === 'string') targets.add(value.replace(/^\.\//, ''));
    else if (value) for (const target of Object.values(value)) collect(target);
  }
  collect(main);
  collect(exports);
  const paths = Object.keys(exports ?? {}).filter(key => key.startsWith('.'));
  const issue = 'Use a public import from ' + name + ' and test it outside the checkout.';
  for (const match of text.matchAll(/\b(?:from\s*|(?:require|import)\s*\(?\s*)["']([^"'\n]+)["']/g)) {
    const spec = match[1];
    if (exports && (spec === name || spec.startsWith(name + '/'))) {
      const key = '.' + spec.slice(name.length);
      if (paths.some(path => path.includes('*'))) continue;
      if (paths.length ? exports[key] == null : key !== '.') return issue;
    } else if (/^(?:\.{1,2}\/|\/|[a-z]:\/|file:)/i.test(spec)) {
      for (const file of targets) if (spec.endsWith('/' + file)) return issue;
    }
  }
}

/** Check the visible npm example. Count code and newlines, excluding Markdown fences. */
export function postCheck(source, manifest) {
  const copy = source
    .replace(/^(?:```|~~~)[^\n]*\n?/gm, '')
    .trim()
    .normalize('NFC');
  const characters = [...copy].length;
  if (characters > 280) return { characters, issue: 'The post exceeds 280 characters with the code.' };
  const issue = installIssue(copy, manifest, true);
  if (issue) return { characters, issue };
  const imports = copy.matchAll(
    /\b(?:import\s*(?:(?:[\w$]+\s*,?\s*)?(?:\{[^}]*\}|\*\s*as\s+[\w$]+)?)\s*from\s*|(?:require|import)\s*\(\s*)(["'])([^"'\n]+)\1/g
  );
  for (const [, , spec] of imports) {
    if (spec === manifest.name || spec.startsWith(manifest.name + '/')) return { characters };
  }
  const commands = Object.keys(binaries(manifest));
  for (const [, cmd] of copy.matchAll(/\b(?:npx|npm exec)(?:\s+--?\S*)*\s+([^\s`]+)/g)) {
    if (commands.includes(cmd)) return { characters };
  }

  return { characters, issue: 'The post needs a public import or command from ' + manifest.name + '.' };
}

if (import.meta.main) {
  const { values, positionals } = parseArgs({
    options: { release: { type: 'string' }, preview: { type: 'boolean' }, post: { type: 'string' } },
    allowPositionals: true
  });
  if (!positionals.length && !values.post)
    throw new Error('Supply public files to check, such as README.md or site/index.html.');
  const manifest = JSON.parse(await readFile('package.json', 'utf8'));
  const registry = values.release && JSON.parse(await readFile(values.release, 'utf8'));
  const release = registry && releaseStatus(manifest, registry);
  const issues = [];
  if (values.post) {
    const receipt = JSON.parse(await readFile(join(values.post, '.marketing-post.json'), 'utf8'));
    if (!receipt.seed || !receipt.selected || !manifest.name || receipt.name !== manifest.name)
      throw new Error('Use the temporary project from consumer.mjs --post for this package.');
    const installed = JSON.parse(
      await readFile(join(values.post, 'node_modules', manifest.name, 'package.json'), 'utf8')
    );
    if (installed.name !== receipt.name || installed.version !== receipt.version)
      throw new Error('The installed package changed after selection.');
    const draft = await stdinText(process.stdin);
    if (draft.includes(receipt.seed)) issues.push('Remove the private seed from the post.');
    const { characters, issue } = postCheck(draft, installed);
    if (issue) issues.push(issue);
    if (registry) {
      const problem = installIssue(draft, manifest, true, release) ?? installIssue(draft, registry, true);
      if (problem) issues.push(problem);
    }
    console.log(characters + ' characters. Check the result and remedy against this task.');
    console.log(receipt.selected);
  }
  for (const file of positionals) {
    const text = await readFile(file, 'utf8');
    const issue =
      installIssue(text, manifest, true, release) ?? (registry && installIssue(text, registry, true));
    if (issue) issues.push(file + ' — ' + issue);
  }

  if (release) {
    if (release.blocker) console.log(release.blocker);
    console.log(
      'Checked the supplied manifest for ' +
        release.name +
        '@' +
        release.version +
        '. This does not test the installed release.'
    );
  } else {
    console.log('Registry availability is unverified.');
    if (positionals.length && !values.preview) {
      console.error('Supply --release FILE with the registry manifest. Use --preview for an offline draft.');
      process.exitCode = 2;
    }
  }

  for (const issue of issues) console.error(issue);
  if (issues.length) process.exitCode = 1;
}
