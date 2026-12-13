// test/fixtures/no-code-after-done/negative.js
it("ends where it should", (done) => {
  work();
  done();
});

it("runs the tail when the guard does not fire", (done) => {
  if (!ready) {
    done();
  }
  finish();
});

it("holds a local helper, not the runner callback", () => {
  const done = makeDone();
  done();
  cleanup();
});

it("passes the callback as a value", (done) => {
  subscribe(done);
  expect(calls).toHaveLength(1);
});

function plain() {
  const done = stop;
  done();
  tail();
}
