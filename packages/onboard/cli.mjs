#!/usr/bin/env node
import { homedir } from 'node:os';
import { resolve, sep } from 'node:path';
import { isAccessible, isCancel } from '@clack/core';
import { list } from '@visionairy/skills';
import { run, summary } from '@visionairy/skills/cli';
import {
  choose,
  compact,
  editFolder,
  findSkill,
  finish,
  ink,
  literal,
  location,
  review,
  setup
} from './terminal.mjs';
import pkg from './package.json' with { type: 'json' };

const instructions = {
  create: 'Create AGENTS.md',
  update: 'Update AGENTS.md',
  keep: 'Keep AGENTS.md and its saved baseline',
  preserve: 'Keep your existing project instructions',
  skip: 'Leave project instructions alone'
};

await run({
  name: pkg.name,
  version: pkg.version,
  async wizard(options, display) {
    const motion =
      display.motion && !process.env.NO_MOTION && !process.env.NO_COLOR && !process.env.CI && !isAccessible();
    let focus = Object.keys(options.folders).at(-1);
    let first = true;

    while (true) {
      let preview;
      let error;
      try {
        preview = await setup(
          { ...options, dryRun: true, includeMarkdown: true, includeCatalog: true },
          motion
        );
      } catch (problem) {
        error = literal(problem.message);
      }

      const cwd = preview?.cwd ?? resolve(options.cwd ?? '.');
      const project = cwd.startsWith(homedir() + sep) ? '~' + cwd.slice(homedir().length) : cwd;
      const agent = preview?.agent ?? (options.agent === 'claude-code' ? 'claude-code' : 'codex');
      const available = preview?.catalog ?? (await list());
      const target = agent === 'codex' ? 'Codex' : 'Claude Code';
      const choices = [];
      const lines = [];
      const changes = preview?.skills.filter(skill => skill.action !== 'keep') ?? [];
      if (preview) {
        const { skills } = preview;
        const update = ['create', 'update'].includes(preview.instructions);
        lines.push(
          ink('bold', target) + '   ' + skills.length + (skills.length === 1 ? ' skill' : ' skills')
        );
        lines.push(
          instructions[preview.instructions] + (update && !compact() ? ' and .visionairy/agents.json' : '')
        );
        if (changes.length) lines.push('Save .visionairy/skills.json');
        if (changes.length || update) {
          const action = changes.every(skill => skill.action === 'add') ? 'Install ' : 'Apply changes to ';
          choices.push({
            value: 'install',
            label: changes.length
              ? action + changes.length + (changes.length === 1 ? ' skill' : ' skills')
              : 'Update project instructions'
          });
        } else choices.push({ value: 'done', label: 'Finish · Everything is up to date' });
      } else {
        lines.push(ink('yellow', 'Check the project'), error);
        choices.push({ value: 'retry', label: 'Check the project again' });
      }

      const selected = available.filter(skill =>
        preview
          ? preview.skills.some(item => item.name === skill.name)
          : !options.skills || options.skills === 'all' || options.skills.includes(skill.name)
      );
      const example = preview?.skills.find(skill => skill.name === focus) ?? changes[0] ?? preview?.skills[0];
      choices.push({ value: 'skills', label: 'Choose specific skills', key: '/' });
      if (selected.length < available.length)
        choices.push({ value: 'all', label: 'Select all ' + available.length + ' skills', key: '*' });
      if (preview) choices.push({ value: 'paths', label: 'Review every path', key: 'p' });
      if (preview?.markdown) choices.push({ value: 'markdown', label: 'Read proposed AGENTS.md', key: 'a' });
      if (agent === 'codex' && !options.flat && selected.length) {
        choices.push({ value: 'folder', label: 'Change a task folder', key: 'f' });
      }
      if (Object.keys(options.folders).length)
        choices.push({ value: 'reset', label: 'Undo folder choices', key: 'u' });
      else if (!preview || preview.skills.every(skill => skill.action === 'add')) {
        choices.push({ value: 'layout', label: 'Choose agent or folder layout', key: 'g' });
      }
      if (!preview || !['keep', 'preserve'].includes(preview.instructions)) {
        choices.push({
          value: 'instructions',
          label: options.instructions ? 'Install skills only' : 'Include project instructions',
          key: 's'
        });
      }
      choices.push({ value: 'cancel', label: 'Cancel' });

      const choice = await choose({
        project,
        lines,
        options: choices,
        detail: [
          ...(example ? location(example, agent) : []),
          ink(
            'gray',
            compact()
              ? 'Review skills before use.'
              : 'Review skills before use. They run with your agent’s permissions.'
          )
        ],
        keys: '↑↓ move   Enter select   / search   Esc cancel',
        shortKeys: '↑↓   Enter   / search   Esc',
        motion: first && motion
      });
      first = false;
      if (isCancel(choice) || choice === 'cancel') break;
      if (choice === 'paths') {
        const skills = agent === 'codex' ? preview.skills : undefined;
        if (isCancel(await review('Skill paths', summary(preview), skills))) break;
      }
      if (choice === 'markdown' && isCancel(await review('Proposed AGENTS.md', preview.markdown))) break;
      if (choice === 'skills') {
        const names = await findSkill({
          project,
          skills: available,
          agent,
          multiple: true,
          selected: selected.length < available.length ? selected.map(skill => skill.name) : []
        });
        if (isCancel(names)) break;
        if (!names) continue;
        options.skills = names;
        focus = names.at(-1);
        for (const name of Object.keys(options.folders))
          if (!names.includes(name)) delete options.folders[name];
      }
      if (choice === 'all') options.skills = 'all';
      if (choice === 'reset') options.folders = Object.create(null);
      if (choice === 'instructions') options.instructions = !options.instructions;
      if (choice === 'layout') {
        const catalog = await list();
        const sample = selected.find(skill => skill.name === focus) ?? selected[0] ?? catalog[0];
        const skill = catalog.find(item => item.name === sample.name);
        const layout = await choose({
          project,
          lines: [ink('bold', 'Where does your agent look for skills?')],
          options: [
            { value: 'codex', label: 'Codex · Task folders' },
            { value: 'flat', label: 'Shared · Flat' },
            { value: 'claude-code', label: 'Claude Code · Flat' },
            { value: 'back', label: 'Back' }
          ],
          detail(value) {
            if (value === 'back') return [];

            return location(
              { ...skill, folder: value === 'codex' ? skill.folder : null },
              value === 'flat' ? 'codex' : value
            );
          },
          initialValue: options.flat ? 'flat' : agent,
          back: true,
          keys: '↑↓ move   Enter choose   Esc back',
          shortKeys: '↑↓   Enter   Esc back',
          pose: 'path'
        });
        if (isCancel(layout)) break;
        if (!layout || layout === 'back') continue;
        options.agent = layout === 'flat' ? 'codex' : layout;
        options.flat = layout === 'flat';
      }
      if (choice === 'folder') {
        const name =
          selected.length === 1
            ? selected[0].name
            : await findSkill({ project, skills: selected, agent, multiple: false });
        if (isCancel(name)) break;
        if (!name) continue;
        const folder = await editFolder(
          project,
          selected.find(skill => skill.name === name)
        );
        if (isCancel(folder)) break;
        if (!folder) continue;
        focus = name;
        options.folders[name] = folder;
      }
      if (choice === 'install' || choice === 'done') {
        const apply = choice === 'install';
        const result = apply ? await setup({ ...options, reviewed: preview }, motion) : preview;

        return finish(result, apply, example);
      }
    }

    console.log('Setup cancelled. No files changed.');
  }
});
