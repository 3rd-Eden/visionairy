import { randomUUID } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { text } from 'node:stream/consumers';

const [destination, mode] = process.argv.slice(2);
if (!destination) throw new Error('Supply a new HTML path and pipe the example JSON to stdin.');
if (mode && mode !== '--inline') throw new Error('Only --inline is supported after the destination.');

const input = JSON.parse(await text(process.stdin));
const topics = input.topics ?? [input];
if (!Array.isArray(topics) || !topics.length) throw new Error('Supply at least one topic.');

function escape(value) {
  if (typeof value !== 'string' || !value.trim()) throw new Error('Each field needs nonempty text.');

  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

const id = 'walkthrough-' + randomUUID();
const inline = mode === '--inline';
const sections = topics.map(function topic({ title, recommendation, steps, details }, index) {
  if (!Array.isArray(steps) || steps.length < 1 || steps.length > 4) {
    throw new Error('Supply one to four examples per topic.');
  }
  if (!details || typeof details !== 'object' || Array.isArray(details) || !Object.keys(details).length) {
    throw new Error('Supply details as a map from questions to explanations.');
  }
  const group = id + '-topic-' + index;
  const choices = [];
  const panels = [];
  for (const [i, { label, example, result }] of steps.entries()) {
    const choice = group + '-step-' + i;
    const panel = group + '-panel-' + i;
    const radio = `<input type="radio" class="form-check-input" name="${group}" id="${choice}" aria-controls="${panel}" ${i ? '' : 'checked'}>`;
    const content = `<div id="${panel}" ${i ? 'hidden' : ''}><pre style="white-space:pre-wrap;overflow-wrap:anywhere">${escape(example)}</pre><p>${escape(result)}</p></div>`;
    if (steps.length === 1) {
      panels.push(`<label hidden>${radio}${escape(label)}</label>${content}`);
    } else if (inline) {
      choices.push(`<label class="form-check">${radio}<span class="form-check-label">${escape(label)}</span></label>`);
      panels.push(content);
    } else {
      panels.push(`${radio}<label for="${choice}">${escape(label)}</label>${content}`);
    }
  }
  const explanations = Object.entries(details).map(
    ([question, answer]) => `<details><summary>${escape(question)}</summary><p>${escape(answer)}</p></details>`
  );
  const comparison = inline
    ? `${choices.length ? `<div class="viz-row" role="radiogroup" aria-label="Compare examples">${choices.join('')}</div>` : ''}${panels.join('')}`
    : `<fieldset><legend>Compare examples</legend>${panels.join('')}</fieldset>`;

  return `<section ${index ? 'hidden' : ''}>
    <div style="display:grid;grid-template-columns:minmax(0,1fr);gap:12px;min-width:0">
      <h2>${escape(title)}</h2>
      <p>${escape(recommendation)}</p>
      ${comparison}
      ${explanations.join('\n')}
    </div>
  </section>`;
});

const template = await readFile(new URL('inline.html', import.meta.url), 'utf8');
const feedback = await readFile(new URL('feedback.html', import.meta.url), 'utf8');
const slots = {
  standalone: inline ? '' : 'data-standalone',
  options: topics.map(({ title }) => `<option>${escape(title)}</option>`).join(''),
  topics: sections.join('\n'),
  links: topics
    .map(
      ({ title }, i) =>
        `<div style="display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;gap:12px"><button type="button" class="btn" aria-describedby="${id}-title-${i}">Revisit ${i + 1}</button><span id="${id}-title-${i}"><strong></strong> · ${escape(title)}</span></div>`
    )
    .join(''),
  feedback: feedback.replaceAll('walkthrough-ID', id)
};
const fragment = template.replaceAll('walkthrough-ID', id).replace(/\{\{(\w+)\}\}/g, (_, key) => slots[key]);
if (inline) {
  await writeFile(destination, fragment, { flag: 'wx' });
} else {
  const mascot = await readFile(new URL('../assets/mascot.png', import.meta.url), 'base64');
  await writeFile(
    destination,
    `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(topics[0].title)}</title>
<style>
*{box-sizing:border-box}
body{margin:0 auto;width:min(94%,720px);padding:5vh 0;background:#f9f5e9;color:#11213a;
  font:17px/1.5 system-ui,sans-serif;overflow-wrap:anywhere}
header{display:flex;align-items:center;gap:12px}
img{width:clamp(68px,16vw,105px)}
h2{font-size:clamp(23px,4.6vw,35px);line-height:1.1;letter-spacing:-.035em;margin:4px 0}
fieldset{display:flex;flex-wrap:wrap;gap:8px;min-width:0;background:white;
  border:2px solid;border-radius:16px;box-shadow:0 4px;padding:14px;margin:20px 0}
legend, input{position:absolute;clip-path:inset(50%);width:1px;height:1px}
fieldset label,button{cursor:pointer;text-align:center;font-size:15px;font-weight:650;border:1px solid #9a9c9b;
  border-radius:8px;padding:9px 13px;flex:auto}
input:checked+label{background:#ffdb65;border-color:#14223a}
input:focus-visible+label,summary:focus-visible{outline:3px solid #136fba;outline-offset:3px}
fieldset div{order:1;width:100%}
pre{margin:6px 0 0;background:#113931;color:#fff8df;border-radius:8px;padding:16px;
  white-space:pre-wrap;font:15px/1.5 ui-monospace,monospace}
summary{cursor:pointer;font-weight:650;padding:13px 0}
details{border-top:1px solid #cbc6b8}
details p,fieldset p{font-size:16px;margin:10px 0;white-space:pre-wrap}
.viz-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:12px 0}
button{font-family:inherit;color:inherit;background:white;min-height:44px}
.btn-primary{background:#113931;color:white}
button:disabled{opacity:.55}
select,textarea{display:block;width:100%;margin:8px 0;padding:10px;font:inherit;border:1px solid;border-radius:8px}
.text-small{font-size:14px}
[hidden]{display:none!important}
</style>
<main>
<header><img alt="" src="data:image/png;base64,${mascot}"><strong>Walkthrough</strong></header>
${fragment}
</main>
</html>\n`,
    { flag: 'wx' }
  );
}
