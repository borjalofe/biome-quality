# `noUselessPromiseResolveReject`

Parity: `unicorn/no-useless-promise-resolve-reject`. Severity: `info`.

## What it reports

A call to `Promise.resolve(value)` or `Promise.reject(error)` that sits in a position an `async` function
already adopts:

- a `return` inside an `async` function declaration;
- a `return` inside an `async` function expression;
- a `return` inside an `async` method;
- the body of a concise `async` arrow, `async () => Promise.resolve(value)`.

The `return` is reported wherever it sits inside that function, including inside a `try` block. The
diagnostic spans the member expression, so the reported line is the line that carries the call and the
underline stops before the argument.

Not reported: the same call in a non-async function, a call stored in a variable, a call passed as an
argument, a call awaited into a variable, and a call inside a non-async `.then`, `.catch` or `.finally`
callback. Where an `async` callback is handed to those methods the call is reported, because that callback is
the adopting function.

## Why it matters

An `async` function already adopts whatever its `return` produces, so `return Promise.resolve(value)`
delivers `value` through a promise object the caller never sees: one extra object and one extra microtask
deadline for the same result.

The rejection side is easier to misread than to misjudge. `return Promise.reject(error)` is a rejection the
surrounding `try` cannot catch, while `throw error` in the same place is catchable, which is exactly the
difference a reader has to reconstruct from the wrapper.

Each member carries its own message, because one text cannot be true for both. `Promise.resolve` reports that
the `async` function already adopts the value, so `return value` says the same thing without the wrapper.
`Promise.reject` reports that the rejection is adopted too, and names the one place where the two forms
diverge: outside a `try` `return Promise.reject(error)` equals throwing the error, and inside a `try` it
bypasses the local `catch`. Both texts are pinned by
`test/rules/no-useless-promise-resolve-reject.test.js`.

## Examples

Reported:

```js
export async function readCache(key) {
  return Promise.resolve(cache.get(key));
}

export async function saveDocument(doc) {
  if (!doc) {
    return Promise.reject(new Error("missing document"));
  }
  return repository.save(doc);
}

export const loadCount = async () => Promise.resolve(count());
```

Rewritten, and the result delivered to the caller is the same:

```js
export async function readCache(key) {
  return cache.get(key);
}

export async function saveDocument(doc) {
  if (!doc) {
    throw new Error("missing document");
  }
  return repository.save(doc);
}

export const loadCount = async () => count();
```

The rewrite is what the rule suggests, not what it does: this rule never edits source. Inside a `try`, a
guard that rewrote `return Promise.reject(error)` into `throw error` would start feeding the local `catch`,
which is a behavior change nobody asked for.

Not reported, each for its own reason:

```js
export function adopt(value) {
  return Promise.resolve(value);
}

export async function stored() {
  const pending = Promise.resolve(1);
  return pending;
}

export async function observed() {
  const value = await Promise.resolve(1);
  return value;
}

export async function wrapped() {
  return run(Promise.resolve(1));
}

export function chained(promise) {
  return promise.then(() => Promise.resolve(1));
}
```

`adopt` is a deliberate promise adoption boundary: a non-async function that promises its result. `stored`
and `observed` keep the promise in a variable, `wrapped` passes it as an argument, and `chained` is a promise
callback, which this rule does not cover.

## Severity and exit codes

The delivered result is the same with or without the wrapper, so nothing a test asserts changes. A rule with
no correctness consequence ships at `info`:

| Command | Positive fixture | Negative fixture |
| --- | --- | --- |
| `npx biome lint <file>` | exit 0, 5 infos | exit 0, no diagnostics |
| `npx biome lint --error-on-warnings <file>` | exit 0, 5 infos | exit 0, no diagnostics |

`info` never fails a build, not even under `--error-on-warnings`. The repository's fixture gate (see
`evidence/no-useless-promise-resolve-reject/probe.md`) promotes the severity in a throwaway copy so the rule
is still gated on the diagnostic count it reports, while the shipped file keeps `info`.

