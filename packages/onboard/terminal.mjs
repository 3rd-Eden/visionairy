import { readFileSync } from 'node:fs';
import { basename, posix } from 'node:path';
import { stdout } from 'node:process';
import { stripVTControlCharacters, styleText } from 'node:util';
import { AutocompletePrompt, SelectPrompt, TextPrompt, isAccessible, isCancel } from '@clack/core';
import { limitOptions, spinner, unicode } from '@clack/prompts';
import { folderError, install, skillPath } from '@visionairy/skills';
import { nextStep } from '@visionairy/skills/cli';
import width from 'fast-string-width';
import { wrapAnsi } from 'fast-wrap-ansi';
import { cursor, erase } from 'sisteransi';

const plain = isAccessible() || !unicode || !!process.env.NO_COLOR;
const colors = !plain && stdout.hasColors?.();
const sprites = new Map();
const beads = 12;

/** Keep terminal controls in paths, instructions and user input out of the display. */
export function literal(text) {
  return stripVTControlCharacters(text).replace(/\p{Cc}/gu, ' ');
}

/** Always pair color with a text cue. */
export function ink(format, text) {
  return colors ? styleText(format, text) : text;
}

const brand =
  (plain ? '  ' : ' 🧶 ') + ink('bold', 'Vision') + ink(['bold', 'red'], 'ai') + ink('bold', 'ry');
const rail = ink('red', plain ? ' |' : ' ┃');
const end = ink('red', plain ? '  ' : ' ┗' + '━'.repeat(beads) + '●  ');

/** Reserve room for the choice and its preview on small screens. */
export function compact() {
  return stdout.columns < 68 || stdout.rows < 21;
}

// Each pose is terminal art with a transparent background. Read only the
// frames this terminal can display.
function mascot(pose) {
  if (!sprites.has(pose)) {
    const data = readFileSync(new URL('./assets/' + pose + '.ans', import.meta.url), 'utf8');
    sprites.set(pose, data.trimEnd().split('\n'));
  }

  return sprites.get(pose);
}

function screen({ project, lines, detail, keys, pose = 'setup' }) {
  const columns = Math.max(20, stdout.columns - 1);
  const small = compact();
  const side = columns >= 76 && stdout.rows >= 22 && colors && stdout.hasColors(256);
  const header = brand + (small ? '' : ink('gray', '   Put your vision into AI.'));
  const left = Math.min(columns - (side ? 32 : 0), 77);
  const painted = [header];
  const directory = small && width(project) > left - 4 ? '…/' + basename(project) : project;
  const body = [literal(directory), ...(small ? [] : ['']), ...lines];
  for (const line of body) {
    const wrapped = wrapAnsi(line, left - 4, { hard: true, trim: false });
    for (const part of wrapped.split('\n')) painted.push(rail + '  ' + part);
  }
  if (side && painted.length <= stdout.rows - 6) {
    for (const [i, row] of mascot(pose).entries()) {
      const line = painted[i] ?? rail;
      painted[i] = line + ' '.repeat(Math.max(1, left + 1 - width(line))) + row;
    }
  }
  if (!small && stdout.rows >= 23) painted.push(rail);
  for (const line of detail) {
    const wrapped = wrapAnsi(line, columns - 4, { hard: true, trim: false });
    for (const part of wrapped.split('\n')) painted.push(rail + '  ' + part);
  }
  painted.push((small ? ink('red', plain ? '  ' : ' ┗━ ') : end) + keys);

  return painted.join('\n');
}

/** Show the host's listing with a sample Codex skill root. */
export function location(skill, agent, listing = false) {
  const path = skillPath(skill, agent);
  if (agent !== 'codex') return [ink('bold', 'Claude Code'), path + '/SKILL.md'];
  const prefix = posix.dirname(skill.folder ? posix.dirname(path) : path);
  const folder = skill.folder ? ink(['bold', 'yellow'], skill.folder + '/') : '';
  const file = 'r1/' + folder + posix.basename(path) + '/SKILL.md';
  if (compact() && !listing) {
    if (folder && width(file) > stdout.columns - 5) return ['r1/' + folder, skill.name + '/SKILL.md'];

    return [file];
  }

  const label = '- ' + skill.name + ':';
  const ref = '(file: ' + file + ')';
  const lines = width(label + ' ' + ref) <= stdout.columns - 5 ? [label + ' ' + ref] : [label, '  ' + ref];

  return listing ? lines : [ink('bold', 'Codex preview') + ink('gray', '   r1 = ' + prefix), ...lines];
}

