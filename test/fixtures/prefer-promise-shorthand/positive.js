// Case 1: a concise arrow executor that only forwards its resolution.
export function loadSetting(key) {
  return new Promise((resolve) => resolve(store.get(key)));
}

// Case 2: a block body with a single forwarding call.
export function loadProfile(id) {
  return new Promise((resolve) => {
    resolve(api.profile(id));
  });
}

// Case 3: the executor rejects through its second parameter.
export function validate(doc) {
  return new Promise((resolve, reject) => {
    reject(new Error("invalid document"));
  });
}

// Case 4: a function expression executor.
export function constant() {
  return new Promise(function (resolve) {
    resolve(42);
  });
}
