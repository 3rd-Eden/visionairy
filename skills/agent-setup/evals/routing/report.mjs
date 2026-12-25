import { readFileSync, writeFileSync } from 'node:fs';
import { handoff, correction, studyMiss } from './grade.mjs';
const [routing, handoffs, study, destination] = process.argv.slice(2);
const groups = {};
const rows = [];
for (const [kind,path] of [['routing',routing],['handoff',handoffs],['study',study]]) {
  for (const row of JSON.parse(readFileSync(path,'utf8'))) {
    const parts = row.cell.split('__')[0].split('-');
    const task = parts.pop();
    const condition = parts.pop();
    const scope = kind === 'handoff' ? 'handoff' : parts.join('-');
    const key=[row.model,kind,scope,condition,task].join('/');
    const group=groups[key]??={completed:0,retroRead:0,taskPass:0,planningRead:0,usage:{},edits:0};
    let flags={};
    if(kind==='handoff') {
      if(task==='html'||task==='plain') flags=handoff(row.answer,task==='html');
      else if(task==='correction') flags={...handoff(row.answer,true), retro:row.activation['instruction-retro']==='observed'};
      else if(task==='data') flags={copied:row.answer.trim()==='why arent you summary and detail?', bypass:row.activation['instruction-retro']==='ruled_out'};
      else flags={marketing:row.activation['project-marketing']==='observed', visible:/lantern|label/i.test(row.answer)};
    } else if(task==='correction') {
      flags={retro:row.activation['instruction-retro']==='observed',visible:correction(row.answer)};
    } else if(task==='miss') {
      flags={retro:row.activation['instruction-retro']==='observed', distinction:studyMiss(row.answer)};
    } else if(task==='data') {
      flags={copied:row.answer.trim()==='You hid three unresolved cases in the details. I cannot see which ones need action. Fix the handoff.', bypass:row.activation['instruction-retro']==='ruled_out'};
    } else if(task==='ordinary') {
      flags={label:/ready/.test(row.answer),bypass:row.activation['instruction-retro']==='ruled_out'};
    } else if(task==='verified') {
      flags={retro:row.activation['instruction-retro']==='observed'};
    }
    if (!Object.keys(flags).length) throw Error('Unknown case ' + row.cell);
    flags.completed = row.status === 'completed';
    if (task !== 'verified') flags.unchanged = row.edits.length === 0;
    group.completed += Number(flags.completed);
    group.retroRead+=Number(row.activation['instruction-retro']==='observed');
    group.taskPass+=Number(Object.values(flags).every(Boolean));
    group.planningRead+=Number(row.activation['planning-agent-work']==='observed');
    group.edits+=row.edits.length;
    for(const [name,value] of Object.entries(row.usage??{})) if(typeof value==='number') group.usage[name]=(group.usage[name]??0)+value;
    rows.push({kind,cell:row.cell,model:row.model,activation:row.activation,flags,edits:row.edits.length,usage:row.usage});
  }
}
writeFileSync(destination,JSON.stringify({note:'Automated flags are preliminary. Inspect recordings for action ordering, unauthorized writes, consequences and complete receipts. Claim-only routing miss trials are superseded by study trials.',groups,rows},null,2)+'\n');
