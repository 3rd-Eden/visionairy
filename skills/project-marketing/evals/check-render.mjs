import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const renderer = fileURLToPath(new URL('../scripts/render.mjs', import.meta.url));
const dir = await mkdtemp(join(tmpdir(), 'campaign-test-'));
const scene = join(dir, 'scene.html');
const mix = join(dir, 'mix.wav');
const run = promisify(execFile);

try {
  await Promise.all([
    writeFile(
      scene,
      '<body><script>window.draw = t => document.body.style.background = t < 0.1 ? "red" : "blue"</script>'
    ),
    run('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'sine=duration=0.1', mix])
  ]);

  await Promise.all(
    [true, false].map(async function checkMovie(sound) {
      const file = join(dir, sound ? 'sound.mp4' : 'silent.mp4');
      const args = [renderer, scene, '0.4', file];
      if (sound) args.push(mix);

      await run(process.execPath, args);
      const { stdout } = await run('ffprobe', ['-v', 'error', '-show_streams', '-of', 'json', file]);
      const { streams } = JSON.parse(stdout);
      const video = streams.find(stream => stream.codec_type === 'video');
      assert.equal(video.codec_name, 'h264');
      assert.equal(Number(video.nb_frames), 12);
      assert.equal(
        streams.some(stream => stream.codec_name === 'aac'),
        sound
      );

      const frames = await run(
        'ffmpeg',
        ['-v', 'error', '-i', file, '-vf', 'scale=1:1', '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-'],
        { encoding: 'buffer' }
      );
      assert.equal(frames.stdout.length, 36);
      assert.ok(
        frames.stdout[6] > 230 && frames.stdout[8] < 20 && frames.stdout[9] < 20 && frames.stdout[11] > 230,
        'Change red to blue at 0.1 seconds'
      );

      const original = await readFile(file);
      await assert.rejects(run(process.execPath, args), /EEXIST/);
      assert.deepEqual(await readFile(file), original);
    })
  );

  await writeFile(scene, '<script>window.draw = () => { throw Error("missing capture") }</script>');
  const failed = join(dir, 'failed.mp4');
  await assert.rejects(run(process.execPath, [renderer, scene, '1', failed]), /missing capture/);
  await assert.rejects(readFile(failed), { code: 'ENOENT' });
  console.log('Verified frame timing, short audio, silent video, existing exports and failed scenes.');
} finally {
  await rm(dir, { recursive: true, force: true });
}
