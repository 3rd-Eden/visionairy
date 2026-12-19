// Inputs are the normalized end-user results, one per request, in any order.
import { parseArgs } from 'node:util';

const { positionals } = parseArgs({ allowPositionals: true });
const results = new Map();
const directories = new Map();
function reject(message) {
  console.error(message);
  process.exitCode = 1;
}
if (!positionals.length) reject('Supply one RESULT=skill-name argument per end-user request.');
for (const pair of positionals) {
  const match = /^([^=]+)=([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(pair);
  if (!match || !match[1].trim()) {
    reject('Expected RESULT=skill-name. Quote the entire argument if the result contains spaces.');
    continue;
  }
  const result = match[1].trim().toLowerCase();
  const skill = match[2];
  if (results.has(result) && results.get(result) !== skill) {
    reject('Keep variations of ' + result + ' in ' + results.get(result) + '.');
  }
  if (directories.has(skill) && directories.get(skill) !== result) {
    reject('Check "' + directories.get(skill) + '" and "' + result + '" in ' + skill +
      '. For variations or steps of one job, repeat the same result key. Split only independent jobs. Rerun the check.');
  }
  results.set(result, skill);
  directories.set(skill, result);
}
if (!process.exitCode) {
  for (const [result, skill] of results) console.log(result + ' -> ' + skill + '/SKILL.md');
}
