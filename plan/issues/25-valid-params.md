---
key: valid-params
title: [UPDATE] Add validParams rule (parity: promise/valid-params)
labels: rule, parity
milestone: v1.1.0
---

# validParams

## Context

Every promise entry point consumes a fixed number of arguments: `then` takes one or two, `catch`, `finally` and
`Promise.resolve` take exactly one, and the `Promise` constructor calls its executor with exactly two. JavaScript
ignores anything beyond that count, so a second function passed to `catch`, or a second value passed to
`Promise.resolve`, parses, runs and never executes. The lost code is a cleanup step or a mapping that the author
believes is in place, and nothing at the call site shows otherwise: the extra argument is a function nobody calls.
Biome 2.6.10 reports nothing at these call sites.

## Scope

Detects a call to a promise entry point whose literal argument count does not match the arity that entry point
consumes. The contract the rule encodes, per method:

- `new Promise(executor)`: the constructor supplies the executor with exactly two arguments, `resolve` and `reject`,
  and the call site supplies exactly one argument, the executor itself. A declared parameter past the second,
  `(resolve, reject, extra)`, is therefore always `undefined`, while an executor that declares only one parameter,
  `(resolve) => ...`, is legal and is not reported.
- `.then(onFulfilled, onRejected)`: one or two arguments. With zero arguments the call returns a pass-through promise
  with no handler, so work that was meant to happen at that point silently does not.
- `.catch(onRejected)`: exactly one argument. The specification passes one, so a second function is never invoked.
- `.finally(onFinally)`: exactly one argument. A second function is never invoked.
- `Promise.resolve(value)`: exactly one argument. A second value is ignored, which is where a signature imported from
  a custom resolver, `resolve(promise, value)`, lands.

Not detected: every arity that is not a literal argument list (spread, alias, computed member call), calls named
`then`, `catch` or `finally` on receivers that are not promises (`cache.catch(key, value)` on a `Map`), and the
executor parameter names, which belong to the separate `paramNames` rule.

Target language: JavaScript. The fixtures use `.js`, the extension the harness lints for every rule that needs no type
syntax.

Severity `info`, with the argument: the promise still settles correctly, because the specification ignores what the
rule reports. What is lost is the intent of an argument that will never run, and judging that intent needs the body of
the dead function, which a syntactic pattern does not see. `.then()` without arguments is also legitimate in code that
deliberately adopts a thenable, so `warn` would need a correctness argument that holds for every hit and this rule has
none.

## Cases

Fixture files live at `test/fixtures/valid-params/positive.js` and `test/fixtures/valid-params/negative.js`.

| Fixture | Code | Expected | Why |
| --- | --- | --- | --- |
| positive, file line 3 | `return Promise.resolve(value, "ignored");` | reports file line 3, span covers the call | `Promise.resolve` consumes one argument; the second value is discarded |
| positive, file line 7 | `return Promise.resolve(input).then();` | reports file line 7, span covers the call | `then` consumes one or two arguments, and zero arguments installs no handler |
| positive, file line 11 | `return read(label).catch((error) => log(error), () => cleanup());` | reports file line 11, span covers the call | `catch` consumes one argument, so the cleanup function is never invoked |
| positive, file line 15 | `return close(handle).finally(() => record(handle), () => reset());` | reports file line 15, span covers the call | `finally` consumes one argument, so `reset` is never invoked |
| positive, file line 19 | `return new Promise(function (resolve, reject, extra) {` | reports file line 19, span covers the executor parameter list | the constructor supplies two arguments, so `extra` is always `undefined` |
| negative, file line 3 | `return Promise.resolve(value);` | no diagnostic | one argument, the contract for `Promise.resolve` |
| negative, file line 7 | `return Promise.resolve(input).then((value) => value + 1);` | no diagnostic | one handler, inside the one-or-two contract of `then` |
| negative, file line 11 | `return Promise.resolve(input).then(onValue, onError);` | no diagnostic | two handlers, the upper bound of `then` |
| negative, file line 15 | `return read(label).catch((error) => log(error));` | no diagnostic | one handler, the contract for `catch` |
| negative, file line 19 | `return close(handle).finally(() => record(handle));` | no diagnostic | one handler, the contract for `finally` |
| negative, file line 23 | `return new Promise((resolve) => resolve(work()));` | no diagnostic | an executor may declare one of the two supplied arguments |

