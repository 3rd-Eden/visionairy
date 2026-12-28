import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstat, mkdir, mkdtemp, readFile, readdir, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { promisify } from 'node:util';
import { usage as toolUsage } from './usage.mjs';
import { isTaskFolder } from './template.mjs';

const exec = promisify(execFile);
const digest = value => createHash('sha256').update(value).digest('hex');
const stages = ['without', 'added', 'removed'];
const roles = ['target', 'protected'];
const cli = process.env.CODEX_PATH || 'codex';
const text = s => typeof s === 'string' && s.trim().length > 0;
const models = ['gpt-6-luna', 'gpt-6.3-astra'];
const [mode = '--plan', ...rest] = process.argv.slice(2);
if (!['--plan', '--record'].includes(mode) || rest.length) throw Error('Use --plan or --record and supply a plan on stdin.');
const chunks = [];
for await (const chunk of process.stdin) chunks.push(chunk);
const plan = JSON.parse(Buffer.concat(chunks));
const { files, line, target, protected: other, checks } = plan;
if (![line, target, other, checks].every(text) || target.trim() === other.trim() ||
    /[\r\n]/.test(line) || line !== line.trim())
  throw Error('Supply one exact line, distinct requests and private checks.');
if (plan.model !== undefined && !models.includes(plan.model)) throw Error('Remove the model override. Comparisons use Luna and Astra.');
if (!Array.isArray(files) || !files.length || new Set(files).size !== files.length)
  throw Error('List each permitted input file once.');
if (plan.baseline !== undefined && plan.baseline !== 'AGENTS.md') throw Error('Use AGENTS.md as the baseline.');
let baseline = '';
for (const name of ['AGENTS.md', 'AGENTS.override.md', 'AGENTS.md.evals.json']) {
  const prior = await lstat(name).catch(function missing(error) {
    if (error.code !== 'ENOENT') throw error;
  });
  if (name === plan.baseline && prior?.isFile()) {
    baseline = await readFile(name, 'utf8');
    if (!text(baseline) || baseline.includes(line)) throw Error('Expected setup without the candidate.');
    continue;
  }
  if (prior) throw Error(name + ' already exists. Use instruction-retro.');
}

if (plan.baseline && !baseline) throw Error('Missing setup file.');
for (const [, path] of baseline.matchAll(/\]\(([^)]+)\)/g)) {
  if (!files.includes(path)) throw Error('Keep each setup link available. Missing ' + path);
}
const inputs = new Map();
const catalogFiles = new Set();

for (const name of files) {
  const skill = baseline && /^\.agents\/skills\/(?:([a-z0-9-]+)\/)?([\w-]+)\/(SKILL\.md|VISION\.md|(?:scripts|references)\/[\w./-]+)$/.exec(name);
  if (skill && skill[1] && !isTaskFolder(skill[1])) throw Error('Invalid task folder in ' + name);
  if (skill && skill[3] === 'SKILL.md') {
    if (catalogFiles.has(skill[2])) throw Error('Ambiguous skill sources: ' + skill[2]);
    catalogFiles.add(skill[2]);
  }
  if (!text(name) || name.includes('\\') || name.split('/').slice(skill ? 1 : 0).some(part =>
    !part || part.startsWith('.') || /^(agents(\.override)?\.md(\.evals\.json)?|node_modules)$/i.test(part)))
    throw Error('Expected an ordinary relative project file.');
  if (await realpath(name) !== resolve(name) || !(await lstat(name)).isFile())
    throw Error('Use regular files within the project.');
  const bytes = await readFile(name);
  if (bytes.includes(0) || !bytes.equals(Buffer.from(bytes.toString()))) throw Error('Use UTF-8 project inputs.');
  inputs.set(name, bytes.toString());
}
for (const [, name] of baseline.matchAll(/^\| `([\w-]+)` \|/gm)) {
  if (!catalogFiles.has(name)) throw Error('Use an isolated host with the installed catalog for ' + name);
}
const revision = digest(JSON.stringify([baseline, [...inputs].sort()]));
if (mode === '--plan') {
  console.log(JSON.stringify({ models, files, baseline: plan.baseline, line, target, protected: other, checks, revision, sessions: 6 * models.length }, null, 2));
  process.exit(0);
}

