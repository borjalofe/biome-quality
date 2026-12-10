// The executor does more than forward one value.
export function twoCalls() {
  return new Promise((resolve) => {
    resolve(1);
    resolve(2);
  });
}

// A forwarding call with no argument is not the shorthand.
export function noArgument() {
  return new Promise((resolve) => resolve());
}

// A forwarding call with two arguments is not the shorthand.
export function twoArguments() {
  return new Promise((resolve) => resolve(1, 2));
}

// The executor body is not a single expression statement.
export function withSetup() {
  return new Promise((resolve) => {
    const value = compute();
    resolve(value);
  });
}

// The executor is passed in, not written inline.
export function delegated(executor) {
  return new Promise(executor);
}
