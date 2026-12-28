import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdir, mkdtempDisposable, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { promisify } from 'node:util';
import { inputsFor, render } from '../../agent-setup/scripts/renderer.mjs';
import suite from './cases.acp-evals.mjs';
import config from './seeded/acp-evals.config.mjs';

// Inspect the prompt locally. Do not copy a login, open a saved conversation or start a model.
const run = promisify(execFile);
const source = await readFile(new URL('../SKILL.md', import.meta.url), 'utf8');
const description = source.match(/^description: (.+)$/m)[1];
const installed = '.agents/skills/project-marketing/SKILL.md';
const examples = suite.scenarios.filter(task => task.options.id.startsWith('example-'));
const modes = [
  { name: 'default' },
  { name: 'descriptions', omit: false },
  { name: 'names', omit: true },
  { name: 'names and project instructions', omit: true, routed: true }
];

for (const { model } of Object.values(config.agents)) {
  for (const { name, omit, routed } of modes) {
    let visible = 0;
    for (const {
      options: { id, fixtures },
      prompt
    } of examples) {
      await using trial = await mkdtempDisposable(join(tmpdir(), 'catalog-'));
      const cwd = join(trial.path, 'project');
      const home = join(trial.path, 'home');
      const env = { PATH: process.env.PATH, HOME: home, CODEX_HOME: home, TMPDIR: trial.path };
      if (process.env.CODEX_PATH) env.CODEX_PATH = process.env.CODEX_PATH;
      await mkdir(home);
      const settings = ['web_search = "disabled"', '[features]', 'apps = false', 'multi_agent = false'];
      if (omit !== undefined) settings.push('omit_skill_descriptions = ' + omit);
      await writeFile(join(home, 'config.toml'), settings.join('\n') + '\n');
      for (const [path, { text }] of Object.entries({ ...fixtures, [installed]: { text: source } })) {
        await mkdir(dirname(join(cwd, path)), { recursive: true });
        await writeFile(join(cwd, path), text);
      }
      const { generated } = render(inputsFor(cwd));
      if (routed) await writeFile(join(cwd, 'AGENTS.md'), generated);
      const args = ['cli', 'debug', 'prompt-input', '-c', 'model=' + JSON.stringify(model), prompt];
      const { stdout } = await run('codex-acp', args, { cwd, env, timeout: 30000 });
      const messages = JSON.parse(stdout).flatMap(item => item.content?.map(part => part.text) ?? []);
      const rows = messages
        .join('\n')
        .split('\n')
        .filter(line => line.startsWith('- project-marketing:'));
      assert.equal(rows.length, 1, id);
      assert.match(rows[0], /project-marketing\/SKILL\.md/, id);
      const shown = rows[0].includes(description);
      if (shown) visible++;
      if (omit !== undefined) assert.equal(shown, !omit, id);
      assert.equal(
        messages.some(text => text?.includes(generated.trim())),
        Boolean(routed),
        id
      );
      assert.ok(messages.includes(prompt), id);
    }
    console.log(model, name, examples.length, 'prompts,', visible, 'with the description');
  }
}
