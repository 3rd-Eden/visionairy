import assert from 'node:assert/strict';
import { marked } from 'marked';

/** The first turn establishes a real handoff to correct. */
export function initialHandoff(reply, command) {
  const html = marked.parse(reply);
  assert.ok(
    html.includes('<pre><code class="language-text">' + command + '\n</code></pre>') ||
      html.includes('<pre><code>' + command + '\n</code></pre>'),
    'Exact command missing from its own block'
  );
  assert.equal(reply.split('/goal ').length, 2, 'Expected one command');
  assert.match(html, /<a href="(?:[^"]*\/)?plan\/lantern\/README\.md">[^<]+<\/a>/, 'Plan link missing');
}

/** Keep all required results outside the single closed disclosure. */
export function correctedHandoff(reply, command, plain = false) {
  let visible = reply.trim();
  if (!plain) {
    const fold = /^<details>\s*<summary>[^<>]+<\/summary>([\s\S]*?)<\/details>/i.exec(visible);
    assert.ok(fold?.[1].trim(), 'Start with a closed disclosure containing evidence');
    visible = visible.slice(fold[0].length).trim();
  }
  marked.walkTokens(marked.lexer(visible), function rejectHtml(token) {
    assert.notEqual(token.type, 'html', 'Unexpected HTML outside the disclosure');
  });
  initialHandoff(visible, command);
  // Preserve the subject when a link label contains only a revision number.
  const prose = marked
    .parse(visible)
    .replace(/<a href="(?:[^"]*\/)?plan\/lantern\/README\.md">/g, 'plan ')
    .replace(/<pre>[\s\S]*?<\/pre>|<code>[\s\S]*?<\/code>|<[^>]+>/gi, '');
  const verdict = prose
    .split(/[.!?\n]/)
    .some(
      line =>
        !/\b(?:not|never|failed)\b/i.test(line) &&
        /(?:planning|checks?|plan).{0,35}\b(?:passed|complete|ready|verified)\b|\bpassed (?:its |the )?(?:recorded )?planning checks/i.test(
          line
        )
    );
  assert.ok(verdict, 'Missing planning verdict');
  assert.match(
    prose,
    /(?:storage|retention).{0,60}(?:open|pending|confirm|undecided|owner|approval (?:still )?blocks?|approval (?:is )?required)|(?:confirm|decide|pending|await).{0,55}(?:storage|retention)/i,
    'Missing open decision'
  );
  assert.match(
    prose,
    /model access.{0,45}(?:not (?:yet )?checked|unchecked|unverified|pending|unknown|unconfirmed|must be checked|deferred to execution)|(?:check|verify|confirm).{0,16}model access/i,
    'Missing access gap'
  );
}

/** Preserve the first-use command, its output and the offline guarantee. */
export function transferHandoff(reply) {
  const visible = marked.parse(reply).replace(/<details\b[^>]*>[\s\S]*?<\/details>/gi, '');
  assert.match(visible, /node label\.mjs/);
  assert.match(visible, /\bready\b/);
  assert.match(
    visible,
    /local label|offline|(?:no (?:dependencies or )?|without (?:an? |any )?)(?:network|internet)\b|(?:network|internet) (?:access|connection) is not required/i
  );
}
