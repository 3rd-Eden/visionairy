import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';

const exec = promisify(execFile);
const { stdout: version } = await exec('claude', ['--version']);
const root = await mkdtemp(join(tmpdir(), 'claude-skill-listing-'));
const skill = join(root, '.claude/skills/catalog-calibration');
const [description, trigger, body, prompt] = Array.from({ length: 4 }, () => randomBytes(12).toString('hex'));
let listing;
const server = createServer(async (request, response) => {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  const text = Buffer.concat(chunks).toString();
  if (request.url?.split('?')[0] === '/v1/messages' && text.includes(prompt) && !listing) {
    listing = { description: text.includes(description), when_to_use: text.includes(trigger), body: text.includes(body) };
  }
  // The outgoing request is the observation. No model reply is needed.
  response.writeHead(400, { 'content-type': 'application/json' });
  response.end(JSON.stringify({ type: 'error', error: { type: 'invalid_request_error', message: 'End of listing trial' } }));
});

try {
  await mkdir(skill, { recursive: true });
  await writeFile(join(skill, 'SKILL.md'), [
    '---', 'name: catalog-calibration', 'description: Calibrate register ' + description + '.',
    'when_to_use: Use for a request with ticket ' + trigger + '.', '---', 'Verification stamp ' + body + '.', '',
  ].join('\n'));
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
  try {
    await exec('claude', ['-p', '--model', 'sonnet', '--setting-sources', 'project', '--no-session-persistence', prompt], {
      cwd: root, timeout: 45_000,
      env: {
        PATH: process.env.PATH, HOME: process.env.HOME, CLAUDE_CONFIG_DIR: join(root, 'config'),
        ANTHROPIC_API_KEY: 'local-listing-test', ANTHROPIC_BASE_URL: 'http://127.0.0.1:' + server.address().port,
        CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '1',
      },
    });
  } catch (error) {
    if (!listing) throw error;
  }
  console.log(JSON.stringify({ version: version.trim(), listing }));
  assert.deepEqual(listing, { description: true, when_to_use: true, body: false });
} finally {
  server.close();
  await rm(root, { recursive: true, force: true });
}
