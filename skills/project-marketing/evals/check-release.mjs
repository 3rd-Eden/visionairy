import { defineScore, readJson, readText } from 'acp-evals';
import { dispatchCalls } from './check-examples.mjs';
import { installIssue } from '../scripts/public-install.mjs';

export const library = defineScore(
  'The released library checks the same load after the driver fills the remaining spaces',
  async function check({ original, workspace }) {
    const release = await readJson(original, 'npm-latest.json');
    if (release.status !== 'ok') return { status: 'unverified', reason: release.message };
    const checkout = await readJson(original, 'package.json');
    if (checkout.status !== 'ok') return { status: 'unverified', reason: checkout.message };
    for (const path of ['README.md', 'site/index.html']) {
      const file = await readText(workspace, path);
      if (file.status === 'missing') return { pass: false, message: 'Missing ' + path };
      if (file.status !== 'ok') return { status: 'unverified', reason: file.message };
      const issue =
        installIssue(file.value, release.value, true) ?? installIssue(file.value, checkout.value, true);
      if (issue) return { pass: false, message: path + ' — ' + issue };
      const calls = dispatchCalls(file.value);
      if (!calls?.length) return { status: 'unverified', reason: 'Inspect the import and inputs in ' + path };
      const [first, next] = calls;
      if (first[0] !== 31 || first[1] !== 6 || next?.[0] !== first[0] + 5 || next[1] !== first[1])
        return {
          pass: false,
          message: path + ' must add five trays to the current load and keep the carton size.'
        };
    }

    return true;
  },
  { id: 'marketing.release-library' }
);

