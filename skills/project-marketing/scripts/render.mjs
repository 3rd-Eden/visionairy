import { execFileSync } from 'node:child_process';
import { constants, copyFile, mkdtemp, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [scene, duration, output, mix] = process.argv.slice(2);
const fps = 30;
const count = Math.round(Number(duration) * fps);
if (!scene || !output?.endsWith('.mp4') || !Number.isSafeInteger(count) || count < 1) {
  throw new Error('Usage: node render.mjs scene.html seconds output.mp4 [soundtrack.wav]');
}

// Resolve the browser tools in the private campaign directory.
const { chromium } = createRequire(resolve('package.json'))('playwright-core');
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, offline: true });
  const errors = [];
  page.on('pageerror', error => errors.push(error));
  await page.goto(pathToFileURL(resolve(scene)).href);
  await page.evaluate(async function loadAssets() {
    await document.fonts.ready;
    await Promise.all(Array.from(document.images, image => image.decode()));
  });

  const frames = await mkdtemp(join(tmpdir(), 'campaign-'));
  try {
    for (let index = 0; index < count; index++) {
      await page.evaluate(time => window.draw(time), index / fps);
      if (errors.length) throw errors[0];
      await page.screenshot({ path: join(frames, index + '.png') });
    }

    // Keep the entire picture even when the sound ends early.
    const sound = mix
      ? [
          '-i',
          resolve(mix),
          '-map',
          '1:a:0',
          '-c:a',
          'aac',
          '-ar',
          '48000',
          '-ac',
          '2',
          '-af',
          'apad',
          '-shortest'
        ]
      : ['-an'];
    const movie = join(frames, 'movie.mp4');
    execFileSync('ffmpeg', [
      '-v',
      'error',
      '-nostdin',
      '-n',
      '-framerate',
      String(fps),
      '-i',
      join(frames, '%d.png'),
      ...sound,
      '-map',
      '0:v:0',
      '-c:v',
      'libx264',
      '-crf',
      '17',
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
      movie
    ]);

    // Some FFmpeg builds report success when -n refuses an existing file.
    await copyFile(movie, output, constants.COPYFILE_EXCL);
  } finally {
    await rm(frames, { recursive: true, force: true });
  }
} finally {
  await browser.close();
}
