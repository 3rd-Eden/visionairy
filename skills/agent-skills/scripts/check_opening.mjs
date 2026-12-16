import { readFileSync } from 'node:fs';

function checkOpening(path) {
  const text = readFileSync(path, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const frontmatter = /^---[ \t]*\n([\s\S]*?)^---[ \t]*(?:\n|$)/m.exec(text);
  if (!frontmatter || text.slice(0, frontmatter.index).trim()) return 'expected YAML frontmatter';

  const body = text.slice(frontmatter.index + frontmatter[0].length)
    .replace(/^(?:\s*<!--[\s\S]*?-->)*\s*/, '');
  if (!body) return 'empty skill body';

  const [first, second = ''] = body.split('\n', 2);
  if (/^#{1,6}(?:\s|$)/.test(first) || /^ {0,3}(?:=+|-+)\s*$/.test(second)) {
    return 'open with an instruction or fact; remove the introductory heading';
  }

  const name = /^name:[ \t]*['"]?([\p{L}\p{N}_-]+)['"]?[ \t]*$/mu.exec(frontmatter[1])?.[1];
  const words = value => value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  if (name && words(first) === words(name)) return 'remove the repeated skill name';
}

const paths = process.argv.slice(2);
if (!paths.length || paths.includes('--help')) {
  console.error('Usage: node check_opening.mjs SKILL.md [SKILL.md ...]');
  process.exit(paths.length ? 0 : 2);
}
for (const path of paths) {
  try {
    const error = checkOpening(path);
    if (error) throw new Error(error);
  } catch (error) {
    console.error(`${path}: ${error.message}`);
    process.exitCode = 1;
  }
}
