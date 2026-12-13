# paramNames

Parity: `promise/param-names`. Severity: `info`. Manifest key: `paramNames`.

## What it reports

One diagnostic per `new Promise(executor)` whose executor is an inline function and whose first two parameters are not
`resolve` and `reject`, in that order. The span is the parameter list, and the message states which callback settles the
promise:

```js
const first = new Promise((ok, fail) => {
  load((error, data) => (error ? fail(error) : ok(data)));
});
```

Rename the pair and the report goes away:

```js
const first = new Promise((resolve, reject) => {
  load((error, data) => (error ? reject(error) : resolve(data)));
});
```

Both the arrow and the `function` expression form are recognised, named executor functions included, and so are a
return-annotated arrow and TypeScript parameter annotations:

```js
const second = new Promise(function (res, rej) {
  res(1);
});

const third = new Promise((reject, resolve) => {
  resolve(1);
});
```

The span covers the parameter names, without the parentheses around them: `ok, fail`, `res, rej`, `reject, resolve`.
The parentheses belong to the argument list, not to the parameter list node, and no shape in this dialect widens it.

## Why the names are not interchangeable, and why the swap matters

`new Promise` hands the executor two callbacks. The first settles the promise as fulfilled, the second settles it as
rejected. Names such as `ok`/`fail` or `res`/`rej` make a reader guess which is which, and the guess is invisible at the
call sites, because both are just functions.

The swapped pair is the case that matters:

```js
const saved = new Promise((reject, resolve) => {
  store(record, (error) => (error ? resolve(error) : reject(record)));
});
```

Every line reads right. `reject` is used where a failure is handled and `resolve` where the success value arrives, and
the promise inverts both: the happy path rejects with the saved record and the error path resolves with the error. It is
the shape that a reviewer cannot see at a glance.

## What it does not report, and why

| Shape | Reported | Why |
| --- | --- | --- |
| `new Promise((resolve, reject) => ...)` | no | the conventional pair, conventional order |
| `new Promise((resolve) => resolve(1))` | no | one parameter, so there is nothing to order |
| `new Promise(executor)` | no | the parameter list is not at the call site |
| `new Promise(function executor(resolve, reject) { ... })` | no | a named executor states the pair correctly |
| `new Promise((resolve, reject, extra) => ...)` | no | only the first two parameters are in scope |
| `new Promise((...args) => ...)` | no | a rest parameter has no pair to check |
| `new Promise(({ ok, fail }) => ...)` | no | a destructured parameter has no name at this position |
| `new Promise((resolve: (v: void) => void, reject: (r?: unknown) => void) => ...)` | no | annotations are part of the parameter node, and the name in front of the colon is what the rule reads |
| `new Promise((ok, fail) => ...)` inside a function named `resolve` | yes | the rule reads the executor's own parameters, never the surrounding scope |

No built-in covers this. The 2.6.10 inventory holds 882 rule ids, 723 JavaScript and TypeScript rule ids in the
documentation, 228 recommended rules and 13 assist `source` actions, and `plan/parity-table.tsv` row
`promise/param-names` reads `gap` with no closer rule named. Running `biome lint --profile-rules` over the positive
fixture reports six warnings, all of them `lint/correctness/noUnusedVariables` or
`lint/correctness/noUnusedFunctionParameters` on the fixture's own bindings, and nothing about the names; the raw
invocation is in [`evidence/param-names/profile.txt`](../../evidence/param-names/profile.txt).

## Why it is `info`

The promise works exactly as written. A project that consistently names its executors `onDone` and `onFail` is not
broken, only harder to read next to the rest of the ecosystem, and the rule reports a convention mismatch rather than a
fault. The swapped pair has a correctness edge, but separating "swapped" from "renamed" needs the call sites inside the
body, which is a different analysis; reporting every rename at `warn` on the strength of the swap would gate builds on a
style choice. `info` is the floor of the severity scale here: the rule never fails a build, and a project that enables
`--error-on-warnings` still passes.

## Configuration

```json
{
  "plugins": ["biome-quality/paramNames"],
  "linter": {
    "rules": {
      "preset": "none"
    }
  }
}
```

There are no options. The pair is fixed because the whole point is the ecosystem convention; a project with its own
names cannot configure them.

## Known false positives

- A codebase with a deliberate naming convention for executors, where every hit is consistent and none is a defect.
  This is the expected class, and the reason the rule is `info`.
- An executor written twice from one template, reported twice: one report per executor, not one per behaviour.
- A `resolve` or `reject` parameter that a project names for a different meaning, such as an executor over a
  `resolve`-named domain callback, reads as conventional and stays silent even when the behaviour is wrong. That is a
  false negative of the same class, not the reverse.

The budget these classes were measured against is in
[`evidence/param-names/fp-corpus.md`](../../evidence/param-names/fp-corpus.md).

## Out of scope

- An executor that is a function reference or a variable: `new Promise(executor)`, `new Promise(this.run)`.
- Verifying that a swapped pair actually inverts behaviour, which would need to follow the calls inside the body.
- `Promise.withResolvers()` and other resolver-returning APIs.
- Promise-like constructors other than the global `new Promise` (custom wrappers, `Q`, `Bluebird`).
- A third parameter and beyond, and destructured or rest parameters.
- A conventional pair whose use inside the body is inverted.
- Async executor functions, which the specification forbids at runtime. The rule reports them like any other executor
  when the names are wrong, because the shapes are the same; nothing about them is promised.
