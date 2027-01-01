import ts from 'typescript';

/**
 * Preview a copies ↔ count change for direct calls to labels in one ES module.
 * Return the untouched source and locations if any use needs a decision.
 * @param {string} source
 * @param {{direction: 'forward' | 'reverse', file?: string}} options
 */
export function rename(source, { direction, file = 'caller.mjs' }) {
  const keys = ['copies', 'count'];
  if (direction === 'reverse') keys.reverse();
  else if (direction !== 'forward') throw new Error('Choose forward or reverse.');
  const [from, to] = keys;

  const tree = ts.createSourceFile('caller.mjs', source, ts.ScriptTarget.Latest, true);
  const options = {
    allowJs: true,
    checkJs: true,
    noResolve: true,
    noLib: true,
    target: ts.ScriptTarget.Latest
  };
  const host = ts.createCompilerHost(options);
  host.getSourceFile = name => (name === tree.fileName ? tree : undefined);
  const program = ts.createProgram([tree.fileName], options, host);
  const checker = program.getTypeChecker();
  const bindings = new Map();
  /** @type {Array<{file: string, line: number, reason: string, action: string}>} */
  const unresolved = [];
  /** @type {ts.Identifier[]} */
  const edits = [];
  /** @type {ts.Identifier[]} */
  const current = [];

  /** @param {number} position @param {string} reason @param {string} action */
  function refuse(position, reason, action) {
    const { line } = tree.getLineAndCharacterOfPosition(position);
    unresolved.push({ file, line: line + 1, reason, action });
  }

  const [error] = program.getSyntacticDiagnostics(tree);
  if (error) {
    refuse(error.start, 'Invalid syntax', 'Repair the module before migration.');

    return { source, edits: 0, unresolved };
  }
  for (const { code, start } of program.getSemanticDiagnostics(tree)) {
    if ([2300, 2440, 2451].includes(code)) {
      refuse(start ?? 0, 'Conflicting bindings', 'Use a distinct local alias.');
    }
  }
  for (const statement of tree.statements) {
    if (!ts.isImportDeclaration(statement) && !ts.isExportDeclaration(statement)) continue;
    const path = statement.moduleSpecifier;
    if (!path || !ts.isStringLiteral(path) || path.text !== './labels.mjs') continue;
    const clause = ts.isImportDeclaration(statement) && statement.importClause;
    const names = clause && clause.namedBindings;
    if (!names || clause.name) {
      refuse(statement.getStart(), 'Indirect export or import', 'Use a named or namespace import.');
      continue;
    }
    const imports = ts.isNamespaceImport(names) ? [names] : names.elements;
    for (const item of imports) {
      if (ts.isNamespaceImport(item) || (item.propertyName ?? item.name).text === 'labels') {
        bindings.set(checker.getSymbolAtLocation(item.name), ts.isNamespaceImport(item));
      }
    }
  }

  /** @param {ts.Node} node */
  function visit(node) {
    ts.forEachChild(node, visit);
    if (
      ts.isCallExpression(node) &&
      (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
        (ts.isIdentifier(node.expression) && node.expression.text === 'require'))
    ) {
      const [path] = node.arguments;
      if (!path || !ts.isStringLiteralLike(path) || path.text === './labels.mjs') {
        refuse(node.getStart(), 'Unknown module binding', 'Use a static ES import.');
      }
    }
    if (ts.isExportSpecifier(node) && bindings.has(checker.getExportSpecifierLocalTargetSymbol(node))) {
      return refuse(node.getStart(), 'Re-export', 'Check the downstream callers before migrating.');
    }
    if (!ts.isIdentifier(node)) return;
    const parent = node.parent;
    if (ts.isImportSpecifier(parent) || ts.isNamespaceImport(parent)) return;
    const binding = ts.isShorthandPropertyAssignment(parent)
      ? checker.getShorthandAssignmentValueSymbol(parent)
      : checker.getSymbolAtLocation(node);
    if (!binding || !bindings.has(binding)) return;

    /** @type {ts.Expression} */
    let target = node;
    if (bindings.get(binding)) {
      if (!ts.isPropertyAccessExpression(parent) || parent.expression !== node) {
        return refuse(node.getStart(), 'Indirect namespace use', 'Use the static labels member.');
      }
      if (parent.name.text !== 'labels') return;
      target = parent;
    }
    const call = target.parent;
    if (!ts.isCallExpression(call) || call.expression !== target || call.arguments.some(ts.isSpreadElement)) {
      return refuse(target.getStart(), 'Indirect use', 'Call labels directly with explicit arguments.');
    }
    if (call.arguments.length === 1) return;
    const settings = call.arguments[1];
    if (call.arguments.length !== 2 || !ts.isObjectLiteralExpression(settings)) {
      return refuse(call.getStart(), 'Unknown options', 'Use an inline options object.');
    }
    let quantity;
    for (const field of settings.properties) {
      if (!ts.isPropertyAssignment(field) || !ts.isIdentifier(field.name)) {
        refuse(field.getStart(), 'Indirect option', 'Write the option name and value explicitly.');
      } else if (!keys.includes(field.name.getText())) {
        refuse(
          field.getStart(),
          'No migration rule for ' + field.name.getText(),
          'Check which version supports this option before changing the caller.'
        );
      } else if (quantity) {
        refuse(field.getStart(), 'Conflicting options', 'Keep a single quantity.');
      } else {
        quantity = field.name;
      }
    }
    if (quantity?.text === from) edits.push(quantity);
    else if (quantity) current.push(quantity);
  }
  ts.forEachChild(tree, visit);
  if (edits.length) {
    for (const key of current) {
      refuse(key.getStart(), 'Mixed revisions', 'Separate the calls by revision before migrating.');
    }
  }
  if (unresolved.length) return { source, edits: 0, unresolved };

  // Nested calls can put the first visited key after its parent key.
  for (const key of edits.sort((a, b) => b.pos - a.pos)) {
    source = source.slice(0, key.getStart()) + to + source.slice(key.end);
  }

  return { source, edits: edits.length, unresolved };
}

export { rename as transform };
