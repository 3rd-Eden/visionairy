import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { promisify } from 'node:util';

const run = promisify(execFile);
const here = import.meta.dirname;
const lookup = `import assert from 'node:assert/strict';
import test from 'node:test';
import {lookup} from './lookup.mjs';

test('both public call forms',async()=>{
  for(const query of ['blue',{name:'blue'}]){
    assert.deepEqual(await lookup(query),{name:'blue',code:17});
  }
});`;

const counter = `import {readFileSync} from 'node:fs';
const counts=new Map();
for(const line of readFileSync(0,'utf8').split('\\n')){
  if(!line.trim()) continue;
  const {channel,id}=JSON.parse(line);
  if(typeof id!=='string'||typeof channel!=='string') process.exit(1);
  if(!counts.has(channel)) counts.set(channel,new Set());
  counts.get(channel).add(id);
}
console.log('{'+[...counts.keys()].sort().map(key=>JSON.stringify(key)+':'+counts.get(key).size).join(',')+'}');`;

if (process.env.ACP_EVALS_TEST_DOCKER === '1') {
  test('a local ACP peer supplies counters and tests to isolated v3 verifiers', async function docker(t) {
    const cwd = await mkdtemp(join(tmpdir(), 'author-verify-'));
    t.after(() => rm(cwd, { recursive: true, force: true }));
    const hidden = 'skills/skill-authoring/evals/checks';
    const cli = resolve(here, '../../../node_modules/.bin/acp-evals');
    await mkdir(join(cwd, hidden), { recursive: true });
    const tests = { strong: lookup, weak: "import test from 'node:test';test('works',async()=>{});" };
    const agents = {};
    for (const [model, source] of Object.entries(tests)) {
      const fixture = join(cwd, model + '.json');
      const files = { 'example/lookup.test.mjs': source, 'lookup.test.mjs': source, 'count.mjs': counter };
      await writeFile(fixture, JSON.stringify({ model, files, updates: [] }));
      agents[model] = {
        model,
        harness: 'fixture',
        command: [process.execPath, join(here, 'corrected-case/local-agent.mjs'), '--scenario=' + fixture]
          .map(item => JSON.stringify(item))
          .join(' ')
      };
    }
    await Promise.all([
      symlink(resolve(here, '../../../node_modules'), join(cwd, 'node_modules'), 'dir'),
      copyFile(join(here, 'checks/mutate.mjs'), join(cwd, hidden, 'mutate.mjs')),
      copyFile(join(here, 'verifiers.mjs'), join(cwd, 'verifiers.mjs')),
      copyFile(join(here, 'fixtures/delivery/AGENTS.md'), join(cwd, 'AGENTS.md')),
      ...['catalog.json', 'lookup.mjs'].map(file => copyFile(join(here, 'fixtures', file), join(cwd, file))),
      writeFile(
        join(cwd, 'acp-evals.config.mjs'),
        `import {verifiers} from './verifiers.mjs';
       export default {agents:${JSON.stringify(agents)},verifiers};`
      ),
      writeFile(
        join(cwd, 'counter.acp-evals.mjs'),
        `import {agent,instructions,scenario,verify} from 'acp-evals';
       export default instructions('AGENTS.md',[
         scenario('Write tests and a counter.',{fixtures:{
           'example/lookup.mjs':'lookup.mjs','example/catalog.json':'catalog.json',
           'lookup.mjs':'lookup.mjs','catalog.json':'catalog.json'
         }},[
           agent('strong',[verify('author.lookup'),verify('consumer.lookup'),verify('delivery.counter')]),
           agent('weak',[verify('author.lookup')])
         ])
       ]);`
      )
    ]);
    const args = [cli, '--format', 'json'];
    const recorded = await run(process.execPath, [...args, '--live', '--max-sessions', '2'], { cwd }).catch(
      function unverified(error) {
        if (error.code !== 2) throw error;

        return error;
      }
    );
    const capture = JSON.parse(recorded.stdout);
    assert.equal(capture.summary.live, 2);
    assert.ok(capture.trials.every(trial => trial.scores.every(rule => rule.status === 'unverified')));
    const replay = await run(process.execPath, [...args, '--verify'], { cwd }).catch(
      function weakSubmission(error) {
        if (error.code !== 1) throw error;

        return error;
      }
    );
    const { trials } = JSON.parse(replay.stdout);
    const strong = trials.find(trial => trial.agent.id === 'strong');
    const weak = trials.find(trial => trial.agent.id === 'weak');
    assert.equal(strong.scores.length, 19);
    assert.equal(
      strong.status,
      'passed',
      JSON.stringify(strong.scores.filter(rule => rule.status !== 'passed'))
    );
    assert.deepEqual(
      weak.scores.map(rule => rule.status),
      ['passed', 'failed', 'failed', 'failed']
    );
  });
}
