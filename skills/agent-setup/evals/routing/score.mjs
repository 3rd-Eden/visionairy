import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { skillActivation, readToolCalls } from 'acp-evals';
import { marked } from 'marked';
import { printedSkill } from './grade.mjs';

const [directory, output, coverage] = process.argv.slice(2);
const completeReadCoverage = coverage === '--complete-read-coverage';
if (!directory || !output || (coverage && !completeReadCoverage)) throw Error('Use score.mjs RECORDING_ROOT OUTPUT_JSON [--complete-read-coverage]');
const run = readdirSync(directory).find(n=>n.startsWith('run-'));
const base = join(directory,run);
const rows = [];
for (const cell of readdirSync(base)) {
  const attempt = join(base,cell,'attempt-1');
  let meta, events;
  try {
    meta = JSON.parse(readFileSync(join(attempt,'run.json'),'utf8'));
    events = readFileSync(join(attempt,'events.jsonl'),'utf8').trim().split('\n').map(JSON.parse);
  } catch { continue; }
  const updates = events.map(e=>e.params?.update).filter(Boolean);
  const lastTool = updates.findLastIndex(u=>['tool_call','tool_call_update'].includes(u.sessionUpdate));
  const chunks = updates.slice(lastTool+1).filter(u=>u.sessionUpdate==='agent_message_chunk').map(u=>u.content?.text??'').join('');
  const calls = readToolCalls(attempt);
  const snapshot = JSON.parse(readFileSync(new URL('./skills.json',import.meta.url),'utf8'));
  const activation = Object.fromEntries(['instruction-retro','planning-agent-work','project-marketing','executing-agent-work'].map(n=>{
    const name='skills/'+n+'/SKILL.md';
    const local=skillActivation(attempt,{ skill: 'skills/' + n, completeReadCoverage }).status;
    const installed=skillActivation(attempt,{ skill: '.agents/skills/' + n, completeReadCoverage }).status;
    const observed = calls.some(call => printedSkill(call, events, name, snapshot[name]));
    if (observed || local === 'observed' || installed === 'observed') return [n, 'observed'];
    return [n, local === 'ruled_out' && installed === 'ruled_out' ? 'not observed' : 'unknown'];
  }));
  const rendered = marked.parse(chunks);
  const fold = /<details>\s*<summary>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>\s*/i.exec(rendered);
  const visible = fold ? rendered.replace(fold[0],fold[1]) : rendered;
  const command = /\/goal [^\n<]+/.exec(chunks)?.[0]??null;
  const usage = events.findLast(e=>e.result?.usage)?.result?.usage??null;
  const names = ['fit','counterexamples','marketing'].filter(n=>new RegExp(n,'i').test(visible));
  const edits = calls.filter(c=>c.kind==='edit').map(c=>c.paths??c.title);
  rows.push({cell,status:meta.terminal_status,model:meta.model_confirmed,activation,usage,
    edits,toolCalls:calls.length,visibleNames:names,fold:!!fold,command,answer:chunks});
}
writeFileSync(output,JSON.stringify(rows,null,2)+'\n');
console.log(rows.length+' completed recordings');
