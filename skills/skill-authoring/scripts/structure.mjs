import assert from 'node:assert/strict';

/** Identify an empty or redundant opening after the frontmatter. */
export function checkOpening(source) {
  const text = source.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const frontmatter = /^---[ \t]*\n([\s\S]*?)^---[ \t]*(?:\n|$)/m.exec(text);
  if (!frontmatter || text.slice(0, frontmatter.index).trim()) return 'expected YAML frontmatter';

  const body = text
    .slice(frontmatter.index + frontmatter[0].length)
    .replace(/^(?:\s*<!--[\s\S]*?-->)*\s*/, '');
  if (!body) return 'empty skill body';

  const [first, second = ''] = body.split('\n', 2);
  if (/^#{1,6}(?:\s|$)/.test(first) || /^ {0,3}(?:=+|-+)\s*$/.test(second)) {
    return 'open with an instruction or fact; remove the introductory heading';
  }

  const name = /^name:[ \t]*['"]?([\p{L}\p{N}_-]+)['"]?[ \t]*$/mu.exec(frontmatter[1])?.[1];
  const [opening, title] = [first, name ?? ''].map(value =>
    value
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim()
  );
  if (name && opening === title) return 'remove the repeated skill name';
}

const sections = [
  '## Vision',
  '## Problem',
  '## Principles',
  '## Scope',
  '### In scope',
  '### Out of scope',
  '## Success criteria'
];

/** Require a distinct, complete vision for each skill in the same submission. */
export function checkVision(source, path, owners) {
  const text = source.replaceAll('\r\n', '\n').trim();
  if (!/^# \S/.test(text)) assert.fail('Use the skill name as the title.');

  const parts = text.split(/^(#{2,3} .+?) *$/m);
  let start = 1;
  for (const section of sections) {
    const index = parts.indexOf(section, start);
    if (index < 0 || (section !== '## Scope' && !parts[index + 1].trim())) {
      assert.fail('Supply content for ' + section);
    }
    start = index + 2;
  }

  const body = text.slice(text.indexOf('\n')).replace(/\s+/g, ' ').trim();
  if (owners.has(body)) assert.fail('This skill has the same vision as ' + owners.get(body));
  owners.set(body, path);
}
