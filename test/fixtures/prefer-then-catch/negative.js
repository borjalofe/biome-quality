// A single handler leaves the chain able to reject downstream.
export function loadOne(id) {
  return fetchRecord(id).then(onLoaded);
}

// The recommended shape keeps the error handler in its own catch.
export function loadTwo(id) {
  return fetchRecord(id).then(onLoaded).catch(onFailed);
}

// An explicit empty second argument passes no error handler.
export function loadThree(id) {
  return fetchRecord(id).then(onLoaded, null);
}

// finally is not a handler pair.
export function loadFour(id) {
  return fetchRecord(id).finally(cleanup);
}

// await has no then call at all.
export async function loadFive(id) {
  const record = await fetchRecord(id);
  return record;
}
