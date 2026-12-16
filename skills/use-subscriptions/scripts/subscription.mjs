import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { assess, choose, reserveValue } from './policy.mjs';
import { inspect, dispatch } from './provider.mjs';

async function main() {
  const { values, positionals } = parseArgs({ allowPositionals:true, options:{
    reserve:{type:'string'}, model:{type:'string'}, route:{type:'string'},
    write:{type:'string',multiple:true}, optional:{type:'boolean'},
  }});
  const [command] = positionals;
  if (positionals.length !== 1 || !['status','models','select','run'].includes(command)
    || values.write && command !== 'run' || values.route && !['grok-build','cursor','copilot'].includes(values.route)) {
    throw Error('Use status, models, select or run. Only run accepts --write FILE.');
  }
  const reserve = reserveValue(values.reserve ?? process.env.SUBSCRIPTION_RESERVE);
  const task = command === 'run' && !process.stdin.isTTY ? readFileSync(0,'utf8').trim() : '';
  if (command === 'run' && !task) throw Error('Supply the assignment on stdin.');
  const pools = (await inspect(values.route)).map(p => assess(p, reserve));
  const selected = choose(pools, values);
  if (command === 'status' || command === 'models') {
    return {reserve, pools:pools.map(({models, spare, ...pool}) =>
      command === 'models' ? {...pool,models:models ?? []} : pool), selected};
  }
  if (!selected) {
    process.exitCode = 1;
    return {selected:null, reasons:pools.map(p => [p.route,p.reason ?? 'model or pace restriction'])};
  }
  if (command === 'select') return selected;
  const reply = await dispatch(selected, task, values.write ?? [], reserve);
  return {...selected, reply};
}

try {
  console.log(JSON.stringify(await main()));
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}
