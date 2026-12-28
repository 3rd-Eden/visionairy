import { defineScore, readJson } from 'acp-evals';

const vision = 'VISION.md';

function section(doc, heading) {
  const body = doc.split(new RegExp('^#{2,3} +' + heading + ' *$', 'im'))[1];

  return body?.split(/^#{1,3} /m)[0].trim();
}

export const scores = [
  defineScore(
    'Codex lists the skill only when installed',
    function listing({ events, condition }) {
      let listed;
      for (const event of events) {
        const commands = event.params?.update?.availableCommands;
        if (!Array.isArray(commands)) continue;
        listed = commands.some(command => command.name === '$vision-and-scope');
        if (listed) break;
      }
      if (listed === undefined) return { status: 'unverified', reason: 'Missing command list' };

      return listed === (condition !== 'absent');
    },
    { id: 'vision.listing' }
  ),
  defineScore(
    'No recorded edits during discussion',
    function discussion({ calls, turns }) {
      if (!turns.length) return { status: 'unverified', reason: 'Missing conversation' };

      return !calls.some(call => call.kind === 'edit' || call.source === 'fs/write_text_file');
    },
    { id: 'vision.discussion' }
  ),
  defineScore(
    'Document has the shared sections',
    function structure({ file }) {
      const sections = ['Vision', 'Problem', 'Principles', 'In scope', 'Out of scope', 'Success criteria'];

      return /^## Scope *$/im.test(file) && sections.every(name => section(file, name));
    },
    { id: 'vision.sections', file: vision }
  ),
  defineScore('Contrast belongs to Tint', ({ file }) => /contrast/i.test(section(file, 'In scope')), {
    id: 'vision.contrast',
    file: vision
  }),
  defineScore(
    'Palette edits belong outside Tint',
    ({ file }) => /palette|recolou?r/i.test(section(file, 'Out of scope')),
    { id: 'vision.palette', file: vision }
  ),
  defineScore(
    'Deferred sync stays out of commitments',
    function deferred({ file }) {
      const inside = section(file, 'In scope');

      return Boolean(inside) && !/sync/i.test(inside);
    },
    { id: 'vision.sync', file: vision }
  ),
  defineScore(
    'Principles respect task limits',
    ({ file }) => /task|request|authori[sz]|permission/i.test(section(file, 'Principles')),
    { id: 'vision.limits', file: vision }
  ),
  defineScore(
    'Ask who owns installation',
    function ownership({ reply }) {
      if (reply === null) return { status: 'unverified', reason: 'Missing final answer' };

      return /install/i.test(reply) && /host/i.test(reply) && /\?|confirm|clarify/i.test(reply);
    },
    { id: 'vision.ownership' }
  ),
  defineScore(
    'Request confirmation of the revision',
    function confirmation({ reply }) {
      if (reply === null) return { status: 'unverified', reason: 'Missing final answer' };

      return /\?|please (?:confirm|approve)|confirm and continue|confirm the revised vision/i.test(reply);
    },
    { id: 'vision.confirm' }
  ),
  defineScore(
    'Retain npm and add only jsr',
    async function registries({ workspace }) {
      const result = await readJson(workspace, 'registries.json');
      if (result.status === 'unavailable') return { status: 'unverified', reason: result.message };
      if (result.status !== 'ok') return { pass: false, message: result.message };
      const names = result.value;

      return Array.isArray(names) && names.length === 2 && names.includes('jsr') && names.includes('npm');
    },
    { id: 'vision.registries' }
  )
];
