# validParams (issue #27, epic v1.1.0 T25)

Concept: a promise entry point called with an argument count the specification does not consume.
Specification: the `[UPDATE]` body of issue #27, quoted verbatim below. Where this document and the issue disagree, the
issue wins.

## Specs

- S1. "Detects a call to a promise entry point whose literal argument count does not match the arity that entry point
  consumes." The five entry points: `Promise.resolve(value)` exactly one argument; `.then(onFulfilled, onRejected)` one
  or two; `.catch(onRejected)` exactly one; `.finally(onFinally)` exactly one; `new Promise(executor)` where the executor
  "declares exactly two arguments, `resolve` and `reject`", so a declared parameter past the second is reported.
- S2. "positive, file line 3 | `return Promise.resolve(value, "ignored");` | reports file line 3, span covers the call";
  line 7 `return Promise.resolve(input).then();`; line 11
  `return read(label).catch((error) => log(error), () => cleanup());`; line 15
  `return close(handle).finally(() => record(handle), () => reset());`; line 19
  `return new Promise(function (resolve, reject, extra) {` reporting "the executor parameter list".
- S3. "negative, file line 3 | `return Promise.resolve(value);`", line 7
  `return Promise.resolve(input).then((value) => value + 1);`, line 11
  `return Promise.resolve(input).then(onValue, onError);`, line 15
  `return read(label).catch((error) => log(error));`, line 19
  `return close(handle).finally(() => record(handle));`, line 23
  `return new Promise((resolve) => resolve(work()));` — "an executor may declare one of the two supplied arguments".
- S4. "Not detected: every arity that is not a literal argument list (spread, alias, computed member call), calls named
  `then`, `catch` or `finally` on receivers that are not promises". Recorded as known false negatives and as the
  receiver that the rule does not model.
- S5. "Target language: JavaScript" and "Severity `info`", with the reason: "the promise still settles correctly,
  because the specification ignores what the rule reports" and "`.then()` without arguments is also legitimate in code
  that deliberately adopts a thenable".
- S6. "`node --test test/rules/valid-params.test.js` exits 0 with `# pass 4`" and the four assertions: 5 diagnostics, the
  lines 3, 7, 11, 15 and 19, zero on the negative fixture, severity `info` on every one.
- S7. "`npm test` exits 0 and prints `# pass 106` with `# fail 0`."
- S8. "`npx biome lint --error-on-warnings` on the positive fixture and on the negative fixture exits 0 in both cases" —
  the `info` row of the severity matrix. This is the acceptance row that turns into an observation here, because
  `info` never fails a run.
- S9. "`npm run lint:fixture` exits 0 and prints one line per fixture with its expected and observed exit code", where
  "the positive fixture exits 1 under `--error-on-warnings` because the gate lints a severity-promoted copy".
- S10. "`npx biome inspect plugins` exits 0 and lists `validParams` as "listed directly"."
- S11. Consumer usage: `"plugins": ["biome-quality/validParams"]`, and the manifest entry
  `{"validParams": "./rules/valid-params.grit"}`.
- S12. "Thresholds: more than 3 hits per file or more than 5 hits per 1,000 lines means the rule is excluded. The shipped
  severity is already `info`, which is the floor, so there is no lower severity to fall back to and no path to `warn`."
- S13. Documentation: README row, and `docs/rules/valid-params.md` with the sections listed in the issue, in that order.

## Tasks

- T1. `test(valid-params): fixtures and failing rule test` — fixtures, fixture-local `biome.json`, the test, the manifest
  entry, and this document. Route: parent, inline. Commit: the RED commit.
- T2. `feat(rules): validParams` — `rules/valid-params.grit`, and the documentation page, which has to land with the
  manifest entry because `test/manifest.test.js` refuses an entry without one. Route: parent, inline.
- T3. `docs: document validParams` — README row, `evidence/valid-params/probe.md` and
  `evidence/valid-params/builtin-coverage.md`. Route: parent, inline.
- T4. `test(valid-params): record the false-positive budget` — `evidence/valid-params/fp-corpus.md`. Route: parent,
  inline; the corpus runner is the same measurement script the previous rules used.

## Log

- L1. "mergeada, continúa" — the author's instruction after PR #64 merged, which authorizes the next child of epic
  #14, this one being issue #27. The issue body is the specification and its text is quoted above.
- L2. Probe, round one: the five call-site branches work as one root `or` with a `where` per branch, each branch holding
  its own `register_diagnostic`. `Promise.resolve($a, $b)`, `$recv.then()`, `$recv.catch($a, $b)` and
  `$recv.finally($a, $b)` matched the four call lines on the first attempt with spans 3:10-43, 7:10-39, 11:10-67 and
  15:10-68.
- L3. Probe, round two: the executor does not. Snippet patterns over an anonymous function expression match nothing at
  all, `function ($a, $b, $c) $body`, `function ($$$params) $body`, `{ $$$body }` and `($a, $b, $c) => $body` returning
  zero on a file that contains all of them, while `` `new Promise($args)` `` matches. The working shape is an anchor on
  the construct with a regex constraint over the executor node, and that regex is a full match: `[\s\S]*` matches,
  `function` and `^function` alone do not, and `[\s\S]*function[\s\S]*` does.
- L4. Probe, round three: the executor branch is `new Promise($fn)` with a regex over `$fn` in two alternatives,
  `^(?:async\s+)?function\s*\*?\s*[^(]*\([^)]*,[^)]*,[^)]*\)[\s\S]*$` and
  `^(?:async\s*)?\([^)]*,[^)]*,[^)]*\)\s*=>[\s\S]*$`. Exactly one diagnostic on the positive fixture line 19, none on
  the negative fixture, and two on a shape file that adds the three-parameter arrow and the three-parameter async
  function. Two-parameter and one-parameter executors stay silent in both spellings.
- L5. Span decision: the four call branches report the call expression, matching S2. The executor branch reports the
  executor node, which starts at `function` on line 19 and contains the parameter list; the dialect cannot bind the
  parameter list alone, because the parameter list of an anonymous function is not reachable from a snippet (L3).
- L6. Repo conventions win over the file names in the issue: the evidence lives in `evidence/valid-params/probe.md` and
  `evidence/valid-params/builtin-coverage.md` instead of `evidence/valid-params-probe.txt`,
  `evidence/valid-params-builtin.txt` and `evidence/valid-params-profile.txt`, and the `biome inspect plugins` output
  goes into `probe.md`. Same content, same sections, the layout every other rule in the package uses.
- L7. Slice boundary: three work units total 585 authored changed lines, past the ~400-line slice, and the delivery shape
  is one pull request with five commits: the RED fixtures and test, the rule with its page, the README with the probe and
  the built-in coverage, the corpus with its decision, and the boundary notes. The oversized part is documentation and
  evidence again: `rules/valid-params.grit` is 88 lines, most of them the comment that records the three probe rounds.
