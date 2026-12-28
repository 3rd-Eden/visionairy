import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtempDisposable, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs, promisify } from 'node:util';
import { installIssue } from './public-install.mjs';

const { values, positionals } = parseArgs({
  options: { keep: { type: 'string', multiple: true } },
  allowPositionals: true
});
if (positionals.length !== 1) throw new Error('Supply a trusted, self-contained HTML page.');
const [path] = positionals;
const html = await readFile(path, 'utf8');

// A successful click can hide a lost example. Check the original inputs before starting Chrome.
const blocks = Array.from(html.matchAll(/<pre\b[^>]*>([\s\S]*?)<\/pre>/gi), match => match[1]);
for (const input of values.keep ?? []) {
  if (!input.trim() || !blocks.some(block => block.includes(input))) {
    throw new Error('An original input is missing from the code blocks. Restore that case and run it.');
  }
}

// The page and the Copy button can agree on the wrong installation.
const manifest = existsSync('package.json') ? JSON.parse(await readFile('package.json', 'utf8')) : {};
const problem = installIssue(html, manifest, true);
if (problem) throw new Error(problem);

const chrome =
  process.env.CHROME_PATH ||
  (process.platform === 'darwin'
    ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
    : 'chromium');

// Run this function in the page before any handler can capture the real clipboard.
function inspect() {
  const writes = [];
  Object.defineProperty(navigator, 'clipboard', {
    value: {
      async writeText(text) {
        writes.push(String(text));
      }
    }
  });

  window.addEventListener('load', async function clickButtons() {
    const buttons = Array.from(document.querySelectorAll('button')).filter(button =>
      /\bcopy\b/i.test(button.getAttribute('aria-label') || button.textContent)
    );
    const examples = Array.from(document.querySelectorAll('pre'), block => block.innerText.trim());
    const results = [];
    for (const button of buttons) {
      writes.length = 0;
      button.click();
      await new Promise(resolve => setTimeout(resolve, 100));
      const [copied] = writes;
      results.push({ copied, matches: writes.length === 1 && examples.includes(copied.trim()) });
    }
    document.documentElement.dataset.copyResults = encodeURIComponent(JSON.stringify(results));
  });
}

// Use a private browser profile and allow only inline code and styles in the test copy.
await using temp = await mkdtempDisposable(join(tmpdir(), 'copy-'));
const file = join(temp.path, 'index.html');
const head = `<!doctype html><meta charset="utf-8">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; form-action 'none'">
  <script>(${inspect})();</script>`;
await writeFile(file, head + html.replace(/^\s*<!doctype html>/i, ''));
const resultAttribute = /<html\b[^>]*\sdata-copy-results="([^"]+)"/i;
const { stdout } = await promisify(execFile)(
  chrome,
  [
    '--headless',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-background-networking',
    '--disable-component-update',
    '--disable-sync',
    '--host-resolver-rules=MAP * ~NOTFOUND',
    '--user-data-dir=' + join(temp.path, 'profile'),
    '--virtual-time-budget=5000',
    '--dump-dom',
    pathToFileURL(file).href
  ],
  { timeout: 15000, maxBuffer: 8 * 1024 * 1024 }
).catch(function unavailable(error) {
  // The page can finish before Chrome reports an error on shutdown.
  const reason = error.signal || error.code || 'no output';
  if (resultAttribute.test(error.stdout)) {
    console.error(`Chrome exited abnormally (${reason}) after returning the page. Check the capture below.`);

    return error;
  }
  throw new Error(
    `Chrome failed (${reason}). Use a test browser or load ${path} with readFile in a trusted local test. Extract the button data and the inline script from that file. Do not hardcode the command or rewrite the handler. Invoke the actual handler with a clipboard spy. Compare the write with the visible block and run it.`
  );
});
const match = stdout.match(resultAttribute);
if (!match) throw new Error('Could not inspect the page. Check the rendered site in a browser.');
const results = JSON.parse(decodeURIComponent(match[1]));
if (!results.length) throw new Error('No Copy buttons found. Check the controls in a browser.');
for (const result of results) {
  // Keep the preceding package setup when checking a command copied by itself.
  const issue = installIssue(html + '\n' + (result.copied ?? ''), manifest, true);
  if (issue) throw new Error(issue);
}
console.log(JSON.stringify(results, null, 2));
if (results.some(result => !result.matches)) process.exitCode = 1;