## Known false negatives and bypasses

- A block-bodied `async` arrow, `async () => { return Promise.resolve(value); }`: only the concise body form is
  covered.
- `yield Promise.resolve(value)` in an async generator.
- A wrapper inside a non-async `.then`, `.catch` or `.finally` callback, as in
  `promise.then(() => Promise.resolve(1))`. The upstream concept treats that arrow's implicit return as an
  adopted position; this rule only looks at `async` functions and arrows, so it stays silent there. An `async`
  callback handed to those methods is reported, whether it is a concise arrow or a function expression.
- A `Promise` binding that is shadowed, patched or polyfilled: the pattern matches by name and does no scope
  or binding resolution.
- Any dataflow question, such as whether the returned value is already a promise or whether the function must
  stay `async` for its callers.
- The rule never rewrites, so a `Promise.reject` inside a `try` keeps the difference between the two forms
  visible instead of resolving it.

Three shapes reach further than the issue that introduced the rule declared: an arrow with several
parameters, an arrow with destructured parameters and an arrow with a default value are all reported, and so is
`Promise.resolve()` with no argument. None of them is a false positive, so the rule does not narrow itself to
the declared subset.

Known false positive, by the same mechanism: a `return Promise.resolve(value)` inside a plain function or a
block-bodied arrow nested in an `async` function. The enclosing function is found with the dialect's only
ancestor predicate, which does not distinguish the innermost function.

Every behaviour in this section is pinned by `test/boundaries/no-useless-promise-resolve-reject.test.js`, one
fixture per boundary, so an edit that moves one of them fails the suite instead of passing silently. The
byte-exact fixture pair cannot hold these cases, which is why they live in their own directory.

A deliberate adoption boundary is the debatable class: a function kept `async`, and kept wrapping its result,
because its signature is a stable contract. The wrapper is then documentation rather than dead weight, which
is one of the reasons this rule stays at `info` and never rises to `warn`.

## How to enable it

```json
{
  "plugins": ["biome-quality/noUselessPromiseResolveReject"]
}
```

The `plugins` entry is the manifest key after the package name. A consumer keeps whatever preset or rule set
it already has; this repository's fixtures add `"linter": {"rules": {"preset": "none"}}` next to the plugin
entry so that only the plugin rule reports on them. Install with `npm i -D biome-quality` next to
`@biomejs/biome@2.6.10`, the version the package is tested against.

Verify the entry resolved before trusting a clean run: `npx biome inspect plugins` lists
`noUselessPromiseResolveReject (listed directly)`.

## Evidence

- `test/fixtures/no-useless-promise-resolve-reject/`: the positive and negative fixtures and the fixture-local
  `biome.json`.
- `test/rules/no-useless-promise-resolve-reject.test.js`: 5 diagnostics on lines 3, 9, 15, 20 and 27, zero on
  the negative fixture, `info` on every diagnostic, and one message per member.
- `evidence/no-useless-promise-resolve-reject/probe.md`: the RED run, the plugin inventory, the lint output
  with spans, the exit codes with and without `--error-on-warnings`, the rule profile, and the presets that
  were checked for the same lines.
- `evidence/no-useless-promise-resolve-reject/fp-corpus.md`: the corpus measurement and the ten classified
  hits.

## Related Biome rules

None. The parity row for `unicorn/no-useless-promise-resolve-reject` is `gap`: no Biome 2.6.10 lint rule and no
assist action carries the concept, and no `biome migrate eslint` row contradicts that. The nearest built-in
diagnostics on these lines belong to `correctness/noUndeclaredVariables`, which reports the fixture's
undeclared helpers rather than the wrapper.

## Licensing

The concept is reused from the ESLint ecosystem documentation for the upstream rule. No rule text, message
string or implementation is copied; the pattern and the message in this repository are its own. The package is
MIT, like the fixtures and the rest of the repository.
