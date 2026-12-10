// A wrapper inside a non-async callback: no adopting function encloses it.
export function load(promise) {
  return promise.then(() => Promise.resolve(1));
}
