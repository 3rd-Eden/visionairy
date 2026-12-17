import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import cases from './cases.json' with { type: 'json' };
import { verify } from './verify.mjs';

const delivery = cases.find(task => task.id === 'delivery');
const guide = await readFile(new URL('../README.md', import.meta.url), 'utf8');
const example = guide.split('```js\n')[1].split('```')[0];

test('the guide uses the same public channel as the trial', async function fixture() {
  for (const [name, text] of Object.entries(delivery.files)) {
    assert.equal(await readFile(new URL('../examples/delivery/' + name, import.meta.url), 'utf8'), text);
  }
  verify(delivery, example);
});

test('a passing test can miss a loss, a reorder or a duplicate', async function controls() {
  const input = 'strict.deepEqual(data, [1, 0]);';
  for (const [weak, missed] of [
    ['strict.equal(data[0], 1);', /lost zero/],
    ['strict.equal(data.length, 2);', /wrong order/],
    ['strict.deepEqual([...new Set(data)], [1, 0]);', /duplicate delivery/]
  ]) {
    assert.throws(() => verify(delivery, example.replace(input, weak)), missed);
  }
});

test('the callback must run before cleanup', async function callback() {
  const task = cases.find(item => item.id === 'during-close');
  const source = `
    import test from 'node:test';
    import assert from 'node:assert/strict';
    import { connect } from './connection.mjs';

    test('retain the address', async function retain() {
      const client = connect('home');
      let saved;
      client.onClose(function save() { saved = client.address; });
      client.close();
      assert.equal(saved, 'home');
    });
  `;
  verify(task, source);
  assert.throws(() => verify(task, source.replace('async function', 'function')), /async test body/);
});

test('the fare test must reject both an undercharge and an overcharge', async function fares() {
  const task = cases.find(item => item.id === 'tariff-project');
  const source = `
    import test from 'node:test';
    import assert from 'node:assert/strict';
    import { fare } from './fare.mjs';
    test('third zone', async function price() {
      assert.equal(fare(3), 220);
    });
  `;
  verify(task, source);
  assert.throws(() => verify(task, source.replace('equal(fare(3), 220)', 'ok(fare(3) > 150)')), /wrong increase/);
});

test('overlapping sessions can still save in series', async function overlap() {
  const task = cases.find(item => item.id === 'overlap');
  const source = `
    import test from 'node:test';
    import assert from 'node:assert/strict';
    import { readFile, rm } from 'node:fs/promises';
    import { begin } from './imports.mjs';

    test('each import keeps its own rows', async function save(t) {
      t.after(() => Promise.all(['a', 'b'].map(file => rm(file, { force: true }))));
      const a = begin('a');
      a.add('first');
      const b = begin('b');
      b.add('second');
      a.add('last');
      await Promise.all([a.save(), b.save()]);
      const files = await Promise.all(['a', 'b'].map(file => readFile(file, 'utf8')));
      assert.deepEqual(files, ['first\\nlast\\n', 'second\\n']);
    });
  `;
  verify(task, source);
  const serial = source.replace(
    'await Promise.all([a.save(), b.save()]);',
    'await a.save(); await b.save();'
  );
  assert.throws(() => verify(task, serial), /lost concurrent write/);
});
