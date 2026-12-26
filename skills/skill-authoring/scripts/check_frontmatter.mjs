import { readFileSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { frontmatter } from './frontmatter.mjs';

const { values, positionals } = parseArgs({
  options: {
    plugin: { type: 'string' },
    portable: { type: 'boolean' },
    'emit-portable': { type: 'boolean' },
    help: { type: 'boolean' }
  },
  allowPositionals: true
});
if (
  values.help ||
  !positionals.length ||
  values.plugin?.trim() === '' ||
  (values['emit-portable'] && (values.portable || positionals.length !== 1))
) {
  console.error(
    'Usage: node check_frontmatter.mjs [--plugin NAME] [--portable] SKILL.md [SKILL.md ...]\n       node check_frontmatter.mjs [--plugin NAME] --emit-portable SKILL.md\n--plugin checks the length of NAME:skill-name. --portable checks strict-spec exports. --emit-portable writes one export to stdout.'
  );
  process.exit(values.help ? 0 : 2);
}
for (const path of positionals) {
  try {
    const result = frontmatter(readFileSync(path, 'utf8'), basename(dirname(resolve(path))), values);
    if (values['emit-portable']) process.stdout.write(result);
  } catch (error) {
    console.error(path + ': ' + error.message);
    process.exitCode = 1;
  }
}
