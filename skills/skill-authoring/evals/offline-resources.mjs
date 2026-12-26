import { buildSync } from 'esbuild';
import { join, resolve } from 'node:path';
import { author } from './inputs.mjs';

// The isolated project has no npm cache or parent node_modules.
const checker = 'scripts/check_frontmatter.mjs';
const bundle = buildSync({
  entryPoints: [resolve(import.meta.dirname, author, '..', checker)],
  write: false,
  platform: 'node',
  bundle: true,
  format: 'esm',
  minify: true,
  banner: { js: "import {createRequire} from 'node:module'; const require=createRequire(import.meta.url);" },
  nodePaths: [join(import.meta.dirname, '../../../node_modules')]
});
export const offlineResources = [
  'references',
  'scripts/check_opening.mjs',
  'scripts/check_vision.mjs',
  'scripts/check_scope.mjs',
  'scripts/structure.mjs',
  'scripts/package.json',
  { path: checker, text: bundle.outputFiles[0].text }
];
