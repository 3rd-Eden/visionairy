import path from 'node:path';

export function localTarget(spec, base) {
  if (!spec.startsWith('file:')) return null;
  return path.resolve(base, spec.slice(5));
}
