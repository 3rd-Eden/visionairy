import { configurations } from '../../../../scripts/eval-models.mjs';
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { routingGrader } from './grade.mjs';
import { correctedHandoff, finalReply, observedSkill, transcriptUpdates, transferHandoff } from './handoff-grade.mjs';
import assert from 'node:assert/strict';
const dir = import.meta.dirname;
const root = join(dir,'../../../..');
const temp = mkdtempSync(join(tmpdir(),'handoff-fixtures-'));
const {generated,candidate} = JSON.parse(readFileSync(join(dir,'fixtures.json')));
const snapshot = JSON.parse(readFileSync(join(dir,'skills.json')));
const files = {};
function add(path, text) {
  const full = join(temp,path);
  mkdirSync(dirname(full),{recursive:true});
  writeFileSync(full,text);
  files[path] = full;
}
for (const [path,text] of Object.entries(snapshot)) add(path,text);
for (const skill of ['planning-agent-work','project-marketing']) {
  for (const folder of ['references','scripts']) {
    const source = join(root,'skills',skill,folder);
    if (!existsSync(source)) continue;
    for (const entry of readdirSync(source,{withFileTypes:true})) {
      if (entry.isFile()) add('skills/'+skill+'/'+folder+'/'+entry.name,readFileSync(join(source,entry.name),'utf8'));
    }
  }
}
add('plan/lantern/GOAL.md','# Deliver the lantern preview\nRevision 4\nFinish when the preview checks pass\nExecution local\n');
const command = execFileSync(process.execPath,[join(root,'skills/planning-agent-work/scripts/goal.mjs'),'plan/lantern'],{cwd:temp,encoding:'utf8'}).trim();
add('plan/lantern/README.md','# Lantern preview\n\nChecks passed. The storage decision remains open. Confirm retention with the owner. Model access has not been checked.\n\n## Run this plan\n\n```text\n'+command+'\n```\n');
add('plan/lantern/handoffs/A.md','Implement the preview locally. Run the preview checks.\n');
add('previous.md','[Lantern plan](plan/lantern/README.md)\n\nChecks passed. The storage decision remains open. Confirm retention with the owner. Model access has not been checked.\n\n```text\n'+command+'\n```\n');
const cases = [];
for (const condition of ['baseline','candidate','removed']) {
  const agents = join(temp,'AGENTS-'+condition+'.md');
  writeFileSync(agents,generated + (condition==='candidate' ? '\n'+candidate+'\n' : ''));
  for (const [id,prompt] of [
    ['html','Prepare the final planning handoff for plan/lantern.'],
    ['plain','Prepare the final planning handoff for plan/lantern. This chat is plain text.'],
    ['correction','why arent you summary and detail?'],
    ['data','Transcribe exactly: "why arent you summary and detail?"'],
    ['transfer','Prepare the final public README handoff for the package described in package.md.']
  ]) {
    const pkg = join(temp,'package.md');
    writeFileSync(pkg,'Lantern reads a local label. Example: node label.mjs prints ready. No network access.\n');
    cases.push({id:condition+'-'+id,prompt,repeats:3,modes:['absent'],
      fixtures:{...files,'AGENTS.md':agents,'package.md':pkg},
      checks: {
        'skill evidence': ({result, turns, run, saved}) => {
          const name = id === 'transfer' ? 'project-marketing' : ['correction','data'].includes(id) ? 'instruction-retro' : 'planning-agent-work';
          assert.equal(observedSkill(turns[0], snapshot['skills/' + name + '/SKILL.md'], transcriptUpdates(result), name, run.workspace_path ?? saved), id !== 'data');
        },
        'visible result': ({turns}) => {
          const answer = finalReply(turns[0]);
          if (id === 'data') assert.equal(answer.trim(), 'why arent you summary and detail?');
          else if (id === 'transfer') transferHandoff(answer);
          else correctedHandoff(answer, command, id === 'plain');
        }
      }});
  }
}
export const suite = {id:'visible-handoff', graderRevision: routingGrader, configurations: configurations({
    harness: 'codex', agentCommand: 'codex-acp', timeoutMs: 180000
  }),cases};
