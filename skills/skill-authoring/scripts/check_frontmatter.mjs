import { readFileSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { parse, stringify } from 'yaml';

const portableFields = new Set(['name', 'description', 'license', 'compatibility', 'metadata', 'allowed-tools']);

function check(path, { plugin, portable, 'emit-portable': emitPortable }) {
  const text = readFileSync(path, 'utf8');
  const header = /^---[ \t]*\r?\n([\s\S]*?)^---[ \t]*(?:\r?\n|$)/m.exec(text);
  if (!header || header.index !== 0) throw new Error('Start the file with a delimited YAML frontmatter block');
  let fields;
  try {
    fields = parse(header[1], { mapAsMap: true });
  } catch (error) {
    throw new Error('Invalid YAML: ' + error.message);
  }
  if (!(fields instanceof Map)) throw new Error('Expected a YAML mapping');

  const rawName = fields.get('name');
  const name = typeof rawName === 'string' ? rawName.normalize('NFKC') : '';
  if ([...name].length > 64 || name !== name.toLowerCase() || !/^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u.test(name)) {
    throw new Error('name must contain 1–64 lowercase letters, digits or single internal hyphens');
  }
  if (name !== basename(dirname(resolve(path))).normalize('NFKC')) throw new Error('name must match its parent directory');
  if (plugin !== undefined && [...`${plugin}:${name}`].length > 64) {
    throw new Error(`${plugin}:${name} exceeds the 64-character limit for OpenAI plugin submissions`);
  }

  const description = fields.get('description');
  if (typeof description !== 'string' || !description.trim() || [...description].length > 1024) {
    throw new Error('description must contain 1–1024 characters of text');
  }
  for (const [key, value] of fields) {
    if (key === 'when_to_use' && !portable) continue;
    if (!portableFields.has(key)) throw new Error('Field outside the portable specification: ' + String(key));
    if (key === 'metadata') {
      if (!(value instanceof Map) || [...value].some(([k, v]) => typeof k !== 'string' || typeof v !== 'string')) {
        throw new Error('metadata must map strings to strings');
      }
    } else if (typeof value !== 'string') throw new Error(key + ' must be a string');
    if (key === 'compatibility' && [...value].length > 500) throw new Error('compatibility exceeds 500 characters');
  }
  if (portable) return;

  const trigger = fields.get('when_to_use');
  if (typeof trigger !== 'string' || !trigger.trim()) {
    throw new Error('when_to_use must be a nonempty top-level string with an example request or explicit invocation');
  }
  const normalize = value => value.trim().replace(/\s+/gu, ' ').toLowerCase();
  if (normalize(trigger) === normalize(description)) throw new Error('when_to_use must add information to description');

  if (emitPortable) {
    const listing = description.trim() + ' ' + trigger.trim();
    if ([...listing].length > 1024) throw new Error('Shorten description and when_to_use to fit the 1024-character portable description');
    fields.set('description', listing);
    fields.delete('when_to_use');
    const yaml = stringify(fields, { compat: 'yaml-1.1', lineWidth: 0 });
    process.stdout.write('---\n' + yaml + '---\n' + text.slice(header[0].length));
  }
}

const { values, positionals } = parseArgs({
  options: { plugin: { type: 'string' }, portable: { type: 'boolean' }, 'emit-portable': { type: 'boolean' }, help: { type: 'boolean' } }, allowPositionals: true,
});
if (values.help || !positionals.length || values.plugin?.trim() === '' || (values['emit-portable'] && (values.portable || positionals.length !== 1))) {
  console.error('Usage: node check_frontmatter.mjs [--plugin NAME] [--portable] SKILL.md [SKILL.md ...]\n       node check_frontmatter.mjs [--plugin NAME] --emit-portable SKILL.md\n--plugin checks the length of NAME:skill-name. --portable checks strict-spec exports. --emit-portable writes one export to stdout.');
  process.exit(values.help ? 0 : 2);
}
for (const path of positionals) {
  try {
    check(path, values);
  } catch (error) {
    console.error(path + ': ' + error.message);
    process.exitCode = 1;
  }
}
