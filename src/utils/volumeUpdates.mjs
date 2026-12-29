// Limit service calls while dragging and always send the final value on change.
export function createVolumeUpdates(send, delay = 150, schedule = setTimeout, cancel = clearTimeout) {
  let timer = null;
  let pending;
  let last;
  const flush = value => {
    if (value !== last) {
      send(value);
      last = value;
    }
  };
  const tick = () => {
    timer = null;
    if (pending !== undefined) {
      const value = pending;
      pending = undefined;
      flush(value);
      timer = schedule(tick, delay);
    }
  };
  return {
    input(value) {
      if (timer === null) {
        flush(value);
        timer = schedule(tick, delay);
      } else {
        pending = value;
      }
    },
    commit(value) {
      if (timer !== null) cancel(timer);
      timer = null;
      pending = undefined;
      flush(value);
      last = undefined;
    },
    dispose() {
      if (timer !== null) cancel(timer);
      timer = null;
      pending = undefined;
      last = undefined;
    },
  };
}