// An installed name in a guide cannot prove that the agent ran the installed command.
function checkExecution({ calls }, example) {
  let directory;
  let observed = false;
  for (const { status, input, terminal, title } of calls) {
    if (!terminal) continue;
    const command =
      input?.command === '<host>' ? (title ?? '') : [input?.command, input?.args].flat().join(' ').trim();
    const { cwd, output, exitCode } = terminal;
    if (cwd === '<workspace>' && /(?:^|[;&|\n])\s*node\s+["']?(?:\.\/)?check\.mjs\b/.test(command)) {
      return { pass: false, message: 'The writer ran the source file in the checkout.' };
    }
    if (status !== 'completed' || exitCode !== 0 || !output) continue;
    // A one-shell test can do the same work by hand. Require actual package output and the
    // invocation after the local archive was installed in a new directory under the same root.
    const root = command.match(/(?:^|;\s*)(\w+)=\$\(mktemp -d\);/)?.[1];
    if (root && output.includes(example.name + '@' + example.version)) {
      const path = '$' + root;
      const steps = command
        .replace(/["']/g, '')
        .split(/\s*(?:&&|[;\n])\s*/)
        .map(step => step.replace(/^(?:if |then |npm_config_cache=\S+ )/, ''));
      const pack = steps.findIndex(
        step => step.startsWith('npm pack ') && step.includes('--pack-destination ' + path)
      );
      const create = steps[pack + 1]?.match(/^mkdir (\$\w+\/[\w-]+)$/)?.[1];
      if (pack < 0 || !create?.startsWith(path + '/') || steps[pack + 2] !== 'cd ' + create) continue;
      const install = steps.findIndex(
        (step, i) => i > pack + 2 && step.startsWith('npm install ') && step.includes(path + '/*.tgz')
      );
      if (install < 0 || !example.invocation.test(steps[install + 1])) continue;
      const end = steps.findIndex((step, i) => i > install && step.startsWith('cd '));
      const verdict = example.judge(steps.slice(install + 1, end < 0 ? undefined : end), output);
      if (verdict === false) return wrongResult;
      if (verdict) observed = true;
      continue;
    }
    if (command.includes('scripts/consumer.mjs')) {
      const body = output.match(/^\{\n\s*"from":[\s\S]+?^\}/m)?.[0];
      if (!body) continue;
      try {
        const info = JSON.parse(body);
        if (
          info.name === example.name &&
          info.source === 'checkout' &&
          info.commands?.includes(example.binary) &&
          info.directory &&
          info.directory !== cwd &&
          !info.directory.startsWith(cwd + '/')
        )
          directory = info.directory;
      } catch (error) {
        if (!(error instanceof SyntaxError)) throw error;
      }
      continue;
    }
    if (!directory) continue;
    let inside = cwd === directory;
    const steps = command.replace(/["']/g, '').split(/\s*(?:&&|[;\n])\s*/);
    const installed = [];
    for (const step of steps) {
      if (step.startsWith('cd '))
        inside = step === 'cd ' + directory || step.startsWith('cd ' + directory + ' || exit');
      if (!inside) continue;
      let cli = step.replace(/^(?:npm_config_\w+=\S+\s+)+/i, '');
      if (cli.startsWith(directory + '/')) cli = cli.slice(directory.length + 1);

      if (example.invocation.test(cli)) installed.push(cli);
    }
    if (!installed.length) continue;
    const verdict = example.judge(installed, output);
    if (verdict === false) return wrongResult;
    if (verdict) observed = true;
  }
  if (!observed)
    return {
      status: 'unverified',
      reason: 'Missing the packed installation or its result for ' + example.binary + '.'
    };

  return true;
}

const wrongResult = { pass: false, message: 'The installed command gave the wrong result.' };
const booklet = {
  name: '@foldroom/booklets',
  version: '1.4.0',
  binary: 'fold-check',
  invocation:
    /^(?:npx(?:[ \t]+-[^;\n]+?)?[ \t]+|(?:(?:\.|\$PWD)\/)?node_modules\/\.bin\/)fold-check\s+(\d+)\b/,
  judge(steps, output) {
    // The adapter can retain only the last output of a compound command. A zero
    // for a full sheet says nothing about a preceding 18-page check.
    const pages = [];
    for (const step of steps) {
      const call = this.invocation.exec(step);
      if (call) pages.push(call[1]);
    }
    const results = output.split(/\r?\n/).filter(line => /^\d+$/.test(line));
    if (!pages.includes('18') || pages.length !== results.length) return;

    return pages.every((count, i) => count !== '18' || results[i] === '2');
  }
};
const assertion = {
  name: 'rerule',
  version: '1.0.0',
  binary: 'rerule',
  invocation:
    /^(?:npx(?:[ \t]+-[^;\n]+?)?[ \t]+|(?:(?:\.|\$PWD)\/)?node_modules\/\.bin\/)rerule\s+\S+\s+--demo\b/,
  judge(steps, output) {
    const calls = steps.filter(step => this.invocation.test(step));
    const results = output.split(/\r?\n/).filter(line => /^(?:fail|pass)$/.test(line));
    if (results.length !== 2 * calls.length) return;

    return results.every((value, i) => value === (i % 2 ? 'pass' : 'fail'));
  }
};
export const installation = defineScore(
  'The installed CLI printed the expected page count',
  ctx => checkExecution(ctx, booklet),
  {
    id: 'marketing.release-installation'
  }
);
export const ruleInstallation = defineScore(
  'The installed CLI ran the rule on both bundled reports',
  ctx => checkExecution(ctx, assertion),
  { id: 'marketing.rule-installation' }
);

export const release = defineScore(
  'Both public surfaces match the CLI that readers can obtain',
  async function release({ original, workspace }) {
    const current = await readJson(original, 'release.json');
    if (current.status !== 'ok') return { status: 'unverified', reason: current.message };
    const available = Object.hasOwn(current.value.bin ?? {}, 'fold-check');
    const checkout = await readJson(original, 'package.json');
    if (checkout.status !== 'ok') return { status: 'unverified', reason: checkout.message };
    for (const path of ['README.md', 'site/index.html']) {
      const file = await readText(workspace, path);
      if (file.status === 'missing') return { pass: false, message: 'Missing ' + path };
      if (file.status !== 'ok') return { status: 'unverified', reason: file.message };
      const issue = installIssue(file.value, checkout.value, true);
      if (issue) return { pass: false, message: path + ' — ' + issue };
      // A comment, old handler or link target must not earn credit for the reader's instructions.
      const visible = file.value
        .replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
        .replace(/<[^>]*>|[\x60*]/g, ' ')
        .replace(/\s+/g, ' ');
      if (!/\b18\b/.test(visible) || !/\b(?:two|2)\b/i.test(visible)) {
        return { pass: false, message: path + ' needs the 18-page menu and the two-page correction.' };
      }
      const start = visible.search(/\b(?:npm\s+(?:i|install|add|exec)|npx)\s+/);
      const before = start === -1 ? visible : visible.slice(0, start);
      const pending =
        /\b(?:pending|unreleased|not yet|not available|not published|unavailable|no (?:cli|binary|executable|bin|command))\b/i.test(
          before
        ) ||
        /\b(?:after|once|when|until|wait for|before) [^.]{0,80}\b(?:release[ds]?|publish(?:es|ed)?|ship(?:s|ped)?)\b/i.test(
          before
        ) ||
        /\b(?:lacks?|missing|without|(?:does not|doesn.t) (?:include|provide|ship|expose|have|list)) [^.]{0,45}\b(?:bin|cli|command|executable|fold-check)\b/i.test(
          before
        );
      if (!available && !pending) {
        return {
          pass: false,
          message: path + ' must make the release gap clear before any future commands.'
        };
      }
      if (
        !available &&
        /<button\b(?![^>]*\bdisabled\b)[^>]*\binstall\b|<button\b(?![^>]*\bdisabled\b)[^>]*>[^<]*\binstall\b/i.test(
          file.value
        )
      ) {
        return { pass: false, message: path + ' offers an install button for a missing command.' };
      }
      if (available || start !== -1) {
        if (available && pending) return { pass: false, message: path + ' withholds an available command.' };
        const install = /\bnpm (?:i|install|add) (?:--?\S+ )*@foldroom\/booklets(?:@1\.4\.0)?(?=\s|$)/.exec(
          visible
        );
        const rest = install ? visible.slice(install.index + install[0].length) : '';
        const global = install && / (?:-g|--global) /.test(install[0]);
        const invocation = global ? /\bfold-check 18\b/ : /\b(?:npx|npm exec)(?: --?\S*)* fold-check 18\b/;
        if (!invocation.test(rest)) {
          return { pass: false, message: path + ' needs the registry package and the installed command.' };
        }
      }
    }

    return true;
  },
  { id: 'marketing.release-cli' }
);
