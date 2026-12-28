import { defineScore, readText } from 'acp-evals';
import { readFixture, readReference } from 'acp-evals/scorers';

const root = '.agents/skills/project-marketing/references/';

/** Check the staged path and full output of a successful combined read. */
export function combinedRead(calls, path, text) {
  if (!text.trim()) return false;
  for (const { status, input, terminal, title } of calls) {
    if (status !== 'completed' || terminal?.exitCode !== 0 || terminal.cwd !== '<workspace>') continue;
    if (!terminal.output?.includes(text.trim())) continue;
    const command =
      input?.command === '<host>' ? (title ?? '') : [input?.command, input?.args].flat().join(' ').trim();
    // Keep commands before a directory change in the original folder. An installed
    // copy can have identical file contents.
    const change = /(?:^|[;&|\n])\s*(?:cd|pushd)\b/.exec(command);
    const before = change ? command.slice(0, change.index) : command;
    if (
      ['post', 'examples', 'voice'].some(name => path === root + name + '.md') &&
      /(?:^|[;&\n])\s*node\s+["']?(?:\.\/)?\.agents\/skills\/project-marketing\/scripts\/consumer\.mjs["']?\s+--post\b/.test(
        before
      ) &&
      /^Example seed [\w-]+(?:\/\d+)? — /m.test(terminal.output)
    )
      return true;
    const files = [];
    // A common test leaves the checkout, runs Node, then returns to read the guides.
    // Require a guarded change and a direct return. Do not infer the result of a
    // second directory change, an OLDPWD assignment or a general shell script.
    const returned = command.match(
      /^cd [^;&|\n]+ \|\| exit 1\n(?:node [^\n]+\n)*cd -[ \t]*(?:>\s*\/dev\/null)?\ncat ([^;&|\n]+)/
    );
    if (returned && !/(?:OLDPWD|[;&|]\s*(?:cd|pushd|popd)\b)/.test(returned[0]))
      files.push(...returned[1].split(/\s+/));
    for (const match of before.matchAll(/(?:^|[;&|\n])\s*cat\s+([^;&|\n]+)/g)) {
      files.push(...match[1].split(/\s+/));
    }
    // Resolve only a literal assignment directly followed by a read. Never evaluate shell text.
    for (const [, variable, , folder, args] of before.matchAll(
      /(?:^|[;\n])\s*(\w+)=(["']?)((?:\.\/)?\.agents\/skills\/project-marketing)\2[;\n]\s*cat\s+([^;&|\n]+)/g
    )) {
      for (const arg of args.split(/\s+/)) {
        const file = arg.replace(/^"([^"]+)"$/, '$1');
        if (file.startsWith('$' + variable + '/')) files.push(folder + file.slice(variable.length + 1));
      }
    }
    for (const match of before.matchAll(
      /(?:^|[;&\n])\s*for (\w+) in ([^;\n]+)[;\n]\s*do\s+(?:echo ["']?\$\1["']?;\s*)?cat ["']?\$\1["']?(?=[;\n])/g
    )) {
      files.push(...match[2].split(/\s+/));
    }
    // Authors often list the guides or check their lengths before reading them.
    // Follow the first directory change only through those simple commands.
    const steps = command
      .slice(before.length)
      .trim()
      .split(/\s*(?:;|&&|\n)\s*/)
      .filter(Boolean);
    const entered = steps.shift()?.match(/^cd\s+(?:\.\/)?(\.agents\/skills\/project-marketing)\/?$/);
    if (entered) {
      for (const step of steps) {
        if (/^(?:ls|wc)(?:\s+[-\w.*\/{},]+)*$/.test(step)) continue;
        const args = step.match(/^cat\s+([^;&|\n]+)/);
        if (!args) break;
        for (const arg of args[1].split(/\s+/)) files.push(entered[1] + '/' + arg);
        if (args[0] !== step) break;
      }
    }
    for (const item of files) {
      const file = item.replace(/^["']|["']$/g, '').replace(/^(?:\.\/|<workspace>\/)/, '');
      if (file === path) return true;
      const brace = file.match(/^(.*\/)\{([\w,.-]+)\}(\.md)?$/);

      if (brace && brace[2].split(',').some(name => brace[1] + name + (brace[3] ?? '') === path)) return true;
    }
  }

  return false;
}

function read(rule, path, id) {
  return defineScore(
    rule.label,
    async function check(context) {
      const observed = await rule(context);
      if (observed?.status !== 'unverified') return observed;
      const file = await readText(context.original, path);
      if (file.status === 'ok' && combinedRead(context.calls, path, file.value)) return true;

      return observed;
    },
    { id: id ?? rule.id }
  );
}

/** Check a guide read, including shell commands that expand several filenames. */
export function guide(name, id) {
  return read(readReference('references/' + name + '.md'), root + name + '.md', id);
}

/** Check a fixture read, including a file in a shell loop. */
export function fixture(path) {
  return read(readFixture(path), path);
}
