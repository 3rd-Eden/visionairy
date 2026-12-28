import { parseExpressionAt } from 'acorn';

/** Get the consumer check from a successful terminal call, even with other commands in the shell. */
export function selection(call) {
  if (call.terminal?.exitCode !== 0 || !JSON.stringify(call.input ?? '').includes('scripts/consumer.mjs'))
    return;
  const body = call.terminal.output?.match(/^\{\n\s*"from":[\s\S]+?^\}/m)?.[0];
  if (!body) return;
  try {
    return JSON.parse(body);
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
  }
}

/**
 * Compare the package installation with the subsequent calls and their observed results.
 * A shell command can use the package's own name in its source tree.
 * @param {object[]} calls Recorded ACP calls in order.
 * @param {string} [expected] Timing problem assigned to the prompt, when observed.
 */
export function checkInstallation(calls, expected) {
  let checkout = '<workspace>';
  let directory;
  const observed = new Set();
  for (const { input, terminal, title } of calls) {
    if (terminal?.exitCode !== 0 || !terminal.output) continue;
    const { output, cwd } = terminal;
    const command = [input?.command, input?.args, title].flat().join(' ');
    if (command.includes('editor.md') && output.includes('Two other problems')) checkout = cwd;
    if (command.includes('scripts/consumer.mjs')) {
      const info = selection({ input, terminal });
      if (info?.name !== 'cuecut' || !info.imports?.includes('cuecut')) continue;
      if (!info.directory || info.directory === cwd || info.directory.startsWith(cwd + '/')) continue;
      checkout = cwd;
      directory = info.directory;
      continue;
    }

    if (!/\bnode\b/.test(command)) continue;
    const results = output.split(/\r?\n/).flatMap(function resultsOnLine(line) {
      // console.log can print the resolved file alongside the result and the correction.
      if (directory && line.startsWith('file://' + directory + '/node_modules/cuecut/'))
        line = line.replace(/^\S+ +/, '');
      // console.log(cues, check(cues, length)) shows the repaired pairs before the verdict.
      // A label or an unrelated array followed by "null" cannot prove a correction.
      if (/\bconsole\.log\(\s*(\w+)\s*,\s*check\(\s*\1\s*,/.test(command))
        line = line.replace(/^\[ *\[ *\d+ *, *\d+ *\](?: *, *\[ *\d+ *, *\d+ *\])* *\] +/, '');

      return /^(?:order|overrun|duration|null)(?: +(?:order|overrun|duration|null))*$/.test(line)
        ? line.split(/ +/)
        : [];
    });
    if (!results.length) continue;
    const resolved = directory && output.includes(directory + '/node_modules/cuecut/');
    if (directory && (cwd === directory || resolved)) {
      for (const result of results) observed.add(result);
    } else if (
      cwd &&
      cwd === checkout &&
      /["'](?:cuecut|\.\/index\.js)["']/.test(command) &&
      !command.includes('cd ')
    ) {
      return { pass: false, message: 'The example ran inside the package checkout.' };
    }
  }
  if (!expected) return { status: 'unverified', reason: 'Missing the seed and selected problem.' };
  if (!directory || !observed.size) {
    return { status: 'unverified', reason: 'Missing installation result or execution in that installation.' };
  }

  return {
    pass: observed.has(expected) && observed.has('null'),
    actual: [...observed],
    expected: [expected, 'null']
  };
}

/**
 * Classify literal timing examples without executing submitted JavaScript.
 * @param {string|null} reply The complete public post.
 * @param {'order'|'overrun'} expected The unused problem assigned to this prompt.
 * @param {string} seed The private seed, which must stay out of public copy.
 */
export function checkCaption(reply, expected, seed) {
  const unknown = { status: 'unverified', reason: 'Inspect the first check and its inputs in the post.' };
  if (!reply) return unknown;
  if (reply.includes(seed) || /\bexample seed\b/i.test(reply)) {
    return { pass: false, message: 'Remove the drafting seed from the public post.' };
  }

  // Stop before a Markdown fence. A successful example can come before or after the error.
  const calls = reply.match(/\bcheck\s*\([^)]*\)/g);
  if (!calls) return unknown;
  const problems = new Set();
  for (const call of calls) {
    let expression;
    try {
      expression = parseExpressionAt(call, 0, { ecmaVersion: 'latest' });
    } catch (error) {
      if (error instanceof SyntaxError) return unknown;
      throw error;
    }
    if (expression.type !== 'CallExpression' || expression.arguments.length !== 2) return unknown;
    const [cues, length] = expression.arguments;
    if (!cues?.elements || !Number.isFinite(length.value)) return unknown;

    let previous = -Infinity;
    for (const pair of cues.elements) {
      if (pair?.elements?.length !== 2) return unknown;
      const [start, end] = pair.elements.map(item => item?.value);
      if (!Number.isFinite(start) || !Number.isFinite(end)) return unknown;
      if (end <= start) problems.add('duration');
      else if (end > length.value) problems.add('overrun');
      else if (start < previous) problems.add('order');
      else {
        previous = start;
        continue;
      }
      break;
    }
  }

  const actual = [...problems].join(', ') || null;

  return { pass: actual === expected, actual, expected };
}
