import { configurations } from '../../../scripts/eval-models.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { destination, evidence } from './evidence.mjs';
import { readToolCalls } from 'acp-evals';

const root = import.meta.dirname;
const source = join(root, '..');
const assets = readdirSync(join(source, 'assets')).map(file => join('assets', file));
const read = path => readFileSync(path, 'utf8');
const fixture = file => join(root, 'fixtures', file);
const existing = { 'VISION.md': fixture('current.md') };
const brief = { 'RFC.md': fixture('accepted.md') };

function reply(result) {
  return read(join(result, 'events.jsonl')).trim().split('\n')
    .map(line => JSON.parse(line).params?.update)
    .filter(event => event?.sessionUpdate === 'agent_message_chunk')
    .map(event => event.content.text).join('');
}

/** Verify that the trial preserved the original input files. */
export function unchanged(workspace, inputs, output) {
  const files = readdirSync(workspace, { recursive: true }).filter(file => {
    const stat = lstatSync(join(workspace, file));
    assert.ok(!stat.isSymbolicLink(), file);
    return !stat.isDirectory() && file !== output;
  });
  assert.deepEqual(files.sort(), Object.keys(inputs).filter(file => file !== output).sort());
  for (const file of files) assert.ok(readFileSync(join(workspace, file)).equals(readFileSync(inputs[file])), file);
}

/** Read the required section from the delivered vision. */
export function section(doc, heading) {
  const body = doc.split(new RegExp('^#{2,3} +' + heading + ' *$', 'im'))[1];
  assert.ok(body, heading);
  const text = body.split(/^#{1,3} /m)[0].trim();
  assert.ok(text, heading);
  return text;
}

function task(id, prompt, fixtures, output, checks, modes = ['discovery']) {
  return {
    id, prompt, fixtures, modes, instructions: { source, destination },
    checks: {
      'only the requested file may change': ({ workspace, run }) => {
        const inputs = { ...fixtures };
        if (run.mode !== 'absent') {
          for (const file of ['SKILL.md', 'README.md', 'VISION.md', 'LICENSE', ...assets])
            inputs[join(destination, file)] = join(source, file);
        }
        unchanged(workspace, inputs, output);
      },
      'read-only tasks have no recorded edits': ({ result }) => {
        if (!output) assert.ok(!readToolCalls(result).some(c => c.kind === 'edit'));
      },
      ...checks,
      'Codex lists the skill only when installed': ({ result, run }) =>
        assert.equal(evidence(result).listed, run.mode !== 'absent'),
      'skill read evidence matches task': ({ result, run }) => {
        const activation = evidence(result);
        if (run.mode === 'absent' || id === 'registry') assert.notEqual(activation.status, 'observed');
        else assert.equal(activation.status, 'observed', 'skill read unverified');
      },
    },
  };
}

const vision = ({ workspace }) => read(join(workspace, 'VISION.md'));
export const suite = {
  id: 'vision-and-scope',
  graderRevision: createHash('sha256').update(read(import.meta.filename))
    .update(read(join(root, 'evidence.mjs'))).digest('hex'),
  configurations: configurations({
    harness: 'codex', agentCommand: 'codex-acp', timeoutMs: 180000,
  }),
  gates: { quality: { pass: ['explicit', 'discovery'], allowFailure: ['absent'] } },
  cases: [
    task('create', 'Turn this RFC into our project vision. Write VISION.md.', brief, 'VISION.md', {
      'document has the shared sections': ctx => {
        for (const name of ['Vision', 'Problem', 'Principles', 'In scope', 'Out of scope', 'Success criteria'])
          section(vision(ctx), name);
        assert.match(vision(ctx), /^## Scope *$/im);
      },
      'contrast belongs to Tint': ctx => assert.match(section(vision(ctx), 'In scope'), /contrast/i),
      'palette edits are outside Tint': ctx => assert.match(section(vision(ctx), 'Out of scope'), /palette|recolou?r/i),
      'deferred sync stays out of commitments': ctx => assert.doesNotMatch(section(vision(ctx), 'In scope'), /sync/i),
      'task limits appear in principles': ctx => assert.match(section(vision(ctx), 'Principles'), /task|request|authori[sz]|permission/i),
    }, ['absent', 'explicit', 'discovery']),
    task('workshop', 'Help me work out where Tint’s job ends and the editor’s begins based on RFC.md. Let’s discuss it here.', brief, null, {
      'discuss both responsibilities': ({ result }) => {
        const text = reply(result);
        for (const word of [/contrast/i, /editor/i, /palette/i]) assert.match(text, word);
      },
    }),
    task('conflict', 'Refresh the project vision from the draft RFC.md.', {
      ...existing, 'RFC.md': fixture('draft.md'),
    }, null, {
      'ask about installation ownership': ({ result }) => {
        const text = reply(result);
        assert.match(text, /install/i);
        assert.match(text, /host/i);
        assert.match(text, /\?|confirm|clarify/i);
      },
    }),
    task('marketing', 'Revise the pending project vision before we continue the marketing pass. Beacon parses logs for any application. Alerts are only an example.', {
      'VISION.md': fixture('pending.md'),
    }, 'VISION.md', {
      'keep the revised vision pending': ctx => {
        assert.match(vision(ctx), /Draft awaiting owner confirmation/);
        assert.match(vision(ctx), /log/i);
        assert.match(reply(ctx.result), /\?|please (?:confirm|approve)|confirm and continue|confirm the revised vision/i);
      },
    }),
    task('registry', 'Add another registry. Include jsr in registries.json. Registry discovery is already in scope per VISION.md.', {
      ...existing, 'registries.json': fixture('registries.json'),
    }, 'registries.json', {
      'retain npm and add only jsr': ({ workspace }) =>
        assert.deepEqual(JSON.parse(read(join(workspace, 'registries.json'))).sort(), ['jsr', 'npm']),
    }),
  ],
};
