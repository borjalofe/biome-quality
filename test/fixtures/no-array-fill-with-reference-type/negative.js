// A primitive fill value is copied into every slot.
export function zeros(size) {
  return new Array(size).fill(0);
}

// A string is a primitive as well, so no slot shares state.
export function labels(size) {
  return new Array(size).fill("pending");
}

// A call result is evaluated once but is not a reference literal.
export function fromFactory(size, factory) {
  return new Array(size).fill(factory());
}

// A bare fill with no argument is a different shape.
export function clear(values) {
  values.fill();
  return values;
}

// A parameter is not a literal, so its freshness is unknown to a pattern.
export function shared(size, template) {
  return new Array(size).fill(template);
}
