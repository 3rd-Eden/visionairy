import assert from 'node:assert/strict';
import { parse, stringify, YAMLParseError } from 'yaml';

const portableFields = new Set([
  'name',
  'description',
  'license',
  'compatibility',
  'metadata',
  'allowed-tools'
]);

/** Read the fields and instructions common to source and installed skills. */
export function readSkill(text, directory) {
  const header = /^---[ \t]*\r?\n([\s\S]*?)^---[ \t]*(?:\r?\n|$)/m.exec(text);
  if (!header || header.index !== 0) assert.fail('Start the file with a delimited YAML frontmatter block');
  let fields;
  try {
    fields = parse(header[1], { mapAsMap: true });
  } catch (error) {
    if (!(error instanceof YAMLParseError)) throw error;
    assert.fail('Invalid YAML: ' + error.message);
  }
  if (!(fields instanceof Map)) assert.fail('Expected a YAML mapping');

  const rawName = fields.get('name');
  const name = typeof rawName === 'string' ? rawName.normalize('NFKC') : '';
  if (
    [...name].length > 64 ||
    name !== name.toLowerCase() ||
    !/^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u.test(name)
  ) {
    assert.fail('name must contain 1–64 lowercase letters, digits or single internal hyphens');
  }
  if (name !== directory.normalize('NFKC')) assert.fail('name must match its parent directory');
  const description = fields.get('description');
  if (typeof description !== 'string' || !description.trim() || [...description].length > 1024) {
    assert.fail('description must contain 1–1024 characters of text');
  }

  return { fields, name, description, body: text.slice(header[0].length) };
}

/** Check the source or portable fields against the installed directory name. */
export function frontmatter(text, directory, { plugin, portable, 'emit-portable': emitPortable } = {}) {
  const { fields, name, description, body } = readSkill(text, directory);
  if (plugin !== undefined && [...`${plugin}:${name}`].length > 64) {
    assert.fail(`${plugin}:${name} exceeds the 64-character limit for OpenAI plugin submissions`);
  }
  for (const [key, value] of fields) {
    if (key === 'when_to_use' && !portable) continue;
    if (!portableFields.has(key)) assert.fail('Field outside the portable specification: ' + String(key));
    if (key === 'metadata') {
      if (
        !(value instanceof Map) ||
        [...value].some(([k, v]) => typeof k !== 'string' || typeof v !== 'string')
      ) {
        assert.fail('metadata must map strings to strings');
      }
    } else if (typeof value !== 'string') assert.fail(key + ' must be a string');
    if (key === 'compatibility' && [...value].length > 500)
      assert.fail('compatibility exceeds 500 characters');
  }
  if (portable) return;

  const trigger = fields.get('when_to_use');
  if (typeof trigger !== 'string' || !trigger.trim()) {
    assert.fail(
      'when_to_use must be a nonempty top-level string with an example request or explicit invocation'
    );
  }
  const [usage, summary] = [trigger, description].map(value =>
    value.trim().replace(/\s+/gu, ' ').toLowerCase()
  );
  if (usage === summary) assert.fail('when_to_use must add information to description');

  if (emitPortable) {
    const listing = description.trim() + ' ' + trigger.trim();
    if ([...listing].length > 1024)
      assert.fail('Shorten description and when_to_use to fit the 1024-character portable description');
    fields.set('description', listing);
    fields.delete('when_to_use');
    const yaml = stringify(fields, { compat: 'yaml-1.1', lineWidth: 0 });

    return '---\n' + yaml + '---\n' + body;
  }

  return Object.fromEntries(fields);
}