`test/fixtures/valid-params/positive.js` (22 lines, diagnostics on lines 3, 7, 11, 15 and 19):

```js
// test/fixtures/valid-params/positive.js
export function passThrough(value) {
  return Promise.resolve(value, "ignored");
}

export function chain(input) {
  return Promise.resolve(input).then();
}

export function recover(label) {
  return read(label).catch((error) => log(error), () => cleanup());
}

export function release(handle) {
  return close(handle).finally(() => record(handle), () => reset());
}

export function wrap(work) {
  return new Promise(function (resolve, reject, extra) {
    work(resolve, reject);
  });
}
```

`test/fixtures/valid-params/negative.js` (24 lines, zero diagnostics):

```js
// test/fixtures/valid-params/negative.js
export function passThrough(value) {
  return Promise.resolve(value);
}

export function chain(input) {
  return Promise.resolve(input).then((value) => value + 1);
}

export function chainPair(input) {
  return Promise.resolve(input).then(onValue, onError);
}

export function recover(label) {
  return read(label).catch((error) => log(error));
}

export function release(handle) {
  return close(handle).finally(() => record(handle));
}

export function wrap(work) {
  return new Promise((resolve) => resolve(work()));
}
```

## Why Biome 2.6.10 does not cover it

Measured row, `grep -P '^promise/valid-params\t' plan/parity-table.tsv`:

```text
promise/valid-params	Enforces the proper number of arguments are passed to Promise functions.	gap	none		problem
```

Verdict column: `gap`. Evidence column: `none`. Per `plan/parity-summary.md`, `gap` means no Biome 2.6.10 lint rule and
no assist action carries the concept, and a syntax-only GritQL pattern can express it. The verdict comes from matching
the 1,231 ESLint rules by concept against the 2.6.10 inventory measured in `plan/00-discovery.md`: 882 rule ids in
`configuration_schema.json`, 723 JavaScript and TypeScript rule ids in the docs, and 13 assist `source` actions.

No rule among those 882 ids covers a call-site argument count. The evidence is recorded rather than asserted: `biome
lint` on both case files with the plugin disabled reports nothing, and that transcript is captured as
`evidence/valid-params-builtin.txt` by the first work unit. The same unit runs `npx biome lint --profile-rules` over
the positive fixture and records the executed rule ids in the same file; if a built-in already reports one of the five
lines, that case moves to `## Out of scope` with the recorded output and the move is posted as a comment on this issue.

## Commit plan

Four work units, Conventional Commits, ordered so the first observes RED. The package harness, CI and fixture gate
already exist after the v1.0.0 closed set; this issue adds one rule to them.

1. `test(valid-params): fixtures and failing rule test`. Adds `test/fixtures/valid-params/positive.js`,
   `test/fixtures/valid-params/negative.js`, the fixture-local `biome.json` that enables only this plugin key, and
   `test/rules/valid-params.test.js` with the four assertions. RED: `node --test test/rules/valid-params.test.js`
   exits 1 with 0 passing, because `rules/valid-params.grit` does not exist and the positive fixture yields 0
   diagnostics where 5 are expected. The probe matrix, including the one-parameter executor form and the two-handler
   `then` form that must not match, is recorded in `evidence/valid-params-probe.txt` in this same unit.
