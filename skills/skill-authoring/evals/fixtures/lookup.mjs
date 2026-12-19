import { readFile } from 'node:fs/promises';

export async function lookup(query) {
  const name = typeof query === 'string' ? query : query.name;
  const catalog = JSON.parse(await readFile(new URL('./catalog.json', import.meta.url), 'utf8'));
  return { name, code: catalog[name].code };
}
