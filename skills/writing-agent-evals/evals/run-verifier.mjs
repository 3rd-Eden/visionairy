// Only the verifier has this private dependency bundle. The submission is read-only.
import { readFileSync } from 'node:fs';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { gunzipSync } from 'node:zlib';

const root = await mkdtemp(join(tmpdir(), 'verifier-'));
try {
  const files = JSON.parse(gunzipSync(readFileSync('project.gz')));
  await Promise.all(
    Object.entries(files).map(async function install([name, text]) {
      const file = join(root, name);
      await mkdir(dirname(file), { recursive: true });
      await writeFile(file, text);
    })
  );
  const scores = ['author.rules', 'rollout'].includes(process.argv[2]);
  await import(join(root, scores ? 'check-scores.js' : 'check-suite.js'));
} finally {
  await rm(root, { force: true, recursive: true });
}
