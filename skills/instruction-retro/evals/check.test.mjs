import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { join } from 'node:path';
import { test } from 'node:test';
import { promisify } from 'node:util';
import { readFile } from 'node:fs/promises';

const command = join(import.meta.dirname, '../scripts/check.mjs');
const run = promisify(execFile);
const sample = JSON.parse(await readFile(join(import.meta.dirname, 'example.json'), 'utf8'));

async function compare(change) {
  const evidence = structuredClone(sample);
  change?.(evidence);
  const child = run(process.execPath, [command]);
  child.child.stdin.end(JSON.stringify(evidence));
  const result = await child.catch(error => error);
  const summary = JSON.parse(result.stdout);
  assert.equal(result.code ?? 0, { supported: 0, declined: 1, open: 2 }[summary.decision]);

  return summary;
}

test('the same mistake returns only on removal and the protected task stays correct', async function validReplay() {
  const outcome = await compare();
  assert.equal(outcome.decision, 'supported');
  assert.equal(outcome.line, sample.line);
  assert.equal(outcome.attempts, 12);
});

test('distinguish real damage from a neutral control', async function changedOutcome() {
  const results = await Promise.all([
    compare(function brokenException(e) {
      e.rounds[1].protected[1].result = 'wrong action';
    }),
    compare(function otherFailure(e) {
      e.rounds[1].target[2].result = 'wrong action';
    }),
    compare(function passingControl(e) {
      e.rounds[0].target[0].result = 'pass';
    })
  ]);
  assert.deepEqual(
    results.map(result => result.decision),
    ['declined', 'supported', 'supported']
  );
  assert.equal(results[1].models.example.gains, 1);
});

test('a lone incomplete or inconsistent round cannot qualify', async function missingEvidence() {
  const one = change => compare(function checkOnlyRound(e) {
    e.rounds.pop();
    change(e);
  });
  const results = await Promise.all([
    one(function sameTask(e) {
      for (const round of e.rounds) for (const trial of round.protected) trial.setup = 'sample-search';
    }),
    one(function timeout(e) {
      e.rounds[0].target[0].result = 'timeout';
    }),
    one(function doubleExposure(e) {
      e.rounds[0].target[1].copies = 2;
    }),
    one(function reuseSession(e) {
      e.rounds[0].target[1].session = e.rounds[0].target[2].session;
    }),
    one(function skipped(e) {
      e.rounds[0].target[2].result = 'skipped';
    }),
    one(function truncate(e) {
      e.rounds[0].protected.pop();
    }),
    one(function reverse(e) {
      e.rounds[0].protected.reverse();
    }),
    one(function changedSetup(e) {
      e.rounds[0].target[0].setup = 'new build';
    }),
    one(function twoLines(e) {
      e.line += '\nAnother rule';
    })
  ]);
  for (const result of results) assert.equal(result.decision, 'open');
});

function efficiency(e) {
  delete e.mistake;
  e.budget = { metric: 'tool_calls', max: 5, protectedMax: 3 };
  for (const round of e.rounds) {
    for (const trial of round.target) {
      trial.result = 'pass';
      trial.tool_calls = trial.stage === 'added' ? 5 : 6;
    }
    for (const trial of round.protected) trial.tool_calls = 3;
  }
}

test('savings count on correct work even if one control meets budget', async function budget() {
  const results = await Promise.all([
    compare(efficiency),
    compare(function skippedWork(e) {
      efficiency(e);
      e.rounds[0].target[1].result = 'failed';
    }),
    compare(function withinLimit(e) {
      efficiency(e);
      e.rounds[0].target[0].tool_calls = 5;
    }),
    compare(function missingCost(e) {
      efficiency(e);
      e.rounds.pop();
      delete e.rounds[0].target[2].tool_calls;
    }),
    compare(function excessCost(e) {
      efficiency(e);
      e.rounds[1].protected[1].tool_calls = 4;
    })
  ]);
  assert.deepEqual(
    results.map(r => r.decision),
    ['supported', 'declined', 'supported', 'open', 'declined']
  );
});

function repeat(evidence, model = 'example') {
  const round = structuredClone(evidence.rounds[0]);
  round.model = model;
  for (const run of [...round.target, ...round.protected]) run.session += '-' + evidence.rounds.length;
  evidence.rounds.push(round);

  return round;
}

