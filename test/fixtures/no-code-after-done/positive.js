// test/fixtures/no-code-after-done/positive.js
it("saves the record", (done) => {
  save();
  done();
  expect(saved).toBe(true);
});

it("loads asynchronously", function (done) {
  load((error, data) => {
    expect(error).toBeNull();
    done();
    expect(data).toHaveLength(3);
    cleanup();
  });
});
