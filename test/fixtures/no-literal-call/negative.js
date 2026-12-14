// An identifier callee is a binding that may hold a function.
export function byName(handler) {
  return handler("input");
}

// A computed member callee is a table lookup.
export function byKey(registry, key) {
  return registry[key]();
}

// A call result used as a callee is a higher-order call.
export function fromFactory(makeHandler) {
  const handler = makeHandler();
  return handler();
}

// An immediately invoked arrow function is a common idiom.
export function immediate(seed) {
  return ((value) => value + 1)(seed);
}

// A literal in member position is a method call on a primitive.
export function formatted() {
  const label = (5).toString();
  return label;
}

// A numeric literal in member position is a method call on a primitive.
export function fixedAmount(value) {
  return 0.5.toFixed(2) + value;
}
