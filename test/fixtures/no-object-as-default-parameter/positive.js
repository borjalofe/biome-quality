// Case 1: one literal object default in a function declaration.
export function configure(options = {}) {
  options.retries = options.retries || 1;
  return options;
}

// Case 2: one literal array default in an arrow function.
export const collect = (items = []) => {
  items.push("seen");
  return items;
};

// Case 3: a literal default inside a class method.
export class Store {
  reset(state = {}) {
    this.state = state;
  }
}

// Case 4: a literal default on a callback parameter.
export function subscribe(onEvent = {}) {
  return () => onEvent;
}

// Case 5: a literal default on a destructured parameter.
export function wrap({ label = "x", ...rest } = {}) {
  return { label, rest };
}
