// The real constructor takes an executor.
export function executor(run) {
  return new Promise((resolve) => resolve(run()));
}

// A static called without new is the correct form.
export function direct(value) {
  return Promise.resolve(value);
}

// A static on another class is constructible and the call is intentional.
export function own(all) {
  return new Custom.all(all);
}

// A built-in constructor is not a promise static.
export function map(entries) {
  return new Map(entries);
}

// A built-in error constructor groups several errors.
export function grouped(errors) {
  return new AggregateError(errors, "several failures");
}