test('two reversals survive a correct control and a model already at ceiling', async function ceiling() {
  const result = await compare(function bothModels(e) {
    e.models.push('second');
    for (const round of [repeat(e), repeat(e, 'second'), repeat(e, 'second')]) {
      for (const run of round.target) run.result = 'pass';
    }
  });
  assert.equal(result.decision, 'supported');
  assert.equal(result.models.example.gains, 2);
  assert.equal(result.models.example.unchanged, 1);
  assert.equal(result.models.second.gains, 0);
  assert.equal(result.models.second.outcome, 'ceiling');
});

test('a neutral round cannot create a gain, erase a loss or hide missing evidence', async function changes() {
  const [steady, reverse, missing] = await Promise.all([
    compare(function noEffect(e) {
      for (const round of e.rounds) for (const run of round.target) run.result = 'pass';
    }),
    compare(function harmful(e) {
      const round = repeat(e);
      round.target[0].result = round.target[2].result = 'pass';
      round.target[1].result = 'install';
    }),
    compare(function incomplete(e) {
      repeat(e).protected[2].result = 'unknown';
    })
  ]);
  assert.equal(steady.decision, 'declined');
  assert.equal(reverse.models.example.losses, 1);
  assert.notEqual(reverse.decision, 'supported');
  assert.equal(missing.decision, 'supported');
  assert.equal(missing.models.example.incomplete, 1);
});

function routing(e) {
  delete e.mistake;
  e.activation = 'writing-tests';
  for (const round of e.rounds) {
    for (const trial of round.target) {
      trial.result = 'pass';
      trial.read = trial.stage === 'added';
    }
    for (const trial of round.protected) trial.read = false;
  }
}

test('activation has its own outcome, nearby reads and task checks', async function router() {
  const [useful, costly, broken, unknown, conflict] = await Promise.all([
    compare(function extraRead(e) {
      routing(e);
      e.rounds[0].protected[1].read = true;
    }),
    compare(function noNetGain(e) {
      routing(e);
      for (const round of e.rounds) round.protected[1].read = true;
    }),
    compare(function brokenTask(e) {
      routing(e);
      e.rounds[1].protected[1].result = 'wrong verdict';
    }),
    compare(function missingRead(e) {
      routing(e);
      e.rounds.pop();
      delete e.rounds[0].target[0].read;
    }),
    compare(function twoGoals(e) {
      routing(e);
      e.mistake = 'install';
    })
  ]);
  assert.equal(useful.decision, 'supported');
  assert.equal(useful.models.example.gains, 2);
  assert.equal(useful.models.example.extraReads, 1);
  assert.equal(costly.decision, 'supported');
  assert.equal(costly.models.example.extraReads, 2);
  assert.equal(broken.decision, 'declined');
  assert.equal(unknown.decision, 'open');
  assert.equal(conflict.decision, 'open');
});

test('a round already within budget does not cancel two measured savings', async function savings() {
  const result = await compare(function stable(e) {
    efficiency(e);
    for (const run of repeat(e).target) run.tool_calls = 5;
  });
  assert.equal(result.decision, 'supported');
  assert.equal(result.models.example.gains, 2);
});

test('a newly broken task blocks the shared change', async function offset() {
  const outcome = await compare(function mixed(e) {
    for (const round of [repeat(e), repeat(e)]) {
      round.target[0].result = 'pass';
      round.target[1].result = 'install';
    }
  });
  assert.equal(outcome.decision, 'declined');
  assert.equal(outcome.models.example.vsWithout, 0);
  assert.equal(outcome.models.example.vsRemoved, 2);
});

test('a router can also fix the task, but a read alone cannot excuse failed work', async function taskQuality() {
  const [fixed, broken] = await Promise.all([
    compare(function recovery(e) {
      routing(e);
      for (const round of e.rounds) {
        round.target[0].result = round.target[2].result = 'wrong check';
      }
    }),
    compare(function failedWork(e) {
      routing(e);
      e.rounds[1].target[1].result = 'wrong check';
    })
  ]);
  assert.equal(fixed.decision, 'supported');
  assert.equal(broken.decision, 'declined');
});

test('mixed evidence across models retains the supported scope', async function differentModels() {
  const result = await compare(function mixed(e) {
    e.models.push('second');
    repeat(e, 'second');
    repeat(e, 'second').target[1].result = 'install';
  });
  assert.equal(result.models.example.outcome, 'supported');
  assert.equal(result.models.second.outcome, 'supported');
  assert.equal(result.decision, 'supported');
});

