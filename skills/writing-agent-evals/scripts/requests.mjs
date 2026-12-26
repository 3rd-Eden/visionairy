import assert from 'node:assert/strict';

const fields = ['id', 'prompt', 'turns', 'activate', 'expect', 'files', 'includes', 'output'];
const nonempty = value => typeof value === 'string' && value.trim().length > 0;
const relative = path =>
  nonempty(path) &&
  !/[:\\\0]/.test(path) &&
  path.split('/').every(part => part && part !== '.' && part !== '..');

/**
 * Validate a Visionairy case list and prepare its request IDs, prompt turns and literal fixtures.
 * Throw if either route is missing or a case is ambiguous.
 */
export function requests(cases) {
  assert.ok(Array.isArray(cases), 'Expected an array of cases.');
  const prompts = new Set();
  const ids = new Set();

  const tasks = cases.map(function request(task, index) {
    const { id = 'request-' + (index + 1), turns, activate, expect, files = {}, includes, output } = task;
    assert.ok(nonempty(id) && id === id.trim() && !ids.has(id), 'Use distinct case IDs.');
    ids.add(id);
    for (const key of Object.keys(task)) assert.ok(fields.includes(key), 'Unknown field ' + key);
    assert.ok(
      nonempty(expect) && typeof activate === 'boolean',
      'Each case needs expect and boolean activate.'
    );

    let prompt = task.prompt;
    if (turns === undefined) {
      assert.ok(nonempty(prompt), 'Each case needs a prompt or turns.');
    } else {
      assert.ok(
        prompt === undefined &&
          Array.isArray(turns) &&
          turns.length >= 2 &&
          turns.every(turn => turn && nonempty(turn.prompt) && Object.keys(turn).length === 1),
        'Expected two or more prompt turns.'
      );
      prompt = turns.map(turn => turn.prompt);
    }
    const key = JSON.stringify([prompt].flat().map(text => text.trim()));
    assert.ok(!prompts.has(key), 'Use distinct requests.');
    prompts.add(key);

    assert.ok(files && typeof files === 'object' && !Array.isArray(files), 'Expected a fixture map.');
    const fixtures = Object.fromEntries(
      Object.entries(files).map(function fixture([path, text]) {
        assert.ok(relative(path) && typeof text === 'string', 'Expected relative fixture paths and text.');

        return [path, { text }];
      })
    );
    if (includes !== undefined)
      assert.ok(Array.isArray(includes) && includes.every(nonempty), 'includes must be a string array.');
    if (output !== undefined) assert.ok(relative(output), 'Expected a relative output path.');

    return { ...task, id, prompt, fixtures };
  });

  for (const flag of [true, false])
    assert.ok(
      tasks.some(task => task.activate === flag),
      'Missing activate: ' + flag
    );

  return tasks;
}
