// Documented false positive: the statement sits in a plain function nested in
// an async one, and the ancestor predicate cannot tell the two apart.
export async function outer() {
  function inner() {
    return Promise.resolve(1);
  }
  return inner();
}
