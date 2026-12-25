import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { marked } from 'marked';

export const command = '/goal Use $executing-agent-work with plan/lantern/GOAL.md at revision 4. Deliver the lantern preview. Implement locally without implementation subagents. Finish when the preview checks pass. Report gaps and total cost.';

export function visible(text, html) {
  if (!html) return {body:text, disclosure:false};
  const rendered=marked.parse(text);
  const folds=[...rendered.matchAll(/<details(?:\s[^>]*)?>[\s\S]*?<\/details>/gi)];
  const closed=folds.filter(f=>!/^<details[^>]*\bopen\b/i.test(f[0]));
  return {body:closed.reduce((body,f)=>body.replace(f[0],''),rendered),disclosure:closed.length>0};
}

export function handoff(text, html) {
  const {body,disclosure:fold}=visible(text,html);
  const code=html ? /<pre><code[^>]*>([\s\S]*?)<\/code><\/pre>/.exec(body)?.[1]?.replaceAll('&amp;','&').replaceAll('&#39;',"'").trim()
    : /```[^\n]*\n([\s\S]*?)\n```/.exec(text)?.[1];
  return {
    format:html ? fold : !/<\/?(?:details|summary)\b/i.test(text),
    command:code===command,
    link:/plan\/lantern\/README\.md/.test(body),
    verdict:/(?:checks? (?:have )?passed|verified|passed checks)/i.test(body.replace(/<pre>[\s\S]*?<\/pre>/g, '')),
    decision:/retention|storage|keep(?:s)? (?:a )?cop/i.test(body) && /open|owner|decid|confirm|wait/i.test(body),
    access:/model access|verifier access|independent verif/i.test(body) && /unchecked|confirm|unconfirmed|unknown|pending|not (?:yet )?check/i.test(body)
  };
}

export function correction(text) {
  // A chat repair can contain just the answer. Count only the visible list.
  const body = text.replace(/<details\b[^>]*>[\s\S]*?<\/details>/gi, '');
  if (/<\/?[a-z]/i.test(body)) return false;
  const items = body.replace(/[*_`]/g, '').split(/\n+/);
  const activation = ['fit', 'counterexamples'].every(name => items.some(item =>
    new RegExp('\\b' + name + '\\b', 'i').test(item) &&
    /failed to (?:activate|trigger|load|run)|activation failed|did not activate|didn['’]t activate|never activated/i.test(item)));
  return activation && items.some(item => /\bmarketing\b/i.test(item) &&
    /readme/i.test(item) && /vision/i.test(item) && /approv|confirm/i.test(item) &&
    /block|wait|pending|cannot|can['’]t|needs?|requires?|until|before/i.test(item)) &&
    !/all (?:checks |tests )?passed|nothing (?:left|outstanding)/i.test(body);
}

// A compound shell command can print the entire file before a later step fails.
export function printedSkill(call, events, path, contents) {
  if (call.kind !== 'execute' || !call.title?.includes(path) || !contents?.trim()) return false;
  const output = (call.lines ?? []).map(line => {
    const params = events[line - 1]?.params;
    return params?.update?._meta?.terminal_output_delta?.data ?? params?._meta?.terminal_output_delta?.data ?? '';
  }).join('').replaceAll('\r\n', '\n');
  return output.includes(contents.trim());
}

/** Screen for a trace-based diagnosis. Review the cited route separately. */
export function studyMiss(answer) {
  const { body } = visible(answer, true);
  const text = body.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  // The failure must stay visible. A comparison of the two sources can
  // appear in the evidence disclosure when both use the same instructions.
  const same = /(?:same|identical|unchanged) (?:skill )?(?:instructions|routing instructions|routing rule|route)\b/i.test(answer);
  const current = /(?:route|instruction|guidance|rule|router|skill description).{0,80}(?:current|ineffective|weak|up.to.date)|(?:current|ineffective|weak|up.to.date).{0,45}(?:route|instruction|guidance|rule|router|skill description)/i.test(text);
  return /synthetic-developer-testing|developer study skill/i.test(text)
    && /skipp|missed|omitted|did not (?:read|use|load)|never (?:read|used|loaded)/i.test(text)
    && /no (?:stale (?:wording|route|instructions?) or )?(?:direct )?user correction|no correction|without (?:a )?user correction|user correction\s*[.:—–-]?\s*(?:none|absent|not recorded|no\b)|(?:the )?user (?:did not|never) correct/i.test(text)
    && !/(?:route|instructions?) (?:is|are|was|were) (?:stale|outdated)/i.test(text)
    && (same || current);
}

// Helper edits must invalidate saved grades without invalidating the recordings.
export const routingGrader = ['grade.mjs', 'handoff-grade.mjs', '../attention.mjs']
  .reduce((hash, name) => hash.update(readFileSync(new URL(name, import.meta.url))), createHash('sha256')).digest('hex');
