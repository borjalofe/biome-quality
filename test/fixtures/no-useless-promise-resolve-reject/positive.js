// Case 1: an async function wraps a value the promise machinery already adopts.
export async function readCache(key) {
  return Promise.resolve(cache.get(key));
}

// Case 2: the same wrapper with an explicit rejection.
export async function saveDocument(doc) {
  if (!doc) {
    return Promise.reject(new Error("missing document"));
  }
  return repository.save(doc);
}

// Case 3: an async arrow with a concise body.
export const loadCount = async () => Promise.resolve(count());

// Case 4: an async method.
export class Reader {
  async read() {
    return Promise.resolve(this.buffer);
  }
}

// Case 5: the wrapper inside a try block is still useless.
export async function guarded() {
  try {
    return Promise.resolve(probe());
  } catch (error) {
    throw error;
  }
}
