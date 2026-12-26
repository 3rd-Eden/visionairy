import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { checkVision } from './structure.mjs';

const files = process.argv.slice(2);
const owners = new Map();

if (!files.length || files.includes('--help')) {
  console.error('Usage: node check_vision.mjs SKILL.md [SKILL.md ...]');
  process.exit(files.length ? 0 : 2);
}

for (const file of files) {
  const path = join(dirname(file), 'VISION.md');
  try {
    checkVision(readFileSync(path, 'utf8'), path, owners);
  } catch (error) {
    console.error(path + ': ' + error.message);
    process.exitCode = 1;
  }
}
