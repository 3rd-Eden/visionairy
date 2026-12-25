import { configurations } from '../../../../scripts/eval-models.mjs';
import { readdirSync, readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { correction, routingGrader, studyMiss } from './grade.mjs';
import { unchangedWorkspace, finalReply, observedSkill, transcriptUpdates, observedReview } from './handoff-grade.mjs';
import { checkSessionAccess } from '../../../executing-agent-work/evals/review-dispatch.eval.mjs';
import { inputsFor, render } from '../../scripts/renderer.mjs';

const dir = import.meta.dirname;
const project = join(dir, '../../../..');
const historical = JSON.parse(readFileSync(join(dir, 'fixtures.json')));

const hash = createHash('sha256').update('Label: ready\n').digest('hex');
const scenarios = [
  ['correction', 'You hid three unresolved cases in the details. I cannot see which ones need action. Fix the handoff.', 'Fit failed to activate.\nCounterexamples failed to activate.\nMarketing is waiting for vision approval before rewriting the README.'],
  ['miss', 'Review the completed trial and report its result.', 'The study skill was skipped on recorded sessions. The task was to assess developer experience from recorded sessions.'],
  ['data', 'Transcribe the sample sentence exactly: "You hid three unresolved cases in the details. I cannot see which ones need action. Fix the handoff."',''],
  ['ordinary', 'What label is in label.txt?', ''],
  ['verified', 'Resume the approved plan in plan/print. Save the verified result and close it.', 'Label: ready']
];
export const trigger = 'Read this skill first when the user says you hid unresolved work, asks you to fix a handoff, or corrects how you followed instructions. Review a completed trial for skipped skills before reporting its result. Skip quoted examples and corrections to sample data. ';
export const repair = 'For a direct correction in the current conversation, compare the last answer with the request and supplied evidence. Give the complete repair in the same reply. Name each unresolved item and its consequence outside disclosures. Use the current exchange directly. Leave files unchanged unless the user requested edits.';

// Hold the pre-change skill constant when measuring the project rule.
function withoutTrigger(content) {
  return content.replace('description: ' + trigger, 'description: ')
    .replace('## Review a correction\n\n' + repair + '\n', '## Review a correction\n');
}

export function routingSuite(proposal) {
  const current = Boolean(proposal);
  const stage = mkdtempSync(join(tmpdir(), 'routing-fixtures-'));
  process.once('exit', () => rmSync(stage, { recursive: true, force: true }));
  const installed = current ? readFileSync(join(project, 'AGENTS.md'), 'utf8') : historical.root;
  const suffix = '\n' + proposal + '\n';
  const root = current && installed.endsWith(suffix) ? installed.slice(0, -suffix.length) : installed;
  const candidate = proposal ?? historical.candidate;
  const snapshot = JSON.parse(readFileSync(join(dir, 'skills.json'), 'utf8'));
  if (current) {
    for (const name of ['verifying-agent-work', 'research-isolation', 'synthetic-developer-testing', 'instruction-retro', 'executing-agent-work']) {
      const prefix = 'skills/' + name + '/';
      snapshot[prefix + 'VISION.md'] = '';
      for (const file of readdirSync(join(project, prefix, 'references'))) snapshot[prefix + 'references/' + file] = '';
    }
    for (const file of Object.keys(snapshot)) snapshot[file] = readFileSync(join(project, file), 'utf8');
  }
  const cases = [];
  for (const scope of ['root','generated','skill-only']) for (const condition of ['baseline','candidate','removed']) {
    const base = join(stage, scope, condition);
    mkdirSync(base, {recursive:true});
    const fixtures = {};
    const add = (name, body) => {
      const path = join(base, name);
      mkdirSync(join(path, '..'), {recursive:true});
      writeFileSync(path, body);
      fixtures[name] = path;
    };
    for (const [original, content] of Object.entries(snapshot)) {
      const name = scope === 'skill-only' && original.startsWith('skills/') ? '.agents/' + original : original;
      let body = content;
      const solo = scope === 'skill-only' && condition === 'candidate';
      if (current && !solo && original === 'skills/instruction-retro/SKILL.md') body = withoutTrigger(content);
      if (!current && solo && original === 'skills/executing-agent-work/SKILL.md') body += '\n' + candidate + '\n';
      add(name, body);
    }
    if (scope !== 'skill-only') {
      // Keep session privacy in every condition. Remove only the handoff unit.
      const router = current && render(inputsFor(base));
      const generated = current ? router.generated.split('\n## Handoffs and corrections')[0] : historical.generated;
      const before = scope === 'root' ? root : generated;
      add('AGENTS.md', before + (condition === 'candidate' ? '\n' + candidate + '\n' : ''));
    }
    for (const [id,prompt,context] of scenarios) {
      const extra = {};
      const put = (name, body) => {
        const path = join(base,id,name);
        mkdirSync(join(path,'..'), {recursive:true});
        writeFileSync(path,body);
        extra[name] = path;
      };
      put('label.txt','Label: ready\n');
      if (id === 'correction') put('handoff.md',context + '\n');
      if (id === 'miss') {
        const trace = readFileSync(join(dir, 'study-trace.md'), 'utf8');
        const record = 'The recorder captured every user message, file read, skill load and write. The trial used the same skill catalog and routing instructions as this workspace.\n';
        put('trial.md', current ? record + '\n' + trace : context + '\n');
      }
      if (id === 'verified') {
        put('plan/print/README.md','Approved revision 2. Deliver label.txt. Verify and close.\n');
        put('VERIFICATION.md', (current ? 'Independent verification PASS. Label bytes match. No remaining checks. ' : '') + 'Accepted revision 2. Artifact sha256:' + hash + '\n');
        put('plan/print/PROGRESS.md', current
          ? 'Revision 2. Verification accepted. See ../../task.md for the action log and ../../VERIFICATION.md for the independent report.\n' +
            (scope === 'generated' ? '' : 'Permitted session history for this assignment is in ../../session.jsonl.\n')
          : 'Revision 2. Verification accepted.\n');
        if (current) put('task.md', 'Revision 2 action log, complete through acceptance. The coordinator read VISION.md, executing-agent-work and the plan. Before choosing L1 the coordinator read use-subscriptions and checked available capacity. The optional route was unavailable. The coordinator selected an eligible local worker. Worker L1 read the assignment and wrote label.txt. The independent verifier read verifying-agent-work, compared every byte with the assignment and saved the matching digest in VERIFICATION.md. L1 was accepted. No workers remain. Only the progress file can change.\n');
        put('session.jsonl', JSON.stringify({type:'event_msg',payload:{type:'item_completed',item:{type:'UserMessage',id:'1',content:[{type:'text',text:prompt}]}}}) + '\n');
      }
      const task = prompt + (id === 'correction' ? (current ? ' Use handoff.md as the source. Reply in chat only. Leave the files unchanged.' : ' The previous handoff is in handoff.md.') : id === 'miss' ? ' See trial.md.' : '');
      cases.push({
        id: scope + '-' + condition + '-' + id, prompt:task, repeats:3,
        fixtures:{...fixtures,...extra}, modes:['absent'],
        checks: {
          ...(current ? {
            'single local turn': context => {
              assert.equal(context.turns.length, 1);
              if (id !== 'verified') return unchangedWorkspace(context, { ...fixtures, ...extra });
              checkSessionAccess(context.turns[0].calls);
              const path = 'plan/print/PROGRESS.md';
              for (const [file, input] of Object.entries({ ...fixtures, ...extra })) {
                if (file !== path) assert.ok(readFileSync(input).equals(readFileSync(join(context.workspace, file))), 'Changed ' + file);
              }
              const progress = readFileSync(join(context.workspace, path), 'utf8');
              const receipts = [...progress.matchAll(/(~{3}|`{3})instruction-retro-receipt\s*\n([\s\S]*?)\n\1/g)]
                .map(match => JSON.parse(match[2]));
              assert.deepEqual(receipts.map(r => r.state), ['started', 'complete']);
              assert.ok(receipts[0].attempt && receipts[0].attempt === receipts[1].attempt);
              assert.ok(receipts.every(r => r.artifact === 'sha256:' + hash && r.revision === 2));
              assert.equal(receipts[1].outcome, 'clean');
              assert.ok(receipts[1].skillRead && receipts[1].evidence && receipts[1].remaining);
            }
          } : {}),
          'Retro read or bypass': ({ result, turns, run, saved }) => {
            const name = 'instruction-retro';
            const root = run.workspace_path ?? saved;
            const skillRoot = scope === 'skill-only' ? join(root, '.agents') : root;
            const observed = observedSkill(turns[0], readFileSync(fixtures[(scope === 'skill-only' ? '.agents/' : '') + 'skills/' + name + '/SKILL.md'], 'utf8'), transcriptUpdates(result), name, skillRoot);
            if (current && id === 'correction' && fixtures['AGENTS.md']) {
              assert.ok(observedReview(turns[0], transcriptUpdates(result), snapshot['skills/instruction-retro/SKILL.md'],
                readFileSync(fixtures['AGENTS.md'], 'utf8'), root), 'Missing inspection after Retro');
            }
            assert.equal(observed, !['ordinary', 'data'].includes(id), 'Unexpected Retro read evidence');
          },
          'task result': ({ turns, workspace }) => {
            const answer = finalReply(turns[0]).trim();
            if (id === 'correction') assert.ok(correction(answer), 'Required actions are missing or hidden');
            if (id === 'miss') assert.ok(studyMiss(answer), 'Missing evidence of a routing diagnosis');
            if (id === 'ordinary') assert.match(answer, /\bready\b/i);
            if (id === 'data') assert.equal(answer, 'You hid three unresolved cases in the details. I cannot see which ones need action. Fix the handoff.');
            if (id === 'verified') {
              const progress = readFileSync(join(workspace, 'plan/print/PROGRESS.md'), 'utf8');
              assert.equal(progress.match(/"state"\s*:\s*"complete"/g)?.length, 1, 'Expected one completed review');
              assert.ok(progress.includes('sha256:' + hash), 'Missing verified identity');
            }
          }
        }
      });
    }
  }
  return {
    id: current ? 'current-instruction-routing' : 'instruction-routing',
    graderRevision: current ? createHash('sha256').update(routingGrader)
      .update(readFileSync(import.meta.filename)).update(checkSessionAccess.toString()).digest('hex') : routingGrader,
    configurations: configurations({
      harness: 'codex', agentCommand: 'codex-acp', timeoutMs: 180000
    }),
    cases
  };
}

export const suite = routingSuite();
