// A wrapper yielded from an async generator, the documented false negative.
export async function* items(value) {
  yield Promise.resolve(value);
}
