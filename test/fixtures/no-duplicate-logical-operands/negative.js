// Two different operands.
export function pick(a, b) {
  return a || b;
}

// The same member name read from two different objects.
export function compare(left, right) {
  return left.count && right.count;
}

// A duplicate separated by another operand is not adjacent.
export function choose(a, b) {
  return a || b || a;
}

// Two different comparisons, not a duplicated operand.
export function inRange(value) {
  return value >= 0 && value <= 100;
}

// A conditional expression is not a logical expression.
export function label(flag, a, b) {
  return flag ? a : a;
}
