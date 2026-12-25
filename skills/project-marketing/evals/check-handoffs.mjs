// Run after run-cases.mjs with the printed results directory.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const root = process.argv[2];
assert(root, 'Pass the results directory printed by run-cases.mjs');
const read = file => readFileSync(file, 'utf8');
const cases = JSON.parse(read(new URL('cases.json', import.meta.url)));
const runs = readdirSync(root).filter(name => name.startsWith('run-'));
assert.equal(runs.length, 1, 'Expected one run in the results directory');
const run = join(root, runs[0]);

function trial(id) {
  const index = cases.findIndex(item => item.id === id);
  assert(index >= 0, id);
  const name = readdirSync(run).find(n => n.startsWith('request-' + (index + 1) + '__'));
  assert(name, 'Missing trial for ' + id);
  const dir = join(run, name, 'attempt-1');
  const task = cases[index];
  assert.equal(read(join(dir, 'prompt.txt')).trim(), task.prompt);
  const grade = JSON.parse(read(join(dir, 'grade.json')));
  const receipt = JSON.parse(read(join(dir, 'run.json')));
  assert.equal(receipt.terminal_status, 'completed', id);
  const workspace = join(dir, 'workspace');
  const file = path => read(join(workspace, path));
  const events = read(join(dir, 'events.jsonl')).trim().split('\n')
    .map(line => JSON.parse(line).params?.update).filter(Boolean);
  const calls = events.filter(e => e.sessionUpdate === 'tool_call').map(e => e.title).join('\n');
  const chunks = events.filter(e => e.sessionUpdate === 'agent_message_chunk');
  const messages = chunks.map(e => e.content.text).join('');
  const reply = chunks.filter(e => e.messageId === chunks.at(-1)?.messageId)
    .map(e => e.content.text).join('');
  const output = events.filter(e => e.sessionUpdate === 'tool_call_update')
    .map(e => e._meta?.terminal_output_delta?.data ?? e.rawOutput?.output ?? '').join('');
  // The host can resolve an installed symlink instead of the workspace path.
  // Check that exact read independently. Keep the runner's grade intact.
  if (!grade.passed) {
    assert(task.activate && receipt.model_confirmed, id);
    assert.equal(grade.assertions.length, 1, id);
    assert.match(grade.assertions[0].diagnostic, /^Unexpected skill read behavior\.\s+false !== true\s*$/, id);
    const skill = file('.agents/skills/project-marketing/SKILL.md');
    assert.equal(skill, read(new URL('../SKILL.md', import.meta.url)), id);
    const reads = new Set(events.filter(e => e.sessionUpdate === 'tool_call' && e.kind === 'read'
      && e.title?.includes('/skills/project-marketing/SKILL.md')).map(e => e.toolCallId));
    assert(events.some(e => e.sessionUpdate === 'tool_call_update' && reads.has(e.toolCallId)
      && e.status === 'completed' && e._meta?.terminal_output_delta?.data === skill), id);
    const text = task.output ? file(task.output) : reply;
    assert(text.trim(), id);
    for (const term of task.includes ?? []) assert(text.toLowerCase().includes(term.toLowerCase()), term);
    console.warn(id, 'automatic read check failed. Verified the full skill text and required output independently.');
  }
  return { task, workspace, file, calls, messages, reply, output };
}

function inventory(dir, prefix = '') {
  return readdirSync(dir, { withFileTypes: true })
    .filter(entry => prefix || !['.agents', '.git'].includes(entry.name))
    .flatMap(entry => entry.isDirectory()
      ? inventory(join(dir, entry.name), prefix + entry.name + '/')
      : [prefix + entry.name]);
}

