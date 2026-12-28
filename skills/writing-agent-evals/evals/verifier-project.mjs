// The verifier image has Node and no installed packages. Use one private file
// for the CLI and the checks. The compressed CLI alone exceeds the stdin limit.
import { globSync, mkdtempDisposableSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { gzipSync } from 'node:zlib';
import { buildSync } from 'esbuild';

const modules = join(import.meta.dirname, '../../../node_modules');
const outdir = join(import.meta.dirname, 'project');
const { outputFiles } = buildSync({
  entryPoints: {
    'node_modules/acp-evals/cli': join(modules, 'acp-evals/cli.mjs'),
    'node_modules/acp-evals/index': 'acp-evals',
    'node_modules/acp-evals/scorers': 'acp-evals/scorers',
    'node_modules/acp-evals/testing': 'acp-evals/testing',
    'check-suite': './check-suite.mjs',
    'check-scores': './check-scores.mjs'
  },
  absWorkingDir: import.meta.dirname,
  outdir,
  target: 'node24',
  platform: 'node',
  mainFields: ['module', 'main'],
  format: 'esm',
  splitting: true,
  minify: true,
  bundle: true,
  write: false,
  external: ['tsx/*'],
  banner: {
    js: "import { createRequire } from 'node:module'; const __dirname=import.meta.dirname, __filename=import.meta.filename, require=createRequire(import.meta.url);"
  }
});

const files = Object.fromEntries(outputFiles.map(file => [relative(outdir, file.path), file.text]));
files['package.json'] = '{"type":"module"}';
files['node_modules/acp-evals/package.json'] = JSON.stringify({
  type: 'module',
  exports: { '.': './index.js', './scorers': './scorers.js', './testing': './testing.js' }
});
// tsx registers loaders by URL relative to its own modules.
const loaders = [
  'tsx/package.json',
  'tsx/dist/**/*.{cjs,mjs}',
  'esbuild/package.json',
  'esbuild/lib/main.js'
];
for (const name of globSync(loaders, { cwd: modules }))
  files['node_modules/' + name] = readFileSync(join(modules, name), 'utf8');

const scratch = mkdtempDisposableSync(join(tmpdir(), 'acp-verifier-'));
process.once('exit', () => scratch.remove());
const hidden = join(scratch.path, 'project.gz');
writeFileSync(hidden, gzipSync(JSON.stringify(files), { level: 1 }));

export const request = {
  base: 'final',
  hidden,
  timeoutMs: 12000,
  stdin: readFileSync(join(import.meta.dirname, 'run-verifier.mjs'), 'utf8')
};
