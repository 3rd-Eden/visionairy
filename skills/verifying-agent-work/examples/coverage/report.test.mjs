import assert from 'node:assert/strict';
import { test } from 'node:test';
import sources from './sources.json' with { type: 'json' };

for (const [component, ids] of Object.entries(sources)) {
  for (const id of ids) {
    test(component + ' source ' + id, function uniqueSource() {
      assert.equal(ids.indexOf(id), ids.lastIndexOf(id));
    });
  }
}
