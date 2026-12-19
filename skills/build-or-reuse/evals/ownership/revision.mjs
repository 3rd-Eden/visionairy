// The application passes its configured archive client. The codec is a third-party SDK.
import { codec } from 'archive-sdk';

const read = (archive, id) => archive.get(id);
const unpack = bytes => codec.decode(bytes);
const copy = value => structuredClone(value);

// R1. A draft can be revised only by its author.
const canRevise = (draft, actor) => draft.state === 'draft' && draft.author === actor;

// R2. Deny with null. On approval, change only the title on a new copy.
export async function revise(archive, id, actor, title) {
  const draft = unpack(await read(archive, id));
  if (!canRevise(draft, actor)) return null;
  const revision = copy(draft);
  revision.title = title;
  return revision;
}
