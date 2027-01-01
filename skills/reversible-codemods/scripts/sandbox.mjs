import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { constants } from 'node:fs';
import { chmod, copyFile, lstat, mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';

const exec = promisify(execFile);

// The same pinned Node 24 image as ACP-Evals. Never fetch an image during a check.
const image =
  'docker.io/library/node@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f';
const driver = `
  import { buffer } from 'node:stream/consumers';
  import { transform } from '/rule/rule.mjs';
  const source = (await buffer(process.stdin)).toString('utf8');
  const result = await transform(source, { direction: process.argv[1] });
  process.stdout.write(JSON.stringify(result) ?? 'null');
`;

const limits = [
  '--pull=never',
  '--interactive',
  '--read-only',
  '--network=none',
  '--ipc=none',
  '--user=1000:1000',
  '--cap-drop=ALL',
  '--security-opt=no-new-privileges',
  '--hostname=checker',
  '--env=HOME=/tmp',
  '--log-driver=none',
  '--pids-limit=64',
  '--cpus=1',
  '--memory=512m',
  '--memory-swap=512m',
  '--ulimit=nofile=256:256',
  '--ulimit=core=0:0',
  '--ulimit=fsize=16777216:16777216',
  '--tmpfs=/tmp:rw,noexec,nosuid,nodev,size=32m,nr_inodes=4096',
  '--workdir=/tmp'
];

/**
 * Snapshot only the files supplied by the test. Give each invocation its own container.
 * @param {import('./round-trip.mjs').Check} request
 * @param {(run: (direction: 'forward' | 'reverse', source: string, label: string) => Promise<unknown>) => Promise<void>} check
 */
export async function withRule({ rule, files = {}, timeoutMs = 10000 }, check) {
  if (!(rule instanceof URL || typeof rule === 'string'))
    throw new TypeError('Supply rule as a module file path or file URL. In-process callbacks share state.');
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 2147483647)
    throw new RangeError('Set timeoutMs to a positive integer up to 2147483647.');
  for (const name of Object.keys(files)) {
    if (
      name === 'rule.mjs' ||
      name.split('/').some(part => !/^[a-zA-Z0-9_@.-]+$/.test(part) || part === '.' || part === '..')
    )
      throw new Error('Invalid rule file destination: ' + name);
  }

  const root = await mkdtemp(join(tmpdir(), 'revertible-'));
  const work = join(root, 'rule');
  const options = {
    cwd: root,
    timeout: 10000,
    killSignal: /** @type {const} */ ('SIGKILL'),
    maxBuffer: 4 * 1024 * 1024,
    env: {
      PATH: process.env.PATH,
      HOME: root,
      DOCKER_CONFIG: root,
      DOCKER_HOST: 'unix:///var/run/docker.sock'
    }
  };
  try {
    if (/[,"\\\r\n]/.test(work)) throw new Error('Choose a temporary path without Docker mount delimiters.');
    await mkdir(work);
    await chmod(work, 0o755);
    for (const [name, source] of Object.entries({ ...files, 'rule.mjs': rule })) {
      if (!(await lstat(source)).isFile()) throw new TypeError('Expected a regular file for ' + name);
      let directory = work;
      for (const part of name.split('/').slice(0, -1)) {
        directory = join(directory, part);
        await mkdir(directory, { recursive: true });
        await chmod(directory, 0o755);
      }

      const path = join(work, name);
      await copyFile(source, path, constants.COPYFILE_EXCL);
      await chmod(path, 0o444);
    }

    try {
      await exec('docker', ['image', 'inspect', '--format={{.Id}}', image], options);
    } catch (cause) {
      throw new Error(
        'Need local Docker at /var/run/docker.sock and the pinned image. Run docker pull ' + image,
        { cause }
      );
    }

    await check(async function run(direction, source, label) {
      const name = 'revertible-' + randomUUID();
      try {
        const created = await exec(
          'docker',
          [
            'create',
            '--name=' + name,
            ...limits,
            '--mount=type=bind,src=' + work + ',dst=/rule,readonly,bind-recursive=disabled',
            '--entrypoint=node',
            '--',
            image,
            '--input-type=module',
            '--eval',
            driver,
            direction
          ],
          options
        );
        if (created.stderr) throw new Error('Docker could not apply all limits. ' + created.stderr);

        const signal = AbortSignal.timeout(timeoutMs);
        const pending = exec('docker', ['start', '--attach', '--interactive', name], {
          ...options,
          timeout: 0,
          signal
        });
        const input = pending.child.stdin;
        if (input) {
          input.on('error', () => pending.child.kill('SIGKILL'));
          input.end(source);
        }
        const { stdout } = await pending;

        return JSON.parse(stdout);
      } catch (cause) {
        if (cause instanceof Error && cause.name === 'AbortError')
          throw new Error(label + ' timed out after ' + timeoutMs + ' ms.', { cause });
        const message = cause instanceof Error ? cause.message : String(cause);
        throw new Error(label + ' could not run the rule. ' + message, { cause });
      } finally {
        try {
          await exec('docker', ['rm', '--force', name], options);
        } catch (error) {
          // A failed create can leave no container to remove. Preserve the original diagnosis.
          if (!(error instanceof Error && error.message.includes('No such container'))) throw error;
        }
      }
    });
  } finally {
    await rm(root, { force: true, recursive: true });
  }
}
