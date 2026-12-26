import { readFileSync } from 'node:fs';
import { checkOpening } from './structure.mjs';

const paths = process.argv.slice(2);
if (!paths.length || paths.includes('--help')) {
  console.error('Usage: node check_opening.mjs SKILL.md [SKILL.md ...]');
  process.exit(paths.length ? 0 : 2);
}
for (const path of paths) {
  try {
    const error = checkOpening(readFileSync(path, 'utf8'));
    if (error) throw new Error(error);
  } catch (error) {
    console.error(`${path}: ${error.message}`);
    process.exitCode = 1;
  }
}
