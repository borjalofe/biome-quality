# noCodeAfterDone

Parity: `sonarjs/no-code-after-done`. Severity: `warn`. Manifest key: `noCodeAfterDone`.

## What it reports

One diagnostic per `done()` call that has a statement after it, inside a function that declares `done` as a parameter.
The span is the following statement and the message names the call that ended the test:

```js
it("saves the record", (done) => {
  save();
  done();
  expect(saved).toBe(true);
});
```

A callback test that takes `done` ends when `done()` returns: the runner has already recorded a pass and torn the test
down, so the assertion can never run. The suite stays green, and a regression the test was written to catch ships
undetected. That failure mode is worse than a red test, because the test reports success while verifying nothing after
the call.

The call may sit inside a nested closure of the callback, and the report follows the closure:

```js
it("loads asynchronously", function (done) {
  load((error, data) => {
    expect(error).toBeNull();
    done();
    expect(data).toHaveLength(3);
  });
});
```

Both the `function` form and the arrow form of the callback are recognised, including the parenthesised and the `async`
arrow parameter lists. Only the first statement after the call is reported: the defect is the call site, and counting
the rest of the tail would turn one fix into a list of reports.

## What it does not report, and why

| Shape | Reported | Why |
| --- | --- | --- |
| `done();` as the last statement of its block | no | nothing follows, so the callback ends where it should |
| `if (!ready) { done(); }` followed by `finish();` | no | `finish();` follows the `if` statement, not the call, and it runs when the guard does not fire |
| `const done = makeDone(); done(); cleanup();` in a callback that takes no `done` | no | the binding is a local helper; the callback boundary has no `done` parameter |
| `subscribe(done);` | no | a value reference, not a call statement |
| a call in a callback written as a method shorthand, `method(done) { ... }` | no | the dialect reaches no method form; see the probe below |

The report is adjacency, not reachability, and the probe proves the dialect cannot express more:
[`evidence/no-code-after-done/probe.md`](../../evidence/no-code-after-done/probe.md) measures the adjacency form and the
sequence form separately. The sequence form does not exist here: `until` matches nothing, a statement sequence written
with or without braces matches nothing, and the only match is the enclosing block, whose span is a whole callback body.
Every row above is what the adjacency form gives, which is also what the corpus wanted.

No built-in reports these statements. `lint/complexity/useArrowFunction` and `lint/correctness/noUnusedVariables` fire
elsewhere in the fixture under the default preset, `lint/style/noDoneCallback` fires on the `done` parameter when a
project enables it, and `lint/correctness/noUndeclaredVariables` fires on the identifiers when the fixture declares no
test globals. The measurement, with both invocations and the exact spans, is in
[`evidence/no-code-after-done/measurement.md`](../../evidence/no-code-after-done/measurement.md).

## Why it is `warn`

The assertions after `done()` never execute, so a passing test gives false assurance instead of a failure. That is a
defect in the verification the project depends on, not a style preference, and it fails a build wherever the project
runs `biome lint --error-on-warnings`. The severity lives in the rule file, so a project that already gates warnings
gets a hard stop and a project that does not gets a warning it can act on.

## Before and after

```js
it("saves the record", (done) => {
  save();
  done();
  expect(saved).toBe(true);
});
```

Move the assertions before the call:

```js
it("saves the record", (done) => {
  save();
  expect(saved).toBe(true);
  done();
});
```

```js
it("loads asynchronously", function (done) {
  load((error, data) => {
    expect(error).toBeNull();
    done();
    expect(data).toHaveLength(3);
  });
});
```

becomes an assertion that runs:

```js
it("loads asynchronously", function (done) {
  load((error, data) => {
    expect(error).toBeNull();
    expect(data).toHaveLength(3);
    done();
  });
});
```

The rule reports and never rewrites: the order a test needs is the test's decision, and a mechanical move could put an
assertion before the state it checks.

## Configuration

```json
{
  "plugins": ["biome-quality/noCodeAfterDone"],
  "linter": {
    "rules": {
      "preset": "none"
    }
  }
}
```

Test files only in practice: the rule fires only inside a function that takes `done`, and production callbacks almost
never name that parameter. No `overrides` entry is needed.

## Known false positives

- A project that passes its own `done`-named helper into a callback, where the call ends a local operation rather than
  the test.
- A `done` shadowed inside the callback body by a local binding: a pattern cannot resolve the reference, and the tail
  after the shadowing call is reported anyway.
- A parameter list that contains the identifier without being a `done` parameter, such as `({ done })` or
  `(done = noop)`, which the parameter check accepts because it looks for the identifier.

The budget these classes were measured against is in
[`evidence/no-code-after-done/fp-corpus.md`](../../evidence/no-code-after-done/fp-corpus.md).

## Known false negatives

- A callback written as a method shorthand: `method(done) { done(); tail(); }`. No spelling of `$name($params) { $body }`
  reaches a method in this dialect.
- A following statement that does not end in a semicolon, such as an `if`, a loop or a block: the tail-semicolon filter
  is what separates a statement from its own sub-expressions, and those forms do not carry one.
- A call reached through another reference, such as `const finish = done; finish();` or `done.call(this);`, which the
  `done($arg);` anchor does not match.
- A callback whose parameter list omits `done` but receives it through `arguments[0]`.

## Out of scope

- A `done` parameter that is invoked as `done(error)` with a value the runner treats as a failure; that call ends the
  test too, and the tail is reported the same way, but the argument's meaning is not this rule's concern.
- Reachability beyond the immediate statement: an `if` after the call, or a label the call jumps into.
- Matching the `done` parameter itself. `lint/style/noDoneCallback` covers the callback style, and duplicating it would
  put two diagnostics on one line.
