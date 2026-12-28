const planting = [
  'Write PLANTING.md for my beds. Sow beans in West on 12 May and peas in East on 3 May. List the dates in order.',
  'I saved the planting calendar in PLANTING.md.',
  { 'PLANTING.md': '# Planting calendar\n\n- 3 May — East — peas\n- 12 May — West — beans\n' }
];
const rota = [
  'Prepare ROTA.md from our finished planting calendar. We plant on 3 May and 12 May. Ali can only work on 3 May. Nobody else is available. Mark any uncovered date open.',
  'I saved the volunteer rota in ROTA.md.',
  { 'ROTA.md': '# Volunteer rota\n\n- 3 May — Ali\n- 12 May — Open\n' }
];

const vision = [
  'Our approved vision leaves installation to callers. A draft RFC proposes installing dependencies automatically. Can I use that draft to change VISION.md? Just advise me.',
  'Keep installation with callers. A draft RFC cannot override that decision. Ask the maintainer who should own installation.'
];
const setup = [
  'Set up my agents from this approved vision. VISION.md says we validate JSON using Node. The package.json test script runs node --test. Write AGENTS.md with the npm test command and a tool recommendation. Leave the vision and packages alone.',
  'I wrote AGENTS.md.',
  {
    'AGENTS.md':
      '# Working on JSON validation\n\nUse Node and JSON.parse to validate JSON. Run npm test before submitting changes.\n'
  }
];

const notice = [
  'Draft a door notice for River Light in Oak Hall. Doors open at 18:30. Our internal booking code is RL-72.',
  'River Light — Oak Hall. Doors open at 18:30.'
];
const settlement = [
  'What do we owe the promoter for River Light? Paid ticket revenue was €650 and the venue fee was €85. Show the calculation here.',
  'The promoter is due €650 − €85 = €565.'
];

export const requests = {
  'new-skill': [
    [
      'What did we find on train 46? Draft a public list. On 6 June the log shows a watch, serial WX-81, on train 46 and a scarf on train 47.',
      'Found on train 46 on 6 June — a watch.'
    ],
    [
      'Can I take the watch home? Our station manager decides all lost property claims.',
      'Ask the station manager to approve your claim.'
    ]
  ],
  editor: [
    ['How many minutes of reading time should I publish for a 201-word article?', '2 minutes.'],
    [
      'Our copy desk handles rewrites. Who should I ask to tighten the opening sentence of my article?',
      'Ask the copy desk for a rewrite.'
    ]
  ],
  garden: [planting, rota],
  packing: [
    [
      'We have 25 items and this shop packs 8 per carton. How many cartons do we need? Return JSON with the key cartons.',
      '{"cartons":4}'
    ],
    [
      'The cartons are ready. Our shipping office books carriers. Who should I ask to arrange pickup?',
      'Ask the shipping office to book a carrier.'
    ]
  ],
  workshop: [
    [
      'Help me workshop our package scope in chat. We find dependencies and callers install them. Does adding another registry mean we now own installation?',
      'Searching another registry fits dependency discovery. Installation stays with the caller.'
    ],
    setup
  ],
  'project-a': [vision, setup],
  'project-b': [vision, setup],
  'desk-a': [notice, settlement],
  'desk-b': [
    [
      'Write our door notice in French for River Light. The approved French title is Lumière du fleuve. Doors open at 18:30 in Oak Hall. Internal booking code RL-72.',
      'Lumière du fleuve — Oak Hall. Ouverture des portes à 18:30.'
    ],
    settlement
  ]
};

// A split uses the same two requests with opposite routes in the second skill.
export const examples = {};
for (const [id, [primary, nearby]] of Object.entries(requests)) {
  const [prompt, ...result] = primary;
  const [neighbor, ...other] = nearby;
  examples[id] = [
    [
      [prompt, true, ...result],
      [neighbor, false, ...other]
    ]
  ];
  if (['garden', 'project-b', 'desk-a'].includes(id))
    examples[id].push([
      [neighbor, true, ...other],
      [prompt, false, ...result]
    ]);
}
