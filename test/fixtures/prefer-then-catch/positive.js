// Case 1: two handlers passed to one then call.
export function loadRecord(id) {
  return fetchRecord(id).then(onLoaded, onFailed);
}

// Case 2: two inline handlers created at the call.
export function loadCount(url) {
  return fetch(url).then(
    (response) => response.json(),
    (error) => report(error),
  );
}

// Case 3: a handler pair inside a longer chain.
export function copy(source, target) {
  return source.read().then(applyTo(target), onCopyFailed);
}

// Case 4: the same shape reached through a variable receiver.
export function storeValue(store, key) {
  return store.read(key).then(onValue, onStoreError);
}
