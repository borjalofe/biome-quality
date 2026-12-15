// The non-mutating form this rule asks for.
export function descendingOf(rows) {
  return rows.toReversed();
}

// A different mutating method is a different concept, not this rule.
export function sortedCopy(rows) {
  return [...rows].sort();
}

// A call with an argument is outside the zero-argument shape.
export function flaggedOf(store) {
  return store.reverse(true);
}

// The method reached through the prototype is not a member call on a value.
export function indirectOf(rows) {
  return Array.prototype.reverse.call(rows);
}

// A standalone helper named reverse is not the method.
export function customOf(rows) {
  return reverse(rows);
}
