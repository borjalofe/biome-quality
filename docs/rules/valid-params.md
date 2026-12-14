# validParams

Reports a promise entry point called with an argument count the specification does not consume.

Parity: `promise/valid-params`, verdict `gap` in `plan/parity-table.tsv`. Biome 2.6.10 ships no rule for the form.

## What it reports

A call to one of five promise entry points whose literal argument count does not match the arity that entry point
consumes, plus the executor of a `Promise` constructor that declares a parameter past the second. The argument count is
literal because the pattern fixes it: a call with a different number of arguments is a different syntax tree, so the
rule counts nothing at run time and a spread or a rest argument matches no branch.

## The arity contract per entry point

| Entry point | Consumed | Reported when |
| --- | --- | --- |
| `Promise.resolve(value)` | exactly one | a second value is passed, which is ignored |
| `.then(onFulfilled, onRejected)` | one or two | zero arguments, which installs no handler |
| `.catch(onRejected)` | exactly one | a second handler is passed, which is never invoked |
| `.finally(onFinally)` | exactly one | a second handler is passed, which is never invoked |
| `new Promise(executor)` | the executor receives two, `resolve` and `reject` | the executor declares a third parameter, which is always `undefined` |

An executor that declares one parameter, `(resolve) => ...`, is legal and is not reported: JavaScript fills the
arguments the executor declares and ignores the rest of what the constructor supplies.

The four call branches report the call expression, receiver included. The executor branch reports the executor node,
which contains the parameter list; the dialect cannot bind that list alone, because the parameter list of an anonymous
function is not reachable from a snippet (`evidence/valid-params/probe.md`).

## Why a surplus argument is silent

JavaScript ignores extra arguments. A second function passed to `catch`, or a second value passed to `Promise.resolve`,
parses, runs and never executes, and nothing at the call site looks wrong: the call has the shape of promise code and
the name of a promise method. The lost code is a cleanup step or a mapping the author believes is in place.

The failure mode differs from a thrown exception. The promise settles as if the extra argument had not been written, so
the defect shows up later as work that did not happen, which is harder to trace back to the line that dropped it.

## Examples

```js
// Reported: Promise.resolve consumes one argument.
return Promise.resolve(value, "ignored");

// Reported: then with no handlers installs none.
return Promise.resolve(input).then();

// Reported: catch consumes one handler, so the cleanup never runs.
return read(label).catch((error) => log(error), () => cleanup());

// Reported: finally consumes one handler.
return close(handle).finally(() => record(handle), () => reset());

// Reported: the constructor supplies two arguments, so extra is undefined.
return new Promise(function (resolve, reject, extra) {
  work(resolve, reject);
});

// Not reported: every legal arity, in the same file.
return Promise.resolve(value);
return Promise.resolve(input).then((value) => value + 1);
return Promise.resolve(input).then(onValue, onError);
return read(label).catch((error) => log(error));
return close(handle).finally(() => record(handle));
return new Promise((resolve) => resolve(work()));
```

The fixtures pin these shapes: `test/fixtures/valid-params/positive.js` (five cases, diagnostics on lines 3, 7, 11, 15
and 19) and `test/fixtures/valid-params/negative.js` (six cases, zero diagnostics).

## Severity and exit codes

Severity is `info`, which is the floor of this package. The promise still settles correctly, because the specification
ignores what the rule reports; what is lost is the intent of an argument that never runs, and judging that intent needs
the body of the dead function, which a syntactic pattern does not see. `.then()` without arguments is also legitimate in
code that deliberately adopts a thenable, so `warn` would need a correctness argument that holds for every hit and this
rule has none.

| Command | Exit code |
| --- | --- |
| `biome lint <file>` | 0, with the diagnostics printed |
| `biome lint --error-on-warnings <file>` | 0 |

An `info` diagnostic never changes an exit code, in either mode.

## Known false positives

The rule reads syntax and does no binding resolution, so it cannot tell a promise from an object with a method of the
same name.

- A `Map` or another collection with a method named `catch`, `then` or `finally` and its own arity:
  `cache.catch(key, value)` is correct code and identical to a promise call at the syntax level.
- A promise library whose methods accept a second argument, such as an options bag or an error-type filter:
  `.catch(onError, options)` is correct against that library.
- `Promise.resolve(value, hint)` in a wrapper that forwards both arguments to a custom resolver.
- `.then()` with no arguments in code that adopts a thenable on purpose, which is legitimate and reported.

## What it does not catch

- Spread, rest and aliased arguments: `Promise.resolve(...args)`, `promise.then(...handlers)`, and
  `const settle = promise.then; settle()`. The count is not literal.
- Computed member calls and optional chaining: `promise["then"]()`, `promise?.then()`.
- A custom promise-like class, a subclass, and any receiver the rule does not model.
- Library-specific arities, such as Bluebird's `.catch(ErrorType, handler)`, which are correct for that library.
- A third parameter added to a named function attached afterwards, `new Promise(executor)` where `executor` declares
  three parameters elsewhere in the file: the executor is an identifier, not a function expression.
- A default value that itself contains a comma, `(a = f(1, 2), b, c)`, which reads as one more parameter and stays
  silent.
- Type-level arity: overload selection, optional parameters and generic signatures. A plugin receives no type checker.
- Whether the dead handler was the only cleanup step for a resource, which needs an effect analysis of the body.
- No autofix: this release ships diagnostics only, so a consumer edits the arity by hand.

## How to enable it

```json
{
  "plugins": ["biome-quality/validParams"]
}
```

The value is the manifest key after the package name. A fixture or a consumer that wants only this rule adds
`"linter": {"rules": {"preset": "none"}}` beside it.

## Evidence

- `evidence/valid-params/probe.md`: the RED run, the probe rounds that found the executor shape, the plugin inventory,
  the spans, and the exit codes with and without `--error-on-warnings`.
- `evidence/valid-params/builtin-coverage.md`: `biome lint` on both fixtures with the plugin disabled, and the executed
  rule ids for the positive fixture.
- `evidence/valid-params/fp-corpus.md`: hits per file, hits per 1,000 lines, the classified hits with `path:line`, and
  the severity decision.

## Related rules

`paramNames` covers the names of the executor parameters, which the proposal treats as a convention; this rule covers
the arity, which is what the specification actually supplies. Detecting a third parameter is what the two rules share,
and `paramNames` reports the third parameter's name rather than the declaration.

## Licensing

The concept is reused from the ESLint ecosystem documentation. No rule text, message string or implementation was
copied. This rule is an independent GritQL pattern, and the package ships under the license in `LICENSE`.
