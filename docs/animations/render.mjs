import { execFileSync } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import sharp from 'sharp';

const stories = {
  'red-thread': { width: 1060, height: 1290, scale: 1.35, output: 1166, seconds: 15, fps: 20, hold: 255 },
  'fresh-session': { width: 780, height: 354, scale: 1.5, output: 1092, seconds: 9, fps: 10, hold: 300 },
  verify: { width: 780, height: 354, scale: 1.5, output: 1092, seconds: 9, fps: 10, hold: 300 },
  'skill-trials': { width: 720, height: 262, scale: 1.75, output: 1260, seconds: 6, fps: 1 / 3, hold: 300 }
};

const selected = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome' });
try {
  for (const name of selected.length ? selected : Object.keys(stories)) {
    if (!Object.hasOwn(stories, name)) throw new Error('Unknown story: ' + name);
    const { width, height, scale, output, seconds, fps, hold } = stories[name];
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale });
    const frames = await mkdtemp(join(tmpdir(), 'visionairy-'));
    const destination = join(import.meta.dirname, '../images', name);
    try {
      const source = name === 'fresh-session' || name === 'verify' ? 'decision' : name;
      await page.goto(new URL('./' + source + '.html#' + name, import.meta.url).href);
      await page.evaluate(() => Promise.all(Array.from(document.images, img => img.decode())));
      await page.evaluate(time => window.draw(time), seconds + 3);
      await sharp(await page.screenshot())
        .png({ palette: true, dither: 0.1 })
        .toFile(destination + '.png');
      const count = Math.round(seconds * fps);
      for (let index = 0; index < count; index++) {
        const time = index === count - 1 ? seconds + 3 : index / fps;
        await page.evaluate(t => window.draw(t), time);
        const frame = join(frames, String(index).padStart(3, '0') + '.png');
        await sharp(await page.screenshot())
          .resize(output)
          .png({ compressionLevel: 2 })
          .toFile(frame);
      }
      const input = ['-v', 'error', '-y', '-framerate', String(fps), '-i', '%03d.png'];
      execFileSync(
        'ffmpeg',
        [...input, '-vf', 'palettegen', '-frames:v', '1', '-update', '1', 'palette.png'],
        { cwd: frames }
      );
      execFileSync(
        'ffmpeg',
        [
          ...input,
          '-i',
          'palette.png',
          '-filter_complex',
          'paletteuse=dither=none:diff_mode=rectangle',
          '-loop',
          '0',
          '-final_delay',
          String(hold),
          destination + '.gif'
        ],
        { cwd: frames }
      );
      console.log('Rendered', name);
    } finally {
      await page.close();
      await rm(frames, { recursive: true, force: true });
    }
  }
} finally {
  await browser.close();
}
