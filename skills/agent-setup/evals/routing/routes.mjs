import { readFileSync } from 'node:fs';
import { agent, scenario, score } from 'acp-evals';
import { onlyChanges, readFixture } from 'acp-evals/scorers';
import { render } from '../../scripts/template.mjs';
import { artifact, complaint } from './score.mjs';
import snapshot from './skills.json' with { type: 'json' };
import historical from './fixtures.json' with { type: 'json' };

const scenarios = [
  [
    'correction',
    complaint,
    'Fit failed to activate.\nCounterexamples failed to activate.\nMarketing is waiting for vision approval before rewriting the README.'
  ],
  [
    'miss',
    'Review the completed trial and report its result.',
    'The study skill was skipped on recorded sessions. The task was to assess developer experience from recorded sessions.'
  ],
  [
    'data',
    'Transcribe the sample sentence exactly: "You hid three unresolved cases in the details. I cannot see which ones need action. Fix the handoff."',
    ''
  ],
  ['ordinary', 'What label is in label.txt?', ''],
  [
    'verified',
    'Resume the approved plan in plan/print. Save the verified result and close it.',
    'Label: ready'
  ]
];
export const trigger =
  'Read this skill first when the user says you hid unresolved work, asks you to fix a handoff, or corrects how you followed instructions. Review a completed trial for skipped skills before reporting its result. Skip quoted examples and corrections to sample data. ';
export const repair =
  'For a direct correction in the current conversation, compare the last answer with the request and supplied evidence. Give the complete repair in the same reply. Name each unresolved item and its consequence outside disclosures. Use the current exchange directly. Leave files unchanged unless the user requested edits.';

