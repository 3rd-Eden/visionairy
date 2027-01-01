import { hash } from 'node:crypto';
import { lstatSync, realpathSync, statSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { join, posix } from 'node:path';
import { parse } from 'yaml';
import { apply, current } from './files.mjs';
import { discover, safePath } from './agent-setup/scripts/renderer.mjs';
import { isPortableName, isTaskFolder } from './agent-setup/scripts/template.mjs';
import { firstSetup, plan, statePath } from './agent-setup/scripts/maintenance.mjs';
import { frontmatter } from './skill-authoring/scripts/frontmatter.mjs';
import { isSkillFile, withCollection } from './source.mjs';

const receipt = '.visionairy/skills.json';
const targets = { codex: '.agents/skills', 'claude-code': '.claude/skills' };

/** Check a folder before a prompt or a script adds it to the project path. */
export function folderError(folder) {
  if (!isTaskFolder(folder)) {
    return 'Use 1–64 lowercase letters or digits with single hyphens. Avoid device and skill names.';
  }
}

/** Give previews and file writes the same project-relative skill directory. */
export function skillPath({ name, folder }, agent = 'codex') {
  if (!isPortableName(name)) throw Error('Invalid skill name. Use --list to see the names.');
  if (!Object.hasOwn(targets, agent)) throw Error('Choose --agent codex or --agent claude-code.');
  if (name === folder) throw Error('Choose a folder other than the skill name.');
  if (folder != null && folderError(folder))
    throw Error('Invalid folder for ' + name + '. ' + folderError(folder));

  return posix.join(targets[agent], agent === 'claude-code' ? '' : (folder ?? ''), name);
}

/** List the skills on main in the same order as the Agent Setup table. */
export async function list() {
  return withCollection(catalog);
}

function catalog({ files, routes }) {
  return Object.entries(routes).map(function describe([name, task]) {
    const source = files.get(name).get('SKILL.md').toString();
    const { metadata, description } = frontmatter(source, name);
    const folder = metadata?.get('visionairy-folder');
    if (folder !== undefined && folderError(folder)) throw Error(name + '/SKILL.md — ' + folderError(folder));

    return { name, task, description, folder: folder ?? null };
  });
}

/**
 * Install the full collection or selected skills in an existing project.
 * A dry run performs the same ownership checks and writes nothing.
 * @param {import('./index.mjs').InstallOptions} [options]
 */
export async function install(options = {}) {
  const { cwd = process.cwd(), agent } = options;
  if (!statSync(cwd, { throwIfNoEntry: false })?.isDirectory()) {
    throw Error('Choose an existing project directory with --cwd. Could not open ' + cwd + '.');
  }
  const root = realpathSync(cwd);
  if (agent !== undefined && !Object.hasOwn(targets, agent)) {
    throw Error('Choose --agent codex or --agent claude-code.');
  }

  return withCollection(installSkills, { ...options, root });
}

function installSkills(
  { files, revision, routes },
  {
    root,
    skills,
    folders = {},
    agent,
    flat,
    dryRun = false,
    instructions = false,
    includeMarkdown = false,
    includeCatalog = false,
    reviewed
  }
) {
  if (reviewed && reviewed.revision !== revision) {
    throw Error('The skills changed on main after the preview. Review the new commit before applying it.');
  }
  const original = current(root, receipt);
  const invalid = 'Invalid ' + receipt + '. Restore the project copy before you retry.';
  let saved;
  try {
    saved = original === null ? { version: 1, agent: agent ?? 'codex', skills: {} } : JSON.parse(original);
  } catch (error) {
    throw Error(invalid, { cause: error });
  }
  if (
    saved?.version !== 1 ||
    typeof saved.agent !== 'string' ||
    !Object.hasOwn(targets, saved.agent) ||
    !saved.skills ||
    typeof saved.skills !== 'object' ||
    Array.isArray(saved.skills)
  )
    throw Error(invalid);

  // A record cannot give the installer ownership outside the skill file allowlist.
  for (const [name, entry] of Object.entries(saved.skills)) {
    if (
      !Object.hasOwn(routes, name) ||
      !entry?.files ||
      (entry.folder !== null && (saved.agent === 'claude-code' || folderError(entry.folder))) ||
      !Object.hasOwn(entry.files, 'SKILL.md') ||
      !Object.hasOwn(entry.files, 'LICENSE')
    )
      throw Error(invalid);

    for (const [file, digest] of Object.entries(entry.files)) {
      const path = name + '/' + file;
      if (typeof digest !== 'string' || !/^[a-f0-9]{64}$/.test(digest) || !isSkillFile(path))
        throw Error(invalid);
    }
  }
  if (agent !== undefined && agent !== saved.agent) {
    throw Error('This project uses ' + saved.agent + '. Omit --agent to keep that installation.');
  }
  agent = saved.agent;
  const available = catalog({ files, routes });
  const installedNames = Object.keys(saved.skills);
  const keepFlat =
    installedNames.length > 0 && installedNames.every(name => saved.skills[name].folder === null);
  const selection = skills ?? (installedNames.length ? installedNames : 'all');
  const selected = new Set(selection === 'all' ? available.map(skill => skill.name) : selection);
  if (!selected.size) throw Error('Select at least one skill. Use --list to see their names.');
  for (const name of selected) {
    if (!Object.hasOwn(routes, name))
      throw Error('Unknown skill "' + name + '". Use --list to see the names.');
  }
  for (const [name, folder] of Object.entries(folders)) {
    if (!selected.has(name))
      throw Error('Select ' + name + ' before you set its folder. Use --list to see the names.');
    if (folderError(folder)) throw Error('Invalid folder for ' + name + '. ' + folderError(folder));
  }

  if (Object.keys(folders).length) {
    if (agent === 'claude-code')
      throw Error('Task folders need the Codex layout. Omit --folder for Claude Code.');
    if (flat) throw Error('Choose a task folder with --folder or use --flat to omit task folders.');
  }
  const target = targets[agent];
  const installed = new Map(discover(root).map(({ name, source }) => [name, source]));
  const changes = [];
  const outputs = new Map();

  for (const skill of available) {
    const { name } = skill;
    const previous = saved.skills[name];
    if (flat || agent === 'claude-code') skill.folder = null;
    else if (Object.hasOwn(folders, name)) skill.folder = folders[name];
    else if (previous) skill.folder = previous.folder;
    else if (keepFlat) skill.folder = null;
    if (!selected.has(name)) continue;

    const { folder } = skill;
    const path = skillPath(skill, agent);
    const from = previous ? skillPath({ name, folder: previous.folder }, agent) : null;
    const source = installed.get(name);
    if (source && source !== from + '/SKILL.md') {
      throw Error(name + ' already exists at ' + source + '. Move the existing copy or use its installer.');
    }
    if (folder && current(root, target + '/' + folder + '/SKILL.md')) {
      throw Error(
        'The folder ' + folder + ' contains another skill. Choose a different folder for ' + name + '.'
      );
    }
    if (from !== path && lstatSync(safePath(root, path), { throwIfNoEntry: false })) {
      throw Error(path + ' already exists. Move it or choose a different folder for ' + name + '.');
    }
    const hashes = {};
    let action = !previous ? 'add' : from === path ? 'keep' : 'move';
    const paths = files.get(name);
    const pending = outputs.size;
    const policy = paths.get('agents/openai.yaml');
    const manual =
      agent === 'claude-code' &&
      policy &&
      parse(policy.toString())?.policy?.allow_implicit_invocation === false;

    // Check every managed file before changing any skill. Other project files stay in place.
    const verified = new Map();
    for (const [file, digest] of Object.entries(previous?.files ?? {})) {
      const old = from + '/' + file;
      const bytes = current(root, old);
      if (bytes && hash('sha256', bytes) !== digest) {
        throw Error(
          'Local changes in ' +
            old +
            '. Save your edits elsewhere or restore the installed file before retrying.'
        );
      }
      verified.set(old, bytes);
      if (bytes && (from !== path || !paths.has(file))) outputs.set(old, { before: bytes, after: null });
    }

    for (const [file, contents] of paths) {
      const destination = path + '/' + file;
      const before = verified.has(destination) ? verified.get(destination) : current(root, destination);
      let after = contents;
      if (file.endsWith('.md')) {
        let text = contents.toString().replaceAll('.agents/skills/' + name, path);
        // Keep host-specific fields out of the shared skill header.
        if (manual && file === 'SKILL.md')
          text = text.replace(/^---[ \t]*(\r?\n)/, '$&disable-model-invocation: true$1');
        after = Buffer.from(text);
      }
      hashes[file] = hash('sha256', after);
      if (before && !verified.has(destination)) {
        throw Error('Unmanaged file at ' + destination + '. Move it before you retry.');
      }
      if (!before?.equals(after)) outputs.set(destination, { before, after });
    }
    if (action === 'keep' && outputs.size !== pending) action = 'update';
    if (action !== 'keep') saved.skills[name] = { folder, revision, files: hashes };
    changes.push({ name, folder, path, action, ...(action === 'move' && { from }) });
  }

  const moves = changes.filter(skill => skill.from);
  const document = instructions || moves.length ? current(root, 'AGENTS.md')?.toString() : undefined;
  const report = {
    cwd: root,
    revision,
    agent,
    dryRun,
    skills: changes,
    instructions: 'skip',
    vision: !!lstatSync(join(root, 'VISION.md'), { throwIfNoEntry: false })?.isFile()
  };
  let setup;
  if (instructions) {
    const override = current(root, 'AGENTS.override.md');
    const baseline = current(root, statePath);
    if (
      override ||
      (document !== undefined && !baseline) ||
      (document === undefined && (baseline || current(root, 'AGENTS.md.evals.json')))
    ) {
      report.instructions = 'preserve';
    } else if (baseline) {
      setup = plan(root, {}, changes);
      const conflict = setup.report.entries.find(entry => entry.status === 'conflict');
      if (conflict) throw Error('Review ' + conflict.id + ' in AGENTS.md. ' + conflict.reason + '.');
      report.instructions = setup.report.status ? 'update' : 'keep';
      if (!setup.report.status) setup = undefined;
    } else {
      setup = firstSetup(root, { placements: changes });
      report.instructions = 'create';
    }
  }
  for (const { from } of moves) {
    if ((setup?.after[0] ?? document)?.includes(from + '/')) {
      throw Error(
        'AGENTS.md still uses ' + from + '. Update that link or use @visionairy/onboard for a generated file.'
      );
    }
  }

  if (setup && (includeMarkdown || reviewed?.markdown !== undefined)) report.markdown = setup.after[0];
  if (includeCatalog || reviewed?.catalog !== undefined) report.catalog = available;
  if (reviewed && !isDeepStrictEqual({ ...report, dryRun: true }, reviewed)) {
    throw Error('The project changed after the preview. Review the changes again before applying them.');
  }
  if (outputs.size)
    outputs.set(receipt, { before: original, after: Buffer.from(JSON.stringify(saved, null, 2) + '\n') });
  apply(root, { target, outputs, setup, dryRun });

  return report;
}