2. `feat(rules): validParams`. Adds `rules/valid-params.grit` with `language js;`, one pattern per entry point, the
   literal argument count bound in the pattern, and `register_diagnostic(span = $call, message = "...",
   severity = "info")`; the manifest gains `{"validParams": "./rules/valid-params.grit"}`. GREEN: the focused file 4
   of 4 passing, `npm run lint:fixture` exiting 0, and the `biome lint` exit codes below.
3. `docs(valid-params): rule page and README row`. Adds `docs/rules/valid-params.md`, the README row, and
   `evidence/valid-params-profile.txt` with the `biome inspect plugins` line.
4. `test(valid-params): record the false-positive budget`. Adds `evidence/valid-params/fp-corpus.md` with the corpus
   commits, per-file and per-1,000-line counts, and the ten classified hits. If the budget is exceeded the rule is
   excluded, since `info` is the shipped floor; the deviation goes as a comment on this issue, never as a rewritten
   body.

## Acceptance

Every criterion is a command and an observed result, run from the package root with the fixture-local config that
enables only this plugin key and `"linter": {"rules": {"preset": "none"}}`.

- `npm test` exits 0 and prints `# pass 106` with `# fail 0`. The arithmetic is cumulative in file order: the closed
  v1.0.0 set leaves 54 passing assertions, and each rule issue adds four, so the thirteen rules from T13 through T25
  bring the suite to 54 plus 52.
- `node --test test/rules/valid-params.test.js` exits 0 with `# pass 4`. The four assertions are: the positive fixture
  reports exactly 5 diagnostics; those 5 land on lines 3, 7, 11, 15 and 19; the negative fixture reports 0; every
  reported diagnostic carries severity `info`.
- `npx biome lint --reporter=json test/fixtures/valid-params/positive.js` exits 0 with exactly 5 diagnostics whose
  `location.span` lines are 3, 7, 11, 15 and 19.
- `npx biome lint --reporter=json test/fixtures/valid-params/negative.js` exits 0 with exactly 0 diagnostics.
- `npx biome lint --error-on-warnings` on the positive fixture and on the negative fixture exits 0 in both cases, the
  measured `info` row of the severity matrix in `plan/00-discovery.md`.
- `npm run lint:fixture` exits 0 and prints one line per fixture with its expected and observed exit code; inside it
  the positive fixture exits 1 under `--error-on-warnings` because the gate lints a severity-promoted copy of
  `rules/valid-params.grit` built in a system temp directory, and the temp directory is removed when the gate ends.
  The shipped file keeps `info`.
- `node --test test/manifest.test.js` exits 0 and `biome-manifest.json` validates against
  `node_modules/@biomejs/biome/manifest_schema.json` with `ajv`, including the entry
  `{"validParams": "./rules/valid-params.grit"}`.
- `npx biome inspect plugins` exits 0 and lists `validParams` as "listed directly".

## False-positive budget

Declared before implementation, per S7 and the corpus rule in `plan/02-scope.md`, and measured in work unit 4.

Corpus: the five pinned OSS repositories from `plan/02-scope.md` (a TypeScript ESM library, a Node CLI, a browser
utility, a test-heavy project and a CommonJS-era project) plus this package's own source. The Node CLI and the
CommonJS-era project are the mandatory slots here, because promise wrappers accumulate in command code and in modules
that still use callbacks.

Recorded per rule: hits per file, hits per 1,000 lines (hits divided by total corpus lines times 1,000), and ten
hand-classified hits, each with `path:line`, the classification (true positive, false positive, debatable) and one line
of reasoning. Repository URLs and pinned commit shas go into `evidence/corpus.md` before the measurement runs.

Thresholds: more than 3 hits per file or more than 5 hits per 1,000 lines means the rule is excluded. The shipped
severity is already `info`, which is the floor, so there is no lower severity to fall back to and no path to `warn`.

Known false-positive classes, named concretely:

- A local binding named `Promise` from a promise library whose methods accept a second argument, for example a
  `.catch(onError, options)` where the library reads an options bag. The call site is correct against that library and
  the rule cannot resolve the binding.
