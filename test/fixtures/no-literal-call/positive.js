// Case 1: a numeric literal in call position.
export function fromNumber(seed) {
  return (5)(seed);
}

// Case 2: a string literal in call position.
export function fromString(argument) {
  return "s"(argument);
}

// Case 3: a boolean literal in call position.
export function fromBoolean(argument) {
  return (true)(argument);
}

// Case 4: a null literal in call position.
export function fromNull(argument) {
  return (null)(argument);
}

// Case 5: a template literal in call position.
export function fromTemplate(name) {
  return `t`(name);
}