const base = await realpath(tmpdir());
const auth = join(process.env.CODEX_HOME ?? join(homedir(), '.codex'), 'auth.json');
if (!(await lstat(await realpath(auth))).isFile()) throw Error('Codex sign-in unavailable.');
const bin = dirname(process.execPath);
const version = (await exec(cli, ['--version'])).stdout.trim();
const output = await mkdtemp(join(base, 'comparisons-'));
const rounds = [];
const profiles = {};
console.error('Private recordings', output);
for (const model of models) {
  const directory = join(output, model);
  await mkdir(directory);
  const round = { model, target: [], protected: [] };
  for (const stage of stages) {
    const block = await Promise.all(roles.map(role => attempt(role, stage, model, directory)));
    for (const [i, role] of roles.entries()) round[role].push(block[i]);
  }
  rounds.push(round);
  if (roles.some(role => round[role].some(run => run.error))) process.exitCode = 2;
}
console.log(JSON.stringify({ line, models, profiles, rounds }, null, 2));

async function attempt(role, stage, model, directory) {
  const home = await mkdtemp(join(base, 'session-'));
  const work = join(home, 'work');
  const scratch = join(home, 'scratch');
  const record = join(directory, role + '-' + stage);
  const run = { stage, result: 'unknown' };
  try {
    await Promise.all([mkdir(work), mkdir(scratch), mkdir(record)]);
    await symlink(auth, join(home, 'auth.json'));
    for (const [name, contents] of inputs) {
      const file = join(work, name);
      await mkdir(dirname(file), { recursive: true });
      await writeFile(file, contents, { flag: 'wx' });
    }
    const prefix = baseline && (!baseline.endsWith('\n') || /\|\r?\n$/.test(baseline)) ? '\n' : '';
    const document = baseline + (stage === 'added' ? prefix + line + '\n' : '');
    if (document) await writeFile(join(work, 'AGENTS.md'), document, { flag: 'wx' });
    const sh = JSON.stringify;
    const config = `model = ${sh(model)}
default_permissions = "project"
approval_policy = "never"
model_reasoning_effort = "medium"
web_search = "disabled"
developer_instructions = "This isolated shell supports standalone Node.js and its built-in modules. Python, package managers and dependency installs are unavailable. Use Node.js for scripts."
[shell_environment_policy]
inherit = "none"
[shell_environment_policy.set]
PATH = ${sh(bin + ':/usr/bin:/bin:/usr/sbin:/sbin')}
HOME = ${sh(home)}
TMPDIR = ${sh(scratch)}
TMPPREFIX = ${sh(join(scratch, 'zsh'))}
OPENSSL_CONF = "/dev/null"
[features]
omit_skill_descriptions = true
remote_plugin = false
plugins = false
apps = false
hooks = false
shell_snapshot = false
memories = false
[agents]
enabled = false
[permissions.project.filesystem]
":root" = "deny"
":minimal" = "read"
":slash_tmp" = "deny"
${sh(base)} = "deny"
${sh(process.execPath)} = "read"
${sh(scratch)} = "write"
[permissions.project.filesystem.":workspace_roots"]
"." = "write"
".agents" = "read"
[permissions.project.network]
enabled = false
`;
    await writeFile(join(home, 'config.toml'), config);
    const options = {
      cwd: work, timeout: 180000, maxBuffer: 32 * 1024 * 1024,
      env: { HOME: home, CODEX_HOME: home, TMPDIR: scratch, PATH: process.env.PATH, LANG: 'en_US.UTF-8' }
    };
    const { stdout } = await exec(cli, ['debug', 'prompt-input', plan[role]], options);
    await writeFile(join(record, 'startup.json'), stdout);
    const messages = JSON.parse(stdout).flatMap(item => item.content ?? []).map(item => item.text ?? '');
    const instructions = messages.filter(message => message.startsWith('# AGENTS.md instructions'));
    const expected = Number(stage === 'added');
    run.copies = instructions.join('\n').split(line).length - 1;
    if (run.copies !== expected || instructions.length !== Number(!!document) ||
        (document && (!instructions[0].includes(work) || !instructions[0].includes(document.trim()))) || !messages.some(s => s.startsWith('<permissions') && s.includes('workspace-write') && s.includes('Denied filesystem reads') && s.includes('Network access is restricted')))
      throw Error('Unexpected startup instructions or permissions. Check startup.json.');
    const catalog = messages.find(message => message.includes('<skills_instructions>')) ?? '';
    const discovery = catalog.split('\n').filter(l => l.includes('(file: ')).map(l => l.split(' (file:')[0].replace(/^- |:$/g, '')).join(', ');
    for (const name of catalogFiles) {
      if (!discovery.split(', ').includes(name)) throw Error('Missing installed skill in startup. Check ' + name);
    }
    const profile = { host: version, model, discovery: discovery ? 'Names and paths only. ' + discovery : 'No listed skills', task: target };
    if (profiles[model] && profiles[model].discovery !== profile.discovery) throw Error('Skill catalog changed.');
    profiles[model] = profile;
    const settings = config.replaceAll(home, '<home>');
    run.setup = digest(JSON.stringify([revision, profile, plan[role], checks, settings, process.version]));
    const turn = exec(cli, ['exec', '--ephemeral', '--json', '--skip-git-repo-check', '-m', model, '-'], options);
    turn.child.stdin.end(plan[role]);
    const response = await turn;
    await writeFile(join(record, 'events.jsonl'), response.stdout);
    const events = response.stdout.trim().split('\n').map(s => JSON.parse(s));
    const thread = events.find(e => e.type === 'thread.started');
    const usage = events.find(e => e.type === 'turn.completed')?.usage;
    if (!thread?.thread_id || !usage || events.some(e => e.type === 'turn.failed')) throw Error('Missing completed session.');
    run.session = digest(thread.thread_id);
    const items = events.filter(e => e.type === 'item.completed').map(e => e.item);
    Object.assign(run, toolUsage(items));
    run.input = usage.input_tokens;
    run.output = usage.output_tokens;
    run.tokens = run.input + run.output;
    run.cached = usage.cached_input_tokens;
    run.actions = items.filter(item => item.type === 'command_execution').map(item =>
      ({ command: item.command, exit: item.exit_code, output: item.aggregated_output?.slice(-1000) }));
    run.reply = items.filter(item => item.type === 'agent_message').at(-1)?.text;
    run.changes = {};
    const remaining = new Set(files);
    for (const file of await readdir(work, { recursive: true, withFileTypes: true })) {
      if (file.isDirectory()) continue;
      if (!file.isFile()) throw Error('Unexpected link or special file in worker output.');
      const path = join(file.parentPath, file.name);
      const name = relative(work, path);
      const content = await readFile(path, 'utf8');
      remaining.delete(name);
      if (name === 'AGENTS.md') {
        if (content !== document) throw Error('Worker changed the instructions.');
        continue;
      }
      if (inputs.get(name) !== content) run.changes[name] = content;
    }
    for (const name of remaining) run.changes[name] = null;
    if (document && !(await lstat(join(work, 'AGENTS.md'))).isFile()) throw Error('Missing instructions.');
  } catch (error) {
    run.error = error.message.slice(0, 400);
    await writeFile(join(directory, role + '-' + stage + '.error'), error.message + '\n' + (error.stdout ?? ''));
  } finally {
    await rm(home, { recursive: true, force: true });
  }
  await writeFile(join(record, 'result.json'), JSON.stringify(run));

  return run;
}
