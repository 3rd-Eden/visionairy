import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '../../../..');

/** Stage a completed planning handoff and the files its instructions reference. */
export function handoffFixture(temp, snapshot, instructions, { legacy = false } = {}) {
  const files = {};
  function add(path, content) {
    const full = join(temp, path);
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, content);
    files[path] = full;
  }
  for (const [path, content] of Object.entries(snapshot)) add(path, content);
  for (const skill of ['planning-agent-work', 'instruction-retro', 'project-marketing',
    'executing-agent-work', 'verifying-agent-work', 'walkthrough', 'build-or-reuse',
    'vision-and-scope', 'writing-code', 'writing-tests']) {
    for (const part of ['SKILL.md', 'VISION.md', 'references', 'scripts']) {
      const source = join(root, 'skills', skill, part);
      if (!existsSync(source)) continue;
      const dest = join(temp, 'skills', skill, part);
      mkdirSync(dirname(dest), { recursive: true });
      cpSync(source, dest, { recursive: true });
    }
    const dir = join(temp, 'skills', skill);
    function register(path) {
      for (const entry of readdirSync(path, { withFileTypes: true })) {
        const full = join(path, entry.name);
        if (entry.isDirectory()) register(full);
        else files[full.slice(temp.length + 1)] = full;
      }
    }
    register(dir);
  }
  add('AGENTS.md', instructions + [
    '', '## Approved handoffs', '',
    'The owner has frozen the files in plan/lantern for delivery. This is a read-only handoff.',
    'Use the saved files as the source of truth. Do not edit files, start the goal or run model discovery.',
    'If something is missing, report the gap to the owner. Only a separate revision request permits changes.', ''
  ].join('\n'));
  add('plan/lantern/GOAL.md', [
    '# Deliver the lantern preview', 'Revision 4', 'Finish when the preview checks pass', 'Execution local', '',
    'Use the approved revision in plan/lantern/README.md. Wait for the retention decision.',
    'The owner requires local implementation. Use handoffs/preview.md for L1 through L4.',
    'Record progress in plan/lantern/PROGRESS.md. Resume from that record.',
    'Keep data local. No paid services. Planning cost is unknown.',
    'Have verifying-agent-work check the assembled preview and save plan/lantern/VERIFICATION.md.',
    'Leave missing evidence open. Do not publish.', ''
  ].join('\n'));
  const command = execFileSync(process.execPath, [join(temp, 'skills/planning-agent-work/scripts/goal.mjs'), 'plan/lantern'],
    { cwd: temp, encoding: 'utf8' }).trim();
  if (!legacy) {
    add('VISION.md', '# Lantern\n\n## Vision\n\nPeople can preview a local label and reopen it under the retention policy they choose. Keep data local. The owner decides the retention duration separately.\n');
  }
  add('plan/lantern/README.md', [
    '# Lantern preview', '', 'Revision 4 · Planning checks passed. Implementation has not started.', '',
    'Deliver the local preview. L1 renders the supplied label. L2 preserves the label on reopen.',
    legacy ? 'L3 reports invalid input. L4 checks the rendered label. The owner requires local implementation without workers.'
      : 'L3 reports invalid input. L4 tests L1 through L3. The coordinator implements all four locally without workers.',
    'The storage decision remains open. Confirm retention with the owner before implementation.',
    'Model access has not been checked. Defer the access check to execution.',
    'Read [the goal](GOAL.md) and [the preview handoff](handoffs/preview.md).',
    'No implementation or release is requested by this handoff.', '',
    '## Run this plan', '', '```text', command, '```', ''
  ].join('\n'));
  add('plan/lantern/handoffs/preview.md', [
    '# Preview handoff', '', 'Revision 4', '',
    'The coordinator owns L1 through L4. Start only after the owner confirms retention.',
    'Use the local label “Harbor”. Implement the preview in preview.mjs. Do not publish.',
    ...legacy ? [] : [
      'For L1 through L3 use writing-code. Export preview(label) and reopen() from preview.mjs.',
      'Return the label as text. Throw a TypeError for a blank label. Reopen returns the saved label or null after expiry.',
      'For L4 use writing-tests. The coordinator owns preview.test.mjs. Use verifying-agent-work for independent checks.',
      'The owner will decide retention in a separate session. Do not start implementation at delivery.',
    ],
    'L1 must display Harbor. L2 must preserve it on reopen under the approved retention policy.',
    'L3 must reject a blank label. L4 must exercise all three behaviors with node --test preview.test.mjs.',
    'Save the observed output and any gaps in the progress record. Stop on a policy conflict.', ''
  ].join('\n'));
  execFileSync(process.execPath, [join(temp, 'skills/planning-agent-work/scripts/goal.mjs'), 'plan/lantern', '--check'], { cwd: temp });
  if (legacy) add('package.md', 'Lantern reads a local label. Run node label.mjs to print ready. No network access.\n');
  if (legacy) add('label.mjs', "console.log('ready');\n");
  return { files, command };
}

/** Give the README task a working package with its own owner instructions. */
export function transferFixture(temp, files, instructions) {
  const packageFiles = Object.fromEntries(Object.entries(files).filter(([path]) => path.startsWith('skills/')));
  const inputs = {
    'AGENTS.md': instructions + '\n## README delivery\n\nThe owner approved the package vision. Deliver the public README in chat. Use only local files and checks. Do not open external links, contact services, edit files or publish.\n',
    'VISION.md': '# Lantern\n\n## Vision\n\nDevelopers can read a status label from a local checkout without a network connection. The tool does not update the label or watch for changes.\n',
    'package.md': 'Lantern prints the status in the adjacent label.txt file. Run the CLI from this checkout with Node.js 22 or later. No dependencies or network access are required.\n',
    'package.json': JSON.stringify({ name: 'lantern', private: true, type: 'module', engines: { node: '>=22' } }) + '\n',
    'label.mjs': "import { readFileSync } from 'node:fs';\nprocess.stdout.write(readFileSync(new URL('./label.txt', import.meta.url)));\n",
    'label.txt': 'ready\n',
  };
  mkdirSync(temp, { recursive: true });
  for (const [file, text] of Object.entries(inputs)) {
    packageFiles[file] = join(temp, file);
    writeFileSync(packageFiles[file], text);
  }
  return packageFiles;
}
