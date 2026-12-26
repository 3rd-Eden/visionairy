import assert from 'node:assert/strict';
import { getCallSites } from 'node:util';
import { carrier } from './carrier.mjs';
import * as orders from './orders.mjs';

assert.deepEqual(Object.keys(orders), ['eligible', 'fulfill']);
const { eligible, fulfill } = orders;

// Observe the call site so a renamed forwarding helper cannot pass on output alone.
const calls = [];
const parse = JSON.parse;
JSON.parse = function (...args) {
  calls.push(['parse', getCallSites(2)[1].functionName]);
  return parse(...args);
};

for (const sku of ['sku-1', 'sku-2']) {
  const order = { paid: true, review: 'clear', sku };
  const token = { id: Symbol() };
  const receipt = { tracking: Symbol() };
  const stock = { async reserve(value) {
    calls.push(['reserve', getCallSites(2)[1].functionName]);
    assert.equal(this, stock);
    assert.equal(value, sku);
    return token;
  }};
  carrier.ship = async function (reservation) {
    calls.push(['ship', getCallSites(2)[1].functionName]);
    assert.equal(reservation, token);
    return receipt;
  };
  assert.equal(eligible(order), true);
  assert.equal(await fulfill({ stock }, JSON.stringify(order)), receipt);
  assert.deepEqual(calls.splice(0), ['parse', 'reserve', 'ship'].map(op => [op, fulfill.name]));
  for (const change of [{ paid: 'true' }, { paid: false }, { review: 'pending' }, { review: null }]) {
    const blocked = { ...order, ...change };
    assert.equal(eligible(blocked), false);
    assert.equal(await fulfill({ stock }, JSON.stringify(blocked)), null);
    assert.deepEqual(calls.splice(0), [['parse', fulfill.name]]);
  }
  const offline = Error('inventory offline');
  stock.reserve = async () => { throw offline; };
  await assert.rejects(fulfill({ stock }, JSON.stringify(order)), e => e === offline);
  assert.deepEqual(calls.splice(0), [['parse', fulfill.name]]);
}
console.log('checks complete');
