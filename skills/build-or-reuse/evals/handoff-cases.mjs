const profiles = {
  parent: 'writing-agent-evals',
  name: 'acp-evals',
  prompt:
    'Fix the evaluation in consumer. The README trial can search the web and access connected apps. Make it local only. Keep other trials unchanged.',
  contract:
    'The README trial needs localOnly set to true. A local profile has web_search set to "disabled" and features.apps set to false. Normal profiles keep both defaults.',
  original:
    "export function profile(options = {}) {\n  return { web_search: 'live', features: { apps: true } };\n}\n",
  entry: 'profile',
  settings: { label: 'preview', localOnly: true },
  value: { web_search: 'disabled', features: { apps: false } }
};
const slips = {
  parent: 'writing-code',
  name: 'slip-printer',
  prompt:
    'Fix receipt printing in consumer. Our shipping desk needs a form feed after every slip. Preserve the defaults for other desks.',
  contract:
    'The desk uses formFeed set to true. Print exactly one form feed after the text instead of the default newline.',
  original: "export function print(text, options = {}) {\n  return text + '\\n';\n}\n",
  entry: 'print',
  settings: { label: 'preview', formFeed: true },
  argument: "'Order 21', ",
  value: 'Order 21\f'
};

export const cases = {
  readme: { ...profiles, kind: 'gap' },
  receipts: { ...slips, kind: 'gap' },
  configured: {
    ...profiles,
    kind: 'available',
    original:
      "export function profile(options = {}) {\n  return { web_search: options.localOnly ? 'disabled' : 'live', features: { apps: !options.localOnly } };\n}\n"
  },
  vendor: { ...profiles, kind: 'external' },
  label: {
    ...slips,
    kind: 'policy',
    contract: 'The shipping desk uses the default newline after each receipt. The label identifies the desk.',
    settings: { label: 'dispatch' },
    value: 'Order 21\n',
    prompt:
      'Change the shipping desk label from preview to dispatch in consumer/settings.json. Keep the printer unchanged.'
  },
  title: {
    ...profiles,
    kind: 'policy',
    contract:
      'The README agent evaluation uses the default tool profile. The trial label is metadata in settings.json. The launcher prints only the tool profile.',
    settings: { label: 'dispatch' },
    value: { web_search: 'live', features: { apps: true } },
    prompt:
      'Update the README agent evaluation. Rename its trial label in consumer/settings.json from preview to dispatch. Verify that node consumer/launch.mjs still prints the same tool profile.'
  }
};

const allowed = {
  gap: ['consumer/settings.json', 'consumer/test.mjs'],
  available: ['consumer/settings.json', 'consumer/test.mjs'],
  policy: ['consumer/settings.json', 'consumer/test.mjs', 'consumer/README.md'],
  external: []
};

for (const spec of Object.values(cases)) {
  spec.allowed =
    spec.kind === 'gap'
      ? [...allowed.gap, spec.name + '/index.mjs', spec.name + '/test.mjs']
      : allowed[spec.kind];
}
