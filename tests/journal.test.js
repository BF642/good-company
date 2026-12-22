const test = require('node:test');
const assert = require('node:assert/strict');
const J = require('../core.js');
const sample = require('../samples.js');
const start = () => sample(J)[3];
function update(f, action, patch = {}, note = '测试记录') {
  return J.append(f, action, { ...J.stateOf(f), ...patch }, note);
}
test('six fictional friends include both kinds of well-known company', () => {
  const table = sample(J).map(J.view);
  assert.equal(table.length, 6);
  for (const kind of ['好朋友', '坏朋友'])
    assert.equal(table.filter((f) => J.matches(f, kind, '知根知底')).length, 1);
  assert.equal(table.filter((f) => J.matches(f, '价值投资')).length, 1);
  assert.equal(table.filter((f) => J.matches(f, '待复盘')).length, 2);
  assert(J.matches(table[3], '坏朋友', '', 'demo 04'));
  assert.equal(J.change(table[3]), '+14.00%');
});
test('numeric inputs are canonical and safe to compare', () => {
  for (const v of ['', false, -1, 0, NaN, Infinity, '1e3', '12,00', '0.00001', 100000000])
    assert.throws(() => J.price(v));
  assert.equal(J.price('.005'), '0.005' * 1);
  assert.equal(J.number(5.111), '5.111');
  assert.equal(J.number(10), '10.00');
  assert.equal(J.number(10.0001), '10.0001');
});
test('each friend has two ordered positive lines, including moving stop above base', () => {
  for (const patch of [{ low: 0 }, { high: 0 }, { low: 13 }, { low: 14 }, { high: 7 }])
    assert.throws(() => update(start(), 'edit', patch));
  assert.equal(J.stateOf(update(start(), 'edit', { low: 11 })).low, 11);
});
test('thresholds include exact equality, persist after return and are never clipped in data', () => {
  let f = start();
  for (const last of [8.5, 7, 11, 13, 14, 10]) f = update(f, 'quote', { last });
  assert.deepEqual(
    J.crossings(f).map((e) => e.data.last),
    [8.5, 13],
  );
  assert.equal(J.hit(J.stateOf(f)), '');
  assert.equal(J.distance({ ...J.stateOf(f), last: 100 }), 1);
  assert.equal(J.distance({ ...J.stateOf(f), last: 1 }), 0);
  assert.equal(J.stateOf(f).kind, '坏朋友');
  f = update(f, 'review');
  assert.equal(J.crossings(f).length, 0);
  assert.equal(J.stateOf(f).level, '知根知底');
});
test('review acknowledges the same excursion once, a new line or re-entry can trigger again', () => {
  let f = update(start(), 'quote', { last: 14 });
  f = update(f, 'review');
  f = update(f, 'quote', { last: 15 });
  assert.equal(J.crossings(f).length, 0);
  f = update(f, 'edit', { high: 15 });
  assert.equal(J.crossings(f).length, 1);
  f = update(f, 'quote', { last: 11 });
  f = update(f, 'quote', { last: 15 });
  assert.equal(J.crossings(f).length, 2);
});
test('edits are explicit and preserve old snapshots', () => {
  const old = update(start(), 'quote', { last: 8 });
  const clone = structuredClone(old);
  const f = update(old, 'edit', { low: 7, kind: '待判断' });
  assert.deepEqual(old, clone);
  assert.equal(J.stateOf(f).kind, '待判断');
  assert.equal(J.crossings(f)[0].data.low, 8.5);
  assert.throws(() => update(old, 'edit', { low: 7 }, '   '));
  assert.throws(() => update(old, 'review', {}, ''));
  assert.throws(() => update(old, 'quote', { kind: '好朋友' }));
});
test('value investing needs a deliberate positive judgement and a falsifiable thesis', () => {
  assert.throws(() => update(start(), 'edit', { value: true, worth: '估值依据' }));
  const f = update(start(), 'edit', { kind: '好朋友', value: true, worth: '按假设的现金流折现' });
  for (const k of ['worth', 'risk', 'why']) assert.throws(() => update(f, 'edit', { [k]: '' }));
  assert.equal(J.stateOf(update(f, 'quote', { last: 7 })).value, true);
});
test('archive and restore keep history and outstanding alerts', () => {
  let f = update(start(), 'quote', { last: 7 });
  f = update(f, 'archive', { archived: true });
  assert(!J.matches(J.view(f), '全部'));
  assert(J.matches(J.view(f), '旧友'));
  assert.throws(() => update(f, 'quote', { last: 8 }));
  f = update(f, 'restore', { archived: false });
  assert(J.matches(J.view(f), '待复盘'));
});
test('validate imported records, keep personal and sample backups separate', () => {
  const all = sample(J);
  const raw = J.backup(all, 'mine');
  assert.deepEqual(J.read(raw, 'mine'), all);
  assert.throws(() => J.read(raw, 'demo'));
  assert.throws(() => J.read(J.backup([all[0], all[0]], 'mine'), 'mine'));
  for (const change of [
    (f) => (f.id = '" onclick="x'),
    (f) => (f.events[0].data.low = -1),
    (f) => (f.events[0].action = 'review'),
    (f) => (f.events[0].time = 'invalid'),
    (f) => (f.events[1].data.kind = '坏朋友'),
  ]) {
    const f = structuredClone(all[0]);
    change(f);
    assert.throws(() => J.read(J.backup([f], 'mine'), 'mine'));
  }
});
