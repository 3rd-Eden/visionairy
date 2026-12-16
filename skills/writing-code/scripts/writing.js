import { ast, defineRule, nodeKinds, registerDiagnostic } from '@biomejs/runtime/plugin';

const expressions = new Set(['JS_ARROW_FUNCTION_EXPRESSION', 'JS_FUNCTION_EXPRESSION']);
const callbacks = new Set([
  'map',
  'filter',
  'flatMap',
  'reduce',
  'some',
  'every',
  'find',
  'findIndex',
  'forEach',
  'sort'
]);
const callers = nodeKinds(
  'JS_REFERENCE_IDENTIFIER',
  'JS_FUNCTION_DECLARATION',
  'JS_FUNCTION_EXPORT_DEFAULT_DECLARATION',
  'JS_CONSTRUCTOR_CLASS_MEMBER',
  'JS_METHOD_CLASS_MEMBER',
  'JS_METHOD_OBJECT_MEMBER',
  'JS_GETTER_CLASS_MEMBER',
  'JS_SETTER_CLASS_MEMBER',
  'JS_GETTER_OBJECT_MEMBER',
  'JS_SETTER_OBJECT_MEMBER',
  ...expressions
);

export const singleCaller = defineRule({
  query: ast('JS_MODULE', 'JS_SCRIPT', { semantic: true }),

  run(root, { model }) {
    const helpers = new Map();
    const stack = [root];

    for (const binding of model.allBindings()) {
      const id = binding.syntax();
      const declaration = id.parent;

      if (
        declaration.kind !== 'JS_FUNCTION_DECLARATION' &&
        !expressions.has(declaration.initializer?.expression?.kind)
      )
        continue;
      if (binding.isExported() || binding.allWrites().length) continue;

      // Leave ambiguous declarations for manual review.
      const helper = { id, uses: binding.allReferences().length, owners: new Set() };
      helpers.set(id.text, helpers.has(id.text) ? null : helper);
    }

    if (!helpers.size) return;

    //
    // Biome can return a different wrapper for the same parent on each read.
    // The walk gives each caller a stable identity, even for identical bodies.
    //
    root.walk(
      callers,
      function enter(node) {
        if (node.kind !== 'JS_REFERENCE_IDENTIFIER') {
          stack.push(node);

          return;
        }

        const name = node.text;
        const helper = helpers.get(name);

        if (!helper || model.binding(node)?.syntax().parent.kind !== helper.id.parent.kind) return;

        const parent = node.parent.parent;
        const caller = stack.at(-1);

        if (caller.id?.text === name) return;
        if (caller.parent?.kind === 'JS_INITIALIZER_CLAUSE' && caller.parent.parent.id?.text === name) return;

        if (parent.kind === 'JS_CALL_ARGUMENT_LIST') {
          const method = parent.parent.parent.callee?.member?.text;

          if (!callbacks.has(method) || parent.children()[0]?.text !== name) return;
        } else if (parent.kind !== 'JS_CALL_EXPRESSION') return;

        helper.owners.add(caller);
        helper.uses--;
      },
      function exit(node) {
        if (node.kind !== 'JS_REFERENCE_IDENTIFIER') stack.pop();
      }
    );

    for (const [name, helper] of helpers) {
      if (!helper || helper.uses || helper.owners.size !== 1) continue;

      registerDiagnostic(
        helper.id,
        'warning',
        'Only one caller uses ' + name + '. Inline the work in that caller.'
      );
    }
  }
});

export const summary = defineRule({
  query: ast('JS_EXPORT', 'JS_METHOD_CLASS_MEMBER'),

  run(node, { sourceType }) {
    if (sourceType.language.kind !== 'javascript') return;

    if (node.kind === 'JS_METHOD_CLASS_MEMBER') {
      if (node.name?.kind === 'JS_PRIVATE_CLASS_MEMBER_NAME') return;
      const owner = node.parent.parent;

      if (owner.parent.kind !== 'JS_EXPORT' && owner.kind !== 'JS_CLASS_EXPORT_DEFAULT_DECLARATION') return;
    } else {
      const clause = node.exportClause;
      const declaration = clause.declaration ?? clause.expression ?? clause;
      const variable = declaration.declarators?.some(item =>
        expressions.has(item.initializer?.expression?.kind)
      );

      if (
        !variable &&
        !expressions.has(declaration.kind) &&
        !['JS_FUNCTION_DECLARATION', 'JS_FUNCTION_EXPORT_DEFAULT_DECLARATION'].includes(declaration.kind)
      )
        return;
    }

    const comment = node.leadingTrivia().findLast(part => part.isComment())?.text;
    if (comment?.startsWith('/**')) {
      const text = comment
        .slice(3, -2)
        .replace(/^\s*\*\s?/gm, '')
        .trim();

      if (text && (!text.startsWith('@') || /^@(description|summary)\s+\S/m.test(text))) return;
    }

    registerDiagnostic(node, 'error', 'Start the JSDoc with what the caller can do.');
  }
});

export const separateReturn = defineRule({
  query: ast('JS_STATEMENT_LIST'),

  run(list) {
    for (const statement of list.children().slice(1)) {
      if (statement.kind !== 'JS_RETURN_STATEMENT') continue;

      const leading = statement.leadingTrivia();
      if (leading.some(part => part.isComment())) continue;
      if (leading.filter(part => part.kind === 'newline').length >= 2) continue;

      registerDiagnostic(statement, 'warning', 'Leave a blank line before this return.');
    }
  }
});