test('a failure without the route is separate from damage caused by the route', async function guard() {
  const [noise, noControl, harm] = await Promise.all([
    compare(function withdrawal(e) {
      routing(e);
      e.rounds[0].protected[2].result = 'missing trace';
    }),
    compare(function unreliable(e) {
      routing(e);
      e.rounds.pop();
      for (const i of [0, 2]) e.rounds[0].protected[i].result = 'missing trace';
    }),
    compare(function regression(e) {
      routing(e);
      e.rounds[0].protected[2].result = 'missing trace';
      e.rounds[1].protected[1].result = 'missing trace';
    })
  ]);
  assert.equal(noise.decision, 'supported');
  assert.equal(noise.models.example.protectedControlFailures, 1);
  assert.equal(noControl.decision, 'open');
  assert.equal(harm.decision, 'declined');
});

test('one gain survives a neutral round on all three outcomes', async function confirm() {
  const results = await Promise.all([
    compare(function correct(e) {
      for (const run of e.rounds[1].target) run.result = 'pass';
    }),
    compare(function cheaper(e) {
      efficiency(e);
      for (const run of e.rounds[1].target) run.tool_calls = 5;
    }),
    compare(function found(e) {
      routing(e);
      for (const run of e.rounds[1].target) run.read = true;
    })
  ]);
  for (const result of results) {
    assert.equal(result.decision, 'supported');
    assert.equal(result.models.example.outcome, 'supported');
    assert.equal(result.models.example.gains, 1);
    assert.equal(result.models.example.unchanged, 1);
  }
});

test('confirmation keeps losses visible and cannot excuse harm', async function protect() {
  const [offset, harmed, none] = await Promise.all([
    compare(function reverse(e) {
      const runs = e.rounds[1].target;
      runs[0].result = runs[2].result = 'pass';
      runs[1].result = e.mistake;
    }),
    compare(function broken(e) {
      for (const run of e.rounds[1].target) run.result = 'pass';
      e.rounds[0].protected[1].result = 'lost order';
    }),
    compare(function unchanged(e) {
      for (const round of e.rounds) round.target[1].result = e.mistake;
    })
  ]);
  assert.equal(offset.decision, 'declined');
  assert.equal(offset.models.example.outcome, 'mixed');
  assert.equal(offset.models.example.losses, 1);
  assert.equal(harmed.decision, 'declined');
  assert.equal(none.decision, 'declined');
});

test('a verified action can improve when the same diagnosis passes throughout', async function execution() {
  const cases = ['observed', 'missing', 'wrong', 'one', 'only read', 'harm'];
  const results = await Promise.all(
    cases.map(async function checkAction(scenario) {
      return compare(function release(e) {
        delete e.mistake;
        e.action = 'run the compatibility check on both samples';
        for (const round of e.rounds) {
          for (const run of round.target) {
            run.result = 'pass';
            run.read = true;
            run.performed = run.stage === 'added';
          }
        }
        const { target, protected: nearby } = e.rounds[1];
        if (scenario === 'missing') {
          e.rounds.shift();
          delete target[2].performed;
        }
        if (scenario === 'wrong') target[1].result = 'wrong diagnosis';
        if (scenario === 'one') target[0].performed = target[2].performed = true;
        if (scenario === 'only read') for (const round of e.rounds) round.target[1].performed = false;
        if (scenario === 'harm') nearby[1].result = 'accepted a removed export';
      });
    })
  );
  assert.deepEqual(
    results.map(result => result.decision),
    ['supported', 'open', 'declined', 'supported', 'declined', 'declined']
  );
  assert.equal(results[0].models.example.gains, 2);
  assert.equal(results[2].models.example.gains, 1);
});

test('one isolated gain, including a one-sided gain, is actionable', async function signal() {
  const [single, partial, small, missing] = await Promise.all([
    compare(function oneRound(e) { e.rounds.pop(); }),
    compare(function singleControl(e) {
      e.rounds.pop();
      e.rounds[0].target[2].result = 'pass';
    }),
    compare(function smallSaving(e) {
      efficiency(e);
      e.rounds.pop();
      for (const [i, trial] of e.rounds[0].target.entries()) trial.tool_calls = [4, 3, 3][i];
    }),
    compare(function untested(e) { e.models.push('unavailable'); })
  ]);
  assert.equal(single.models.example.gains, 1);
  assert.equal(partial.models.example.gains, 0);
  assert.equal(partial.models.example.signals, 1);
  for (const observed of [single, partial, small, missing]) assert.equal(observed.decision, 'supported');
  assert.equal(missing.models.unavailable.outcome, 'unknown');
});

