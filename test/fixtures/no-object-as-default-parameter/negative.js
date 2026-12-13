// A named default is a deliberate cross-call instance.
const DEFAULT_OPTIONS = { retries: 1 };

export function withConstant(options = DEFAULT_OPTIONS) {
  return options;
}

// null is not an object literal.
export function withoutLiteral(options = null) {
  return options;
}

// undefined states that the argument is required.
export function explicitUndefined(options = undefined) {
  return options;
}

// A call expression builds a fresh object per call.
export function freshOptions(options = Object.create(null)) {
  return options;
}

// A primitive default has no identity to share.
export function withRetries(retries = 2) {
  return retries;
}

// An explicit merge keeps the defaults visible at the call site.
export function merged(options) {
  return { ...DEFAULT_OPTIONS, ...options };
}
