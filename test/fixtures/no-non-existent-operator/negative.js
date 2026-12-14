// A compound assignment is a different node from a plain assignment.
export function add(total, step) {
  total += step;
  return total;
}

// A binary expression on the right is not a unary operand.
export function next(total, step) {
  total = total + step;
  return total;
}

// An increment statement carries no assignment.
export function bump(total) {
  total++;
  return total;
}

// A declaration initialiser is not an assignment expression.
export function zero() {
  const total = 0;
  return total;
}

// A plain literal assignment has no unary operator.
export function reset(total) {
  total = 0;
  return total;
}
