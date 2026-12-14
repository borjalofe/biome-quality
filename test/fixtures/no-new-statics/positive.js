// Case 1: new applied to the resolve static.
export function resolved(value) {
  return new Promise.resolve(value);
}

// Case 2: new applied to the all static.
export function allOf(tasks) {
  return new Promise.all(tasks);
}

// Case 3: new applied to the reject static.
export function rejected(error) {
  return new Promise.reject(error);
}

// Case 4: new applied to the race static inside an async function.
export async function raced(handlers) {
  return new Promise.race(handlers);
}

// Case 5: new applied to the allSettled static.
export function settled(tasks) {
  return new Promise.allSettled(tasks);
}
