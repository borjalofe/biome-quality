# preferThenCatch

A two-argument `.then(onLoaded, onFailed)` call, where a rejection thrown inside `onLoaded` leaves the chain uncovered.

## What it reports

The rule reports a call to a member named `then` with exactly two arguments, where the second argument is a handler
rather than an explicit empty slot:

| Shape | Example |
| --- | --- |
| two function references | `load(id).then(onLoaded, onFailed)` |
| two inline handlers, arrow or `function` expression | `.then((response) => response.json(), (error) => report(error))` |
| the same pair anywhere in a longer chain | `source.read().then(applyTo(target), onCopyFailed)` |
| the same pair on any receiver, including a variable | `store.read(key).then(onValue, onStoreError)` |

The diagnostic span is the call expression, from the receiver to the closing parenthesis, and the reported line is the
line where the call starts. The dialect has no node for a member call without its receiver, so the receiver is
underlined too; for the inline-handler case the span runs from the opening line of the call to the line that closes it,
and only the opening line is reported.

Not reported: a single-argument `then`, `load(id).then(onLoaded)`; the recommended `.then(handle).catch(handleError)`
chain; `.catch` and `.finally` calls; a two-argument call whose second argument is `null` or `undefined`,
`.then(onLoaded, null)`, which states that no handler is attached; a call whose first argument is `null` or
`undefined`, `.then(null, onFailed)`, which is `.catch(onFailed)` spelled as a `then` and leaves no first handler that
could throw; a `then` detached into a variable, `const settle = promise.then; settle(a, b)`; and a computed member,
`promise["then"](a, b)`.

## Why the second argument does not cover a throw inside the first

The two arguments of `then` are attached to the same pending promise. The first runs when that promise fulfils, the
second when it rejects. Neither runs inside the other, so a rejection produced by the first handler is not a rejection of
the promise the handlers were attached to: it rejects the promise `then` returns, and only a handler attached to that
one sees it.

`load(id).then(onLoaded, onFailed)` therefore covers a failed `load` and nothing else. A `throw` inside `onLoaded`, an
`await` on a rejected value, or a `JSON.parse` on a malformed body becomes an unhandled rejection on a promise nobody
holds: in Node it terminates the process under the default unhandled-rejection policy, and in a browser it reaches
`unhandledrejection` with no frame naming this function. `.then(onLoaded).catch(onFailed)` covers both, because `catch`
is attached to the promise `then` returned, which is exactly the one that a throwing handler rejects.

The two forms differ by one call and one line, and the difference is invisible at the call site: both read as "load, then
handle, and handle the error".

## Examples

```js
// Reported: onFailed covers a failed fetchRecord, not a throw inside onLoaded.
export function loadRecord(id) {
  return fetchRecord(id).then(onLoaded, onFailed);
}

// Preferred: catch is attached to the promise then returned, so it covers the handler.
export function loadRecord(id) {
  return fetchRecord(id).then(onLoaded).catch(onFailed);
}
```

```js
// Reported: two inline handlers, so the second cannot catch the first.
export function loadCount(url) {
  return fetch(url).then(
    (response) => response.json(),
    (error) => report(error),
  );
}

// Preferred: parsing failure and request failure land in the same handler.
export function loadCount(url) {
  return fetch(url)
    .then((response) => response.json())
    .catch((error) => report(error));
}
```

## Severity and exit codes

The rule ships at `info`, and that is the honest severity: the defect needs the receiver's type to be certain. A task
queue, an event source or a state machine with its own `then(handlerA, handlerB)` method runs both handlers on success,
and for that receiver the pair is correct. A GritQL plugin receives no type checker, so the rule cannot tell a promise
from a thenable, and reporting every two-argument `then` as a failure would fail builds over correct code.

| Command | `warn` | `info` |
| --- | --- | --- |
| `biome lint file.js` | exit 0 | exit 0 |
| `biome lint --error-on-warnings file.js` | exit 1 | exit 0 |

At `info` the rule never fails a build on its own, with or without `--error-on-warnings`. The fixture gate in this
repository still exercises the failure path: it promotes the rule to `error` in a temporary copy and asserts that the
positive fixture then exits 1, so the diagnostic list is proven without shipping a gate.

## Known false positives

- A thenable that is not a promise: a task queue, an event source or a state machine whose two-argument `then` runs both
  handlers on success. The shape is identical at the syntax level and the rule cannot see the receiver's type.
- A promise wrapper that already routes a rejection thrown inside its first handler to the second argument. Some
  libraries implement `then` that way; the pair is then a correct use of that API and the rule cannot know.
- A second argument produced by a factory, `then(a, makeHandler(b))`. This one is debatable rather than false: the intent
  matches `.catch` and only the spelling differs, so a reader who wants the chain form will still want the report.
- The inside of a promise implementation, where the call is the mechanism rather than a use of it: a polyfill writing
  `this.then(null, onRejected)` to implement `catch`, or `x.then(fulfil, reject)` as part of its resolution procedure.
  The pair is required there and no first handler exists to throw.
- A test that settles a case with the same function on both sides, `promise.then(done, done)`. Debatable like the
  factory form: it does leave a throw inside `done` uncovered, and `.then(done).catch(done)` is the shape that covers
  it.

## How to enable it

```json
{
  "plugins": ["biome-quality/preferThenCatch"]
}
```

Install with `npm i -D biome-quality` next to `@biomejs/biome`. The package is tested against `@biomejs/biome` 2.6.10,
the version pinned in `devDependencies`; other 2.x versions are untested in this release.

## Evidence

- `test/fixtures/prefer-then-catch/positive.js` and `negative.js`: four reported shapes and five that stay silent.
- `test/rules/prefer-then-catch.test.js`: the four assertions on count, lines, negative output and severity.
- `evidence/prefer-then-catch/probe.md`: the built-in check, the dialect shape, the RED run.
- `evidence/prefer-then-catch/fp-corpus.md`: hits per file, hits per 1,000 lines and ten classified hits.

## Related Biome rules

None. The parity row `unicorn/prefer-then-catch` in `plan/parity-table.tsv` is a `gap` with no closer candidate, and
`biome lint` with the `recommended` preset reports nothing on either fixture.

## Licensing

The concept is reused from the ESLint ecosystem documentation and the parity row. No rule text, message string or
implementation is copied; the pattern in `rules/prefer-then-catch.grit` is written for this package's dialect.
