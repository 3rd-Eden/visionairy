import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { readdir, readFile, stat } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { promisify } from 'node:util';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const json = async (path) => JSON.parse(await readFile(join(root, path), 'utf8'));
const skills = (await readdir(join(root, 'skills'), { withFileTypes: true }))
  .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'));
const skillNames = [];

for (const skill of skills) {
  const file = join(root, 'skills', skill.name, 'SKILL.md');
  if ((await stat(file).catch(() => null))?.isFile()) skillNames.push(skill.name);
}

test('each installable skill has its own vision', async function visions() {
  const checker = join(root, 'skills/skill-authoring/scripts/check_vision.mjs');
  const entries = skillNames.map(name => join(root, 'skills', name, 'SKILL.md'));
  await promisify(execFile)(process.execPath, [checker, ...entries]);
});

test('each skill name fits the OpenAI plugin namespace', async function names() {
  const plugin = await json('.codex-plugin/plugin.json');
  const checker = join(root, 'skills/skill-authoring/scripts/check_frontmatter.mjs');
  const entries = skillNames.map(name => join(root, 'skills', name, 'SKILL.md'));
  await promisify(execFile)(process.execPath, [checker, '--plugin', plugin.name, ...entries]);
});

test('marketplaces point to the shared skill collection', async () => {
  assert.ok(skillNames.length > 0);
  const claude = await json('.claude-plugin/marketplace.json');
  const codex = await json('.agents/plugins/marketplace.json');
  const grok = await json('.grok-plugin/marketplace.json');

  for (const marketplace of [claude, codex, grok]) {
    assert.equal(marketplace.name, 'visionairy-plugins');
    assert.equal(marketplace.plugins.length, 1);
    assert.equal(marketplace.plugins[0].name, 'visionairy');
  }

  assert.equal(resolve(root, claude.plugins[0].source), root);
  assert.equal(codex.plugins[0].source.source, 'local');
  assert.equal(resolve(root, codex.plugins[0].source.path), root);
  assert.equal(grok.plugins[0].source.type, 'local');
  assert.equal(resolve(root, grok.plugins[0].source.path), join(root, 'skills'));
});

test('plugin and APM manifests share the package identity and version', async () => {
  const pkg = await json('package.json');
  const claude = await json('.claude-plugin/plugin.json');
  const codex = await json('.codex-plugin/plugin.json');
  const grok = await json('skills/.grok-plugin/plugin.json');
  const apm = await readFile(join(root, 'apm.yml'), 'utf8');

  for (const plugin of [claude, codex, grok]) {
    assert.equal(plugin.name, 'visionairy');
    assert.equal(plugin.version, pkg.version);
  }
  assert.match(apm, /^name: visionairy$/m);
  assert.ok(apm.split('\n').includes(`version: ${pkg.version}`));
  assert.equal(resolve(root, codex.skills), join(root, 'skills'));
  assert.equal(resolve(root, 'skills', grok.skills), join(root, 'skills'));
});
