// Case 1: a two-step counter over an odd bound never equals the bound.
export function collectEven(limit) {
  const seen = [];
  for (let index = 0; index != limit; index += 2) {
    seen.push(index);
  }
  return seen;
}

// Case 2: a three-step countdown from a non-multiple start skips zero.
export function countdown(start) {
  const steps = [];
  for (let cursor = start; cursor !== 0; cursor -= 3) {
    steps.push(cursor);
  }
  return steps;
}

// Case 3: an equality termination is false at entry, so the body never runs.
export function neverRuns() {
  const out = [];
  for (let slot = 0; slot == 10; slot++) {
    out.push(slot);
  }
  return out;
}

// Case 4: a strict equality termination with a decrementing counter.
export function strictCountdown(from, target) {
  const seen = [];
  for (let value = from; value === target; value -= 2) {
    seen.push(value);
  }
  return seen;
}

// Case 5: the same shape inside a method body.
export class Queue {
  drain() {
    for (let index = 0; index != this.size; index += 2) {
      this.pop();
    }
  }
}
