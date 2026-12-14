// test/fixtures/valid-params/negative.js
export function passThrough(value) {
  return Promise.resolve(value);
}

export function chain(input) {
  return Promise.resolve(input).then((value) => value + 1);
}

export function chainPair(input) {
  return Promise.resolve(input).then(onValue, onError);
}

export function recover(label) {
  return read(label).catch((error) => log(error));
}

export function release(handle) {
  return close(handle).finally(() => record(handle));
}

export function wrap(work) {
  return new Promise((resolve) => resolve(work()));
}
