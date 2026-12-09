// A relational termination is the safe form.
export function bounded(limit) {
  const seen = [];
  for (let index = 0; index < limit; index += 2) {
    seen.push(index);
  }
  return seen;
}

// A unit step between visible integers is the classic form and is exempt.
export function unitStep(total) {
  const seen = [];
  for (let index = 0; index != total; index++) {
    seen.push(index);
  }
  return seen;
}

// A member counter is not an identifier and is outside this rule's shape.
export function memberCounter(store) {
  for (store.index = 0; store.index != 10; store.index += 2) {
    store.tick();
  }
}

// A while loop has no for header and is outside this rule's shape.
export function drain(total) {
  let index = 0;
  while (index != total) {
    index += 2;
  }
  return index;
}

// An update that is neither an increment nor a decrement is not this shape.
export function stepped(counter) {
  for (let index = 0; index != counter.limit; index = next(index)) {
    counter.hit(index);
  }
  return counter;
}