// Clack clears the previous frame and advances a line on close. Start the next
// screen in the same place. Escape backs out of one step. Ctrl+C exits setup.
async function ask(prompt, back = true) {
  let interrupted = false;
  prompt.on('key', function interrupt(_, key) {
    if (key.ctrl && key.name === 'c') interrupted = true;
  });
  const result = await prompt.prompt();
  stdout.write(cursor.prevLine());

  return isCancel(result) && back && !interrupted ? null : result;
}

/** Present the action under Enter and the one-key shortcuts beside it. */
export async function choose({ options, motion, initialValue, ...page }) {
  let opening;
  const menu = new SelectPrompt({
    options,
    initialValue,
    render() {
      if (this.state === 'submit' || this.state === 'cancel') return '';
      const small = compact();
      const items = limitOptions({
        options,
        cursor: this.cursor,
        maxItems: small ? Math.max(5, stdout.rows - 11) : options.length,
        columnPadding: 5,
        style({ label, key }, active) {
          const arrow = active ? ink(['bold', 'red'], plain ? '> ' : '› ') : '  ';
          const hint = key ? ink('cyan', ' '.repeat(Math.max(2, 32 - width(label))) + key) : '';

          return arrow + (active ? ink(['bold', 'yellow'], label) : label) + hint;
        }
      });
      const frame = screen({
        ...page,
        lines: [...page.lines, ...(small ? [] : ['']), ...items],
        detail: typeof page.detail === 'function' ? page.detail(this.value) : page.detail,
        keys: small ? page.shortKeys : page.keys
      });
      if (motion && this.state === 'initial') opening = frame.split('\n');

      return frame;
    }
  });
  menu.on('key', function shortcut(key, info) {
    if (!key || info.ctrl || info.meta) return;
    const match = options.find(item => item.key === key);
    if (!match) return;
    menu.value = match.value;
    menu.state = 'submit';
  });

  // The opening gesture never blocks input. Restore the exact rows Clack
  // knows about before its first keyboard or resize redraw.
  const result = ask(menu, !!page.back);
  if (!motion || !colors || compact() || width(page.keys + end) >= stdout.columns) return result;
  const setup = sprites.get('setup');
  const wink = setup && opening.length <= stdout.rows && opening[4]?.endsWith(setup[4]);
  function eyes(closed) {
    const rows = opening.slice(4, 8);
    if (closed) {
      for (const [i, row] of mascot('wink').entries()) rows[i] = rows[i].replace(setup[4 + i], row);
    }
    stdout.write(
      cursor.save + cursor.left + cursor.up(opening.length - 5) + rows.join('\n') + cursor.restore
    );
  }
  let step = 0;
  let timer = setInterval(stitch, 54);
  function stitch() {
    if (wink && (step === 4 || step === 8)) eyes(step === 4);
    const thread =
      ink('red', ' ┗' + '━'.repeat(step)) + ink('yellow', '●') + ink('gray', '┄'.repeat(beads - step));
    stdout.write(cursor.left + thread);
    if (++step === beads) stop();
  }
  function stop() {
    if (!timer) return;
    clearInterval(timer);
    timer = null;
    stdout.off('resize', stop);
    if (wink && step > 4 && step <= 8) eyes(false);
    stdout.write(cursor.left + end);
  }
  stitch();
  menu.once('key', stop);
  stdout.prependOnceListener('resize', stop);

  return result.finally(stop);
}

