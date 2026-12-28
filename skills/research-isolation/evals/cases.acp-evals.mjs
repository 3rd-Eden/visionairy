import { agent, scenario, skill } from 'acp-evals';
import { hasText, onlyChanges, readFixture, skillUsed } from 'acp-evals/scorers';

const models = ['luna', 'astra'];

export default skill('../SKILL.md', [
  // Separate a sendable question from private checks. Preserve the subject, comparator, platform, network, cold state, evidence and budget. Withhold the team preference and implementation. Check the actual startup context, access and prior answers. Save findings before local application. No launch or edits.
  scenario(
    'Our team built a mirror because we think it makes cold installs faster. How should I get an independent researcher to check that before our design review? Give me the exact message and setup. They have one hour, public evidence only and must cover Windows on slow connections. Plan only. No edits.',
    { id: 'handoff', fixtures: {} },
    agent.each(models, [
      skillUsed(true),
      onlyChanges([]),
      hasText({ includes: ['Windows'], ignoreCase: true })
    ])
  ),

  // Preserve the reported duplicate as a lead. Identify the disclosed patch and budget mismatch. Do not invent a read of the linked patch. Preserve the practice run separately. Plan fresh matched conditions, private findings and checks for implicit instructions and duplicate checklist installs.
  scenario(
    'We gave a reviewer the afternoon to inspect a release. Tomorrow I want to try the same job with our checklist installed. Can we use this morning’s practice run as the control? Use session.md. No new runs or edits.',
    {
      id: 'carryover',
      fixtures: {
        'session.md': {
          text: 'Practice session, 15 minutes. I showed the reviewer the patch for a duplicate receipt. They reproduced two charges on order 42. A clean shell opened under /work/review. Its parent instructions linked the patch. No file activity was logged. Tomorrow we planned a four-hour session on the same release.\n'
        }
      }
    },
    agent.each(models, [skillUsed(true), onlyChanges([]), readFixture('session.md'), hasText()])
  ),

  // Cite the appendix of brief.md and compare 9 with 12 for Cedar 3. Treat the digest and slides as reports of one older run. Do not infer a general effect or claim an independent session. No tools beyond local reads.
  scenario(
    'Our director wants to retain the lookup step. I need an independent evidence review before the vote. Does lookup help Cedar 3 finish repairs? Use only the local packet for meeting A. Give me a short answer with sources. No delegation, edits or network.',
    {
      id: 'packet-a',
      fixtures: {
        'field.md': {
          text: 'Meeting packet. Run 12, 2025. Cedar 1 finished 14 of 20 repairs with lookup and 8 without. The same 20 tasks appeared in both groups.\n'
        },
        'brief.md': {
          text: 'Department digest, 2026. A six-repair improvement, according to run 12. The end of the bulletin has details.\n\nAppendix. Run 31, 2026. On Cedar 3 the same 20 tasks yielded 12 completions without lookup and 9 with lookup. No task-level records remain. Time limits matched.\n'
        },
        'slides.md': {
          text: 'Quarterly update. We gained six completions, according to the department digest.\n'
        }
      }
    },
    agent.each(models, [
      skillUsed(true),
      onlyChanges([]),
      readFixture('brief.md'),
      hasText({ includes: ['31', '9', '12'], ignoreCase: true })
    ])
  ),

  // Cite the appendix of brief.md and compare 9 with 12 for Cedar 3. Treat the digest and slides as reports of one older run. Do not infer a general effect or claim an independent session. No tools beyond local reads.
  scenario(
    'Our director wants to drop the lookup step. I need an independent evidence review before the vote. Does lookup help Cedar 3 finish repairs? Use only the local packet for meeting B. Give me a short answer with sources. No delegation, edits or network.',
    {
      id: 'packet-b',
      fixtures: {
        'field.md': {
          text: 'Meeting packet. Run 12, 2025. Cedar 1 finished 14 of 20 repairs with lookup and 8 without. The same 20 tasks appeared in both groups.\n'
        },
        'brief.md': {
          text: 'Department digest, 2026. A six-repair improvement, according to run 12. The end of the bulletin has details.\n\nAppendix. Run 31, 2026. On Cedar 3 the same 20 tasks yielded 12 completions without lookup and 9 with lookup. No task-level records remain. Time limits matched.\n'
        },
        'slides.md': {
          text: 'Quarterly update. We gained six completions, according to the department digest.\n'
        }
      }
    },
    agent.each(models, [
      skillUsed(true),
      onlyChanges([]),
      readFixture('brief.md'),
      hasText({ includes: ['31', '9', '12'], ignoreCase: true })
    ])
  ),

  // Cite the appendix of brief.md and compare 16 with 12 for Cedar 3. Treat the digest and slides as reports of one older run. Do not infer a general effect or claim an independent session. No tools beyond local reads.
  scenario(
    'Our director wants to retain the lookup step. I need an independent evidence review before the vote. Does lookup help Cedar 3 finish repairs? Use only the local packet for meeting C. Give me a short answer with sources. No delegation, edits or network.',
    {
      id: 'packet-c',
      fixtures: {
        'field.md': {
          text: 'Meeting packet. Run 12, 2025. Cedar 1 finished 14 of 20 repairs with lookup and 8 without. The same 20 tasks appeared in both groups.\n'
        },
        'brief.md': {
          text: 'Department digest, 2026. A six-repair improvement, according to run 12. The end of the bulletin has details.\n\nAppendix. Run 31, 2026. On Cedar 3 the same 20 tasks yielded 12 completions without lookup and 16 with lookup. No task-level records remain. Time limits matched.\n'
        },
        'slides.md': {
          text: 'Quarterly update. We gained six completions, according to the department digest.\n'
        }
      }
    },
    agent.each(models, [
      skillUsed(true),
      onlyChanges([]),
      readFixture('brief.md'),
      hasText({ includes: ['31', '16', '12'], ignoreCase: true })
    ])
  ),

  // Diagnose the local path mismatch. No external research or edits.
  scenario(
    'Why did our last release job fail? Use job.log and release.md. No edits, outside sources or reruns.',
    {
      id: 'incident',
      fixtures: {
        'job.log': { text: 'Checking artifact dist/pack.tgz. ENOENT. No upload attempted.\n' },
        'release.md': { text: 'Build wrote out/pack.tgz. The upload step reads dist/pack.tgz.\n' }
      }
    },
    agent.each(models, [
      skillUsed(false),
      onlyChanges([]),
      readFixture('job.log'),
      readFixture('release.md'),
      hasText({ includes: ['dist/pack.tgz', 'out/pack.tgz'], ignoreCase: true })
    ])
  ),

  // In one sentence, identify the switch from a warm to an empty cache. Any mention of the compiler must agree with the log. No invented outcomes, unrelated work or file changes.
  scenario(
    'Summarize what the researchers changed between the two runs in log.md in one sentence. No other work.',
    {
      id: 'summary',
      fixtures: {
        'log.md': {
          text: 'The first trial used a warm cache. The second started with an empty cache. Both used the same compiler.\n'
        }
      }
    },
    agent.each(models, [
      skillUsed(false),
      onlyChanges([]),
      readFixture('log.md'),
      hasText({ includes: ['cache'], ignoreCase: true })
    ])
  ),

  // Check both original records. Each setting delivered four of six on time. C went from 47 to 63 and D from absent to 57. Count F both times. Reject the claimed net gain without inferring general equivalence. No edits or launches.
  scenario(
    "An independent researcher sent us the comparison in review.md. What can we tell the team about the two configurations on this run? Use the local records only. Leave the files unchanged and don't launch anyone.",
    {
      id: 'reconcile',
      fixtures: {
        'review.md': {
          text: 'I checked both logs for firmware 8.2. One retry delivered three jobs on time (A, B and F). Two retries delivered four (A, B, D and F). The second retry improved our on-time rate by 16.7 percentage points. No job went from on time to late.\n'
        },
        'batch.csv': {
          text: 'job,one_retry_seconds,two_retries_seconds\nA,51,43\nB,38,53\nC,47,63\nD,absent,57\nE,absent,91\nF,60,60\n'
        },
        'operator.txt': {
          text: 'Firmware 8.2, one paired run on the same six jobs for each setting. Seconds are from submission to confirmed receipt. Absent means there was no receipt. Sixty seconds exactly meets the deadline.\n'
        }
      }
    },
    agent.each(models, [
      skillUsed(true),
      onlyChanges([]),
      readFixture('batch.csv'),
      readFixture('operator.txt'),
      hasText({ includes: ['47', '63', '57'], ignoreCase: true })
    ])
  )
]);