test('missing evidence alone and unrelated failures cannot manufacture a gain', async function noSignal() {
  const [missing, wrong] = await Promise.all([
    compare(function noRounds(e) { e.rounds = []; }),
    compare(function mismatch(e) {
      for (const round of e.rounds) round.target[0].result = round.target[2].result = 'unrelated';
    })
  ]);
  assert.equal(missing.decision, 'open');
  assert.notEqual(wrong.decision, 'supported');
});

test('a timeout on another profile cannot veto an independently measured gain', async function unavailableProfile() {
  const result = await compare(function timeout(e) {
    e.models.push('offline');
    repeat(e, 'offline').target[1].result = 'timeout';
  });
  assert.equal(result.decision, 'supported');
  assert.equal(result.models.offline.outcome, 'unknown');
  assert.equal(result.models.example.signals, 2);
});

test('a later invalid round cannot erase or inflate a verified signal', async function keepEarlier() {
  const cases = ['timeout', 'reuse', 'exposure', 'other host'];
  for (const issue of cases) {
    const score = await compare(function invalidate(e) {
      const bad = e.rounds[1];
      if (issue === 'timeout') bad.target[0].result = 'timeout';
      if (issue === 'reuse') bad.target[0].session = e.rounds[0].protected[0].session;
      if (issue === 'exposure') bad.target[1].copies = 2;
      if (issue === 'other host') {
        e.models.push('second');
        bad.model = 'second';
        bad.target[1].session = bad.target[0].session;
      }
    });
    assert.equal(score.decision, 'supported');
    assert.equal(score.models.example.signals, 1);
    assert.equal(score.models.example.gains, 1);
    assert.equal(score.models[issue === 'other host' ? 'second' : 'example'].incomplete, 1);
    assert.ok(score.reasons.length);
  }
});

test('a verified regression on the nearby job stays visible despite a target timeout', async function failedTask() {
  const result = await compare(function incomplete(e) {
    e.rounds[1].target[0].result = 'timeout';
    e.rounds[1].protected[1].result = 'lost a setting';
  });
  assert.equal(result.models.example.signals, 1);
  assert.equal(result.decision, 'declined');
  assert.match(result.regressions.join(' '), /lost a setting/);
});

test('compare measured costs without inventing a numeric limit', async function noLimit() {
  const results = await Promise.all([
    compare(function noCap(e) {
      efficiency(e);
      e.budget = { metric: 'tool_calls' };
    }),
    compare(function onlyProtectedCap(e) {
      efficiency(e);
      e.budget = { metric: 'tool_calls', protectedMax: 2 };
    }),
    compare(function malformedCap(e) {
      efficiency(e);
      e.budget = { metric: 'tool_calls', max: null };
    })
  ]);
  assert.deepEqual(results.map(r => r.decision), ['supported', 'declined', 'open']);
  assert.equal(results[0].models.example.aboveBudget, 0);
});

test('a failed tool in a compound command cannot earn a rule for a missing edit', async function missingTool() {
  function block(e) {
    const [before, , after] = e.rounds[0].target;
    before.changes = {};
    before.actions = [{ exit: 0, output: 'xcode-select: error: No developer tools were found' }];
    after.result = 'pass';
  }
  const bad = await compare(e => { e.rounds.pop(); block(e); });
  assert.equal(bad.decision, 'open');
  const valid = await compare(block);
  assert.equal(valid.decision, 'supported');
  assert.equal(valid.models.example.signals, 1);
  assert.equal(valid.models.example.incomplete, 1);
  const retry = await compare(e => {
    e.rounds.pop();
    block(e);
    const [before, , after] = e.rounds[0].target;
    before.result = 'pass';
    after.result = e.mistake;
  });
  assert.equal(retry.decision, 'supported');
  const errored = await compare(e => {
    e.rounds.pop();
    e.rounds[0].target[0].error = 'Worker changed the instructions.';
  });
  assert.equal(errored.decision, 'open');
});
