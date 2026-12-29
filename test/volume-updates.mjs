import assert from 'node:assert/strict';
import { createVolumeUpdates } from '../src/utils/volumeUpdates.mjs';

let nextId = 0;
const timers = new Map();
const schedule = callback => {
  const id = ++nextId;
  timers.set(id, callback);
  return id;
};
const cancel = id => timers.delete(id);
const tick = () => {
  const [id, callback] = timers.entries().next().value;
  timers.delete(id);
  callback();
};
const sent = [];
const updates = createVolumeUpdates(value => sent.push(value), 150, schedule, cancel);

updates.input(0.1);
updates.input(0.2);
updates.input(0.3);
assert.deepEqual(sent, [0.1]);
tick();
assert.deepEqual(sent, [0.1, 0.3]);
updates.input(0.4);
updates.commit(0.5);
assert.deepEqual(sent, [0.1, 0.3, 0.5]);
assert.equal(timers.size, 0);
updates.input(0.7);
updates.commit(0.7);
assert.deepEqual(sent, [0.1, 0.3, 0.5, 0.7]);
updates.commit(0.8); // Keyboard/change-only events still work.
assert.equal(sent.at(-1), 0.8);
updates.input(0.9);
updates.input(1);
updates.dispose();
assert.equal(timers.size, 0);
assert.equal(sent.at(-1), 0.9);
