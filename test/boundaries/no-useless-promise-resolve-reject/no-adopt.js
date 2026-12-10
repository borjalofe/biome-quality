// No adopting position: stored, awaited into a variable, or passed as an
// argument.
export async function load(promise) {
  const stored = Promise.resolve(1);
  const awaited = await Promise.resolve(2);
  consume(Promise.resolve(3));
  return [stored, awaited, consume, promise];
}
