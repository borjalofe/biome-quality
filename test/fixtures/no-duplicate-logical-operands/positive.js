// Case 1: a return statement repeats the same binding.
export function displayName(user) {
  return user.name || user.name;
}

// Case 2: a guard repeats the same member access.
export function admit(record) {
  if (record.enabled && record.enabled) {
    return true;
  }
  return false;
}

// Case 3: the duplicate sits inside a longer chain.
export function lookup(cache, key) {
  return cache.hit || cache.hit || fetchFresh(key);
}

// Case 4: a loop condition repeats the same operand.
export function drain(queue) {
  while (queue.pending || queue.pending) {
    queue.next();
  }
}

// Case 5: an assignment whose right side repeats the operand.
export function normalize(input) {
  const value = input.value || input.value;
  return value;
}
