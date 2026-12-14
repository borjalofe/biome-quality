// Case 1: the same binding on both sides of a strict equality.
export function strict(actual) {
  assert.strictEqual(actual, actual);
}

// Case 2: the same member path on both sides of a loose equality.
export function member(record) {
  assert.equal(record.id, record.id);
}

// Case 3: a deep equality against the same object.
export function deep(payload) {
  assert.deepEqual(payload, payload);
}

// Case 4: a strict deep equality against the same object.
export function strictDeep(config) {
  assert.strictDeepEqual(config, config);
}

// Case 5: the same binding twice, with a message as the third argument.
export function explained(value) {
  assert.equal(value, value, "the same value twice");
}
