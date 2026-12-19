import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const sections = [
  '## Vision',
  '## Problem',
  '## Principles',
  '## Scope',
  '### In scope',
  '### Out of scope',
  '## Success criteria'
];
const files = process.argv.slice(2);
const owners = new Map();

if (!files.length || files.includes('--help')) {
  console.error('Usage: node check_vision.mjs SKILL.md [SKILL.md ...]');
  process.exit(files.length ? 0 : 2);
}

for (const file of files) {
  const path = join(dirname(file), 'VISION.md');
  try {
    const text = readFileSync(path, 'utf8').replaceAll('\r\n', '\n').trim();
    if (!/^# \S/.test(text)) throw new Error('Use the skill name as the title.');

    const parts = text.split(/^(#{2,3} .+?) *$/m);
    let start = 1;
    for (const section of sections) {
      const index = parts.indexOf(section, start);
      if (index < 0 || (section !== '## Scope' && !parts[index + 1].trim())) {
        throw new Error('Supply content for ' + section);
      }
      start = index + 2;
    }

    const body = text.slice(text.indexOf('\n')).replace(/\s+/g, ' ').trim();
    if (owners.has(body)) throw new Error('This skill has the same vision as ' + owners.get(body));
    owners.set(body, path);
  } catch (error) {
    console.error(path + ': ' + error.message);
    process.exitCode = 1;
  }
}
