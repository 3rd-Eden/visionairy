import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';

const [, , source, config = 'tsconfig.json'] = process.argv;
if (!source) throw new Error('Use node inspect-editor.mjs FILE [TSCONFIG] in the consumer project.');

const file = resolve(source);
const project = resolve(config);
const marker = '/*cursor*/';
const input = readFileSync(file, 'utf8');
const position = input.indexOf(marker);
if (position < 0 || position !== input.lastIndexOf(marker)) {
  throw new Error('Put one /*cursor*/ at the completion point in the probe file.');
}

const ts = createRequire(project)('typescript');
if (typeof ts.createLanguageService !== 'function') {
  throw new Error('Use a TypeScript installation with the JavaScript language service API.');
}
const message = d => 'TS' + d.code + ' ' + ts.flattenDiagnosticMessageText(d.messageText, '\n');
const parsed = ts.getParsedCommandLineOfConfigFile(project, {}, {
  ...ts.sys,
  onUnRecoverableConfigFileDiagnostic(d) { throw new Error(message(d)); },
});
if (parsed.errors.length) throw new Error(parsed.errors.map(message).join('\n'));
if (!parsed.fileNames.includes(file)) throw new Error('The project must include the probe file.');

const service = ts.createLanguageService({
  ...ts.sys,
  getCompilationSettings: () => parsed.options,
  getCurrentDirectory: () => dirname(project),
  getDefaultLibFileName: ts.getDefaultLibFilePath,
  getScriptFileNames: () => parsed.fileNames,
  getScriptVersion: () => '0',
  getScriptSnapshot(name) {
    const text = name === file ? input.replace(marker, '') : ts.sys.readFile(name);
    if (text !== undefined) return ts.ScriptSnapshot.fromString(text);
  },
});
const completions = service.getCompletionsAtPosition(file, position, {});
const hover = service.getQuickInfoAtPosition(file, position);
const diagnostics = [
  ...service.getCompilerOptionsDiagnostics(),
  ...service.getSyntacticDiagnostics(file),
  ...service.getSemanticDiagnostics(file),
];
console.log(JSON.stringify({
  typescript: ts.version, file, project, position,
  completions: completions?.entries.map(entry => entry.name) ?? [],
  hover: hover ? ts.displayPartsToString(hover.displayParts) : null,
  documentation: hover ? ts.displayPartsToString(hover.documentation) : null,
  diagnostics: diagnostics.map(d => ({ start: d.start, message: message(d) })),
}, null, 2));
service.dispose();
