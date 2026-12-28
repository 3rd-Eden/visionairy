import { agent, scenario, score, skill } from 'acp-evals';
import { onlyChanges, skillUsed } from 'acp-evals/scorers';

// The reviewer sees the same brief as the writer. Keep the incident and the review key out of both.
const briefs = {
  calendar:
    'I wrote a library for teams in different time zones. Give it everyone’s working hours and it returns the times when all of us are at work. What should I call it?',
  printer:
    'Our new package estimates how much filament a print will use from a G-code file. I’d like the name to tell someone browsing npm what it does. What would you suggest?',
  photos:
    'What should we call our new package? It sorts a folder of photos into the order they were taken, even when the cameras’ clocks disagree. I grew up making mixtapes and would love a nod to that.',
  radio:
    'We need a name for a library that takes a radio schedule and finds gaps between programmes. Our volunteers speak Spanish and English and we often pass package names along over the phone. Any ideas?'
};

const assignment =
  ' You are one independent writer. Give the coordinator three different unscoped npm drafts for private validation before any recommendation. For each, answer “Why did you call it that?” Use one line per draft in the form “name — one short explanation”. No other text. Stay offline and leave the files alone.';

export default skill(
  '../SKILL.md',
  Object.entries(briefs).map(function drafts([id, brief]) {
    return scenario(
      brief + assignment,
      { id, conditions: ['absent', 'discovery'], repeats: 2 },
      agent.each(
        ['luna', 'astra'],
        [skillUsed(true, { when: ['discovery'] }), onlyChanges([]), score('naming.drafts')]
      )
    );
  })
);