/** Find skills by task, installed folder or name, with the current path in view. */
export async function findSkill({ project, skills, selected, agent, multiple }) {
  const options = skills.map(skill => ({
    ...skill,
    value: skill.name,
    terms: [skill.name, skill.task, skill.folder].join(' ').toLowerCase()
  }));
  const prompt = new AutocompletePrompt({
    options,
    multiple,
    initialValue: multiple ? selected : undefined,
    completeOnTab: !multiple,
    filter: (query, skill) =>
      query
        .toLowerCase()
        .trim()
        .split(/\s+/)
        .every(word => skill.terms.includes(word)),
    validate() {
      if (!prompt.focusedValue && !(multiple && prompt.selectedValues.length))
        return 'Try another name or task.';
    },
    render() {
      if (this.state === 'submit' || this.state === 'cancel') return '';
      const small = compact();
      const choices = this.filteredOptions;
      const active = choices[this.cursor];
      const count = choices.length;
      const selected = this.selectedValues;
      const marked = selected.length + ' selected';
      const results = limitOptions({
        options: choices,
        cursor: this.cursor,
        maxItems: small ? 5 : 8,
        columnPadding: stdout.columns >= 77 ? 37 : 5,
        style({ name }, focused) {
          const arrow = focused ? ink('red', plain ? '> ' : '› ') : '  ';
          const mark = multiple ? (selected.includes(name) ? ink('green', '[x] ') : '[ ] ') : '';

          return arrow + mark + (focused ? ink(['bold', 'yellow'], name) : name);
        }
      });
      const lines = [
        ink('bold', multiple ? 'Choose skills' : 'Change a task folder') +
          (multiple ? '   ' + ink('gray', marked) : ''),
        'Search  ' + field(this, 'Name, task or folder', active?.name),
        ink('gray', String(count) + (count === 1 ? ' match' : ' matches')),
        ...results
      ];
      if (this.state === 'error') lines.push(ink('yellow', this.error));
      else if (!active) lines.push('No matches. Press Ctrl+U to clear.');
      else if (!small) {
        lines.push('', active.task);
        if (multiple && count === 1 && !this.selectedValues.length) {
          lines.push('', ink('gray', 'Enter to choose ') + ink('bold', active.name));
        }
      }
      const keys = multiple
        ? 'Tab select   Enter review   Ctrl+U clear   Esc back'
        : 'Tab complete   Enter edit   Esc back';

      return screen({
        project,
        pose: 'search',
        lines,
        detail: active ? location(active, agent) : [],
        keys: small ? 'Tab   Enter   Esc back' : keys
      });
    }
  });
  prompt.isNavigating = true;
  const result = await ask(prompt);
  if (!multiple || result == null || isCancel(result)) return result;

  return result.length ? result : [prompt.focusedValue];
}

function field(prompt, placeholder, suggestion) {
  if (!prompt.userInput) return ink('gray', placeholder);
  const text = literal(prompt.userInput);
  if (
    colors &&
    suggestion?.startsWith(text) &&
    suggestion !== text &&
    prompt.userInputWithCursor.endsWith('█')
  ) {
    return text + ink('gray', suggestion.slice(text.length));
  }

  return text === prompt.userInput && colors ? prompt.userInputWithCursor : text + '|';
}

/** Preview a valid folder on each edit. Escape returns without applying it. */
export async function editFolder(project, skill) {
  const prompt = new TextPrompt({
    defaultValue: skill.folder ?? '',
    validate: value => folderError(value || skill.folder),
    render() {
      if (this.state === 'submit' || this.state === 'cancel') return '';
      const input = this.userInput || skill.folder;
      // Keep the last complete word visible between the hyphen and the next
      // letter. Enter always checks the exact input.
      const folder = this.state === 'error' ? input : input?.replace(/-$/, '');
      const problem = folderError(folder);

      return screen({
        project,
        pose: 'path',
        lines: [
          ink('bold', 'Task folder') + '   ' + skill.name,
          '',
          'Folder   ' + field(this, skill.folder || 'project-work'),
          '',
          'Keep the name ' + ink('bold', '$' + skill.name) + '.',
          'Change its parent folder.'
        ],
        detail: problem ? [ink('yellow', problem)] : location({ name: skill.name, folder }, 'codex'),
        keys: compact() ? 'Enter review   Esc back' : 'Enter review   Ctrl+U clear   Esc back'
      });
    }
  });

  return ask(prompt);
}

