// Case 1: the statement form reverses the caller's array in place.
export function drainQueue(queue) {
  queue.reverse();
  return queue;
}

// Case 2: the call is written as though it returned a copy.
export function topScores(scores) {
  const descending = scores.reverse();
  return descending.slice(0, 3);
}

// Case 3: the caller's array is returned reversed.
export function historyOf(entries) {
  return entries.reverse();
}

// Case 4: the call is chained, so the alias hides inside one expression.
export function tailOf(rows) {
  return rows.reverse().slice(1);
}

// Case 5: the same shape inside a method body.
export class Stack {
  lowest() {
    return this.items.reverse()[0];
  }
}