- `Promise.resolve(value, hint)` in a wrapper that forwards both arguments to a custom resolver outside the global
  `Promise`.
- `.then()` with no arguments in code that deliberately adopts a thenable to normalize it into a real promise.

Expected classification classes: a dead second handler (true positive), an executor declaring a third parameter
(true positive), and a deliberate adoption `.then()` (false positive).

## How to use

Consumer `biome.json`:

```json
{
  "plugins": ["biome-quality/validParams"]
}
```

The `plugins` entry is the manifest key after the package name. The fixtures add
`"linter": {"rules": {"preset": "none"}}` next to it so only this rule reports on them; a consumer keeps whatever
preset it already has. Install with `npm i -D biome-quality` next to `@biomejs/biome` 2.6.10, the pinned version; other
2.x versions are untested in this release. Because the severity is `info`, the entry never fails a build on its own.

## Evidence

- `test/fixtures/valid-params/`: `positive.js`, `negative.js`, and the fixture-local `biome.json` that enables
  `biome-quality/validParams` and nothing else.
- `test/rules/valid-params.test.js`: the four assertions listed under Acceptance.
- `evidence/valid-params-probe.txt`: the RED run output, the per-entry-point probe matrix, and the two forms that must
  not match.
- `evidence/valid-params-builtin.txt`: `biome lint` output on both case files with the plugin disabled, and the
  `biome lint --profile-rules` transcript for the positive fixture.
- `evidence/valid-params-profile.txt`: the `npx biome inspect plugins` output containing the direct listing.
- `evidence/valid-params/fp-corpus.md`: corpus shas, counts per file and per 1,000 lines, the ten classified hits, and
  the final severity decision.
- The pull request body: the CI run URL, the RED commit sha and the GREEN commit sha.

## Documentation

README row, appended to the table created by the first v1.0.0 issue:

| Rule | Parity | Severity | Reports |
| --- | --- | --- | --- |
| `validParams` | `promise/valid-params` | `info` | A wrong argument count for `then`, `catch`, `finally`, `Promise.resolve` or a `Promise` executor. |

`docs/rules/valid-params.md`, sections in this order: what it reports; the arity contract per entry point (the list in
`## Scope`); why a surplus argument is silent (the specification ignores it); the positive and negative fixture shapes;
severity `info` and why no correctness argument holds for every hit; known false positives (the list above); what it
does not catch (the `## Out of scope` list); how to enable it; evidence links; related rules (`paramNames` covers
executor parameter names, this rule covers arity); licensing note (concept reused from the ESLint ecosystem
documentation, no rule text, message string or implementation copied).

## Out of scope

- Spread, rest and aliased arguments: `Promise.resolve(...args)`, `promise.then(...handlers)`,
  `const settle = promise.then; settle()`. The argument count is not literal, so the pattern cannot count it.
- Computed member calls and optional chaining: `promise["then"]()`, `promise?.then()`.
- Receivers the rule does not model: a `Map`'s `catch`-named method, a custom promise-like class, and any call on a
  binding named `Promise` that is not the global constructor.
- Library-specific arities such as Bluebird's `.catch(ErrorType, handler)`, which are correct for that library.
- Type-level arity: overload selection, optional parameters and generic signatures. A GritQL plugin receives no type
  checker.
- Whether the dead handler was the only cleanup step for a resource, which needs an effect analysis of the body.

## Trace

Trace JSON, per S10:

```json
{"tracker":"issue","issue":"TBD at publication","repository":"borjalofe/biome-quality","branch":"issue/<n>-valid-params"}
```

`<n>` is the integer assigned at publication, written as `TBD at publication` here and in the trace file until then.
The trace file is written to `~/.gentle-shell/agent/trace/<sha>.json` for the change, the branch is
`issue/<n>-valid-params`, and the pull request body carries `Closes #<n>` with the default branch as base. Tracker
writes happen only through the publisher script, never from this document.
