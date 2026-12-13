// test/fixtures/param-names/positive.js
const first = new Promise((ok, fail) => {
  load((error, data) => (error ? fail(error) : ok(data)));
});

const second = new Promise(function (res, rej) {
  res(1);
});

const third = new Promise((reject, resolve) => {
  resolve(1);
});
