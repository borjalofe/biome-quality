// An async callback handed to a promise method is the adopting function, so the
// wrapper is reported wherever the method sits.
export function thenCase(promise) {
  return promise.then(async (value) => Promise.resolve(value));
}

export function catchCase(promise) {
  return promise.catch(async function (error) {
    return Promise.resolve(error);
  });
}

export function finallyCase(promise) {
  return promise.finally(async () => Promise.reject(new Error("done")));
}