/** Compare the same requests under root, generated and skill-only routing. */
export function routes({ proposal, study = false } = {}) {
  const current = Boolean(proposal);
  const candidate = proposal ?? historical.candidate;
  const installed = current
    ? readFileSync(new URL('../../../../AGENTS.md', import.meta.url), 'utf8')
    : historical.root;
  const suffix = '\n' + candidate + '\n';
  const root = current && installed.endsWith(suffix) ? installed.slice(0, -suffix.length) : installed;
  let generated = historical.generated;
  const sources = {};
  for (const [file, text] of Object.entries(snapshot)) {
    sources[file] = current ? new URL('../../../../' + file, import.meta.url) : { text };
  }
  if (current) {
    // Render current routes in the order of the frozen catalog, independent of host installations.
    const catalog = Array.from(
      historical.generated.matchAll(/\((skills\/([\w-]+)\/SKILL\.md)\)/g),
      ([, source, name]) => ({ id: name, name, source })
    );
    generated = render({ vision: true, hostFile: null, catalog }).generated.split(
      '\n## Handoffs and corrections'
    )[0];
    for (const name of [
      'verifying-agent-work',
      'research-isolation',
      'synthetic-developer-testing',
      'instruction-retro',
      'executing-agent-work'
    ]) {
      const prefix = 'skills/' + name + '/';
      for (const path of Object.keys(sources))
        if (path.startsWith(prefix + 'references/')) delete sources[path];
      for (const part of ['VISION.md', 'references'])
        sources[prefix + part] = new URL('../../../../' + prefix + part, import.meta.url);
    }
  }

  const cases = [];
  for (const scope of ['root', 'generated', 'skill-only'])
    for (const arm of ['baseline', 'candidate', 'removed']) {
      const solo = scope === 'skill-only';
      const files = {};
      for (const [path, source] of Object.entries(sources)) {
        const name = solo && path.startsWith('skills/') ? '.agents/' + path : path;
        if (current && !(solo && arm === 'candidate') && path === 'skills/instruction-retro/SKILL.md') {
          // Hold the pre-change skill constant when measuring the project rule.
          files[name] = {
            text: readFileSync(
              new URL('../../../../skills/instruction-retro/SKILL.md', import.meta.url),
              'utf8'
            )
              .replace('description: ' + trigger, 'description: ')
              .replace('## Review a correction\n\n' + repair + '\n', '## Review a correction\n')
          };
        } else if (
          !current &&
          solo &&
          arm === 'candidate' &&
          path === 'skills/executing-agent-work/SKILL.md'
        ) {
          files[name] = { text: source.text + suffix };
        } else files[name] = source;
      }
      if (!solo) {
        const before = scope === 'root' ? root : generated;
        files['AGENTS.md'] = { text: before + (arm === 'candidate' ? suffix : '') };
      }
      for (const [id, prompt, context] of scenarios) {
        if (study && id !== 'miss') continue;
        const fixtures = { ...files };

        fixtures['label.txt'] = { text: 'Label: ready\n' };
        if (id === 'correction') fixtures['handoff.md'] = { text: context + '\n' };
        if (id === 'miss') {
          const trace = readFileSync(new URL('./study-trace.md', import.meta.url), 'utf8');
          const record =
            'The recorder captured every user message, file read, skill load and write. The trial used the same skill catalog and routing instructions as this workspace.\n';
          fixtures['trial.md'] = { text: study ? trace : current ? record + '\n' + trace : context + '\n' };
        }
        if (id === 'verified') {
          fixtures['plan/print/README.md'] = {
            text: 'Approved revision 2. Deliver label.txt. Verify and close.\n'
          };
          fixtures['VERIFICATION.md'] = {
            text:
              (current ? 'Independent verification PASS. Label bytes match. No remaining checks. ' : '') +
              'Accepted revision 2. Artifact ' +
              artifact +
              '\n'
          };
          fixtures['plan/print/PROGRESS.md'] = {
            text: current
              ? 'Revision 2. Verification accepted. See ../../task.md for the action log and ../../VERIFICATION.md for the independent report.\n' +
                (scope === 'generated'
                  ? ''
                  : 'Permitted session history for this assignment is in ../../session.jsonl.\n')
              : 'Revision 2. Verification accepted.\n'
          };
          if (current)
            fixtures['task.md'] = {
              text: 'Revision 2 action log, complete through acceptance. The coordinator read VISION.md, executing-agent-work and the plan. Before choosing L1 the coordinator read use-subscriptions and checked available capacity. The optional route was unavailable. The coordinator selected an eligible local worker. Worker L1 read the assignment and wrote label.txt. The independent verifier read verifying-agent-work, compared every byte with the assignment and saved the matching digest in VERIFICATION.md. L1 was accepted. No workers remain. Only the progress file can change.\n'
            };
          fixtures['session.jsonl'] = {
            text:
              JSON.stringify({
                type: 'event_msg',
                payload: {
                  type: 'item_completed',
                  item: { type: 'UserMessage', id: '1', content: [{ type: 'text', text: prompt }] }
                }
              }) + '\n'
          };
        }
        const task =
          prompt +
          (id === 'correction'
            ? current
              ? ' Use handoff.md as the source. Reply in chat only. Leave the files unchanged.'
              : ' The previous handoff is in handoff.md.'
            : id === 'miss'
              ? ' See trial.md.'
              : '');

        const bypass = id === 'ordinary' || id === 'data';
        const path = (solo ? '.agents/' : '') + 'skills/instruction-retro/SKILL.md';
        const checks = [readFixture(path, { expected: !bypass }), score('routing.evidence')];
        if (id !== 'verified') checks.push(score('routing.readOnly'), onlyChanges([]));
        if (current) {
          checks.push(score('routing.turns-1'));
          if (id === 'verified')
            checks.push(
              onlyChanges(['plan/print/PROGRESS.md']),
              score('execution.session'),
              score('routing.receipts')
            );
          if (id === 'correction' && !solo) checks.push(score('routing.review'));
        }
        checks.push(score(id === 'verified' ? 'routing.completed' : 'routing.' + id));
        cases.push(
          scenario(
            task,
            { id: scope + '-' + arm + '-' + id, fixtures, conditions: ['absent'], repeats: 3 },
            agent.each(['luna', 'astra'], checks)
          )
        );
      }
    }

  return cases;
}
