// Two distinct expressions compared.
export function distinct(actual, expected) {
  assert.strictEqual(actual, expected);
}

// The same object, two different members.
export function members(record) {
  assert.equal(record.id, record.value);
}

// A matcher assertion from another library: the rule names node:assert only.
export function matched(total) {
  expect(total).toBe(total + 1);
}

// A single-operand assertion has nothing to compare.
export function single(isReady) {
  assert.ok(isReady);
}

// A repeated argument inside a callback is not an assertion comparison.
export function thrown(seed) {
  assert.throws(() => run(seed, seed));
}
