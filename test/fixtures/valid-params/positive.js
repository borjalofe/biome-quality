// test/fixtures/valid-params/positive.js
export function passThrough(value) {
  return Promise.resolve(value, "ignored");
}

export function chain(input) {
  return Promise.resolve(input).then();
}

export function recover(label) {
  return read(label).catch((error) => log(error), () => cleanup());
}

export function release(handle) {
  return close(handle).finally(() => record(handle), () => reset());
}

export function wrap(work) {
  return new Promise(function (resolve, reject, extra) {
    work(resolve, reject);
  });
}