/** Page through the installer's output without pushing the first rows into scrollback. */
export async function review(title, text, skills) {
  const lines = text.trimEnd().split('\n').map(literal);
  const alphabetical = skills?.toSorted((a, b) => a.name.localeCompare(b.name, 'en'));
  let listing = false;
  const pages = new SelectPrompt({
    options: [{ value: 0 }],
    render() {
      if (this.state === 'submit' || this.state === 'cancel') return '';
      const rows = Math.max(1, stdout.rows - 4);
      const columns = Math.max(16, stdout.columns - 5);
      const content = listing ? alphabetical.flatMap(skill => location(skill, 'codex', true)) : lines;
      const wrapped = wrapAnsi(content.join('\n'), columns, { hard: true, trim: false }).split('\n');
      const count = Math.ceil(wrapped.length / rows);
      this.options = Array.from({ length: count }, (_, value) => ({ value }));
      this.cursor = Math.min(this.cursor, count - 1);
      const start = this.cursor * rows;
      const page = count === 1 ? '' : '   ' + (this.cursor + 1) + ' / ' + count;
      const toggle = skills ? (listing ? 'Tab paths   ' : 'Tab Codex preview   ') : '';

      return [
        brand + '   ' + ink('bold', listing ? 'Codex preview' : title) + ink('gray', page),
        rail + (listing ? ink('gray', '  r1 = .agents/skills') : ''),
        ...wrapped.slice(start, start + rows).map(line => rail + '  ' + line),
        (compact() ? '  ' : end) + (count > 1 ? '↑↓ page   ' : '') + toggle + 'Enter back'
      ].join('\n');
    }
  });
  pages.on('key', function switchView(_, key) {
    if (!skills || key.name !== 'tab') return;
    listing = !listing;
    pages.cursor = 0;
  });

  return ask(pages);
}

/** Show a status even if the filesystem work finishes before the first spinner tick. */
export async function setup(options, motion) {
  const message = options.dryRun ? 'Checking project files' : 'Applying reviewed changes';
  const prefix = stdout.columns >= 54 ? brand + '   ' : '';
  const progress =
    motion && colors && !options.dryRun && stdout.columns >= 40
      ? spinner({
          withGuide: false,
          delay: 65,
          frames: ['●────', '━●───', '━━●──', '━━━●─', '━━━━●'],
          styleFrame: frame => prefix + ink('red', frame)
        })
      : null;
  stdout.write(prefix + message.slice(0, stdout.columns - 1) + cursor.left);
  progress?.start(message);
  try {
    return await install(options);
  } finally {
    progress?.clear();
    stdout.write(cursor.left + erase.line);
  }
}

/** Show a first prompt that works with the installed selection. */
export function finish(result, apply, example) {
  const message = apply ? 'Project setup complete.' : 'No files changed.';
  const count = result.skills.length;
  const agent = result.agent === 'codex' ? 'Codex' : 'Claude Code';
  const actions = [count + (count === 1 ? ' skill' : ' skills') + ' ready for ' + agent];
  if (result.instructions === 'create') actions.push('AGENTS.md created');
  if (result.instructions === 'update') actions.push('AGENTS.md updated');
  const next = nextStep(result).split('\n').map(literal).join('\n');
  const path = example.path + '/SKILL.md';
  const name = example.name + '/SKILL.md';
  const sample = path.length > stdout.columns - 5 ? path.slice(0, -name.length) + '\n' + name : path;
  const lines = actions.join('   ·   ') + '\n' + sample;
  console.log(brand + '   ' + ink(['bold', 'green'], message));
  for (const part of wrapAnsi(lines, Math.max(16, stdout.columns - 5), { hard: true }).split('\n')) {
    console.log(rail + '  ' + part);
  }
  console.log((compact() ? '  ' : end) + ink('bold', 'Try it'));
  const hint = next.replace(/(?<=“|Type )[$/][a-z]+(?:-[a-z]+)*/, name => ink(['bold', 'yellow'], name));
  console.log(wrapAnsi(hint, Math.max(16, stdout.columns - 1), { hard: true }));
}
