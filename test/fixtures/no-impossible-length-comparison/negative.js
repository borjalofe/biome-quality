// A non-empty check is a meaningful comparison.
export function hasAny(items) {
  return items.length > 0;
}

// An exact empty check is meaningful.
export function isEmpty(items) {
  return items.length === 0;
}

// One element or none is a real boundary.
export function atMostOne(rows) {
  return rows.length <= 1;
}

// A variable upper bound is not impossible.
export function exceeds(loaded, limit) {
  return loaded < limit;
}

// A counter that is not a length or a size is outside this shape.
export function advance(index) {
  return index >= 0;
}
