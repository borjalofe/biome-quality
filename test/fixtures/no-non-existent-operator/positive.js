// Case 1: a unit step written as a plain assignment of a unary plus.
export function bump(total) {
  total =+ 1;
  return total;
}

// Case 2: a decrement written as a plain assignment of a unary minus.
export function step(count, y) {
  count =- y;
  return count;
}

// Case 3: a negated flag written as a plain assignment of a unary bang.
export function toggle(ready, flag) {
  ready =! flag;
  return ready;
}

// Case 4: the same form against a member target.
export class Counter {
  add() {
    this.size =+ 2;
    return this.size;
  }
}

// Case 5: the unary operand is a member expression.
export function shift(offset, row) {
  offset =+ row.index;
  return offset;
}
