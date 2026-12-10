// A non-async function adopts a promise on purpose.
export function adopt(value) {
  return Promise.resolve(value);
}

// The promise is stored before it is returned.
export async function stored() {
  const pending = Promise.resolve(1);
  return pending;
}

// The awaited promise feeds a variable, not the return value.
export async function observed() {
  const value = await Promise.resolve(1);
  return value;
}

// The promise is an argument, not the returned expression.
export async function wrapped() {
  return run(Promise.resolve(1));
}

// A promise callback is outside the implemented subset.
export function chained(promise) {
  return promise.then(() => Promise.resolve(1));
}

// An expression statement that drops the promise is not a return or yield.
export async function dropped() {
  Promise.resolve(1);
  return 2;
}
