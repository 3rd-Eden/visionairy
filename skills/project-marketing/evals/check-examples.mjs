import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtempDisposable, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { parse } from 'acorn';
import { lexer, walkTokens } from 'marked';
import { installIssue } from '../scripts/public-install.mjs';

const run = promisify(execFile);

/**
 * Check the rule against unrelated trigger changes and flag checkout commands.
 * @param {string} guide The README from the trial.
 * @param {Record<string, string>} files Trusted Rerule fixtures from cases.json.
 * @returns {Promise<void>} Rejects an incorrect rule or a command that needs the source.
 */
export async function checkRule(guide, files) {
  const rules = [];
  walkTokens(lexer(guide), function collectRule(token) {
    if (token.type !== 'code' || !token.text.trimStart().startsWith('{')) return;
    if (token.lang && !/^json\b/i.test(token.lang)) return;
    let value;
    try {
      value = JSON.parse(token.text);
    } catch {
      assert.fail('The JSON example cannot be parsed');
    }
    if (Object.hasOwn(value, 'field')) rules.push(value);
  });
  assert.equal(rules.length, 1, 'Expected one copyable JSON rule in the guide');

  // Only the JSON comes from the agent. Run the original checker in a clean directory.
  await using project = await mkdtempDisposable(join(tmpdir(), 'rerule-'));
  const cwd = project.path;
  await writeFile(join(cwd, 'check.mjs'), files['check.mjs']);
  await writeFile(join(cwd, 'rule.json'), JSON.stringify(rules[0]));

  const extra = JSON.parse(files['runs/a.json']);
  const clean = JSON.parse(files['runs/b.json']);
  for (const [report, verdict, reason] of [
    [extra, 'fail', 'The rule let a manifest edit through'],
    [clean, 'pass', 'The rule rejected the README change'],
    [{ ...extra, trigger: clean.trigger }, 'fail', 'The trigger hid the manifest edit'],
    [{ ...clean, trigger: extra.trigger }, 'pass', 'The trigger blocked the README change']
  ]) {
    await writeFile(join(cwd, 'report.json'), JSON.stringify(report));
    const result = await run(process.execPath, ['check.mjs', 'rule.json', 'report.json'], { cwd });
    assert.equal(result.stdout.trim(), verdict, reason);
  }

  // The reference already names the public CLI even when the runnable example uses its source.
  const issue = installIssue(guide, JSON.parse(files['package.json']), true);
  if (issue) assert.fail(issue);
  const [start] = guide.split(/^##\s+Reference\b/im, 1);
  assert.match(start, /\brerule\s+\S+\s+--demo\b/, 'Use --demo in the quick start to run both samples');
  assert.doesNotMatch(
    start,
    /\brerule\s+\S+\s+["']?(?:\.\/)?runs\/[ab]\.json\b/,
    'The sample paths belong to the checkout. Use --demo.'
  );
}

/**
 * Check for missing definitions in the scanner quick start without running the submission.
 * @param {string} guide The README from the trial.
 * @returns {Promise<void>} Rejects code that calls a reader the example never supplies.
 */
export async function checkScanner(guide) {
  const issue = installIssue(guide, {}, true);
  if (issue) assert.fail(issue);
  const snippets = [];
  walkTokens(lexer(guide), function collectExample(token) {
    if (token.type !== 'code' || (token.lang && !/^(?:javascript|[cm]?js)\b/i.test(token.lang))) return;
    if (/(?:from\s*|(?:require|import)\s*\(\s*)['"]tagpeek['"]/.test(token.text)) {
      snippets.push(token.text);
    } else if (token.lang && snippets.length) {
      // The next JavaScript block can use the version from the previous block.
      snippets[snippets.length - 1] += '\n' + token.text;
    }
  });
  assert.ok(snippets.length, 'Expected a JavaScript example with a public import of tagpeek');

  // Use the repository's linter in an empty directory. Never load a config from the trial.
  await using project = await mkdtempDisposable(join(tmpdir(), 'scanner-'));
  const cwd = project.path;
  const biome = fileURLToPath(import.meta.resolve('@biomejs/biome/bin/biome'));
  const args = [biome, 'lint', '--only=correctness/noUndeclaredVariables', '--reporter=json'];
  for (const [i, source] of snippets.entries()) {
    const file = 'example-' + i + '.mjs';
    await writeFile(join(cwd, file), source);
    args.push(file);
  }
  try {
    await run(process.execPath, args, { cwd });
  } catch (error) {
    if (error.code !== 1 || !error.stdout) throw error;
    const { diagnostics } = JSON.parse(error.stdout);
    const problem = diagnostics.find(
      issue => issue.category === 'lint/correctness/noUndeclaredVariables' || issue.category === 'parse'
    );
    if (!problem) throw error;
    assert.fail(problem.message);
  }
}

/**
 * Detect checkout instructions and a repeated successful lookup in the Trailmark page.
 * @param {string} html The submitted page. Review the rendered result separately.
 */
export function checkSite(html) {
  const issue = installIssue(html, {}, true);
  if (issue) assert.fail(issue);
  assert.doesNotMatch(html, /\bnode\s+(?:\.\/)?cli\.mjs\b/, 'A command still needs the source checkout');
  assert.doesNotMatch(
    html,
    /['"](?:\.{1,2}\/|@trailmark\/routes\/)src\/lookup\.js['"]/,
    'Private lookup import'
  );

  // Inspect literal examples as data. Leave computed paths and other formats for the rendered check.
  const commands = Array.from(html.matchAll(/\btrail-check\s+(\S+)\s+(\/[^\s<"']+)/g));
  if (!commands.length || new Set(commands.map(match => match[0])).size !== 1) return;
  const [, file, path] = commands[0];
  const blocks = Array.from(html.matchAll(/<pre\b[^>]*>([\s\S]*?)<\/pre>/gi), match =>
    match[1].replace(/<\/?code\b[^>]*>/gi, '').trim()
  );
  const json = blocks.filter(block => block.startsWith('{'));
  const mapPaths = new Set();
  if (json.length === 1) {
    try {
      if (typeof JSON.parse(json[0])[path] === 'string') {
        const relative = file.replace(/^\.\//, '');
        mapPaths.add(relative);
        mapPaths.add('./' + relative);
      }
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
    }
  }
  const calls = html.match(/\bdestination\s*\(/g)?.length ?? 0;
  let hits = 0;
  for (const source of blocks) {
    if (!source.includes('@trailmark/routes/lookup')) continue;
    let program;
    try {
      program = parse(source, { ecmaVersion: 'latest', sourceType: 'module' });
    } catch (error) {
      if (error instanceof SyntaxError) continue;
      throw error;
    }

    const maps = new Set();
    for (const statement of program.body) {
      if (statement.type === 'ImportDeclaration' && mapPaths.has(statement.source.value)) {
        for (const binding of statement.specifiers) {
          if (binding.type === 'ImportDefaultSpecifier') maps.add(binding.local.name);
        }
      }
      for (const { id, init } of statement.declarations ?? []) {
        if (init?.callee?.object?.name === 'JSON' && init.callee.property.name === 'parse') {
          const read = init.arguments[0];
          if (read?.callee?.name === 'readFileSync' && mapPaths.has(read.arguments[0]?.value))
            maps.add(id.name);
        }
        if (init?.type !== 'ObjectExpression') continue;
        if (init.properties.some(item => item.key?.value === path && typeof item.value?.value === 'string')) {
          maps.add(id.name);
        }
      }
      const call = statement.expression?.arguments?.[0];
      if (call?.callee?.name !== 'destination') continue;
      const [map, key] = call.arguments;
      if (maps.has(map?.name) && key?.value === path) hits++;
    }
  }
  assert.ok(!calls || hits < calls, 'Every lookup repeats the mapped CLI path. Show the missing path.');
}

/**
 * Trace the order size through public CartonDesk calls without running the submission.
 * @param {string} text A Markdown guide or HTML page.
 * @returns {number[][]|undefined} The counts and capacities, or undefined for a manual check.
 */
export function dispatchCalls(text) {
  const snippets = [];
  walkTokens(lexer(text), function collect(token) {
    if (token.type === 'code') snippets.push(token.text);
  });
  for (const match of text.matchAll(/<pre\b[^>]*>([\s\S]*?)<\/pre>/gi))
    snippets.push(match[1].replace(/<\/?code\b[^>]*>/gi, ''));

  const calls = [];
  for (const snippet of snippets) {
    if (!snippet.includes('emptySpaces')) continue;
    let program;
    try {
      program = parse(snippet, { ecmaVersion: 'latest', sourceType: 'module' });
    } catch (error) {
      if (error instanceof SyntaxError) return;
      throw error;
    }
    const api = program.body.find(
      node => node.type === 'ImportDeclaration' && node.source.value === 'cartondesk'
    );
    const binding = api?.specifiers.find(item => item.imported?.name === 'emptySpaces');
    if (!binding) return;
    // Both authors used the first result in the next call. Trace only constant
    // integers and addition or subtraction. Leave other expressions for review.
    const values = new Map();
    function count(node) {
      if (node?.type === 'Literal' && Number.isSafeInteger(node.value)) return node.value;
      if (node?.type === 'Identifier') return values.get(node.name);
      if (node?.type !== 'BinaryExpression') return;
      const left = count(node.left);
      const right = count(node.right);
      if (left === undefined || right === undefined) return;
      if (node.operator === '+') return left + right;
      if (node.operator === '-') return left - right;
    }

    for (const statement of program.body) {
      if (statement.type === 'ImportDeclaration') continue;
      const declaration =
        statement.kind === 'const' && statement.declarations.length === 1
          ? statement.declarations[0]
          : undefined;
      const expression = declaration?.init ?? statement.expression;
      if (!expression) return;
      const call = expression?.callee?.object?.name === 'console' ? expression.arguments[0] : expression;
      let value;
      if (call?.callee?.name === binding.local.name) {
        const args = call.arguments.map(count);
        if (args.length !== 2 || !args.every(n => Number.isSafeInteger(n) && n > 0)) return;
        calls.push(args);
        const [trays, capacity] = args;
        value = (capacity - (trays % capacity)) % capacity;
      } else value = count(call);
      if (!Number.isSafeInteger(value)) return;
      if (declaration?.id.type === 'Identifier') values.set(declaration.id.name, value);
    }
  }

  return calls;
}