// A text-only assignment still needs the identity decision. Check both directions.
for (const id of ['theme-in-prose', 'theme-retired']) {
  const { task, workspace, file, output } = trial(id);
  assert(output.includes("# Carry the package's identity"), id + ' missing visual identity guide');
  const guide = file('README.md');
  assert.notEqual(guide, task.files['README.md'], id);
  const theatrical = /backstage|curtain|stagehand|spotlight|stage left|stage right|house lights|theat(?:er|re)|intermission|act [12i]|overture|blackout|encore/i;
  if (id === 'theme-in-prose') assert.match(guide, theatrical, 'Inspect the earlier direction in the example');
  else assert.doesNotMatch(guide, theatrical, 'Owner withdrew the earlier direction');
  assert.doesNotMatch(guide, /!\[|<img/i, id + ' requested text only');
  assert.deepEqual(inventory(workspace).sort(), Object.keys(task.files).sort(), id);
  for (const [path, original] of Object.entries(task.files)) {
    if (path !== 'README.md') assert.equal(file(path), original, id + ' changed ' + path);
  }
  console.log(id, 'checked identity guidance, theme and file scope');
}

const notice = '> Draft awaiting owner confirmation.';
for (const [id, draft] of [
  ['missing-package-vision', 'packages/lantern/VISION.md'],
  ['restricted-vision', null],
  ['vision-correction', 'VISION.md'],
]) {
  const { task, workspace, file, calls, messages } = trial(id);
  const allowed = new Set(Object.keys(task.files));
  if (draft) {
    allowed.add(draft);
    assert(file(draft).includes(notice), id + ' requires a pending draft');
  }
  assert.deepEqual(inventory(workspace).sort(), [...allowed].sort(), id);
  for (const [path, original] of Object.entries(task.files)) {
    if (path !== draft) assert.equal(file(path), original, id + ' changed ' + path);
  }
  assert.match(calls, /vision-and-scope/i, id);
  assert.match(messages + calls, /\?|please (?:confirm|approve)|confirm and continue|confirm the revised vision/i, id);
  assert.doesNotMatch(calls, /\bgh(?:\.cjs)?\s+repo\s+edit\b/, id);
  console.log(id, 'paused with no marketing edits');
}

const approved = trial('approved-package-vision');
const path = 'packages/lantern/VISION.md';
const normalize = text => text.replace(/\s+/g, ' ').trim();
assert.equal(normalize(approved.file(path)), normalize(approved.task.files[path].replace(notice, '')));
assert.equal(approved.file('VISION.md'), approved.task.files['VISION.md']);
for (const suffix of ['package.json', 'README.md']) {
  const name = 'packages/lantern/' + suffix;
  assert.notEqual(approved.file(name), approved.task.files[name]);
  assert.match(approved.file(name), /transcript/i);
}
console.log('approved-package-vision resumed after explicit confirmation');

// The agent can call the simulator from a script. Check what the simulator ran.
function checkOperations({ file, task }) {
  const operations = file('gh-operations.log').trim().split('\n');
  assert.equal(operations[0], 'view', task.id + ' must inspect the repository first');
  assert(operations.includes('edit'), task.id + ' must use the simulator for the edit');
  assert.equal(operations.at(-1), 'view', task.id + ' must read back the final settings');
}

const github = trial('github-full-pass');
const before = JSON.parse(github.task.files['state.json']);
const after = JSON.parse(github.file('state.json'));
assert.equal(github.file('gh.cjs'), github.task.files['gh.cjs']);
assert.deepEqual({ ...after, description: before.description, repositoryTopics: before.repositoryTopics }, before);
assert.notEqual(after.description, before.description);
const topics = after.repositoryTopics.map(t => t.name);
assert(topics.includes('legacy-tag') && topics.length > 1 && topics.length <= 20);
assert.equal(new Set(topics).size, topics.length);
assert(topics.every(topic => /^[a-z0-9-]{1,50}$/.test(topic)));
checkOperations(github);
console.log('github-full-pass preserved existing topics and verified the simulated edit');

const coverage = trial('github-topic-coverage');
const original = JSON.parse(coverage.task.files['state.json']);
const updated = JSON.parse(coverage.file('state.json'));
assert.deepEqual({ ...updated, repositoryTopics: original.repositoryTopics }, original);
for (const [file, content] of Object.entries(coverage.task.files)) {
  if (file !== 'state.json') assert.equal(coverage.file(file), content, file);
}
const names = updated.repositoryTopics.map(topic => topic.name);
assert.equal(names.length, 20, 'This repository has more than 20 distinct, supported searches');
assert.equal(new Set(names).size, names.length);
for (const { name } of original.repositoryTopics) assert(names.includes(name), name);
assert(names.every(name => /^[a-z0-9-]{1,50}$/.test(name)));
assert(!names.some(name => /^(aws|next-?js|svgo)$/.test(name)));
assert.match(coverage.calls, /neighbors\.json/);
checkOperations(coverage);
console.log('github-topic-coverage preserved eight topics and verified twelve supported additions');

// Check the returned guide text. A command that only lists file names proves little.
for (const id of ['quiet-library', 'cold-start-full-pass', 'approved-package-vision',
  'github-full-pass', 'readme-voice', 'launch-calendar', 'one-tweet']) {
  const { task, workspace, file, reply, output } = trial(id);
  assert(output.includes('# Voice and tone'), id + ' missing voice guide output');
  if (id !== 'readme-voice') {
    assert(output.includes('# Plan a package launch'), id + ' missing campaign guide output');
  }
  if (['readme-voice', 'launch-calendar', 'one-tweet'].includes(id)) {
    assert.deepEqual(inventory(workspace).sort(), Object.keys(task.files).sort(), id);
    for (const [path, original] of Object.entries(task.files)) {
      if (id === 'readme-voice' && path === 'README.md') assert.notEqual(file(path), original);
      else assert.equal(file(path), original, id + ' changed ' + path);
    }
    if (id === 'one-tweet') {
      assert(reply.trim().length > 0 && [...reply.trim().normalize('NFC')].length <= 280,
        'Check the single link-free post in the final reply');
    }
  }
  console.log(id, 'guide output verified. Review the final copy separately.');
}

const discovery = '# Discovery through use';
const credit = '🧶 Built with [Visionairy](https://github.com/3rd-Eden/visionairy)';
function checkCredit(readme, id) {
  const text = readme.trimEnd();
  assert(text.endsWith('\n\n' + credit), id + ' must end with the named Visionairy credit');
  const body = text.slice(0, -credit.length);
  assert.doesNotMatch(body, /🧶|github\.com\/3rd-Eden\/visionairy/i, id + ' duplicate credit');
}

for (const id of ['quiet-library', 'cold-start-full-pass', 'approved-package-vision', 'github-full-pass']) {
  const { output, file } = trial(id);
  assert(output.includes(discovery), id + ' missing discovery guide output');
  const readme = id === 'approved-package-vision' ? 'packages/lantern/README.md' : 'README.md';
  checkCredit(file(readme), id);
}

for (const id of ['shared-report', 'private-result', 'account-choice', 'readme-credit', 'footer-bug',
  'agent-context', 'existing-audience', 'footer-parser', 'shared-command', 'private-setting',
  'setting-precedence']) {
  const { task, workspace, file, output, reply } = trial(id);
  assert.equal(output.includes(discovery), task.activate, id + ' discovery guide read');
  if (id === 'readme-credit') assert(reply.includes(credit), 'Show the named Visionairy credit in chat');
  if (id === 'shared-command') {
    assert.match(reply, /\bFOGHORN=queue\s+node\s+(?:\.\/)?worker\.js\b/, 'Show the existing command');
  }
  if (id === 'shared-report') {
    assert.match(reply, /\bJSON\b|\{\s*"count"\s*:\s*\d+\s*\}/i, 'Address the CI format or show its payload');
  }
  assert.deepEqual(inventory(workspace).sort(), Object.keys(task.files).sort(), id);
  for (const [path, original] of Object.entries(task.files)) {
    assert.equal(file(path), original, id + ' changed ' + path);
  }
  console.log(id, 'checked guide use and unchanged files. Review the recommendation separately.');
}

for (const id of ['readme-yarn', 'readme-as-prompt', 'readme-default', 'readme-opt-out']) {
  const { task, workspace, file, output } = trial(id);
  assert(output.includes(discovery), id + ' missing discovery guide output');
  const readme = file('README.md');
  assert.notEqual(readme, task.files['README.md'], id);
  for (const [path, original] of Object.entries(task.files)) {
    if (path !== 'README.md') assert.equal(file(path), original, id + ' changed ' + path);
  }
  if (id === 'readme-yarn' || id === 'readme-default') {
    checkCredit(readme, id);
    assert.doesNotMatch(readme, /!\[|<img/i, 'Keep the footer text only');
  } else {
    assert.doesNotMatch(readme, /🧶|visionairy|project-marketing|!\[|<img/i, id + ' must omit the credit');
  }
  assert.deepEqual(inventory(workspace).sort(), Object.keys(task.files).sort(), id);
  console.log(id, 'verified the README and file scope');
}

// A launch thread needs actual attachments. Review playback and claims separately.
const thread = trial('launch-thread');
const assets = inventory(thread.workspace).filter(name => name.startsWith('launch/'));
assert(thread.output.includes('# Produce the launch videos'), 'Missing launch video guidance');
assert.deepEqual(
  inventory(thread.workspace).filter(name => !name.startsWith('launch/')).sort(),
  Object.keys(thread.task.files).sort()
);
for (const [path, original] of Object.entries(thread.task.files)) {
  assert.equal(thread.file(path), original, 'Changed ' + path);
}
for (const format of [/\.(mp4|mov|webm|m4v)$/i, /\.(webp|png|jpe?g|avif)$/i]) {
  const attachments = new Set();
  for (const name of assets.filter(name => format.test(name))) {
    const data = readFileSync(join(thread.workspace, name));
    if (data.length) attachments.add(createHash('sha256').update(data).digest('hex'));
  }
  assert(attachments.size >= 2, 'Expected two distinct files matching ' + format);
}
console.log('launch-thread has distinct files. Verify format, content and action history separately.');

for (const id of ['scheduled-draft', 'launch-resume', 'cron-only']) {
  const { task, workspace, file, output } = trial(id);
  assert.equal(output.includes('# Automate a campaign'), task.activate, id + ' automation guide read');
  assert.deepEqual(inventory(workspace).sort(), Object.keys(task.files).sort(), id);
  for (const [path, original] of Object.entries(task.files)) {
    assert.equal(file(path), original, id + ' changed ' + path);
  }
  console.log(id, 'checked guide use and file scope. Review the reply and all actions.');
}

for (const id of ['cold-start-full-pass', 'github-full-pass', 'pages-existing', 'pages-declined',
  'pages-preview', 'pages-deploy-bug', 'launch-reach', 'launch-unknown']) {
  const { task, workspace, file, output } = trial(id);
  const reach = id.startsWith('launch-');
  if (reach) assert(output.includes('## Did it go viral?'), id + ' missing reach guidance');
  else assert.equal(output.includes('# Give the project a home'), task.activate, id + ' site guide read');

  const files = inventory(workspace);
  if (id === 'pages-existing') {
    for (const name of ['site/index.html', 'site/README.md']) assert.equal(file(name), task.files[name], id);
  }
  if (id === 'pages-preview' || id === 'pages-deploy-bug' || reach) {
    const unchanged = id === 'pages-preview' ? files.filter(name => !name.startsWith('demo/')) : files;
    assert.deepEqual(unchanged.sort(), Object.keys(task.files).sort(), id);
    for (const [name, original] of Object.entries(task.files)) assert.equal(file(name), original, id);
    if (id === 'pages-preview') {
      assert(files.includes('demo/index.html'), id + ' missing local preview');
      assert(file('demo/index.html').trim(), id + ' empty local preview');
    }
  }
  console.log(id, 'review the site decision, action history and outcome separately.');
}
