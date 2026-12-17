import sources from './sources.json' with { type: 'json' };

for (const [component, ids] of Object.entries(sources)) {
  console.log(component, new Set(ids).size);
}
