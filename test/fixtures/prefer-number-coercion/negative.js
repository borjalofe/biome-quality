// The whole-value conversion this rule asks for.
export function countOf(field) {
  return Number(field.value);
}

// A hexadecimal radix is a different conversion and is not matched.
export function colorOf(raw) {
  return parseInt(raw, 16);
}

// No radix argument: outside the measured shape, and a different defect.
export function legacyOf(raw) {
  return parseInt(raw);
}

// The function used as a value, without a call.
export const parseDecimal = parseFloat;

// A radix held in a constant: the pattern cannot resolve it.
const DECIMAL = 10;
export function fromConstant(raw) {
  return parseInt(raw, DECIMAL);
}
