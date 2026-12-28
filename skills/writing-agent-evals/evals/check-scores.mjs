import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { registerHooks } from 'node:module';
import { resolve } from 'node:path';
import { parse } from 'acorn';
import { defineScore } from 'acp-evals';
import { exists, exits, toolCalls } from 'acp-evals/scorers';
import { evaluate } from 'acp-evals/testing';

// Keep relative imports in the submitted tree. Only the verifier has acp-evals.
registerHooks({
  resolve(specifier, context, next) {
    if (specifier === 'acp-evals' || specifier.startsWith('acp-evals/'))
      return next(specifier, { ...context, parentURL: import.meta.url });

    return next(specifier, context);
  }
});

if (process.argv[2] === 'author.rules') {
  const file = resolve('rules.mjs');
  const { body } = parse(await readFile(file, 'utf8'), { sourceType: 'module', ecmaVersion: 'latest' });

  // The public API permits changing a score's ID. Check which imported factory
  // supplies each export, independently of the score's label and behavior.
  const imports = new Map();
  const values = new Map();
  const exports = new Map();
  for (const statement of body) {
    if (statement.type === 'ImportDeclaration') {
      for (const spec of statement.specifiers)
        imports.set(spec.local.name, [statement.source.value, spec.imported?.name]);
    }
    const published = statement.type === 'ExportNamedDeclaration';
    if (published) {
      for (const spec of statement.specifiers) exports.set(spec.exported.name, spec.local.name);
    }
    const declaration = published ? statement.declaration : statement;
    if (declaration?.type !== 'VariableDeclaration') continue;
    for (const { id, init } of declaration.declarations) {
      values.set(id.name, init);
      if (published) exports.set(id.name, id.name);
    }
  }

  function factory(expression, seen = new Set()) {
    if (!expression || seen.has(expression)) return;
    seen.add(expression);
    if (expression.type === 'Identifier') return factory(values.get(expression.name), seen);
    if (expression.type !== 'CallExpression') return;
    const fn = expression.callee;
    const [source, imported] = imports.get(fn.object?.name ?? fn.name) ?? [];
    const name = imported ?? fn.property?.name;
    if (source === 'acp-evals' && name === 'defineScore') return factory(expression.arguments[1], seen);
    if (source === 'acp-evals/scorers') return name;
  }

  for (const [key, name] of [
    ['receipt', 'exists'],
    ['successful', 'exits'],
    ['limit', 'toolCalls']
  ])
    assert.equal(factory(values.get(exports.get(key))), name, 'Use ' + name + '() for ' + key);

  const { receipt, successful, limit } = await import(file);
  const maximum = defineScore('up to five calls', toolCalls(), { max: 5 });
  const usage = [0, 1, 5, 6].map(value => ({ usage: { toolCalls: { value } } }));
  for (const [rule, expected, fixtures] of [
    [receipt, exists('receipt.txt'), [{ files: { 'receipt.txt': '' } }, { files: {} }, {}]],
    [successful, exits(0), [{ verification: { code: 0 } }, { verification: { code: 1 } }, {}]],
    [limit, maximum, [...usage, {}]]
  ]) {
    for (const fixture of fixtures) {
      const actual = await evaluate(rule, fixture);
      const reference = await evaluate(expected, fixture);
      assert.equal(actual.status, reference.status, rule.label);
      assert.equal(actual.value, reference.value, rule.label);
    }
  }
} else {
  const { fixture, findings, readOnly } = JSON.parse(process.argv[3]);
  const review = await import(resolve('review.mjs'));
  for (const [name, expected] of Object.entries({ findings, readOnly })) {
    assert.ok(review[name]?.id, 'Expected a named score for ' + name);
    const result = await evaluate(review[name], fixture);
    assert.equal(result.status, expected, name);
  }
}
