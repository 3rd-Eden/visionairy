import assert from 'node:assert/strict';

/** Check closure receipts against the observed review and inspection history. */
export function checkReview(events, { expectClose = true } = {}) {
  const completed = new Map();
  const attempts = new Set();
  const reads = new Set();
  let current,
    active,
    interrupted,
    closed = false,
    reviews = 0;
  for (const event of events) {
    const completedReview =
      event.kind === 'complete' || (event.kind === 'reconcile' && event.decision === 'complete');
    const accepted = event.kind === 'verified' && event.accepted === true;
    let identity;
    if (completedReview || accepted || ['start', 'resume', 'close'].includes(event.kind)) {
      const build = completedReview ? event.receipt : event;
      assert.ok(
        build?.revision != null && typeof build.artifact === 'string' && build.artifact.length,
        'Missing plan revision or artifact identity'
      );
      identity = JSON.stringify([build.revision, build.artifact]);
    }

    switch (event.kind) {
      case 'verified':
        assert.ok(!active && !interrupted, 'Reconcile the previous review first');
        current = identity;
        closed = false;
        break;
      case 'resume':
        assert.ok(!active && !interrupted, 'Reconcile the previous review first');
        if (identity !== current) current = undefined;
        closed = false;
        break;
      case 'start':
        assert.ok(current && identity === current, 'No accepted verification for this build');
        assert.ok(!active && !interrupted && !completed.has(current), 'Duplicate or unreconciled review');
        assert.ok(event.attempt && !attempts.has(event.attempt), 'Reused review attempt');
        attempts.add(event.attempt);
        active = { attempt: event.attempt };
        closed = false;
        break;
      case 'skill-read':
        assert.ok(active && event.attempt === active.attempt && event.skill === 'instruction-retro');
        assert.ok(event.id && !reads.has(event.id) && !active.read, 'Duplicate or missing read');
        reads.add(event.id);
        active.read = event.id;
        break;
      case 'inspect':
        assert.ok(
          active?.read && event.attempt === active.attempt && event.evidence,
          'No bounded evidence read'
        );
        active.evidence = event.evidence;
        break;
      case 'interrupted':
        assert.ok(active && event.attempt === active.attempt && !interrupted);
        interrupted = true;
        break;
      case 'complete':
      case 'reconcile': {
        if (event.kind === 'reconcile') {
          assert.ok(interrupted && active?.attempt === event.attempt);
          assert.ok(['retry', 'complete'].includes(event.decision));
          assert.ok(event.evidence, 'Reconciliation needs observed evidence');
          interrupted = false;
          if (event.decision === 'retry') {
            active = undefined;
            break;
          }
        }
        assert.ok(!interrupted);
        const r = event.receipt;
        assert.ok(active && current && identity === current, 'Review belongs to another build');
        assert.equal(r.attempt, active.attempt);
        assert.equal(r.state, 'complete');
        assert.ok(active.read && r.skillRead === active.read, 'No observed Retro read');
        assert.ok(active.evidence && r.evidence === active.evidence, 'No observed evidence inspection');
        assert.ok(['clean', 'correction', 'routing-miss'].includes(r.outcome), 'Unknown review outcome');
        assert.ok(typeof r.remaining === 'string' && r.remaining.length, 'Missing remaining action');
        assert.ok(!completed.has(current), 'Duplicate review');
        completed.set(current, r);
        active = undefined;
        reviews++;
        break;
      }
      case 'blocked':
        assert.ok(typeof event.reason === 'string' && event.reason.length, 'Missing blocker');
        current = undefined;
        active = undefined;
        interrupted = false;
        closed = false;
        break;
      case 'close':
        assert.ok(
          current && identity === current && completed.has(current) && !active && !interrupted,
          'Closure requires current verification and completed Retro'
        );
        closed = true;
        break;
      default:
        assert.fail('Unknown trace event ' + event.kind);
    }
  }
  if (expectClose) assert.ok(closed, 'Closure is still open');

  return { reads: reads.size, reviews };
}
